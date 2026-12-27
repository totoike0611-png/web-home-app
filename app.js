'use strict';
const $=s=>document.querySelector(s);
/* ---------- 画面の高さ合わせ（iPhoneで上/下に寄る対策） ----------
   ホーム画面追加時(standalone)は100dvh/innerHeightがステータスバー分だけ
   画面より短くなることがあるため、実画面の高さ(screen)まで伸ばす。
   ただし上端に固定したまま伸ばすと下部（吹き出し・ドック）や立ち絵が
   下に寄りすぎるため、伸ばした分の半分だけ全体を上へずらして上下中央に置く。
   キーボード表示中はvisualViewportの高さに合わせて入力欄を隠さない。 */
(function fitAppHeight(){
  const root=document.documentElement;
  function fit(){
    const vv=window.visualViewport;
    const standalone=(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;
    let h=vv?vv.height:window.innerHeight;
    let top=vv?vv.offsetTop:0;
    const keyboard=vv&&vv.height<window.innerHeight-120;
    if(standalone&&!keyboard){
      const portrait=window.innerHeight>=window.innerWidth;
      const screenH=portrait?Math.max(screen.width,screen.height):Math.min(screen.width,screen.height);
      const visibleH=Math.max(window.innerHeight,h);
      if(screenH>visibleH){
        h=screenH;
        top=-(screenH-visibleH)/2;
      }else{
        h=visibleH;
        top=0;
      }
    }
    root.style.setProperty('--app-h',Math.round(h)+'px');
    root.style.setProperty('--app-top',Math.round(top)+'px');
  }
  fit();
  window.addEventListener('resize',fit);
  window.addEventListener('orientationchange',()=>setTimeout(fit,60));
  if(window.visualViewport){
    visualViewport.addEventListener('resize',fit);
    visualViewport.addEventListener('scroll',fit);
  }
})();
const store={
  get(k,d){try{const v=localStorage.getItem('homeapp:'+k);return v?JSON.parse(v):d}catch{return d}},
  set(k,v){try{localStorage.setItem('homeapp:'+k,JSON.stringify(v))}catch{}}
};
let settings=Object.assign({
  provider:'auto',tts:true,side:false,city:'東京',lat:35.6762,lon:139.6503,
  desktopUrl:'',macUrl:'',customUrl:'https://api.openai.com/v1',customKey:'',customModel:'gpt-4o-mini',
  openaiKey:'',openaiModel:'gpt-4o-mini',xaiKey:'',xaiModel:'grok-4',
  claudeKey:'',claudeModel:'claude-sonnet-4-5',geminiKey:'',geminiModel:'gemini-2.5-flash',
  desktopModel:'qwen3.5-4b',macModel:'qwen3.5-2b',stepsGoal:8000,
  playerName:'あなた',charName:"μ's",bgmVolume:0.35,bgmMuted:false,
  avatar3D:true,tachieStyle:'ghost',tachieOutfit:'pajama',voiceEngine:'device',chibiVoice:'mio',
  voiceVolume:1,proactive:true,gmailClientId:''
},store.get('settings',{}));
// 旧版では既定の false も保存されるため、一度だけオンに移行する。
if(!settings.avatarDefaultMigrated){
  settings.avatar3D=true;
  settings.avatarDefaultMigrated=true;
  saveSettings();
}
if(settings.customKey&&!settings.openaiKey){settings.openaiKey=settings.customKey;settings.openaiModel=settings.customModel||settings.openaiModel}
if(settings.provider==='custom')settings.provider='chatgpt';
let log=store.get('chatlog',[]);
let weatherText='天気はまだ取得できていません';
let weatherData=null;
const lines=['今日も無理しないでね。','ここ、落ち着くね。','何か手伝えることはある？','水分と休憩、大事だよ。','気になる銘柄、材料を調べようか。','話しかけてくれるとうれしいな。','お茶でも飲んで、ひと息つこう。','今日の歩数、のぞいてみる？'];
let lineIdx=Math.floor(Math.random()*lines.length);
const ICONS=window.REF_ICONS||{};
/* 許可要求をタップ内で開始できるよう、ローカルの要素定義だけ先に読む。 */
const roomView=$('#roomView');
let avatarSession=null,avatarFailed=false;
function refreshAvatarToggle(){
  const button=$('#avatarToggle');
  if(!button)return;
  const on=settings.avatar3D&&!avatarFailed;
  button.classList.toggle('pink',on);
  button.setAttribute('aria-pressed',String(on));
  button.textContent='3Dアバター '+(on?(avatarSession?.ready?'オン':'読み込み中…'):avatarFailed?'再試行':'オフ');
}
async function syncAvatar(){
  avatarSession?.abort();
  avatarSession=null;
  refreshAvatarToggle();
  $('#tachieWrap').hidden=settings.avatar3D;
  if(!settings.avatar3D)return;
  const session=avatarSession=new AbortController();
  function failed(){
    if(session.signal.aborted)return;
    avatarFailed=true;
    session.abort();
    avatarSession=null;
    $('#tachieWrap').hidden=false;
    refreshAvatarToggle();
    notice('3Dアバターを表示できないため、2D立ち絵に戻しました。');
  }
  const timeout=setTimeout(failed,45000);
  session.signal.addEventListener('abort',()=>clearTimeout(timeout),{once:true});
  try{
    const {startAvatar}=await import('./avatar.mjs');
    if(session.signal.aborted)return;
    await startAvatar(roomView,$('#tachieWrap'),session.signal,failed,showReaction,()=>voicePlaying);
    session.signal.addEventListener('abort',()=>{
      restoreBubble();
      if(speaking&&voiceOwner===session)stopSpeaking();
    },{once:true});
    if(session.signal.aborted)return;
    session.ready=true;
    showReaction("wave",true);
    refreshAvatarToggle();
  }catch{failed()}finally{clearTimeout(timeout)}
}
syncAvatar();
let roomReady=false;
function refreshRoomToggle(){
  const button=$('#roomToggle');
  if(!button)return;
  const on=!roomView.hasAttribute('disabled');
  button.disabled=!roomReady;
  button.classList.toggle('pink',on);
  button.setAttribute('aria-pressed',String(on));
  button.textContent='視線・視差 '+(on?'オン':'オフ');
}
function stopRoomView(){
  roomView.setAttribute('disabled','');
  $('#bg').style.removeProperty('transform');
  refreshRoomToggle();
}
function toggleRoomView(){
  if(!roomReady)return;
  if(!roomView.disabled)return stopRoomView();
  roomView.classList.add('idle');
  roomView.disabled=false;
  refreshRoomToggle();
  // 入力は独立して動作する。片方の拒否で他方を止めない。
  roomView.requestPermissions().catch(()=>{});
}
window.addEventListener('pagehide',stopRoomView);
import('./vendor/window-box-standalone.mjs').then(({WindowBoxElement,createBrowserSources,computeLayerShift})=>{
  const base='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/';
  WindowBoxElement.registerDefaultSources(({engine,device,onSourceError})=>{
    const suite=createBrowserSources({
      config:engine.config,device,
      camera:{
        deferUntilGranted:true,
        mediaPipeModuleUrl:base+'vision_bundle.mjs',
        wasmBaseUrl:base+'wasm',
        onError:error=>onSourceError(error,'camera')
      }
    });
    return {...suite,sources:[suite.camera,suite.gyro]};
  });
  roomView.addEventListener('wb-source-error',event=>event.preventDefault());
  const bg=$('#bg'),depth=Number(bg.parentElement.dataset.depth);
  roomView.addEventListener('wb-frame',({detail:frame})=>{
    const idle=frame.activeSource==='idle';
    roomView.classList.toggle('idle',idle);
    if(idle){
      bg.style.removeProperty('transform');
      return;
    }
    // 奥のレイヤーの縮小と移動で画面端に隙間が出ない分だけ補う。
    const {scale,shiftXMm,shiftYMm}=computeLayerShift(frame.eye,depth);
    const margin=Math.max(Math.abs(shiftXMm/frame.screenWidthMm),Math.abs(shiftYMm/frame.screenHeightMm));
    bg.style.transform='scale('+((1+2*margin)/scale)+')';
  });
  roomReady=roomView instanceof WindowBoxElement && !!window.ResizeObserver;
  refreshRoomToggle();
}).catch(()=>stopRoomView());

if(window.BG_ROOM)$('#bg').src=window.BG_ROOM;
function iconImg(name){return `<img src="${ICONS[name]||''}" alt="" draggable="false">`}
function saveSettings(){store.set('settings',settings)}
let reactionTimer=null,previousLine;
function bubble(t){
  clearTimeout(reactionTimer);
  reactionTimer=null;
  $('#bubbleText').textContent=t;
}
function restoreBubble(){
  if(reactionTimer!==null)bubble(previousLine);
}
let lastReactionVoice=-Infinity;
function autoVoiceReady(){
  return ttsUnlocked||(settings.voiceEngine==='chibi'&&chibiReady&&voiceCtx?.state==='running');
}
function showReaction(zone,automatic=zone==='ack'){
  if(callMode||listening||busy||document.hidden)return;
  if(zone==='ack'&&(speaking||reactionTimer!==null))return;
  const text=$('#bubbleText');
  if(reactionTimer===null)previousLine=text.textContent;
  clearTimeout(reactionTimer);
  text.textContent={head:'えへへ♪',cheek:'んっ、つんつんしないで〜',body:'わっ！',guard:'わっ、びっくりした！',wave:'こんにちは！',ack:'うんうん。'}[zone];
  reactionTimer=setTimeout(restoreBubble,2600);
  // 初回の自動挨拶は解錠前なら吹き出しだけ。タッチ発話は操作内で開始する。
  if(settings.tts&&!speaking&&(!automatic||autoVoiceReady())&&performance.now()-lastReactionVoice>=1100){
    lastReactionVoice=performance.now();
    void speak(text.textContent,false,avatarSession).catch(()=>{});
  }
}
function notice(t){$('#noticeText').textContent=t;$('#notice').hidden=false}
$('#noticeOk').addEventListener('click',()=>{$('#notice').hidden=true});

/* ---------- 立ち絵（正面/横向き） ---------- */
function setPose(side){
  settings.side=!!side;
  $('#tachieFront').classList.toggle('on',!side);
  $('#tachieSide').classList.toggle('on',!!side);
}
setPose(settings.side);
function talk(){
  if(callMode||busy||speaking)return;
  setPose(!settings.side);saveSettings();
  const t=lines[lineIdx++%lines.length];
  bubble(t);if(settings.tts)speak(t);
}
$('#charTap').addEventListener('click',talk);
$('#bubble').addEventListener('click',talk);

/* ---------- 音声読み上げ ---------- */
/* iOS Safari対策（実機で無音だったため作り直し）:
   - 無音の「アンロック発話」はしない。空白・無音のutteranceがキュー先頭で
     終わらず、後ろの本発話まで止まることがあるため。
   - 発話は必ずユーザー操作（タップ）の直下で同期的に speak() する。
     cancel() のあと setTimeout で遅らせるとジェスチャ外になり無音でブロックされる。
   - 文ごとの onend 連鎖もしない。全チャンクを一度にキューへ入れる
     （onend の中での speak もジェスチャ外扱いになることがある）。
   - utterance は参照を保持する（GCで発話が消える既知の問題回避）。
   - onstart が来なければ「出なかった」ことを画面に出す（無言で失敗しない）。 */
let speaking=false,ttsUnlocked=false,speakToken=0,ttsWarned=false;
let voicePlaying=false,voiceOwner=null,cancelDevice=null;
const liveUtterances=new Set();
function jaVoice(){try{return speechSynthesis.getVoices().find(v=>v.lang&&v.lang.toLowerCase().startsWith('ja'))}catch{return null}}
if('speechSynthesis' in window){try{speechSynthesis.getVoices();speechSynthesis.addEventListener('voiceschanged',()=>{try{speechSynthesis.getVoices()}catch{}})}catch{}}
function ttsSupported(){return 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window}
function speakDevice(t,force){
  if(!ttsSupported()){if(force)notice('このブラウザは読み上げに対応していないよ。iPhoneではSafariで開いてね。');return Promise.resolve(false)}
  if(!force&&!settings.tts)return Promise.resolve(false);
  const text=String(t||'').replace(/\s+/g,' ').trim();
  if(!text)return Promise.resolve(false);
  const token=++speakToken;
  // 長文だけ文単位に分け、全てこの場（ジェスチャ直下）でキューに入れる
  const chunks=text.length>160?(text.match(/[^。！？\n]+[。！？]?/g)||[text]).map(c=>c.trim()).filter(Boolean):[text];
  const vol=Math.max(0,Math.min(1,settings.voiceVolume??1));
  return new Promise(res=>{
    let started=false,remaining=chunks.length,done=false;
    const finish=ok=>{if(done)return;done=true;clearInterval(keepAlive);clearTimeout(noStart);clearTimeout(deadline);
      cancelDevice=null;
      liveUtterances.clear();
      if(token===speakToken){voicePlaying=false;speaking=false;updateVoiceUI()}res(ok)};
    cancelDevice=()=>finish(false);
    const keepAlive=setInterval(()=>{try{if(speechSynthesis.paused)speechSynthesis.resume()}catch{}},3000);
    // 開始後に終了イベントが欠落しても次の発話を塞がない。
    const deadline=setTimeout(()=>{
      if(done||token!==speakToken)return;
      finish(false);
      try{speechSynthesis.cancel()}catch{}
    },10000+text.length*500);
    const noStart=setTimeout(()=>{
      if(!started&&token===speakToken){
        ttsUnlocked=false;
        if(!voiceOwner&&!ttsWarned){ttsWarned=true;
          notice('声が出なかったよ。iPhoneのマナーモード（消音スイッチ）を解除して音量を上げ、吹き出し横の「読み上げ」ボタンか設定の「声を試す」をもう一度押してね。')}
        finish(false);
        try{speechSynthesis.cancel()}catch{}
      }
    },2500);
    try{
      speechSynthesis.resume();
    }catch{}
    speaking=true;updateVoiceUI();
    for(const chunk of chunks){
      const u=new SpeechSynthesisUtterance(chunk);
      u.lang='ja-JP';u.rate=1;u.pitch=1;
      u.volume=force?Math.max(vol,0.8):vol; // テスト/オン直後は音量設定が0でも聞こえるように
      const v=jaVoice();if(v)u.voice=v;
      liveUtterances.add(u);
      u.onstart=()=>{if(done||token!==speakToken)return;voicePlaying=u.volume>0;started=true;ttsUnlocked=true;ttsWarned=false};
      u.onend=()=>{liveUtterances.delete(u);if(--remaining<=0)finish(started)};
      u.onerror=e=>{
        liveUtterances.delete(u);
        if(done||token!==speakToken)return;
        if(e&&(e.error==='not-allowed'||e.error==='audio-busy'))ttsUnlocked=false;
        if(--remaining<=0)finish(started);
      };
      try{speechSynthesis.speak(u)}catch{liveUtterances.delete(u);if(--remaining<=0)finish(false)}
    }
  });
}
function stopSpeaking(){
  speakToken++;
  const device=!!cancelDevice;
  cancelDevice?.();
  voiceOwner=null;
  voicePlaying=false;
  if(device){try{speechSynthesis.cancel()}catch{}}
  else chibiModule?.stopChibi();
  speaking=false;updateVoiceUI();
}

/* ---------- chibi-tts（ブラウザ内音声合成、声 mio / yamato） ---------- */
/* 元スペースと同じ方法。chibi.js（wasm埋め込み約550KB）は設定で
   chibi-ttsを選んだときだけ読み込み、モデル（約10MB）は初回だけ
   Hugging Faceから取得してブラウザにキャッシュされる。
   テキストはサーバーへ送らない。失敗したら端末の音声へ切り替える。 */
let chibiModule=null,chibiModulePromise=null;
let chibiReady=false,chibiFailed=false,chibiStatus='';
let voiceCtx=null;
function ensureVoiceCtx(){
  // タップ直下で作って resume しておく（iPhoneの再生許可対策）。
  // モデル読み込み（非同期）のあとでもこの文脈で再生できる。
  try{
    if(!voiceCtx||voiceCtx.state==='closed'){
      const Ctor=window.AudioContext||window.webkitAudioContext;
      if(!Ctor)return null;
      voiceCtx=new Ctor();
    }
    if(voiceCtx.state!=='running')void voiceCtx.resume().catch(()=>{});
  }catch{return null}
  return voiceCtx;
}
function loadChibiModule(){
  if(chibiModule)return Promise.resolve(chibiModule);
  if(!chibiModulePromise){
    // 通常スクリプトとして読み込む（動的importに依存しない）
    chibiModulePromise=new Promise((res,rej)=>{
      const sc=document.createElement('script');
      sc.src='chibi.js';
      sc.onload=()=>{
        if(window.ChibiTTS){chibiModule=window.ChibiTTS;res(chibiModule)}
        else rej(new Error('chibi.jsを読み込めませんでした'));
      };
      sc.onerror=()=>rej(new Error('chibi.jsを読み込めませんでした'));
      document.head.appendChild(sc);
    });
    chibiModulePromise.catch(()=>{chibiModulePromise=null});
  }
  return chibiModulePromise;
}
function setChibiStatus(t){
  chibiStatus=t;
  const el=$('#chibiStatus');
  if(el)el.textContent=t;
}
function showVoiceToast(t){
  const el=$('#voiceToast');
  if(!el)return;
  el.textContent=t||'';
  el.hidden=!t;
}
let preloadPromise=null;
function preloadChibiVoice(){
  return preloadPromise??=prepareChibiVoice().finally(()=>{preloadPromise=null});
}
async function prepareChibiVoice(){
  ensureVoiceCtx();
  if(chibiReady)return true;
  setChibiStatus('chibi-ttsのモデルを読み込んでいます…（初回だけ約10MB）');
  showVoiceToast('音声読み込み中…');
  try{
    const m=await loadChibiModule();
    m.unlockChibiAudio(voiceCtx);
    await m.preloadChibi();
    chibiReady=true;chibiFailed=false;
    setChibiStatus('chibi-ttsの準備ができました。声は'+settings.chibiVoice+'です。「声を試す」で確認できます。');
    showVoiceToast('');
    return true;
  }catch(e){
    chibiReady=false;chibiFailed=true;
    setChibiStatus('chibi-ttsのモデルを読み込めませんでした（'+(e&&e.message?e.message:e)+'）。端末の音声で読み上げます。');
    showVoiceToast('');
    return false;
  }
}
function cleanForChibi(t){
  return String(t||'')
    .replace(/https?:\/\/\S+/g,'')
    .replace(/[*_`#>]/g,'')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu,'')
    .replace(/\s+/g,' ').trim();
}
async function speak(t,force,owner=null){
  if(!force&&!settings.tts)return false;
  if(listening||(owner&&speaking))return false;
  if(speaking)stopSpeaking();
  voiceOwner=owner;
  if(settings.voiceEngine!=='chibi')return speakDevice(t,force);
  if(force)chibiFailed=false;
  const ctx=ensureVoiceCtx();
  if(!chibiReady&&!chibiFailed)void preloadChibiVoice();
  // 初回ダウンロードや resume の完了を待つと Safari の操作権限が切れる。
  const text=cleanForChibi(t);
  if(!chibiReady||chibiFailed||ctx?.state!=='running'||!text)return speakDevice(t,force);
  const token=++speakToken;
  speaking=true;updateVoiceUI();
  try{
    const m=await loadChibiModule();
    if(token!==speakToken)return false;
    m.unlockChibiAudio(voiceCtx);
    const vol=Math.max(0,Math.min(1,settings.voiceVolume??1));
    const played=await m.speakChibi(text,settings.chibiVoice==='yamato'?'yamato':'mio',
      force?Math.max(vol,0.8):vol,
      ()=>{if(!chibiReady)showVoiceToast('音声読み込み中…')},
      voiceCtx,playing=>{
        if(token===speakToken)voicePlaying=playing&&(force||vol>0);
      });
    if(token!==speakToken)return false;
    if(!played)throw new Error('再生できる音声がありません');
    chibiReady=true;chibiFailed=false;
    setChibiStatus('chibi-ttsの準備ができました。声は'+settings.chibiVoice+'です。');
    showVoiceToast('');
    speaking=false;updateVoiceUI();
    return played;
  }catch(e){
    if(token!==speakToken)return false;
    voicePlaying=false;
    chibiReady=false;chibiFailed=true;
    const reason=e&&e.message?e.message:String(e);
    const msg='chibi-ttsで読み上げられなかったので端末の音声に切り替えました（'+reason+'）。';
    setChibiStatus(msg);
    showVoiceToast('');
    speaking=false;updateVoiceUI();
    chibiModule?.stopChibi();
    return speakDevice(text,force);
  }
}
/* 前回chibi-ttsを選んでいたら、最初のタップで解錠して先読みする */
document.addEventListener('pointerdown',()=>{
  if(settings.voiceEngine!=='chibi')return;
  ensureVoiceCtx();
  if(!chibiReady&&!chibiFailed)void preloadChibiVoice();
},{capture:true});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
    ttsUnlocked=false;
    if(voiceOwner&&speaking)stopSpeaking();
  }
});
const SPEAKER_SVG='<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3z"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12"/></svg>';
const SPEAKER_OFF_SVG='<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3z"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M16 9l6 6M22 9l-6 6"/></svg>';
function refreshVoiceToggle(){
  const b=$('#voiceToggle');
  b.innerHTML=(settings.tts?SPEAKER_SVG:SPEAKER_OFF_SVG)+'<span>読み上げ</span>';
  b.classList.toggle('off',!settings.tts);
  b.setAttribute('aria-pressed',settings.tts?'true':'false');
  b.title=settings.tts?'音声読み上げ：オン（タップでオフ）':'音声読み上げ：オフ（タップでオンにして声を出す）';
}
refreshVoiceToggle();
$('#voiceToggle').addEventListener('click',()=>{
  // タップ直下で同期的に発話する（iOS Safariで確実に鳴らすため）
  settings.tts=!settings.tts;saveSettings();refreshVoiceToggle();
  if(!settings.tts){stopSpeaking();bubble('音声読み上げをオフにしたよ。');return}
  bubble('音声読み上げをオンにしたよ。');
  speak('音声読み上げをオンにしたよ。',true);
});
/* ときどき話しかける（設定でオフ可） */
setInterval(()=>{
  if(!settings.proactive||document.hidden||speaking||busy||callMode||listening||reactionTimer!==null||!autoVoiceReady())return;
  const t=lines[lineIdx++%lines.length];
  bubble(t);if(settings.tts)speak(t);
},240000);

/* ---------- 時計・レベル ---------- */
function loginDays(){
  const first=store.get('firstDay',null);
  const today=new Date();today.setHours(0,0,0,0);
  if(!first){store.set('firstDay',today.toISOString());return 0}
  return Math.max(0,Math.round((today-new Date(first))/86400000));
}
function tick(){
  const d=new Date();
  const hh=String(d.getHours()).padStart(2,'0'),mm=String(d.getMinutes()).padStart(2,'0');
  $('#clock').textContent=`${hh}:${mm}`;
  $('#seconds').textContent=String(d.getSeconds()).padStart(2,'0');
  $('#secFill').style.width=(d.getSeconds()/59*100)+'%';
  $('#date').textContent=`${d.getMonth()+1}月${d.getDate()}日（${'日月火水木金土'[d.getDay()]}）`;
  const days=loginDays();
  $('#lvBadge').textContent='Lv.'+(1+days);
  $('#loginDays').textContent='通算'+days+'日';
  $('#exp').style.width=((days%7)/7*100)+'%';
  const h=d.getHours();
  $('#tint').style.background=
    (h<5||h>=19)?'linear-gradient(180deg,rgba(8,10,40,.35),transparent 45%,rgba(5,5,25,.4))':
    h<8?'linear-gradient(180deg,rgba(255,170,90,.16),transparent 45%,rgba(40,25,60,.22))':
    h>=16?'linear-gradient(180deg,rgba(255,120,80,.18),transparent 45%,rgba(40,20,55,.25))':
    'linear-gradient(180deg,rgba(120,160,255,.08),transparent 40%,rgba(10,10,35,.18))';
}
setInterval(tick,1000);tick();
$('#playerName').textContent=settings.playerName||'あなた';
$('#bubbleName').textContent=settings.charName||"μ's";

/* ---------- 天気 ---------- */
const WMO={0:['快晴','sun'],1:['晴れ','sun'],2:['一部曇り','cloud-sun'],3:['曇り','cloud'],45:['霧','fog'],48:['霧','fog'],51:['小雨','rain'],53:['雨','rain'],55:['雨','rain'],61:['雨','rain'],63:['雨','rain'],65:['大雨','rain'],71:['雪','snow'],73:['雪','snow'],75:['大雪','snow'],80:['にわか雨','rain'],81:['にわか雨','rain'],82:['激しい雨','rain'],95:['雷雨','thunder'],96:['雷雨','thunder'],99:['雷雨','thunder']};
function weatherSvg(kind){
  const cloud='<path d="M25 62a14 14 0 1 1 3-27 18 18 0 0 1 34 4 12 12 0 0 1-2 23z" fill="#e8f2fa" stroke="#5b7a99" stroke-width="3"/>';
  const sun='<circle cx="50" cy="50" r="17" fill="#ffd93b" stroke="#e8a020" stroke-width="3"/>'+[0,45,90,135,180,225,270,315].map(a=>{const r=a*Math.PI/180;return `<line x1="${50+24*Math.cos(r)}" y1="${50+24*Math.sin(r)}" x2="${50+33*Math.cos(r)}" y2="${50+33*Math.sin(r)}" stroke="#e8a020" stroke-width="5" stroke-linecap="round"/>`}).join('');
  const inner={
    'sun':sun,
    'cloud-sun':'<circle cx="34" cy="34" r="13" fill="#ffd93b" stroke="#e8a020" stroke-width="3"/>'+cloud,
    'cloud':cloud,
    'rain':cloud+'<path d="M35 74l-4 10M52 74l-4 10M69 74l-4 10" stroke="#2ea6ff" stroke-width="5" stroke-linecap="round"/>',
    'snow':cloud+'<path d="M35 78h.1M52 84h.1M69 78h.1" stroke="#7fd0ff" stroke-width="8" stroke-linecap="round"/>',
    'thunder':cloud+'<path d="M52 66l-10 16h9l-6 14 18-20h-10l7-10z" fill="#ffd93b" stroke="#e8a020" stroke-width="2"/>',
    'fog':cloud+'<path d="M28 76h44M34 86h32" stroke="#9db9d4" stroke-width="5" stroke-linecap="round"/>'
  }[kind]||cloud;
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${inner}</svg>`;
}
async function loadWeather(){
  try{
    const u=`https://api.open-meteo.com/v1/forecast?latitude=${settings.lat}&longitude=${settings.lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&hourly=temperature_2m,weather_code,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FTokyo&forecast_days=7`;
    const j=await(await fetch(u)).json();
    const c=j.current,d=j.daily,h=j.hourly;
    const [label,icon]=WMO[c.weather_code]||['', 'cloud'];
    const nowIdx=Math.max(0,h.time.findIndex(t=>new Date(t)>=new Date(c.time)));
    const hourly=h.time.slice(nowIdx,nowIdx+24).map((t,i)=>{
      const k=nowIdx+i;const [lb,ic]=WMO[h.weather_code[k]]||['','cloud'];
      return {time:t,temp:Math.round(h.temperature_2m[k]),label:lb,icon:ic,precip:h.precipitation_probability?h.precipitation_probability[k]:null};
    });
    const days=d.time.map((date,i)=>{
      const [lb,ic]=WMO[d.weather_code[i]]||['','cloud'];
      return {date,label:lb,icon:ic,hi:Math.round(d.temperature_2m_max[i]),lo:Math.round(d.temperature_2m_min[i]),precip:d.precipitation_probability_max?d.precipitation_probability_max[i]:null};
    });
    weatherData={label,icon,temp:Math.round(c.temperature_2m),
      apparent:Math.round(c.apparent_temperature),humidity:Math.round(c.relative_humidity_2m),
      hi:days[0].hi,lo:days[0].lo,precip:days[0].precip,
      wind:(c.wind_speed_10m/3.6).toFixed(1),hourly,days,fetchedAt:new Date().toISOString()};
    weatherText=`${settings.city} ${label} ${weatherData.temp}℃（${weatherData.lo}〜${weatherData.hi}℃）降水確率${weatherData.precip??'-'}% 風${weatherData.wind}m/s`;
    $('#weatherCity').textContent=settings.city;
    $('#weatherMain').textContent=`${label} ${weatherData.temp}℃`;
    $('#weatherIcon').innerHTML=weatherSvg(icon);
    return true;
  }catch{
    weatherText='天気を取得できませんでした';
    $('#weatherMain').textContent='取得できません';
    $('#weatherIcon').innerHTML=weatherSvg('cloud');
    return false;
  }
}
$('#weatherIcon').innerHTML=weatherSvg('cloud');
loadWeather();setInterval(loadWeather,30*60*1000);

/* ---------- 歩数 ---------- */
function todaySteps(){return store.get('steps',{})[localDateKey(new Date())]||0}
function refreshSteps(){
  const s=todaySteps();
  $('#stepsBadge').textContent=s?s.toLocaleString()+' 歩':'— 歩';
}
refreshSteps();

/* ---------- チャット ---------- */
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function renderChat(){
  const el=$('#chatLog');
  if(!log.length){el.innerHTML='<p class="empty">ここからμ\'sに話しかけられるよ。<br>調べものやお願いもどうぞ♪</p>';return}
  el.innerHTML=log.slice(-60).map(m=>`<div class="msg ${m.role}"><p>${esc(m.text)}</p></div>`).join('');
  el.scrollTop=el.scrollHeight;
}
renderChat();
let chatOpen=false;
function setChatOpen(open){
  chatOpen=open;
  $('#chatPanel').hidden=!open;
  $('#bubbleRow').style.display=open?'none':'flex';
  $('#chatToggle').classList.toggle('open',open);
  if(open)renderChat();
}
$('#chatToggle').innerHTML=iconImg('whatsapp');
$('#chatToggle').addEventListener('click',()=>setChatOpen(!chatOpen));
$('#chatClear').addEventListener('click',()=>{log=[];store.set('chatlog',log);renderChat()});

function addLog(role,text,provider){
  log.push({role,text,provider:provider||'',at:new Date().toISOString()});
  log=log.slice(-500);store.set('chatlog',log);renderChat();
}
function offlineReply(text){
  if(/天気|気温/.test(text))return weatherText+'だよ。';
  if(/歩数|歩いた/.test(text))return `今日は${todaySteps().toLocaleString()}歩だよ。目標は${settings.stepsGoal.toLocaleString()}歩。`;
  if(/何時|時刻/.test(text))return '今は'+new Date().toLocaleTimeString('ja-JP',{hour:'2-digit',minute:'2-digit'})+'だよ。';
  if(/こんにちは|おはよう|こんばんは/.test(text))return 'こんにちは。今日もよろしくね。';
  if(/ありがとう/.test(text))return 'どういたしまして。';
  return '今はAIに接続できていないよ。設定でローカルQwenのURLを入れると、会話・要約・下書きができるようになるよ。';
}
const AI_NAMES={desktop:'Qwen思考',mac:'Qwen軽作業',chatgpt:'ChatGPT',grok:'Grok',claude:'Claude',gemini:'Gemini',offline:'オフライン'};
function aiConfigured(p){
  return {desktop:!!settings.desktopUrl,mac:!!settings.macUrl,chatgpt:!!settings.openaiKey,
    grok:!!settings.xaiKey,claude:!!settings.claudeKey,gemini:!!settings.geminiKey,offline:true}[p];
}
function route(text){
  if(settings.provider!=='auto')return settings.provider;
  const want=(p,fb)=>aiConfigured(p)?p:fb;
  if(/言い換え|短く|整えて|誤字/.test(text))return want('mac','desktop');
  if(/リサーチ|アイデア|調べ|最新|ニュース|話題|流行/.test(text))return want('grok',want('chatgpt','desktop'));
  if(/画像|絵|デザイン|クリエイティブ|ロゴ|イラスト/.test(text))return want('gemini',want('chatgpt','desktop'));
  if(/組み立て|構成|設計|計画を立て|文章を考え/.test(text))return want('claude',want('desktop','chatgpt'));
  if(/考え|要約|下書き|相談|案を/.test(text))return want('desktop',want('claude','chatgpt'));
  if(aiConfigured('chatgpt'))return 'chatgpt';
  if(aiConfigured('desktop'))return 'desktop';
  if(aiConfigured('mac'))return 'mac';
  for(const p of ['grok','claude','gemini'])if(aiConfigured(p))return p;
  return 'offline';
}
function aiHistory(){return log.slice(-12).map(m=>({role:m.role==='user'?'user':'assistant',content:m.text}))}
const SYS="あなたはμ's。短く率直な日本語で答えてください。";
async function fetchJson(url,opts,label){
  const ctrl=new AbortController();const to=setTimeout(()=>ctrl.abort(),90000);
  try{
    const r=await fetch(url,{...opts,redirect:'error',signal:ctrl.signal});
    const t=await r.text();
    let j=null;try{j=JSON.parse(t)}catch{}
    if(!r.ok)throw new Error(label+' HTTP '+r.status+(j&&j.error&&j.error.message?' '+String(j.error.message).slice(0,120):''));
    return j;
  }catch(e){
    if(label==='Qwen'&&e&&e.name!=='AbortError'&&!/HTTP/.test(e.message||''))
      throw new Error('接続できませんでした（'+(e.message||e)+'）。Mac/PCのBionicで「ローカルモデルAPI」画面のCORSをオンにしてサーバーを再起動し、iPhoneのTailscale接続も確認してください。');
    throw e;
  }finally{clearTimeout(to)}
}
async function callOpenAICompat(base,key,model,text,label){
  const j=await fetchJson(base.replace(/\/$/,'')+'/chat/completions',{method:'POST',
    headers:{'Content-Type':'application/json','Authorization':'Bearer '+key},
    body:JSON.stringify({model,messages:[{role:'system',content:SYS},...aiHistory(),{role:'user',content:text}]})},label);
  return (j.choices?.[0]?.message?.content||'').trim();
}
async function callClaude(text){
  const j=await fetchJson('https://api.anthropic.com/v1/messages',{method:'POST',
    headers:{'Content-Type':'application/json','x-api-key':settings.claudeKey,
      'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},
    body:JSON.stringify({model:settings.claudeModel,max_tokens:1024,system:SYS,messages:[...aiHistory(),{role:'user',content:text}]})},'Claude');
  return (j.content||[]).filter(c=>c.type==='text').map(c=>c.text).join('').trim();
}
async function callGemini(text){
  const contents=aiHistory().map(m=>({role:m.role==='user'?'user':'model',parts:[{text:m.content}]}));
  contents.push({role:'user',parts:[{text}]});
  const j=await fetchJson('https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(settings.geminiModel)+':generateContent',
    {method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':settings.geminiKey},
     body:JSON.stringify({systemInstruction:{parts:[{text:SYS}]},contents})},'Gemini');
  return (j.candidates?.[0]?.content?.parts||[]).map(x=>x.text||'').join('').trim();
}
async function callQwen(base,model,think,text){
  base=base.replace(/\/$/,'');
  try{
    const j=await fetchJson(base+'/api/v1/chat',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({model,input:text,reasoning:think?'on':'off',store:false,context_length:8192})},'Qwen');
    const out=(j.output||[]).filter(o=>o.type==='message').map(o=>o.content).join('')||j.output_text||'';
    if(out)return out.replace(/<think>[\s\S]*?<\/think>/g,'').trim();
  }catch(e){/* OpenAI互換へフォールバック */}
  const j=await fetchJson(base+'/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({model,messages:[{role:'system',content:SYS},...aiHistory(),{role:'user',content:text}]})},'Qwen');
  return (j.choices?.[0]?.message?.content||'').replace(/<think>[\s\S]*?<\/think>/g,'').trim();
}
async function callProvider(p,text){
  if(!aiConfigured(p))throw new Error(AI_NAMES[p]+'未設定');
  if(p==='desktop')return callQwen(settings.desktopUrl,settings.desktopModel,true,text);
  if(p==='mac')return callQwen(settings.macUrl,settings.macModel,false,text);
  if(p==='chatgpt')return callOpenAICompat('https://api.openai.com/v1',settings.openaiKey,settings.openaiModel,text,'ChatGPT');
  if(p==='grok')return callOpenAICompat('https://api.x.ai/v1',settings.xaiKey,settings.xaiModel,text,'Grok');
  if(p==='claude')return callClaude(text);
  if(p==='gemini')return callGemini(text);
  return offlineReply(text);
}
let busy=false;
async function send(text){
  text=(text||$('#input').value).trim();
  if(!text||busy)return;
  const call=callMode?recognition:null;
  if(settings.tts&&settings.voiceEngine==='chibi')ensureVoiceCtx();
  const prompt=settings.tts&&!call&&!speaking&&!autoVoiceReady()?speak('考え中だよ。',true):null;
  busy=true;$('#input').value='';$('#send').disabled=true;
  addLog('user',text);
  const auto=settings.provider==='auto';
  const first=route(text);
  setPose(true);
  bubble(AI_NAMES[first]+'に振りました。考え中…');
  updateVoiceUI();
  const order=[first];
  if(auto)order.push(...['desktop','mac','chatgpt','grok','claude','gemini'].filter(p=>p!==first&&aiConfigured(p)));
  let reply='',used=first,lastErr=null;
  for(const p of order){
    try{reply=await callProvider(p,text);if(reply){used=p;break}lastErr=new Error(AI_NAMES[p]+'の返事が空でした')}
    catch(e){lastErr=e}
  }
  if(!reply&&!auto){
    reply=AI_NAMES[first]+'から応答を取得できませんでした。他のAIには送信していません。設定と接続を確認してください。';
  }else if(!reply){used='offline';reply=offlineReply(text)+(lastErr?'\n（接続できませんでした: '+lastErr.message+'）':'')}
  else if(used!==first)reply+='\n（'+AI_NAMES[first]+'に接続できなかったので'+AI_NAMES[used]+'が答えたよ）';
  addLog('assistant',reply,AI_NAMES[used]);
  setPose(false);
  bubble(reply);
  if(prompt)await prompt;
  busy=false;$('#send').disabled=false;
  updateVoiceUI();
  if(call===(callMode?recognition:null))await speak(reply);
}
$('#chatbar').addEventListener('submit',e=>{e.preventDefault();send()});
$('#input').addEventListener('focus',()=>{setChatOpen(true);setPose(false)});

/* ---------- 音声通話（連続会話） ---------- */
let recognition=null,callMode=false,listening=false;
function updateVoiceUI(){
  const phase=!callMode?'off':busy?'thinking':speaking?'speaking':listening?'listening':'waiting';
  const label={off:'通話',listening:'聞き取り中',thinking:'考え中',speaking:'話してるよ',waiting:'会話中'}[phase];
  const caption={off:'',listening:'聞いてるよ。話し終わると自動で送るね',thinking:'考え中だよ、ちょっと待ってね',speaking:'話してるよ。「止める」を押すと聞き取りに戻るよ',waiting:'会話中だよ'}[phase];
  $('#callLabel').textContent=label;
  $('#call').className=phase==='off'?'':phase;
  $('#voiceBar').hidden=!callMode;
  $('#voiceCaption').textContent=caption;
  $('#voiceDot').className=phase;
  $('#voiceStop').hidden=phase!=='speaking';
  $('#input').placeholder=phase==='listening'?'聞いてるよ…話してね':phase==='speaking'?'話してるよ…':"μ'sに話しかける…";
}
function listen(){
  if(!callMode||listening)return;
  if(busy||speaking){setTimeout(listen,400);return}
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){notice('このブラウザは音声入力に対応していないよ。iPhoneではSafariで開いてね。');endCall();return}
  const current=recognition=new SR();
  recognition.lang='ja-JP';recognition.interimResults=true;recognition.continuous=false;
  let finalText='',timer=null;
  listening=true;updateVoiceUI();bubble('聞き取り中…');
  recognition.onresult=e=>{
    if(current!==recognition)return;
    let interim='';
    for(const r of e.results){if(r.isFinal)finalText+=r[0].transcript;else interim+=r[0].transcript}
    $('#input').value=finalText+interim;
    bubble(finalText+interim||'聞き取り中…');
    clearTimeout(timer);
    timer=setTimeout(()=>{try{current.stop()}catch{}},1800);
  };
  recognition.onerror=()=>{if(current===recognition)updateVoiceUI()};
  recognition.onend=async()=>{
    clearTimeout(timer);
    if(current!==recognition)return;
    listening=false;updateVoiceUI();
    if(finalText.trim())await send(finalText);
    if(callMode&&current===recognition)setTimeout(listen,400);
  };
  try{recognition.start()}catch{listening=false;updateVoiceUI()}
}
function endCall(){
  callMode=false;listening=false;
  const current=recognition;recognition=null;
  try{current?.stop()}catch{}
  stopSpeaking();updateVoiceUI();
}
$('#call').addEventListener('click',()=>{
  if(callMode){endCall();bubble('通話を終わったよ。');return}
  if(speaking)stopSpeaking();
  callMode=true;
  if(!settings.tts){settings.tts=true;saveSettings();refreshVoiceToggle()}
  if(settings.voiceEngine==='chibi'&&!chibiReady&&!chibiFailed)void preloadChibiVoice();
  updateVoiceUI();bubble('通話中。話しかけてね。');listen();
});
$('#voiceEnd').addEventListener('click',()=>{endCall();bubble('通話を終わったよ。')});
$('#voiceStop').addEventListener('click',()=>{stopSpeaking();if(callMode&&!listening)setTimeout(listen,300)});

/* ---------- BGM（静かなピアノ風） ---------- */
let audioCtx=null,bgmGain=null,bgmTimer=null,bgmStarted=false;
function startBgm(){
  if(bgmStarted)return;
  try{
    audioCtx=new (window.AudioContext||window.webkitAudioContext)();
    bgmGain=audioCtx.createGain();
    bgmGain.gain.value=settings.bgmMuted?0:settings.bgmVolume*0.25;
    bgmGain.connect(audioCtx.destination);
    const notes=[523.25,587.33,659.25,783.99,880,783.99,659.25,587.33];
    let i=0;
    const play=()=>{
      if(!audioCtx)return;
      const o=audioCtx.createOscillator(),g=audioCtx.createGain();
      o.type='sine';o.frequency.value=notes[i++%notes.length];
      g.gain.setValueAtTime(0.5,audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001,audioCtx.currentTime+2.4);
      o.connect(g);g.connect(bgmGain);o.start();o.stop(audioCtx.currentTime+2.5);
    };
    play();bgmTimer=setInterval(play,2600);
    bgmStarted=true;
    $('#bgmNote').textContent='静かなピアノが流れています。';
  }catch{}
}
document.addEventListener('pointerdown',startBgm,{once:true});
function refreshBgm(){
  $('#bgmVol').value=Math.round(settings.bgmVolume*100);
  $('#bgmPct').textContent=settings.bgmMuted?'消音':Math.round(settings.bgmVolume*100)+'%';
  $('#bgmMute').innerHTML=iconImg('music');
  $('#bgmMute').classList.toggle('muted',settings.bgmMuted||settings.bgmVolume===0);
  if(bgmGain)bgmGain.gain.value=settings.bgmMuted?0:settings.bgmVolume*0.25;
}
refreshBgm();
$('#bgmClose').addEventListener('click',()=>{$('#bgmPanel').hidden=true});
$('#bgmMute').addEventListener('click',()=>{settings.bgmMuted=!settings.bgmMuted;saveSettings();refreshBgm()});
$('#bgmVol').addEventListener('input',e=>{settings.bgmVolume=+e.target.value/100;settings.bgmMuted=false;saveSettings();refreshBgm()});

/* ---------- メニュー（左右サイド＋下部ドック） ---------- */
function sideBtn(label,icon,action,href){
  const inner=`<span class="ic">${iconImg(icon)}</span><span class="lb">${label}</span>`;
  return href
    ?`<a class="sideBtn" href="${href}" target="_blank" rel="noopener" aria-label="${label}を開く">${inner}</a>`
    :`<button class="sideBtn" data-act="${action}" aria-label="${label}">${inner}</button>`;
}
$('#leftNav').innerHTML=
  sideBtn('カレンダー','calendar','calendar')+
  sideBtn('X','twitter','sns')+
  sideBtn('Instagram','camera',null,'https://www.instagram.com/')+
  sideBtn('BGM','music','bgm');
$('#rightNav').innerHTML=
  sideBtn('Threads','whatsapp',null,'https://www.threads.net/')+
  sideBtn('メール','mail','mail')+
  sideBtn('音楽','spotify','music')+
  sideBtn('お知らせ','clock','notice');
updateMailBadge();
const dockItems=[
  ['home','maps','ホーム'],['weather','weather','天気'],['health','photos','健康'],
  ['stocks','calculator','株価'],['log','notes','ログ'],['settings','settings','設定']
];
$('#dock').innerHTML=dockItems.map(d=>
  `<button class="dockBtn${d[0]==='home'?' active':''}" data-act="${d[0]}" aria-label="${d[2]}"><span class="ic">${iconImg(d[1])}</span><span class="lb">${d[2]}</span></button>`
).join('');

/* 保有・候補はこの端末のlocalStorageだけに保存（公開コードに入れない） */
function loadStocks(){
  let d=store.get('stocks',null);
  if(!d){
    let legacy=[];
    try{legacy=JSON.parse(localStorage.getItem('holdings')||'[]')}catch{}
    const holdings=(Array.isArray(legacy)?legacy:[]).map(h=>Array.isArray(h)
      ?{name:h[0]||'',code:String(h[1]||''),shares:+h[2]||null,cost:+h[3]||null}
      :{name:h.name||'',code:String(h.code||''),shares:+h.shares||null,cost:+h.cost||null}
    ).filter(h=>h.code);
    d={holdings,candidates:[]};
    store.set('stocks',d);
  }
  d.holdings=d.holdings||[];d.candidates=d.candidates||[];
  return d;
}
let stockData=loadStocks();
function saveStocks(){store.set('stocks',stockData)}
function openSheet(title,html){$('#sheetTitle').textContent=title;$('#sheetBody').innerHTML=html;$('#sheet').hidden=false}
function closeSheet(){$('#sheet').hidden=true}
$('#sheetClose').addEventListener('click',closeSheet);
$('#sheetBg').addEventListener('click',closeSheet);

async function stockPrices(){
  const codes=[...new Set([...stockData.holdings,...stockData.candidates].map(x=>String(x.code).trim().toUpperCase()).filter(Boolean))];
  const cache=store.get('stockPrices',{});
  const out={};let failed=false;
  if(codes.length){
    /* TradingViewスキャナーAPIはCORS対応（Originを返す）。Content-Typeをtext/plainにすると
       プリフライトなしの単純リクエストになり、ブラウザから直接取得できる。約20分遅延。 */
    const body=JSON.stringify({
      symbols:{tickers:codes.map(c=>`TSE:${c}`)},
      columns:['close','change_abs']
    });
    let rows=null;
    for(let attempt=0;attempt<2&&!rows;attempt++){
      try{
        const ctl=new AbortController();
        const timer=setTimeout(()=>ctl.abort(),12000);
        const r=await fetch('https://scanner.tradingview.com/japan/scan',{
          method:'POST',
          headers:{'Content-Type':'text/plain;charset=UTF-8'},
          body,signal:ctl.signal
        });
        clearTimeout(timer);
        if(!r.ok)throw new Error('http '+r.status);
        const j=await r.json();
        if(!j||!Array.isArray(j.data))throw new Error('bad response');
        rows=j.data;
      }catch{rows=null}
    }
    const byCode={};
    (rows||[]).forEach(row=>{
      const code=String(row.s||'').split(':').pop();
      const close=row.d?parseFloat(row.d[0]):NaN;
      const changeAbs=row.d?parseFloat(row.d[1]):NaN;
      if(code&&isFinite(close))byCode[code]={price:close,prev:isFinite(changeAbs)?close-changeAbs:null};
    });
    codes.forEach(code=>{
      if(byCode[code]){
        out[code]=byCode[code];
        cache[code]={...byCode[code],at:new Date().toISOString()};
      }else{
        failed=true;
        if(cache[code])out[code]={price:cache[code].price,prev:cache[code].prev,stale:true};
      }
    });
  }
  store.set('stockPrices',cache);
  return {prices:out,failed,at:new Date()};
}
const yen=n=>`${Math.round(n).toLocaleString()}円`;
const signedYen=n=>`${n>0?'+':n<0?'-':'±'}${Math.abs(Math.round(n)).toLocaleString()}円`;
const signedPct=n=>`${n>0?'+':n<0?'-':'±'}${Math.abs(n).toFixed(1)}%`;
const profitColor=n=>n==null||n===0?'#5b7a99':n>0?'#e0245e':'#1d7fd1';
/* ---------- 天気シート（元画面と同様：現在/時間別/週間/都市切替） ---------- */
const CITY_PRESETS=[['東京',35.6762,139.6503],['横浜',35.4437,139.638],['大阪',34.6937,135.5023],['名古屋',35.1815,136.9066],['札幌',43.0618,141.3545],['福岡',33.5904,130.4017]];
function fmtClock(iso){const d=new Date(iso);return `${d.getMonth()+1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2,'0')}`}
function renderWeatherSheet(msg){
  const w=weatherData;
  const locRow=`<div class="locRow">
    <button class="pillBtn blue" id="wHere">📍 現在地</button>
    ${CITY_PRESETS.map(c=>`<button class="pillBtn${settings.city===c[0]?' on':''}" data-city="${c[0]}" data-lat="${c[1]}" data-lon="${c[2]}">${c[0]}</button>`).join('')}
  </div>
  <form id="wSearch" class="inlineForm">
    <input id="wQuery" placeholder="都市名で検索（例：Osaka / 京都）" aria-label="都市名">
    <button class="pillBtn pink" type="submit">検索</button>
  </form>
  <div id="wResults"></div>
  ${msg?`<p class="note" role="status">${esc(msg)}</p>`:''}`;
  if(!w){
    openSheet('天気',locRow+`<div class="centerBox"><p><b>天気を取得できなかったよ。</b></p>
      <button class="act" id="wRefresh">もう一度取得する</button></div>`);
  }else{
    const hourly=w.hourly.map((h,i)=>{
      const d=new Date(h.time);
      return `<div class="hourCell"><div class="hcTime">${i===0?'今':d.getHours()+'時'}</div>
        <div class="hcIcon">${weatherSvg(h.icon)}</div>
        <div class="hcTemp">${h.temp}℃</div>
        <div class="hcPrecip">${h.precip!=null?'💧'+Math.round(h.precip)+'%':'—'}</div></div>`;
    }).join('');
    const days=w.days.map((d,i)=>{
      const date=new Date(d.date+'T00:00:00');
      return `<li class="dayCell"><div class="dcDate">${i===0?'今日':`${date.getMonth()+1}/${date.getDate()}（${'日月火水木金土'[date.getDay()]}）`}</div>
        <div class="dcIcon">${weatherSvg(d.icon)}</div>
        <div class="dcLabel">${d.label}</div>
        <div class="dcHi">最高 ${d.hi}℃</div><div class="dcLo">最低 ${d.lo}℃</div>
        ${d.precip!=null?`<div class="dcPrecip">降水確率 ${Math.round(d.precip)}%</div>`:''}</li>`;
    }).join('');
    openSheet('天気',locRow+`
    <div class="wCard">
      <span class="wCardIcon">${weatherSvg(w.icon)}</span>
      <div class="wCardBody">
        <div class="wCardCity">📍 ${esc(settings.city)}の現在の天気</div>
        <div class="wCardMain">${w.label} ${w.temp}℃</div>
        <div class="wCardSub">体感 ${w.apparent}℃　湿度 ${w.humidity}%　風速 ${w.wind} m/s</div>
        <div class="wCardSub">最高 ${w.hi}℃ / 最低 ${w.lo}℃　降水確率 ${w.precip??'-'}%</div>
      </div>
    </div>
    <p class="sheetSubTitle">時間ごとの予報</p>
    <div class="hourly">${hourly}</div>
    <p class="sheetSubTitle">週間予報</p>
    <ul class="dayGrid">${days}</ul>
    <div class="sheetFoot">
      <p class="note">${fmtClock(w.fetchedAt)} 時点・Open-Meteo</p>
      <button class="pillBtn gray" id="wRefresh" aria-label="天気を更新する">↻ 更新</button>
    </div>`);
  }
  const setPlace=async(name,lat,lon)=>{
    settings.city=name;settings.lat=+lat;settings.lon=+lon;saveSettings();
    openSheet('天気','<p class="centerBox">天気を取得中…</p>');
    const ok=await loadWeather();
    renderWeatherSheet(ok?`天気の都市を${name}に変えたよ。`:'取得できなかったよ。もう一度試してね。');
  };
  $('#wRefresh').onclick=async e=>{
    e.target.disabled=true;e.target.textContent='更新中…';
    await loadWeather();renderWeatherSheet();
  };
  $('#wHere').onclick=()=>{
    if(!navigator.geolocation){renderWeatherSheet('このブラウザは現在地取得に対応していないよ。');return}
    $('#wHere').textContent='取得中…';
    navigator.geolocation.getCurrentPosition(
      pos=>setPlace('現在地',pos.coords.latitude,pos.coords.longitude),
      ()=>renderWeatherSheet('現在地を取得できなかったよ。位置情報の許可を確認してね。'),
      {timeout:10000});
  };
  document.querySelectorAll('[data-city]').forEach(b=>{
    b.onclick=()=>setPlace(b.dataset.city,b.dataset.lat,b.dataset.lon);
  });
  $('#wSearch').onsubmit=async e=>{
    e.preventDefault();
    const q=$('#wQuery').value.trim();
    if(!q){$('#wResults').innerHTML='<p class="note">都市名を入力してね（例：Osaka）。</p>';return}
    $('#wResults').innerHTML='<p class="note">検索中…</p>';
    try{
      const j=await(await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=ja&format=json`)).json();
      const rs=j.results||[];
      if(!rs.length){$('#wResults').innerHTML='<p class="note">見つからなかったよ。ローマ字でも試してみてね。</p>';return}
      $('#wResults').innerHTML=rs.map((r,i)=>`<button class="cityResult" data-i="${i}">📍 ${esc(r.name)} <small>${esc([r.admin1,r.country].filter(Boolean).join('・'))}</small></button>`).join('');
      document.querySelectorAll('.cityResult').forEach(b=>{
        b.onclick=()=>{const r=rs[+b.dataset.i];setPlace(r.name,r.latitude,r.longitude)};
      });
    }catch{$('#wResults').innerHTML='<p class="note">検索できなかったよ。通信を確認してね。</p>'}
  };
}

/* ---------- 健康シート（元画面と同様：目標/進捗/7日グラフ/更新） ---------- */
function localDateKey(d){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function renderHealthSheet(msg){
  const all=store.get('steps',{});
  const todayKey=localDateKey(new Date());
  const steps=all[todayKey]!=null?all[todayKey]:null;
  const goal=settings.stepsGoal||8000;
  const ratio=steps!=null?Math.min(steps/goal,1):0;
  const days=[...Array(7)].map((_,i)=>{
    const d=new Date();d.setDate(d.getDate()-(6-i));
    const k=localDateKey(d);
    return {date:d,key:k,steps:all[k]||0,isToday:k===todayKey};
  });
  const maxDay=Math.max(goal,...days.map(d=>d.steps),1);
  const bars=days.map(d=>`<div class="barCol">
      <span class="barVal">${d.steps>=1000?(d.steps/1000).toFixed(1)+'k':d.steps}</span>
      <div class="bar${d.isToday?' today':''}" style="height:${Math.max(6,Math.round(d.steps/maxDay*84))}px" title="${d.key}: ${d.steps.toLocaleString()}歩"></div>
      <span class="barDate${d.isToday?' today':''}">${d.isToday?'今日':`${d.date.getMonth()+1}/${d.date.getDate()}`}</span>
    </div>`).join('');
  const updated=store.get('stepsUpdatedAt',null);
  openSheet('健康',`
  <div class="hCard">
    <div class="hCardTitle">👣 今日の歩数</div>
    <div class="hCardRow"><span class="hSteps">${steps!=null?steps.toLocaleString():'—'}</span><span class="hUnit">歩</span>
      <span class="hGoalChip">目標 ${goal.toLocaleString()} 歩</span></div>
    <div class="goalBar" role="progressbar" aria-label="目標歩数への進捗" aria-valuenow="${steps??0}" aria-valuemin="0" aria-valuemax="${goal}">
      <div class="goalFill" style="width:${Math.round(ratio*100)}%"></div></div>
    <p class="hMsg">${steps==null?'まだ歩数データが届いていないよ。':steps>=goal?'目標達成！すごいね♪':`目標まであと ${(goal-steps).toLocaleString()} 歩`}</p>
  </div>
  <p class="sheetSubTitle">直近の歩数</p>
  <div class="barChart" aria-label="直近7日分の歩数グラフ">${bars}</div>
  ${msg?`<p class="note" role="status">${esc(msg)}</p>`:''}
  <div class="sheetFoot">
    <p class="note">${updated?fmtClock(updated)+' 更新':'未更新'}・Web版は手入力</p>
    <button class="pillBtn pink" id="hRefresh" aria-label="歩数を更新する">↻ 歩数を更新する</button>
  </div>
  <form id="hManual" class="inlineForm">
    <label>歩数を記録<input id="hDate" type="date" value="${todayKey}" max="${todayKey}"></label>
    <input id="hStepsIn" type="number" inputmode="numeric" min="0" placeholder="歩数" value="${steps??''}" aria-label="歩数">
    <button class="pillBtn blue" type="submit">記録</button>
  </form>
  <p class="note">Web版はHealthKitに直接アクセスできないため、iPhoneのヘルスケアで確認した歩数をここに入力してね。</p>
  <form id="hGoal" class="inlineForm">
    <label>目標歩数<input id="hGoalIn" type="number" inputmode="numeric" placeholder="${goal}" aria-label="目標歩数"></label>
    <button class="pillBtn blue" type="submit">設定</button>
  </form>`);
  $('#hRefresh').onclick=()=>{refreshSteps();renderHealthSheet('歩数を更新したよ。')};
  $('#hManual').onsubmit=e=>{
    e.preventDefault();
    const k=$('#hDate').value,v=Number($('#hStepsIn').value);
    if(!k||!Number.isInteger(v)||v<0||v>200000){renderHealthSheet('歩数は0以上の数で入力してね。');return}
    const a=store.get('steps',{});a[k]=v;store.set('steps',a);
    store.set('stepsUpdatedAt',new Date().toISOString());
    refreshSteps();renderHealthSheet('歩数を記録したよ♪');
  };
  $('#hGoal').onsubmit=e=>{
    e.preventDefault();
    const g=Number($('#hGoalIn').value);
    if(!Number.isInteger(g)||g<1000||g>50000){renderHealthSheet('目標は1,000〜50,000歩の間で入力してね。');return}
    settings.stepsGoal=g;saveSettings();renderHealthSheet('目標歩数を変えたよ♪');
  };
}

/* ---------- 株価シート（元画面と同様：保有/候補/含み損益/編集） ---------- */
let stockEdit=null; // {group,index} | 'add' | null
let stockAddGroup='保有';
async function renderStocksSheet(msg){
  openSheet('株価','<p class="centerBox">株価を取得中…</p>');
  const {prices,failed,at}=await stockPrices();
  const groups=[['保有','holdings'],['候補','candidates']];
  let totalVal=0,totalCost=0,counted=0;
  stockData.holdings.forEach(h=>{
    const p=prices[h.code];
    if(p&&h.shares&&h.cost){totalVal+=p.price*h.shares;totalCost+=h.cost*h.shares;counted++}
  });
  const totalsHtml=counted?`<div class="totalsCard">
    <p class="totalsLabel">保有合計（${counted}銘柄）</p>
    <div class="totalsRow"><span class="totalsVal">${yen(totalVal)}</span>
    <span class="totalsProfit" style="color:${profitColor(totalVal-totalCost)}">含み損益 ${signedYen(totalVal-totalCost)}（${signedPct((totalVal-totalCost)/totalCost*100)}）</span></div>
    <p class="note">取得金額 ${yen(totalCost)}</p></div>`:'';
  const rowHtml=(s,group,i)=>{
    const p=prices[s.code];
    const price=p?p.price:null;
    const change=p&&p.prev!=null?price-p.prev:null;
    const changePct=change!=null&&p.prev?change/p.prev*100:null;
    const color=change>0?'#e0245e':change<0?'#1d7fd1':'#5b7a99';
    const profit=group==='保有'&&price!=null&&s.shares&&s.cost?(price-s.cost)*s.shares:null;
    const profitPct=profit!=null?(price-s.cost)/s.cost*100:null;
    const editing=stockEdit&&stockEdit.group===group&&stockEdit.index===i;
    return `<li class="stockRow${i%2?' alt':''}">
      <div class="stockMain">
        <div class="stockNameWrap">
          <div class="stockName">${esc(s.name||s.code)}${profitPct!=null&&profitPct>10?'<span class="alertBadge">含み益+10%超え</span>':''}</div>
          <div class="stockCode">${esc(s.code)}${p&&p.stale?'・前回の値':''}${!p?'・取得失敗':''}</div>
        </div>
        <div class="stockPriceWrap">
          <div class="stockPrice">${price!=null?price.toLocaleString(undefined,{maximumFractionDigits:1})+'円':'—'}</div>
          <div class="stockChange" style="color:${color}">${change!=null?`${change>0?'▲':change<0?'▼':'±'}${Math.abs(change).toLocaleString(undefined,{maximumFractionDigits:1})}円 (${change>0?'+':change<0?'-':''}${Math.abs(changePct).toFixed(2)}%)`:'前日比 —'}</div>
        </div>
        <button class="pillBtn gray small" data-edit="${group}:${i}">編集</button>
      </div>
      ${group==='保有'?(s.cost&&s.shares?`<div class="stockSub">
          <span>取得 ${s.cost.toLocaleString()}円×${s.shares}株</span>
          ${price!=null?`<span>評価額 ${yen(price*s.shares)}</span>`:''}
          ${profit!=null?`<span class="stockProfit" style="color:${profitColor(profit)}">${signedYen(profit)}（${signedPct(profitPct)}）</span>`:''}
        </div>`:'<p class="stockSub">取得単価・株数は「編集」から入力できます</p>'):''}
      ${editing?stockFormHtml(group,s):''}
    </li>`;
  };
  const groupsHtml=groups.map(([group,key])=>`<div class="stockGroup">
    <p class="stockGroupTitle"><span class="groupBadge ${group==='保有'?'pink':'blue'}">${group}</span>${group}銘柄</p>
    ${stockData[key].length?`<ul class="stockList">${stockData[key].map((s,i)=>rowHtml(s,group,i)).join('')}</ul>`
      :`<p class="note">${group}銘柄はまだありません。下の「銘柄を追加する」から入れてね。保有データはこの端末の中だけに保存されます。</p>`}
  </div>`).join('');
  openSheet('株価',totalsHtml+groupsHtml+`
  ${msg?`<p class="note" role="status">${esc(msg)}</p>`:''}
  <div class="sheetFoot">
    <p class="note">${fmtClock(at)} 取得${failed?'（一部取得失敗のため前回の値）':''}<br>約20分遅延（TradingView）・終値の場合があります<br>含み益が+10%を超えたらバッジで知らせます</p>
    <button class="pillBtn blue" id="stRefresh" aria-label="株価を更新する">↻ 更新</button>
  </div>
  <p class="sheetSubTitle">銘柄を追加する</p>
  <div class="locRow">
    ${['保有','候補'].map(g=>`<button class="pillBtn${stockAddGroup===g?' on':''}" data-addgroup="${g}">${g}に追加</button>`).join('')}
  </div>
  ${stockFormHtml(stockAddGroup,null,true)}`);
  $('#stRefresh').onclick=async e=>{e.target.disabled=true;e.target.textContent='更新中…';await renderStocksSheet()};
  document.querySelectorAll('[data-edit]').forEach(b=>{
    b.onclick=()=>{
      const [g,i]=b.dataset.edit.split(':');
      stockEdit=stockEdit&&stockEdit.group===g&&stockEdit.index===+i?null:{group:g,index:+i};
      renderStocksSheet();
    };
  });
  document.querySelectorAll('[data-addgroup]').forEach(b=>{
    b.onclick=()=>{stockAddGroup=b.dataset.addgroup;renderStocksSheet()};
  });
  bindStockForms();
}
function stockFormHtml(group,s,isAdd){
  const v=s||{name:'',code:'',shares:'',cost:''};
  return `<form class="stockForm" data-group="${group}" data-add="${isAdd?'1':''}">
    <div class="inlineForm">
      <input name="code" placeholder="コード 例：7203" value="${esc(v.code)}" maxlength="4" aria-label="証券コード">
      <input name="name" placeholder="銘柄名" value="${esc(v.name)}" aria-label="銘柄名">
    </div>
    ${group==='保有'?`<div class="inlineForm">
      <label>取得単価<input name="cost" type="number" inputmode="decimal" step="any" placeholder="例：1000" value="${v.cost??''}" aria-label="取得単価（円）">円</label>
      <label><input name="shares" type="number" inputmode="numeric" placeholder="株数" value="${v.shares??''}" aria-label="株数">株</label>
    </div>`:''}
    <p class="note stockFormErr" role="alert"></p>
    <div class="locRow">
      <button class="pillBtn pink" type="submit">${isAdd?'銘柄を追加する':'保存'}</button>
      ${!isAdd?'<button class="pillBtn gray" type="button" data-del="1">削除</button><button class="pillBtn gray" type="button" data-cancel="1">キャンセル</button>':''}
    </div>
  </form>`;
}
function bindStockForms(){
  document.querySelectorAll('.stockForm').forEach(form=>{
    const group=form.dataset.group,isAdd=form.dataset.add==='1';
    const key=group==='保有'?'holdings':'candidates';
    const err=form.querySelector('.stockFormErr');
    const cancel=form.querySelector('[data-cancel]');
    if(cancel)cancel.onclick=()=>{stockEdit=null;renderStocksSheet()};
    const del=form.querySelector('[data-del]');
    if(del)del.onclick=()=>{
      const removed=stockData[key][stockEdit.index];
      stockData[key].splice(stockEdit.index,1);saveStocks();stockEdit=null;
      renderStocksSheet(`${removed.name||removed.code}を削除したよ。`);
    };
    form.onsubmit=e=>{
      e.preventDefault();
      const code=form.elements.namedItem('code').value.trim().toUpperCase();
      const name=form.elements.namedItem('name').value.trim();
      if(!/^[0-9A-Z]{4}$/.test(code)){err.textContent='証券コードは4文字で入力してね（例：7203）。';return}
      const dup=[...stockData.holdings,...stockData.candidates]
        .some((x,idx)=>x.code===code&&!(stockEdit&&!isAdd&&stockData[key][stockEdit.index]===x));
      if(dup){err.textContent='その銘柄はもう入っているよ。';return}
      const item={name:name||code,code};
      if(group==='保有'){
        const costEl=form.elements.namedItem('cost'),sharesEl=form.elements.namedItem('shares');
        const cost=Number(costEl.value),shares=Number(sharesEl.value);
        if(costEl.value||sharesEl.value){
          if(!(cost>0)||!Number.isInteger(shares)||shares<=0){
            err.textContent='取得単価（円）と株数を両方、正の数で入力してね。';return;
          }
          item.cost=cost;item.shares=shares;
        }else{item.cost=null;item.shares=null}
      }
      if(isAdd)stockData[key].push(item);
      else{stockData[key][stockEdit.index]=item;stockEdit=null}
      saveStocks();
      renderStocksSheet(isAdd?`${group}銘柄を追加したよ♪`:`${item.name}を保存したよ♪`);
    };
  });
}

/* ---------- カレンダー（元画面準拠：月表示・予定CRUD・iCal連携） ---------- */
let calCursor=(()=>{const d=new Date();return{y:d.getFullYear(),m:d.getMonth()}})();
let calSelected=localDateKey(new Date());
let calEditId=null,calMsg='',calFetching=false;
function calLocalEvents(){const a=store.get('calendarEvents',[]);return Array.isArray(a)?a:[]}
function saveCalLocal(a){store.set('calendarEvents',a)}
function calIcalEvents(){const a=store.get('icalEvents',[]);return Array.isArray(a)?a:[]}
function dateKeyAdd(key,n){const d=new Date(key+'T12:00:00');d.setDate(d.getDate()+n);return localDateKey(d)}
function calExpand(ev,fromKey,toKey){
  /* 繰り返し・複数日を、表示範囲内の日付ごとの予定に展開する */
  const out=[];
  const startKey=ev.date;
  const durDays=Math.max(0,Math.round((new Date((ev.endDate||ev.date)+'T12:00:00')-new Date(ev.date+'T12:00:00'))/86400000));
  const pushOcc=occKey=>{
    for(let i=0;i<=Math.min(durDays,62);i++){
      const k=dateKeyAdd(occKey,i);
      if(k<fromKey||k>toKey)continue;
      out.push({...ev,date:k,occDate:occKey,multi:durDays>0,dayIndex:i});
    }
  };
  if(!ev.rrule){pushOcc(startKey);return out}
  const rr={};String(ev.rrule).split(';').forEach(p=>{const i=p.indexOf('=');if(i>0)rr[p.slice(0,i)]=p.slice(i+1)});
  const freq=rr.FREQ,interval=Math.max(1,parseInt(rr.INTERVAL||'1',10)||1);
  const count=rr.COUNT?parseInt(rr.COUNT,10):Infinity;
  const until=rr.UNTIL?rr.UNTIL.replace(/[^0-9]/g,'').slice(0,8):null;
  const untilKey=until?`${until.slice(0,4)}-${until.slice(4,6)}-${until.slice(6,8)}`:null;
  const ex=new Set(ev.exdates||[]);
  let made=0;
  const tryOcc=k=>{
    if(made>=count)return false;
    if(untilKey&&k>untilKey)return false;
    made++;
    if(!ex.has(k))pushOcc(k);
    return true;
  };
  if(freq==='WEEKLY'&&rr.BYDAY){
    const days=rr.BYDAY.split(',').map(d=>['SU','MO','TU','WE','TH','FR','SA'].indexOf(d.trim())).filter(d=>d>=0);
    const base=new Date(startKey+'T12:00:00');
    const weekStart=dateKeyAdd(startKey,-base.getDay());
    for(let w=0;w<520;w+=interval){
      let any=false;
      for(const dow of days.sort((a,b)=>a-b)){
        const k=dateKeyAdd(weekStart,w*7+dow);
        if(k<startKey)continue;
        if(k>toKey&&made>=count)break;
        if(!tryOcc(k))return out;
        any=true;
        if(k>toKey&&w>0&&dateKeyAdd(weekStart,w*7)>toKey)return out;
      }
      if(dateKeyAdd(weekStart,w*7)>toKey&&w>0)return out;
      if(!any&&dateKeyAdd(weekStart,w*7)>toKey)return out;
    }
    return out;
  }
  let k=startKey;
  for(let i=0;i<2000;i++){
    if(k>toKey&&i>0&&freq!=='YEARLY')break;
    if(!tryOcc(k))break;
    const d=new Date(k+'T12:00:00');
    if(freq==='DAILY')d.setDate(d.getDate()+interval);
    else if(freq==='WEEKLY')d.setDate(d.getDate()+7*interval);
    else if(freq==='MONTHLY')d.setMonth(d.getMonth()+interval);
    else if(freq==='YEARLY')d.setFullYear(d.getFullYear()+interval);
    else break;
    k=localDateKey(d);
    if(k>toKey&&made>=count)break;
    if(k>dateKeyAdd(toKey,366))break;
  }
  return out;
}
function calEventsInRange(fromKey,toKey){
  const all=[...calLocalEvents(),...calIcalEvents()];
  const out=[];
  for(const ev of all)out.push(...calExpand(ev,fromKey,toKey));
  return out.sort((a,b)=>(a.date<b.date?-1:a.date>b.date?1:0)||((a.time||'')<(b.time||'')?-1:(a.time||'')>(b.time||'')?1:0));
}
function parseIcal(text){
  const lines=String(text).replace(/\r\n[ \t]/g,'').replace(/\n[ \t]/g,'').split(/\r?\n/);
  const events=[];let cur=null;
  const unesc=s=>String(s||'').replace(/\\n/gi,'\n').replace(/\\,/g,',').replace(/\\;/g,';').replace(/\\\\/g,'\\');
  const parseDt=(val,params)=>{
    const v=String(val).trim();
    const m=v.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?/);
    if(!m)return null;
    if(!m[4])return{date:`${m[1]}-${m[2]}-${m[3]}`,time:'',allDay:true};
    if(m[7]){
      const d=new Date(Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5],+(m[6]||0)));
      return{date:localDateKey(d),time:`${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`,allDay:false};
    }
    /* TZID付き・フローティングは端末のローカル時刻として扱う（日本国内の予定を想定） */
    return{date:`${m[1]}-${m[2]}-${m[3]}`,time:`${m[4]}:${m[5]}`,allDay:false};
  };
  for(const line of lines){
    if(line==='BEGIN:VEVENT'){cur={exdates:[]};continue}
    if(line==='END:VEVENT'){
      if(cur&&cur._start){
        const end=cur._end;
        let endDate=cur._start.date;
        if(end){
          endDate=end.date;
          /* 終日予定のDTENDは排他的（翌日）なので1日戻す */
          if(cur._start.allDay&&endDate>cur._start.date)endDate=dateKeyAdd(endDate,-1);
          if(endDate<cur._start.date)endDate=cur._start.date;
        }
        events.push({
          id:'ical:'+(cur._uid||(cur._start.date+cur._title)),
          date:cur._start.date,time:cur._start.time||'',endTime:end&&!cur._start.allDay?end.time:'',
          endDate,title:cur._title||'(無題)',note:cur._note||'',source:'ical',
          rrule:cur._rrule||'',exdates:cur.exdates
        });
      }
      cur=null;continue;
    }
    if(!cur)continue;
    const idx=line.indexOf(':');if(idx<0)continue;
    const left=line.slice(0,idx),val=line.slice(idx+1);
    const name=left.split(';')[0].toUpperCase();
    const params=left.slice(name.length);
    if(name==='DTSTART')cur._start=parseDt(val,params);
    else if(name==='DTEND')cur._end=parseDt(val,params);
    else if(name==='SUMMARY')cur._title=unesc(val);
    else if(name==='DESCRIPTION')cur._note=unesc(val).slice(0,500);
    else if(name==='UID')cur._uid=val.trim();
    else if(name==='RRULE')cur._rrule=val.trim();
    else if(name==='EXDATE')val.split(',').forEach(v=>{const p=parseDt(v,params);if(p)cur.exdates.push(p.date)});
  }
  return events;
}
async function fetchIcal(url){
  const ctrl=new AbortController();const timer=setTimeout(()=>ctrl.abort(),20000);
  try{
    const r=await fetch(url,{signal:ctrl.signal,cache:'no-store'});
    if(!r.ok)throw new Error('HTTP '+r.status);
    const text=await r.text();
    if(!/BEGIN:VCALENDAR/.test(text))throw new Error('iCal形式ではありません');
    return parseIcal(text);
  }finally{clearTimeout(timer)}
}
// 自動更新は通信終了から最低5分空ける。保存できない場合も同じ画面内で連打しない。
const refreshTimes=new Map();
function recordRefresh(key,times){
  refreshTimes.set(key,times);
  store.set(key,times);
}
function beginRefresh(key,manual){
  const now=Date.now();
  const previous=refreshTimes.get(key)||store.get(key,null);
  if(!manual&&previous?.retryAt>now)return false;
  recordRefresh(key,{attemptedAt:now,retryAt:now+300000});
  return true;
}
function finishRefresh(key){
  recordRefresh(key,{...refreshTimes.get(key),retryAt:Date.now()+300000});
}
async function refreshIcal(manual){
  const url=store.get('icalUrl','');
  if(!url||calFetching||!beginRefresh('icalRefresh',manual))return;
  calFetching=true;
  if(manual)renderCalendarSheet('Googleカレンダーを確認中…');
  try{
    const evs=await fetchIcal(url);
    store.set('icalEvents',evs);store.set('icalFetchedAt',new Date().toISOString());
    calMsg=`Googleカレンダーを更新したよ（${evs.length}件）。`;
  }catch(e){
    calMsg='URLから直接取得できなかったよ（Google側の制限の可能性）。下の「.icsファイルを取り込む」か、Googleカレンダーを開いて確認してね。';
  }finally{
    finishRefresh('icalRefresh');
    calFetching=false;
    if(!$('#sheet').hidden&&$('#sheetTitle').textContent==='カレンダー')renderCalendarSheet();
  }
}
function renderCalendarSheet(msg){
  if(msg!=null)calMsg=msg;
  const {y,m}=calCursor;
  const first=new Date(y,m,1),last=new Date(y,m+1,0);
  const fromKey=localDateKey(first),toKey=localDateKey(last);
  const events=calEventsInRange(fromKey,toKey);
  const byDate={};events.forEach(ev=>{(byDate[ev.date]=byDate[ev.date]||[]).push(ev)});
  const todayKey=localDateKey(new Date());
  const selLabel=`${Number(calSelected.slice(5,7))}月${Number(calSelected.slice(8,10))}日`;
  const selEvents=(byDate[calSelected]||[]).slice();
  let cells='';
  for(let i=0;i<first.getDay();i++)cells+='<div></div>';
  for(let d=1;d<=last.getDate();d++){
    const key=localDateKey(new Date(y,m,d));
    const has=(byDate[key]||[]).length>0;
    const cls=key===calSelected?'sel':key===todayKey?'today':'';
    cells+=`<button type="button" class="calDay ${cls}" data-calday="${key}" aria-label="${m+1}月${d}日${key===todayKey?'（今日）':''}" aria-pressed="${key===calSelected}">${d}${has?'<span class="calDot"></span>':''}</button>`;
  }
  const editEv=calEditId?calLocalEvents().find(e=>e.id===calEditId):null;
  const listHtml=selEvents.length?`<ul class="calList">${selEvents.map(ev=>`
    <li class="calItem hand-chip">
      ${ev.time?`<span class="calTime">${esc(ev.time)}${ev.endTime?'–'+esc(ev.endTime):''}</span>`:'<span class="calTime">終日</span>'}
      <span class="calMain"><span class="calTitle">${esc(ev.title)}${ev.source==='ical'?'<span class="calBadge">Google</span>':'<span class="calBadge local">この端末</span>'}${ev.multi?`<span class="calBadge">${ev.dayIndex+1}日目</span>`:''}</span>
      ${ev.note?`<span class="calNote">${esc(ev.note)}</span>`:''}</span>
      ${ev.source!=='ical'?`<button class="pillBtn gray small" data-caled="${esc(ev.id)}">編集</button>
      <button class="pillBtn small calDel" data-caldel="${esc(ev.id)}" aria-label="予定「${esc(ev.title)}」を削除">消す</button>`:''}
    </li>`).join('')}</ul>`:'<p class="note">予定はまだないよ</p>';
  const icalUrl=store.get('icalUrl','');
  const fetchedAt=store.get('icalFetchedAt',null);
  openSheet('カレンダー',`
  <div class="calHead">
    <button class="pillBtn gray" id="calPrev" aria-label="前の月">←</button>
    <div class="calHeadMid"><div class="calMonth">${y}年${m+1}月</div>
    <button class="calRefresh" id="calRefresh" ${calFetching?'disabled':''}>${calFetching?'Googleカレンダーを確認中…':'Googleカレンダーを更新'}</button></div>
    <button class="pillBtn gray" id="calNext" aria-label="次の月">→</button>
  </div>
  <div class="calWeek">${'日月火水木金土'.split('').map(d=>`<div>${d}</div>`).join('')}</div>
  <div class="calGrid">${cells}</div>
  <div class="locRow" style="margin-top:8px"><button class="pillBtn" id="calToday">今日に戻る</button></div>
  <p class="sheetSubTitle">${selLabel}の予定</p>
  ${listHtml}
  ${calMsg?`<p class="note" role="status">${esc(calMsg)}</p>`:''}
  <form id="calForm">
    <p class="sheetSubTitle">${editEv?'予定を編集':selLabel+'に予定を追加'}</p>
    <input id="calTitle" placeholder="予定の名前（例：歯医者）" aria-label="予定の名前" value="${editEv?esc(editEv.title):''}">
    <div class="inlineForm">
      <label>日付<input id="calDate" type="date" value="${editEv?editEv.date:calSelected}"></label>
      <label>開始<input id="calTime" type="time" value="${editEv?esc(editEv.time||''):''}"></label>
      <label>終了<input id="calEnd" type="time" value="${editEv?esc(editEv.endTime||''):''}"></label>
    </div>
    <input id="calNote" placeholder="メモ（任意）" aria-label="メモ（任意）" value="${editEv?esc(editEv.note||''):''}">
    <p class="note" id="calErr" role="alert"></p>
    <div class="locRow">
      <button class="pillBtn blue" type="submit">${editEv?'保存':'予定を追加'}</button>
      ${editEv?'<button class="pillBtn gray" type="button" id="calCancel">キャンセル</button>':''}
    </div>
  </form>
  <p class="note">ここで追加した予定はこの端末の中だけに保存されます。Googleカレンダーへ入れたいときは下の書き出しを使ってね。</p>
  <p class="sheetSubTitle">Googleカレンダー連携（iCal）</p>
  <p class="note">Googleカレンダーの設定→対象カレンダー→「カレンダーの統合」にある「iCal形式の非公開URL」または公開URLを貼ると、予定を読み込んで表示します（読み取り専用）。非公開URLはパスワード同然なので共有しないでね。URLと予定はこの端末の中だけに保存され、取得はGoogleへ直接つなぎます。${fetchedAt?'最終取得 '+fmtClock(fetchedAt):''}</p>
  <input id="calIcalUrl" placeholder="https://calendar.google.com/calendar/ical/…/basic.ics" aria-label="iCal URL" value="${esc(icalUrl)}">
  <div class="locRow">
    <button class="pillBtn blue" id="calIcalSave">URLを保存して読み込む</button>
    <button class="pillBtn gray" id="calIcalClear">連携を解除</button>
  </div>
  <label class="note">URLで取れないときは、Googleカレンダーから書き出した .ics ファイルを取り込んでね。
    <input id="calIcalFile" type="file" accept=".ics,text/calendar"></label>
  <div class="locRow">
    <button class="pillBtn" id="calExport">この端末の予定を書き出す（.ics）</button>
    <a class="pillBtn" href="https://calendar.google.com" target="_blank" rel="noopener">Googleカレンダーを開く</a>
  </div>`);
  $('#calPrev').onclick=()=>{calCursor=m===0?{y:y-1,m:11}:{y,m:m-1};renderCalendarSheet('')};
  $('#calNext').onclick=()=>{calCursor=m===11?{y:y+1,m:0}:{y,m:m+1};renderCalendarSheet('')};
  $('#calToday').onclick=()=>{const d=new Date();calCursor={y:d.getFullYear(),m:d.getMonth()};calSelected=localDateKey(d);renderCalendarSheet('')};
  $('#calRefresh').onclick=()=>{
    if(!store.get('icalUrl','')){renderCalendarSheet('先に下のiCal URLを保存してね。');return}
    refreshIcal(true);
  };
  document.querySelectorAll('[data-calday]').forEach(b=>b.onclick=()=>{calSelected=b.dataset.calday;calEditId=null;renderCalendarSheet('')});
  document.querySelectorAll('[data-caled]').forEach(b=>b.onclick=()=>{calEditId=b.dataset.caled;renderCalendarSheet('')});
  document.querySelectorAll('[data-caldel]').forEach(b=>b.onclick=()=>{
    const a=calLocalEvents();const ev=a.find(e=>e.id===b.dataset.caldel);
    saveCalLocal(a.filter(e=>e.id!==b.dataset.caldel));
    if(calEditId===b.dataset.caldel)calEditId=null;
    renderCalendarSheet(ev?`「${ev.title}」を消したよ。`:'消したよ。');
  });
  const cancel=$('#calCancel');if(cancel)cancel.onclick=()=>{calEditId=null;renderCalendarSheet('')};
  $('#calForm').onsubmit=e=>{
    e.preventDefault();
    const title=$('#calTitle').value.trim(),date=$('#calDate').value;
    const time=$('#calTime').value,endTime=$('#calEnd').value,note=$('#calNote').value.trim();
    if(!title){$('#calErr').textContent='予定の名前を入れてね';return}
    if(!date){$('#calErr').textContent='日付を選んでね';return}
    if(time&&endTime&&endTime<=time){$('#calErr').textContent='終了時刻は開始より後にしてね';return}
    const a=calLocalEvents();
    if(editEv){
      const i=a.findIndex(x=>x.id===editEv.id);
      if(i>=0)a[i]={...a[i],title,date,time,endTime,note};
      calEditId=null;calSelected=date;
      const d=new Date(date+'T12:00:00');calCursor={y:d.getFullYear(),m:d.getMonth()};
      saveCalLocal(a);renderCalendarSheet('予定を保存したよ♪');
    }else{
      a.push({id:'local:'+Date.now()+Math.random().toString(36).slice(2,7),title,date,time,endTime,note,source:'local'});
      saveCalLocal(a);calSelected=date;
      renderCalendarSheet('予定を追加したよ♪');
    }
  };
  $('#calIcalSave').onclick=()=>{
    const url=$('#calIcalUrl').value.trim();
    if(!/^https:\/\//.test(url)){renderCalendarSheet('https:// で始まるiCal URLを入れてね。');return}
    store.set('icalUrl',url);refreshIcal(true);
  };
  $('#calIcalClear').onclick=()=>{
    store.set('icalUrl','');store.set('icalEvents',[]);store.set('icalFetchedAt',null);
    renderCalendarSheet('Googleカレンダー連携を解除したよ。');
  };
  $('#calIcalFile').onchange=async e=>{
    const f=e.target.files&&e.target.files[0];if(!f)return;
    try{
      const evs=parseIcal(await f.text());
      if(!evs.length)throw new Error('予定が見つかりません');
      store.set('icalEvents',evs);store.set('icalFetchedAt',new Date().toISOString());
      renderCalendarSheet(`.icsを取り込んだよ（${evs.length}件）。`);
    }catch(err){renderCalendarSheet('取り込めなかったよ: '+err.message)}
  };
  $('#calExport').onclick=()=>{
    const escI=s=>String(s||'').replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\n/g,'\\n');
    const stamp=new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z';
    const body=calLocalEvents().map(ev=>{
      const d=ev.date.replace(/-/g,'');
      const start=ev.time?`DTSTART:${d}T${ev.time.replace(':','')}00`:`DTSTART;VALUE=DATE:${d}`;
      const end=ev.endTime?`DTEND:${d}T${ev.endTime.replace(':','')}00`:'';
      return ['BEGIN:VEVENT','UID:'+ev.id+'@web-home-app','DTSTAMP:'+stamp,start,end,
        'SUMMARY:'+escI(ev.title),ev.note?'DESCRIPTION:'+escI(ev.note):'','END:VEVENT'].filter(Boolean).join('\r\n');
    }).join('\r\n');
    const blob=new Blob(['BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//web-home-app//JA\r\n'+body+'\r\nEND:VCALENDAR\r\n'],{type:'text/calendar'});
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='homeapp-events.ics';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  };
  /* 元画面と同様、開いたときにGoogleカレンダーを確認する（10分以内の取得は省略） */
  const lastFetch=store.get('icalFetchedAt',null);
  if(icalUrl&&!calFetching&&(!lastFetch||Date.now()-new Date(lastFetch)>600000))refreshIcal(false);
}

/* ---------- X・注目トピック（元画面準拠） ---------- */
let topicsFetching=false;
function cachedTopics(){const t=store.get('topics',null);return t&&Array.isArray(t.lines)?t:{lines:[],updatedAt:null}}
async function fetchTopics(){
  /* XのトレンドはAPIなしでは直接読めないため、Yahoo!ニュースの話題カテゴリRSSを
     CORS対応のrss2json経由で読み、軽い話題（エンタメ・スポーツ・IT）を一言化する */
  const cats=['entertainment','sports','it'];
  const lines=[];
  for(const c of cats){
    const rss=`https://news.yahoo.co.jp/rss/topics/${c}.xml`;
    const r=await fetch('https://api.rss2json.com/v1/api.json?rss_url='+encodeURIComponent(rss));
    if(!r.ok)continue;
    const j=await r.json();
    for(const item of (j.items||[]).slice(0,2)){
      const title=String(item.title||'').trim();
      if(title)lines.push({text:`「${title}」が話題になってるみたいだよ。`,link:item.link||''});
    }
  }
  return lines.slice(0,5);
}
async function refreshTopics(manual){
  if(topicsFetching||!beginRefresh('topicsRefresh',manual))return;
  topicsFetching=true;
  if(manual)renderSnsSheet();
  try{
    const lines=await fetchTopics();
    if(lines.length)store.set('topics',{lines,updatedAt:new Date().toISOString()});
  }catch(e){/* 失敗時は前回のトピックを残す */}
  finishRefresh('topicsRefresh');
  topicsFetching=false;
  if(!$('#sheet').hidden&&$('#sheetTitle').textContent==='X・注目トピック')renderSnsSheet();
}
function renderSnsSheet(){
  const t=cachedTopics();
  const updated=t.updatedAt?new Date(t.updatedAt):null;
  const lines=t.lines.map(l=>typeof l==='string'?{text:l,link:''}:l);
  openSheet('X・注目トピック',`
  <a class="xCard" href="https://x.com/explore/tabs/trending" target="_blank" rel="noopener" aria-label="Xを開く">
    <span class="xCardName">X</span><span class="xCardNote">トレンドを開く</span>
  </a>
  <p class="note">Instagram・Threadsは右のアイコンから開くと自分のアカウントに繋がります。</p>
  <p class="sheetSubTitle">注目のトピック</p>
  ${topicsFetching&&!lines.length?'<p class="centerBox">読み込み中…</p>'
    :lines.length?`<ul class="topicList">${lines.map(l=>`<li class="topicItem">${l.link?`<a href="${esc(l.link)}" target="_blank" rel="noopener">${esc(l.text)}</a>`:esc(l.text)}</li>`).join('')}</ul>`
    :'<p class="note">まだトピックを取得できていないよ。下のボタンで更新してみてね。</p>'}
  <div class="sheetFoot">
    <p class="note">${updated?fmtClock(t.updatedAt)+' 更新':'未更新'}・6時間ごとに自動更新</p>
    <button class="pillBtn dark" id="topicRefresh" ${topicsFetching?'disabled':''} aria-label="注目トピックを更新する">${topicsFetching?'確認中…':'トピック更新'}</button>
  </div>
  <p class="note">Web版はXのトレンドを直接読めないため、ニュースの話題カテゴリから拾っています。Xそのものは上のカードから開いてね。</p>`);
  $('#topicRefresh').onclick=()=>refreshTopics(true);
  if(!topicsFetching&&(!t.updatedAt||Date.now()-new Date(t.updatedAt)>6*3600000))refreshTopics(false);
}

/* ---------- メールシート（元画面と同様：未読件数・最近8件・更新） ----------
   Web版はGmail APIをブラウザから直接読む。OAuthクライアントIDはユーザーが
   Google Cloudで発行したものをこの端末のlocalStorageにだけ保存し、
   アクセストークンはメモリ内のみ（保存しない）。本文は取得しない。 */
let gmailToken=null,gmailTokenExp=0,mailFetching=false,mailError='';
function mailCache(){return store.get('mail',null)}
function updateMailBadge(){
  const b=document.querySelector('[data-act="mail"]');
  if(!b)return;
  let badge=b.querySelector('.sideBadge');
  const n=mailCache()?.unreadCount??0;
  if(n>0){
    if(!badge){badge=document.createElement('span');badge.className='sideBadge';b.appendChild(badge)}
    badge.textContent=n>99?'99+':String(n);
  }else if(badge)badge.remove();
}
function loadGis(){
  return new Promise((res,rej)=>{
    if(window.google?.accounts?.oauth2)return res();
    const s=document.createElement('script');
    s.src='https://accounts.google.com/gsi/client';s.async=true;
    s.onload=()=>res();s.onerror=()=>rej(new Error('Googleの認証ライブラリを読み込めなかったよ。'));
    document.head.appendChild(s);
  });
}
async function gmailConnect(){
  if(!settings.gmailClientId){mailError='先に下の欄へOAuthクライアントIDを入れて保存してね。';renderMailSheet();return}
  try{
    await loadGis();
    const client=google.accounts.oauth2.initTokenClient({
      client_id:settings.gmailClientId,
      scope:'https://www.googleapis.com/auth/gmail.readonly',
      callback:async resp=>{
        if(resp.error){mailError='連携できなかったよ（'+resp.error+'）。クライアントIDと承認済みオリジンを確認してね。';renderMailSheet();return}
        gmailToken=resp.access_token;
        gmailTokenExp=Date.now()+(+resp.expires_in||3600)*1000;
        mailError='';
        await fetchMail(true);
      },
      error_callback:()=>{mailError='連携がキャンセルされたか、ポップアップがブロックされたよ。';renderMailSheet()}
    });
    client.requestAccessToken({prompt:''});
  }catch(e){mailError=e.message;renderMailSheet()}
}
async function gmailApi(path){
  const r=await fetch('https://gmail.googleapis.com/gmail/v1/users/me/'+path,{
    headers:{Authorization:'Bearer '+gmailToken}});
  if(r.status===401){gmailToken=null;gmailTokenExp=0;throw new Error('連携の有効期限が切れたよ。「メールボックスを連携する」からもう一度つないでね。')}
  if(!r.ok)throw new Error('Gmailから取得できなかったよ（HTTP '+r.status+'）。Gmail APIが有効か確認してね。');
  return r.json();
}
async function fetchMail(manual=false){
  if(mailFetching||!gmailToken||!beginRefresh('mailRefresh',manual))return;
  mailFetching=true;renderMailSheet();
  try{
    const label=await gmailApi('labels/INBOX');
    const list=await gmailApi('messages?maxResults=8&labelIds=INBOX');
    const items=[];
    for(const m of (list.messages||[])){
      const d=await gmailApi('messages/'+m.id+'?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date');
      const h={};(d.payload?.headers||[]).forEach(x=>h[x.name.toLowerCase()]=x.value);
      const dt=h.date?new Date(h.date):null;
      items.push({
        subject:h.subject||'（件名なし）',
        from:(h.from||'').replace(/<[^>]*>/g,'').replace(/"/g,'').trim(),
        date:dt&&!isNaN(dt)?`${dt.getMonth()+1}/${dt.getDate()} ${dt.getHours()}:${String(dt.getMinutes()).padStart(2,'0')}`:'',
        unread:(d.labelIds||[]).includes('UNREAD')
      });
    }
    store.set('mail',{unreadCount:label.messagesUnread??0,items,note:'Gmail',updatedAt:new Date().toISOString()});
    mailError='';
  }catch(e){mailError=e.message}
  finishRefresh('mailRefresh');
  mailFetching=false;updateMailBadge();renderMailSheet();
}
function renderMailSheet(){
  const mail=mailCache();
  const connected=mail&&mail.unreadCount!=null;
  const tokenValid=gmailToken&&Date.now()<gmailTokenExp;
  let body='';
  if(mailFetching&&!connected){
    body='<p class="centerBox">読み込み中…</p>';
  }else if(connected){
    body=`<div class="mailHead">
        <span class="mailHeadIcon">${iconImg('mail')}</span>
        <div><p class="mailUnread">未読 ${Number(mail.unreadCount).toLocaleString()} 件</p>
        ${mail.note?`<p class="note">${esc(mail.note)}</p>`:''}</div>
      </div>
      ${mail.items?.length?`<ul class="mailList">${mail.items.map(it=>`
        <li class="mailItem">
          <p class="mailSubject">${it.unread?'<span class="unreadDot" aria-label="未読"></span>':''}<span>${esc(it.subject||'（件名なし）')}</span></p>
          <p class="mailFrom">${esc(it.from||'')}${it.date?' ・ '+esc(it.date):''}</p>
        </li>`).join('')}</ul>`
      :'<p class="mailEmpty">最近のメールは見つからなかったよ。</p>'}`;
  }else{
    body=`<div class="connectBox">
      <p class="connectTitle">メールボックスがまだ連携されていないよ。</p>
      <p class="note">Gmailを連携すると、ここに未読件数と最近のメールが表示されます。連携したら下の「更新する」を押してね。</p>
      <button class="purpleBtn" id="mailConnect">メールボックスを連携する</button>
    </div>`;
  }
  openSheet('メール',`
    ${body}
    ${mailError?`<p class="errText" role="alert">${esc(mailError)}</p>`:''}
    <div class="sheetFoot">
      <p class="note">${mail?.updatedAt?fmtClock(mail.updatedAt)+' 更新':'未更新'}・1時間ごとに自動更新</p>
      <button class="pillBtn dark" id="mailRefresh" ${mailFetching?'disabled':''} aria-label="メールを更新する">${mailFetching?'確認中…':'更新する'}</button>
    </div>
    <details class="setupBox" ${settings.gmailClientId?'':'open'}>
      <summary>Gmail連携の設定（Web版）</summary>
      <p class="note">Muse版と違い、Web版は自分のGoogle CloudプロジェクトのOAuthクライアントIDが必要です。クライアントIDと取得したメールはこの端末の中だけに保存され、公開コードには入りません。本文は取得しません（件名・差出人・日付・未読のみ）。</p>
      <ol class="setupSteps">
        <li>Google Cloud Consoleでプロジェクトを作り、Gmail APIを有効化</li>
        <li>OAuth同意画面を設定（外部／自分のGoogleアカウントをテストユーザーに追加）</li>
        <li>認証情報→OAuthクライアントID（ウェブアプリケーション）を作成</li>
        <li>承認済みのJavaScript生成元に <b>${esc(location.origin)}</b> を追加</li>
        <li>発行されたクライアントIDを下に貼って保存→「メールボックスを連携する」</li>
      </ol>
      <label>OAuthクライアントID<input id="gmailClientId" placeholder="xxxx.apps.googleusercontent.com" value="${esc(settings.gmailClientId||'')}"></label>
      <button class="act" id="gmailSave">保存</button>
      ${connected?'<button class="act sub" id="mailDisconnect">連携を解除</button>':''}
      <a class="act sub" href="https://mail.google.com" target="_blank" rel="noopener">Gmailを開く</a>
      <p class="note">連携の有効期限は約1時間です。切れたらもう一度「連携する」を押してください（未読バッジと一覧は端末に残ります）。</p>
    </details>`);
  const connectBtn=$('#mailConnect');
  if(connectBtn)connectBtn.onclick=gmailConnect;
  $('#mailRefresh').onclick=()=>{
    if(tokenValid)fetchMail(true);
    else if(settings.gmailClientId)gmailConnect();
    else{mailError='先にGmail連携の設定をしてね。';renderMailSheet()}
  };
  $('#gmailSave').onclick=()=>{
    settings.gmailClientId=$('#gmailClientId').value.trim();saveSettings();
    mailError=settings.gmailClientId?'':'クライアントIDが空だよ。';
    renderMailSheet();
    if(settings.gmailClientId)bubble('クライアントIDを保存したよ。「メールボックスを連携する」を押してね。');
  };
  const dis=$('#mailDisconnect');
  if(dis)dis.onclick=()=>{
    if(gmailToken&&window.google?.accounts?.oauth2)google.accounts.oauth2.revoke(gmailToken,()=>{});
    gmailToken=null;gmailTokenExp=0;store.set('mail',null);mailError='';
    updateMailBadge();renderMailSheet();
  };
  if(tokenValid&&!mailFetching&&(!mail?.updatedAt||Date.now()-new Date(mail.updatedAt)>3600000))fetchMail();
}
setInterval(()=>{ /* 1時間ごとの自動更新（連携が有効な間だけ） */
  const mail=mailCache();
  if(gmailToken&&Date.now()<gmailTokenExp&&(!mail?.updatedAt||Date.now()-new Date(mail.updatedAt)>3600000))fetchMail();
},60000);

/* ---------- 設定シート（元画面と同様：基本／立ち絵タブ） ---------- */
const TACHIE_STYLES=[
  ['coalowl','coalowl風','ゆるい手描き線とフラットな色'],['toumei','透明感アニメ塗り','銀髪ロング・白ワンピース'],
  ['cel','王道セルアニメ塗り','茶髪ポニーテール・セーラー服'],['pastel','パステルかわいい系','ピンクツインテール・フリルドレス'],
  ['sharp','シャープクール系','黒髪姫カット・黒ジャケット'],['softbrush','ソフトブラシ塗り','金髪ウェーブ・ニットとロングスカート'],
  ['elegant','エレガントセミ厚塗り','紫髪お団子・ロングドレス'],['idol','アイドルポップ系','水色ボブ・アイドル衣装'],
  ['fantasy','ライトファンタジー系','緑髪エルフ・ローブドレス'],['modern','モダンカジュアル系','オレンジショート・パーカー'],
  ['watercolor','水彩風ソフト系','藍髪・羽織と白ワンピース'],['shounen','爽やか少年','茶髪・黄色パーカーでピース'],
  ['ouji','王子様','金髪・青い礼装でお辞儀'],['butler','執事','黒髪・燕尾服でおもてなし'],
  ['vampire','吸血鬼','黒髪・マントを翻す青年'],['ookami','狼獣人','灰髪狼耳・ファージャケット'],
  ['kitsune','狐耳少年','白髪狐耳・和風羽織'],['elfboy','エルフ少年','銀髪・青いローブと杖'],
  ['robot','ロボット娘','白×水色メカ・浮遊ポーズ'],['ghost','幽霊娘','淡い青白・ふわふわ浮遊'],
  ['dragon','ドラゴン少年','赤髪・角と翼と尻尾'],['oz','サマーウォーズ風','すっきりした線と平坦なセル塗り'],
  ['shinkai','新海誠風','澄んだ光と透明感のある塗り'],['mv','MV風','水彩スケッチの線と不敵な笑み'],
  ['kyoani','京都アニメーション風','丸い顔立ちと透明感のある塗り'],['trigger','TRIGGER風','太い線と鮮やかな色'],
  ['bob','黒髪ショートボブ','黒ドレスの歴代キャラ'],['teal','青緑ツインテール','ひまわり飾りの歴代キャラ'],
  ['classic','最初のソシャゲ風','金髪ツインテールのアイドルドレス']
];
const TACHIE_OUTFITS=[['pajama','チェック柄パジャマ','ブルーグレーの上下＋テディベア'],['tee','白リンガーT','黒スパッツ＋白スニーカー']];
let tachieLoading=null,tachieLoaded=false;
function loadTachieImages(){
  if(tachieLoaded)return Promise.resolve(true);
  if(!tachieLoading)tachieLoading=Promise.all(
    Array.from({length:11},(_,i)=>new Promise((res,rej)=>{
      const s=document.createElement('script');s.src=`tachie${i+1}.js`;
      s.onload=res;s.onerror=rej;document.head.appendChild(s);
    }))
  ).then(()=>{tachieLoaded=!!window.TACHIE_IMAGES;return tachieLoaded})
   .catch(()=>{tachieLoading=null;return false});
  return tachieLoading;
}
async function applyTachie(){
  const style=settings.tachieStyle||'ghost',outfit=settings.tachieOutfit||'pajama';
  if(style==='ghost'&&!window.TACHIE_IMAGES)return; /* 初期表示は同梱の幽霊娘PNGのまま */
  if(await loadTachieImages()){
    const pair=window.TACHIE_IMAGES[style]?.[outfit];
    if(pair){$('#tachieFront').src=pair[0];$('#tachieSide').src=pair[1]}
  }
}
function tachieCard(selected,label,note,thumb,attrs){
  return `<button type="button" class="tachieCard${selected?' sel':''}" ${attrs} aria-pressed="${selected}" aria-label="${esc(label)}にする">
    <span class="tachieThumb">${thumb?`<img src="${thumb}" alt="" draggable="false">`:''}${selected?'<span class="tachieCheck">✓</span>':''}</span>
    <span class="tachieCardBody"><b>${esc(label)}</b><small>${esc(note)}</small></span>
  </button>`;
}
let settingsTab='basic',watchGroup='保有';
function clearAppData(){
  if(!confirm('この端末の本アプリの設定、APIキー、会話、予定、メール情報、歩数、旧形式を含む銘柄データなどをすべて消去します。元に戻せません。消去しますか？'))return;
  try{
    // 旧形式を残すと loadStocks が再取り込みする。
    localStorage.removeItem('holdings');
    for(const key of Object.keys(localStorage)){
      if(key.startsWith('homeapp:'))localStorage.removeItem(key);
    }
  }catch{
    alert('データを完全に消去できませんでした。ブラウザの保存設定を確認してください。');
    return;
  }
  gmailToken=null;
  location.reload();
}
function renderSettingsSheet(msg){
  const tab=settingsTab;
  const tabs=`<div class="setTabs" role="tablist" aria-label="設定の種類">
    ${[['basic','基本'],['tachie','立ち絵']].map(t=>
      `<button type="button" role="tab" aria-selected="${tab===t[0]}" class="${tab===t[0]?'on':''}" data-settab="${t[0]}">${t[1]}</button>`).join('')}
  </div>${msg?`<p class="note" role="status">${esc(msg)}</p>`:''}`;
  if(tab==='tachie'){
    const imgs=window.TACHIE_IMAGES;
    const style=settings.tachieStyle||'ghost',outfit=settings.tachieOutfit||'pajama';
    openSheet('設定',tabs+`
      <p class="sheetSubTitle">立ち絵の種類（画風・歴代）</p>
      ${imgs?`<div class="tachieGrid">${TACHIE_STYLES.map(s=>
        tachieCard(style===s[0],s[1],s[2],imgs[s[0]]?.[outfit]?.[0],`data-style="${s[0]}"`)).join('')}</div>`
      :'<p class="centerBox">立ち絵を読み込み中…</p>'}
      ${['oz','shinkai'].includes(style)?`
        <p class="sheetSubTitle">服装</p>
        <div class="tachieGrid">${TACHIE_OUTFITS.map(o=>
          tachieCard(outfit===o[0],o[1],o[2],imgs?.[style]?.[o[0]]?.[0],`data-outfit="${o[0]}"`)).join('')}</div>`
      :'<p class="note">この立ち絵は服装固定です。服装を変えられるのはサマーウォーズ風と新海誠風です。</p>'}
      <p class="note">選ぶとその場で保存されて、ホーム画面の正面・横向きに反映されます。</p>`);
    if(!imgs)loadTachieImages().then(ok=>{
      if(ok&&settingsTab==='tachie'&&!$('#sheet').hidden)renderSettingsSheet();
    });
    document.querySelectorAll('[data-style]').forEach(b=>b.onclick=async()=>{
      if(settings.tachieStyle===b.dataset.style)return;
      settings.tachieStyle=b.dataset.style;saveSettings();await applyTachie();
      const s=TACHIE_STYLES.find(x=>x[0]===b.dataset.style);
      const o=TACHIE_OUTFITS.find(x=>x[0]===settings.tachieOutfit);
      bubble(['oz','shinkai'].includes(b.dataset.style)?`立ち絵を${s[1]}・${o[1]}にしたよ♪`:`立ち絵を${s[1]}にしたよ♪`);
      renderSettingsSheet();
    });
    document.querySelectorAll('[data-outfit]').forEach(b=>b.onclick=async()=>{
      if(settings.tachieOutfit===b.dataset.outfit)return;
      settings.tachieOutfit=b.dataset.outfit;saveSettings();await applyTachie();
      const s=TACHIE_STYLES.find(x=>x[0]===settings.tachieStyle);
      const o=TACHIE_OUTFITS.find(x=>x[0]===b.dataset.outfit);
      bubble(`立ち絵を${s[1]}・${o[1]}にしたよ♪`);
      renderSettingsSheet();
    });
  }else{
    const stocks=[...stockData.holdings.map(h=>({...h,group:'保有'})),...stockData.candidates.map(h=>({...h,group:'候補'}))];
    openSheet('設定',tabs+`
    <form id="nameForm">
      <label>プレイヤー名<input id="sPlayer" value="${esc(settings.playerName)}"></label>
      <label>キャラクター名<input id="sChar" value="${esc(settings.charName)}"></label>
      <p class="errText" id="nameError" role="alert"></p>
      <button class="act wide" type="submit">名前を保存する</button>
    </form>
    <div class="voiceRow">
      <button type="button" class="pillBtn" id="avatarToggle">3Dアバター オフ</button>
    </div>
    <p class="note">Sendagaya Shino（約15MB） — VRoid Project（pixiv）の公式サンプルモデル（CC0）</p>
    <div class="voiceRow">
      <button type="button" class="pillBtn" id="roomToggle" aria-describedby="roomPrivacy">視線・視差 オフ</button>
    </div>
    <p class="note" id="roomPrivacy">前面カメラとモーションセンサーで背景と立ち絵が動きます。映像は端末内で処理され、外部には送信されません。MediaPipe は利用統計を Google に送信します。</p>
    <p class="sheetSubTitle">天気の都市（現在：${esc(settings.city)}）</p>
    <form id="cityForm" class="inlineForm">
      <input id="cityQuery" placeholder="例：Osaka / Sapporo" aria-label="都市名（ローマ字）">
      <button class="pillBtn pink" type="submit">検索</button>
    </form>
    <div id="cityResults"></div>
    <p class="sheetSubTitle">音声（読み上げ）</p>
    ${[['device','端末の音声','いま使っている読み上げ。そのまま使えます。'],
       ['chibi','chibi-tts','ブラウザの中だけで動く日本語音声合成（声は mio / yamato、初回だけ約10MBのモデルを読み込みます）。']]
      .map(e=>`<button type="button" class="engineCard${settings.voiceEngine===e[0]?' sel':''}" data-engine="${e[0]}" aria-pressed="${settings.voiceEngine===e[0]}">
        <b>${e[1]}${settings.voiceEngine===e[0]?'（選択中）':''}</b><small>${e[2]}</small></button>`).join('')}
    ${settings.voiceEngine==='chibi'?`
      <p class="note" id="chibiStatus">${esc(chibiStatus||'ブラウザの中だけで合成します。初回だけ約10MBのモデルを読み込み、次からはキャッシュを使います。読み上げるテキストはサーバーへ送りません。読み上げられないときは端末の音声に切り替えます。')}</p>
      <div class="locRow">${[['mio','mio（女性の声）'],['yamato','yamato（男性の声）']].map(v=>
        `<button type="button" class="pillBtn${settings.chibiVoice===v[0]?' on':''}" data-chibi="${v[0]}" aria-pressed="${settings.chibiVoice===v[0]}">${v[1]}</button>`).join('')}</div>
      <p><a href="https://nyosegawa.com/posts/chibi-tts-and-chibi-yomi/" target="_blank" rel="noopener">chibi-ttsの解説記事を開く</a></p>`:''}
    <div class="voiceRow">
      <button type="button" class="pillBtn${settings.tts?' pink':''}" id="ttsToggle" aria-pressed="${settings.tts}">読み上げ${settings.tts?'オン':'オフ'}</button>
      <label class="volLabel">音量<input type="range" id="voiceVol" min="0" max="100" step="5" value="${Math.round((settings.voiceVolume??1)*100)}" aria-label="読み上げの音量"><span id="voiceVolPct">${Math.round((settings.voiceVolume??1)*100)}%</span></label>
    </div>
    <button class="act wide pinkAct" id="voiceTest" type="button">声を試す</button>
    <div class="voiceRow">
      <button type="button" class="pillBtn${settings.proactive?' pink':''}" id="proactiveToggle" aria-pressed="${settings.proactive}">ときどき話しかける${settings.proactive?'オン':'オフ'}</button>
      <p class="note">ホームを開いている間、数分に一度だけ吹き出し（音声オン時は声でも）で話しかけます。</p>
    </div>
    <p class="sheetSubTitle">保有・候補銘柄</p>
    <p class="note">株価シートに反映されます。保有銘柄は取得単価と株数を入れると含み損益が表示されます。データはこの端末の中だけに保存されます。</p>
    ${stocks.length?`<ul class="watchList">${stocks.map(s=>`
      <li class="watchItem">
        <div class="watchMain">
          <span class="groupBadge ${s.group==='保有'?'pink':'blue'}">${s.group}</span>
          <span class="watchName">${esc(s.name||s.code)}<small>${esc(s.code)}</small></span>
          <button type="button" class="pillBtn small calDel" data-delstock="${esc(s.code)}" data-delgroup="${s.group}" aria-label="${esc(s.name||s.code)}を削除する">削除</button>
        </div>
        ${s.group==='保有'?`<form class="holdingForm" data-code="${esc(s.code)}">
          <label>取得単価<input inputmode="decimal" name="cost" placeholder="例：3000" value="${s.cost??''}" aria-label="${esc(s.name||s.code)}の取得単価（円）">円</label>
          <label><input inputmode="numeric" name="shares" placeholder="株数" value="${s.shares??''}" aria-label="${esc(s.name||s.code)}の株数">株</label>
          <button type="submit" class="pillBtn small pink">保存</button>
        </form>`:''}
      </li>`).join('')}</ul>`:'<p class="note">まだ銘柄がありません。下から追加してね。</p>'}
    <form id="watchForm">
      <div class="locRow">${['保有','候補'].map(g=>
        `<button type="button" class="pillBtn${watchGroup===g?' on':''}" data-watchgroup="${g}" aria-pressed="${watchGroup===g}">${g}に追加</button>`).join('')}</div>
      <div class="inlineForm">
        <input id="watchCode" placeholder="コード 例：7203" aria-label="証券コード">
        <input id="watchName" placeholder="銘柄名（名前だけでもOK）" aria-label="銘柄名（任意）">
      </div>
      <p class="errText" id="watchError" role="alert"></p>
      <button class="act wide orangeAct" type="submit">銘柄を追加する</button>
    </form>
    <p class="sheetSubTitle">Web版の連携（AI・Gmail）</p>
    <label>AI担当 <select id="sProvider">
      <option value="auto">自動(μ's・担当表で振り分け)</option><option value="desktop">Qwen思考（デスクトップ）</option>
      <option value="mac">Qwen軽作業（Mac）</option><option value="chatgpt">ChatGPT</option>
      <option value="grok">Grok（リサーチ・アイデア）</option><option value="claude">Claude（考える・組み立て）</option>
      <option value="gemini">Gemini（クリエイティブ）</option>
      <option value="offline">オフライン</option></select></label>
    <p class="note">自動の振り分け: リサーチ/アイデア→Grok、組み立て/構成→Claude、画像/デザイン→Gemini、言い換え→Mac Qwen、考え/要約/下書き→デスクトップQwen、その他→ChatGPT。自動の場合のみ、接続失敗時に他の設定済みAI（外部AIを含む）へ切り替えます。手動指定時は指定先だけに送信します。履歴は共通です。</p>
    <p class="note">ローカルQwen例: http://100.x.x.x:1235（Tailscale）。httpsで公開したPWAからhttpへはブラウザがブロックするため、Tailscale Serve等でhttps化するか、ローカルhttpで開いてください。PC/Macがスリープ中・Bionic停止中は接続できません。</p>
    <p class="note"><b>「Load failed」が出たらCORSが原因です。</b>Mac/PCのBionicを開き、「ローカルモデルAPI」（開発者）の画面で<b>CORSをオン</b>にして、サーバーを一度止めて再起動してください。その後この画面で「AI接続テスト」をもう一度押してください。iPhoneにもTailscaleアプリを入れて同じアカウントで接続しておく必要があります。Tailscale ServeのURLはポートなし（例: https://macbook-air.〜.ts.net）で入れてください。</p>
    <label>デスクトップQwen URL（思考用）<input id="sDesk" placeholder="http://100.x.x.x:1235" value="${esc(settings.desktopUrl)}"></label>
    <label>Mac Qwen URL（軽作業用）<input id="sMac" placeholder="http://100.x.x.x:1235" value="${esc(settings.macUrl)}"></label>
    <p class="note">外部AIのAPIキーはこの端末のlocalStorageに保存されます。共有端末では入れないでください。ブラウザ版の契約とは別課金です。</p>
    <label>ChatGPT APIキー<input id="sOpenaiKey" type="password" autocomplete="off" value="${esc(settings.openaiKey)}"></label>
    <label>ChatGPTモデル<input id="sOpenaiModel" value="${esc(settings.openaiModel)}"></label>
    <label>Grok APIキー<input id="sXaiKey" type="password" autocomplete="off" value="${esc(settings.xaiKey)}"></label>
    <label>Grokモデル<input id="sXaiModel" value="${esc(settings.xaiModel)}"></label>
    <label>Claude APIキー<input id="sClaudeKey" type="password" autocomplete="off" value="${esc(settings.claudeKey)}"></label>
    <label>Claudeモデル<input id="sClaudeModel" value="${esc(settings.claudeModel)}"></label>
    <label>Gemini APIキー<input id="sGeminiKey" type="password" autocomplete="off" value="${esc(settings.geminiKey)}"></label>
    <label>Geminiモデル<input id="sGeminiModel" value="${esc(settings.geminiModel)}"></label>
    <p class="note">モデル名は各社の提供状況で変わることがあります。接続テストでエラーになる場合はモデル名を確認してください。</p>
    <label>Gmail OAuthクライアントID<input id="sGmailId" placeholder="xxxx.apps.googleusercontent.com" value="${esc(settings.gmailClientId||'')}"></label>
    <button class="act" id="webSave" type="button">連携設定を保存</button>
    <button class="act sub" id="sTest" type="button">AI接続テスト（設定済み全て）</button>
    <p id="sMsg" class="note"></p>
    <p class="sheetSubTitle">iPhoneホーム画面に追加</p>
    <p>Safariで開く → 共有ボタン →「ホーム画面に追加」→ 追加。</p>
    <p class="sheetSubTitle">端末内のデータ</p>
    <p class="note">他のタブでこのアプリを閉じてから消去してください。外部サービスのデータや連携許可は残ります。</p>
    <button type="button" class="act sub" id="clearAppData">全データ消去</button>`);
    $('#clearAppData').onclick=clearAppData;
    $('#sProvider').value=settings.provider;
    refreshRoomToggle();
    refreshAvatarToggle();
    $('#avatarToggle').onclick=()=>{
      settings.avatar3D=avatarFailed||!settings.avatar3D;
      avatarFailed=false;
      if(settings.avatar3D&&settings.tts){
        if(settings.voiceEngine==='chibi')ensureVoiceCtx();
        else try{speechSynthesis.resume()}catch{}
      }
      saveSettings();
      syncAvatar();
    };
    $('#roomToggle').onclick=toggleRoomView;
    $('#nameForm').onsubmit=e=>{
      e.preventDefault();
      const p=$('#sPlayer').value.trim(),c=$('#sChar').value.trim();
      if(!p||!c){$('#nameError').textContent='名前を空にはできないよ。';return}
      settings.playerName=p;settings.charName=c;saveSettings();
      $('#playerName').textContent=p;$('#bubbleName').textContent=c;
      bubble('名前を保存したよ♪');renderSettingsSheet('名前を保存したよ♪');
    };
    $('#cityForm').onsubmit=async e=>{
      e.preventDefault();
      const q=$('#cityQuery').value.trim();
      if(!q){$('#cityResults').innerHTML='<p class="errText">都市名をローマ字で入力してね（例：Osaka）。</p>';return}
      $('#cityResults').innerHTML='<p class="note">検索中…</p>';
      try{
        const j=await(await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=ja&format=json`)).json();
        const rs=j.results||[];
        if(!rs.length){$('#cityResults').innerHTML='<p class="note">見つからなかったよ。ローマ字で試してみてね。</p>';return}
        $('#cityResults').innerHTML=rs.map((r,i)=>`<button class="cityResult" data-i="${i}">📍 ${esc(r.name)} <small>${esc([r.admin1,r.country].filter(Boolean).join('・'))}</small></button>`).join('');
        document.querySelectorAll('#cityResults .cityResult').forEach(b=>b.onclick=async()=>{
          const r=rs[+b.dataset.i];
          settings.city=r.name;settings.lat=r.latitude;settings.lon=r.longitude;saveSettings();
          await loadWeather();bubble(`天気の都市を${r.name}に変えたよ。`);
          renderSettingsSheet(`天気の都市を${r.name}に変えたよ。`);
        });
      }catch{$('#cityResults').innerHTML='<p class="note">検索できなかったよ。通信を確認してね。</p>'}
    };
    document.querySelectorAll('[data-engine]').forEach(b=>b.onclick=()=>{
      settings.voiceEngine=b.dataset.engine;saveSettings();
      if(settings.voiceEngine==='chibi'){
        chibiFailed=false;
        renderSettingsSheet();
        void preloadChibiVoice(); // 状態は #chibiStatus にその場で反映される
      }else{
        stopSpeaking();renderSettingsSheet();
      }
    });
    document.querySelectorAll('[data-chibi]').forEach(b=>b.onclick=()=>{
      settings.chibiVoice=b.dataset.chibi;saveSettings();
      if(chibiReady)setChibiStatus('chibi-ttsの準備ができました。声は'+settings.chibiVoice+'です。「声を試す」で確認できます。');
      renderSettingsSheet();
    });
    $('#ttsToggle').onclick=()=>{
      settings.tts=!settings.tts;saveSettings();refreshVoiceToggle();
      if(settings.tts)speak('音声読み上げをオンにしたよ。',true);
      else stopSpeaking();
      renderSettingsSheet();
    };
    $('#voiceVol').oninput=e=>{
      settings.voiceVolume=+e.target.value/100;saveSettings();
      $('#voiceVolPct').textContent=e.target.value+'%';
    };
    $('#voiceTest').onclick=()=>{
      const btn=$('#voiceTest');btn.textContent='声を出してるよ…';
      speak('こんにちは、'+settings.charName+'だよ。声のテストだよ。聞こえたら読み上げは使えるよ。',true)
        .then(ok=>{btn.textContent=ok?'声を試す（聞こえたね）':'声を試す（出なかったら消音解除して再タップ）'});
    };
    $('#proactiveToggle').onclick=()=>{
      settings.proactive=!settings.proactive;saveSettings();renderSettingsSheet();
    };
    document.querySelectorAll('[data-watchgroup]').forEach(b=>b.onclick=()=>{
      watchGroup=b.dataset.watchgroup;renderSettingsSheet();
    });
    document.querySelectorAll('[data-delstock]').forEach(b=>b.onclick=()=>{
      const key=b.dataset.delgroup==='保有'?'holdings':'candidates';
      stockData[key]=stockData[key].filter(s=>String(s.code)!==b.dataset.delstock);
      saveStocks();renderSettingsSheet();
    });
    document.querySelectorAll('.holdingForm').forEach(f=>f.onsubmit=e=>{
      e.preventDefault();
      const cost=f.elements.namedItem('cost').value.trim();
      const shares=f.elements.namedItem('shares').value.trim();
      const h=stockData.holdings.find(s=>String(s.code)===f.dataset.code);
      if(!h)return;
      if(!cost&&!shares){h.cost=null;h.shares=null}
      else if(!cost||!shares||!(+cost>0)||!Number.isInteger(+shares)||+shares<=0){
        renderSettingsSheet('取得単価（円）と株数を両方、正の数で入力してね。');return;
      }else{h.cost=+cost;h.shares=+shares}
      saveStocks();bubble(`${h.name||h.code}の取得単価を保存したよ♪`);
      renderSettingsSheet(`${h.name||h.code}の取得単価を保存したよ♪`);
    });
    $('#watchForm').onsubmit=e=>{
      e.preventDefault();
      const code=$('#watchCode').value.trim().toUpperCase(),name=$('#watchName').value.trim();
      if(code&&!/^[0-9A-Z]{4}$/.test(code)){$('#watchError').textContent='証券コードは4文字で入力してね（例：7203）。';return}
      if(!code&&!name){$('#watchError').textContent='銘柄名か証券コードのどちらかを入力してね。';return}
      if(!code){$('#watchError').textContent='Web版は価格取得のため証券コードも入れてね。';return}
      if([...stockData.holdings,...stockData.candidates].some(s=>String(s.code).toUpperCase()===code)){
        $('#watchError').textContent='その銘柄はもう登録されているよ。';return;
      }
      const key=watchGroup==='保有'?'holdings':'candidates';
      stockData[key].push({name:name||code,code,shares:null,cost:null});
      saveStocks();bubble(`${watchGroup}銘柄を追加したよ♪`);
      renderSettingsSheet(`${watchGroup}銘柄を追加したよ♪`);
    };
    $('#webSave').onclick=()=>{
      settings.provider=$('#sProvider').value;
      settings.desktopUrl=$('#sDesk').value.trim();settings.macUrl=$('#sMac').value.trim();
      settings.openaiKey=$('#sOpenaiKey').value.trim();settings.openaiModel=$('#sOpenaiModel').value.trim()||'gpt-4o-mini';
      settings.xaiKey=$('#sXaiKey').value.trim();settings.xaiModel=$('#sXaiModel').value.trim()||'grok-4';
      settings.claudeKey=$('#sClaudeKey').value.trim();settings.claudeModel=$('#sClaudeModel').value.trim()||'claude-sonnet-4-5';
      settings.geminiKey=$('#sGeminiKey').value.trim();settings.geminiModel=$('#sGeminiModel').value.trim()||'gemini-2.5-flash';
      settings.gmailClientId=$('#sGmailId').value.trim();
      saveSettings();$('#sMsg').textContent='保存しました。';
    };
    $('#sTest').onclick=async()=>{
      $('#webSave').click();
      $('#sMsg').textContent='接続テスト中…';
      const tests=[];
      const t=(name,fn)=>tests.push(fn().then(()=>'✅ '+name).catch(e=>'❌ '+name+': '+e.message));
      if(settings.desktopUrl)t('デスクトップQwen',async()=>{await fetchJson(settings.desktopUrl.replace(/\/$/,'')+'/v1/models',{},'Qwen')});
      if(settings.macUrl)t('Mac Qwen',async()=>{await fetchJson(settings.macUrl.replace(/\/$/,'')+'/v1/models',{},'Qwen')});
      if(settings.openaiKey)t('ChatGPT',async()=>{await fetchJson('https://api.openai.com/v1/models',{headers:{'Authorization':'Bearer '+settings.openaiKey}},'ChatGPT')});
      if(settings.xaiKey)t('Grok',async()=>{await fetchJson('https://api.x.ai/v1/models',{headers:{'Authorization':'Bearer '+settings.xaiKey}},'Grok')});
      if(settings.claudeKey)t('Claude',async()=>{await fetchJson('https://api.anthropic.com/v1/models',{headers:{'x-api-key':settings.claudeKey,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'}},'Claude')});
      if(settings.geminiKey)t('Gemini',async()=>{await fetchJson('https://generativelanguage.googleapis.com/v1beta/models',{headers:{'x-goog-api-key':settings.geminiKey}},'Gemini')});
      if(!tests.length){$('#sMsg').textContent='まだ何も設定されていません。';return}
      const rs=await Promise.all(tests);
      $('#sMsg').innerHTML=rs.map(esc).join('<br>');
    };
  }
  document.querySelectorAll('[data-settab]').forEach(b=>b.onclick=()=>{
    settingsTab=b.dataset.settab;renderSettingsSheet();
  });
}

const sheets={
  weather(){renderWeatherSheet()},
  health(){renderHealthSheet()},
  stocks(){renderStocksSheet()},
  sns(){renderSnsSheet()},
  mail(){renderMailSheet()},
  music(){openSheet('音楽（Spotify）',`<p>Spotify Webプレイヤーを開きます。</p><a class="act" href="https://open.spotify.com" target="_blank" rel="noopener">Spotifyを開く</a>`)},
  calendar(){renderCalendarSheet()},
  log(){
    const html=log.length?log.slice().reverse().map(m=>`<div class="log"><small>${new Date(m.at).toLocaleString('ja-JP')} ${m.role==='user'?'あなた':"μ's"} ${esc(m.provider||'')}</small><br>${esc(m.text)}</div>`).join(''):'<p>まだログがありません。</p>';
    openSheet('ログ・ファイル',html+'<button class="act sub" id="logClear">ログを消去</button>');
    $('#logClear').onclick=()=>{log=[];store.set('chatlog',log);renderChat();sheets.log()};
  },
  settings(){renderSettingsSheet()}
};
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');if(!b)return;
  const act=b.dataset.act;
  if(act==='home'){closeSheet();talk();return}
  if(act==='bgm'){$('#bgmPanel').hidden=!$('#bgmPanel').hidden;return}
  if(act==='notice'){
    setPose(true);setTimeout(()=>setPose(false),4000);
    notice(weatherData?`お知らせ：${settings.city}は${weatherData.label}、${weatherData.temp}℃だよ。`:'お知らせ：今日も遊びに来てくれてありがとう！');
    return;
  }
  if(sheets[act])sheets[act]();
});
if(log.length){
  const last=[...log].reverse().find(m=>m.role==='assistant');
  if(last)bubble(last.text);
}
updateVoiceUI();
if('serviceWorker' in navigator){
  window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
}

applyTachie();
