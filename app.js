'use strict';
const $=s=>document.querySelector(s);
const store={
  get(k,d){try{const v=localStorage.getItem('homeapp:'+k);return v?JSON.parse(v):d}catch{return d}},
  set(k,v){try{localStorage.setItem('homeapp:'+k,JSON.stringify(v))}catch{}}
};
let settings=Object.assign({
  provider:'auto',tts:true,side:false,city:'横浜',lat:35.4437,lon:139.6380,
  desktopUrl:'',macUrl:'',customUrl:'https://api.openai.com/v1',customKey:'',customModel:'gpt-4o-mini',
  desktopModel:'qwen3.5-4b',macModel:'qwen3.5-2b',stepsGoal:8000,
  playerName:'kei',charName:"μ's",bgmVolume:0.35,bgmMuted:false
},store.get('settings',{}));
let log=store.get('chatlog',[]);
let weatherText='天気はまだ取得できていません';
let weatherData=null;
const lines=['今日も無理しないでね。','雪の部屋、落ち着くね。','何か手伝えることはある？','水分と休憩、大事だよ。','気になる銘柄、材料を調べようか。','話しかけてくれるとうれしいな。','お茶でも飲んで、ひと息つこう。','今日の歩数、のぞいてみる？'];
let lineIdx=Math.floor(Math.random()*lines.length);
const ICONS=window.REF_ICONS||{};
function iconImg(name){return `<img src="${ICONS[name]||''}" alt="" draggable="false">`}
function saveSettings(){store.set('settings',settings)}
function bubble(t){$('#bubbleText').textContent=t}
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
  setPose(!settings.side);saveSettings();
  bubble(lines[lineIdx++%lines.length]);
}
$('#charTap').addEventListener('click',talk);
$('#bubble').addEventListener('click',talk);

/* ---------- 音声読み上げ ---------- */
let speaking=false;
function speak(t){
  if(!settings.tts||!('speechSynthesis' in window))return Promise.resolve();
  return new Promise(res=>{
    speechSynthesis.cancel();
    const chunks=String(t).match(/[^。！？\n]+[。！？]?/g)||[t];
    let i=0;speaking=true;updateVoiceUI();
    const next=()=>{
      if(i>=chunks.length){speaking=false;updateVoiceUI();return res()}
      const u=new SpeechSynthesisUtterance(chunks[i++]);
      u.lang='ja-JP';u.rate=1.02;
      const v=speechSynthesis.getVoices().find(v=>v.lang&&v.lang.startsWith('ja'));
      if(v)u.voice=v;
      u.onend=next;u.onerror=next;
      speechSynthesis.speak(u);
    };
    next();
  });
}
function stopSpeaking(){try{speechSynthesis.cancel()}catch{}speaking=false;updateVoiceUI()}
function refreshVoiceToggle(){
  const b=$('#voiceToggle');
  b.innerHTML=iconImg('music');
  b.classList.toggle('off',!settings.tts);
  b.setAttribute('aria-pressed',settings.tts?'true':'false');
}
refreshVoiceToggle();
$('#voiceToggle').addEventListener('click',()=>{
  settings.tts=!settings.tts;saveSettings();refreshVoiceToggle();
  if(!settings.tts)stopSpeaking();
  bubble(settings.tts?'音声読み上げをオンにしたよ。':'音声読み上げをオフにしたよ。');
});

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
$('#playerName').textContent=settings.playerName||'kei';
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
    const u=`https://api.open-meteo.com/v1/forecast?latitude=${settings.lat}&longitude=${settings.lon}&current=temperature_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FTokyo`;
    const j=await(await fetch(u)).json();
    const c=j.current,d=j.daily;
    const [label,icon]=WMO[c.weather_code]||['','cloud'];
    weatherData={label,icon,temp:Math.round(c.temperature_2m),
      hi:Math.round(d.temperature_2m_max[0]),lo:Math.round(d.temperature_2m_min[0]),
      precip:d.precipitation_probability_max[0],wind:(c.wind_speed_10m/3.6).toFixed(1)};
    weatherText=`${settings.city} ${label} ${weatherData.temp}℃（${weatherData.lo}〜${weatherData.hi}℃）降水確率${weatherData.precip??'-'}% 風${weatherData.wind}m/s`;
    $('#weatherCity').textContent=settings.city;
    $('#weatherMain').textContent=`${label} ${weatherData.temp}℃`;
    $('#weatherIcon').innerHTML=weatherSvg(icon);
  }catch{
    weatherText='天気を取得できませんでした';
    $('#weatherMain').textContent='取得できません';
    $('#weatherIcon').innerHTML=weatherSvg('cloud');
  }
}
$('#weatherIcon').innerHTML=weatherSvg('cloud');
loadWeather();setInterval(loadWeather,30*60*1000);

/* ---------- 歩数 ---------- */
function todaySteps(){const k=new Date().toISOString().slice(0,10);return store.get('steps',{})[k]||0}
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
function route(text){
  if(settings.provider!=='auto')return settings.provider;
  if(/言い換え|短く|整えて/.test(text))return settings.macUrl?'mac':'desktop';
  if(/考え|要約|下書き|案|相談|組み立て/.test(text))return 'desktop';
  if(settings.desktopUrl)return 'desktop';
  if(settings.macUrl)return 'mac';
  if(settings.customKey)return 'custom';
  return 'offline';
}
async function callQwen(base,model,think,text){
  base=base.replace(/\/$/,'');
  const history=log.slice(-12).map(m=>({role:m.role==='user'?'user':'assistant',content:m.text}));
  try{
    const r=await fetch(base+'/api/v1/chat',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({model,input:text,reasoning:think?'on':'off',store:false,context_length:8192})});
    if(r.ok){
      const j=await r.json();
      const out=(j.output||[]).filter(o=>o.type==='message').map(o=>o.content).join('')||j.output_text||'';
      if(out)return out.replace(/<think>[\s\S]*?<\/think>/g,'').trim();
    }
  }catch(e){/* fall through */}
  const r=await fetch(base+'/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({model,messages:[{role:'system',content:"あなたはμ's。短く率直な日本語で答えてください。"},...history,{role:'user',content:text}]})});
  if(!r.ok)throw new Error('Qwen HTTP '+r.status);
  const j=await r.json();
  return (j.choices?.[0]?.message?.content||'').replace(/<think>[\s\S]*?<\/think>/g,'').trim();
}
async function callCustom(text){
  const base=settings.customUrl.replace(/\/$/,'');
  const history=log.slice(-12).map(m=>({role:m.role==='user'?'user':'assistant',content:m.text}));
  const r=await fetch(base+'/chat/completions',{method:'POST',
    headers:{'Content-Type':'application/json','Authorization':'Bearer '+settings.customKey},
    body:JSON.stringify({model:settings.customModel,messages:[{role:'system',content:"あなたはμ's。短く率直な日本語で答えてください。"},...history,{role:'user',content:text}]})});
  if(!r.ok)throw new Error('外部AI HTTP '+r.status);
  const j=await r.json();
  return (j.choices?.[0]?.message?.content||'').trim();
}
let busy=false;
async function send(text){
  text=(text||$('#input').value).trim();
  if(!text||busy)return;
  busy=true;$('#input').value='';$('#send').disabled=true;
  addLog('user',text);
  const p=route(text);
  const names={desktop:'Qwen思考',mac:'Qwen軽作業',custom:'外部AI',offline:'オフライン'};
  setPose(true);
  bubble(names[p]+'に振りました。考え中…');
  updateVoiceUI();
  let reply;
  try{
    if(p==='desktop'){
      if(!settings.desktopUrl)throw new Error('デスクトップQwen未設定');
      reply=await callQwen(settings.desktopUrl,settings.desktopModel,true,text);
    }else if(p==='mac'){
      if(!settings.macUrl)throw new Error('Mac Qwen未設定');
      reply=await callQwen(settings.macUrl,settings.macModel,false,text);
    }else if(p==='custom'){
      if(!settings.customKey)throw new Error('外部AIキー未設定');
      reply=await callCustom(text);
    }else reply=offlineReply(text);
    if(!reply)reply=offlineReply(text);
  }catch(e){
    reply=offlineReply(text)+'\n（接続できませんでした: '+e.message+'）';
  }
  addLog('assistant',reply,names[p]);
  setPose(false);
  bubble(reply);
  busy=false;$('#send').disabled=false;
  updateVoiceUI();
  await speak(reply);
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
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){notice('このブラウザは音声入力に対応していないよ。iPhoneではSafariで開いてね。');endCall();return}
  recognition=new SR();
  recognition.lang='ja-JP';recognition.interimResults=true;recognition.continuous=false;
  let finalText='',timer=null;
  listening=true;updateVoiceUI();bubble('聞き取り中…');
  recognition.onresult=e=>{
    let interim='';
    for(const r of e.results){if(r.isFinal)finalText+=r[0].transcript;else interim+=r[0].transcript}
    $('#input').value=finalText+interim;
    bubble(finalText+interim||'聞き取り中…');
    clearTimeout(timer);
    timer=setTimeout(()=>{try{recognition.stop()}catch{}},1800);
  };
  recognition.onerror=()=>{listening=false;updateVoiceUI()};
  recognition.onend=async()=>{
    listening=false;updateVoiceUI();
    if(finalText.trim())await send(finalText);
    if(callMode)setTimeout(listen,400);
  };
  try{recognition.start()}catch{listening=false;updateVoiceUI()}
}
function endCall(){
  callMode=false;listening=false;
  try{recognition&&recognition.stop()}catch{}
  stopSpeaking();updateVoiceUI();
}
$('#call').addEventListener('click',()=>{
  if(callMode){endCall();bubble('通話を終わったよ。');return}
  callMode=true;
  if(!settings.tts){settings.tts=true;saveSettings();refreshVoiceToggle()}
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
    $('#bgmNote').textContent='雪の部屋に合わせた静かなピアノが流れています。';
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
  sideBtn('Instagram','camera',null,'https://www.instagram.com/orafol202/')+
  sideBtn('BGM','music','bgm');
$('#rightNav').innerHTML=
  sideBtn('Threads','whatsapp',null,'https://www.threads.net/@orafol202')+
  sideBtn('メール','mail','mail')+
  sideBtn('音楽','spotify','music')+
  sideBtn('お知らせ','clock','notice');
const dockItems=[
  ['home','maps','ホーム'],['weather','weather','天気'],['health','photos','健康'],
  ['stocks','calculator','株価'],['log','notes','ログ'],['settings','settings','設定']
];
$('#dock').innerHTML=dockItems.map(d=>
  `<button class="dockBtn${d[0]==='home'?' active':''}" data-act="${d[0]}" aria-label="${d[2]}"><span class="ic">${iconImg(d[1])}</span><span class="lb">${d[2]}</span></button>`
).join('');

const holdings=[
 ['三菱UFJ',8306,10,3129],['川崎重工業',7012,10,1566],['野村不動産HD',3231,4,887],['日産自動車',7201,10,279],['NTT',9432,10,170]
];
const candidates=[['古河電気工業',5801],['村田製作所',6981],['任天堂',7974],['富山銀行',8365]];
function openSheet(title,html){$('#sheetTitle').textContent=title;$('#sheetBody').innerHTML=html;$('#sheet').hidden=false}
function closeSheet(){$('#sheet').hidden=true}
$('#sheetClose').addEventListener('click',closeSheet);
$('#sheetBg').addEventListener('click',closeSheet);

async function stockPrices(){
  const codes=[...holdings.map(h=>h[1]),...candidates.map(c=>c[1])];
  const out={};
  await Promise.all(codes.map(async code=>{
    try{
      const r=await fetch(`https://stooq.com/q/l/?s=${code}.jp&f=sd2t2ohlcv&h&e=csv`);
      const t=await r.text();
      const line=t.trim().split('\n')[1];
      if(line)out[code]=parseFloat(line.split(',')[6]);
    }catch{}
  }));
  return out;
}
const sheets={
  weather(){
    const w=weatherData;
    openSheet('天気',w?`<p><b>${esc(settings.city)}　${w.label}　${w.temp}℃</b></p>
      <table><tr><td>最高 / 最低</td><td>${w.hi}℃ / ${w.lo}℃</td></tr>
      <tr><td>降水確率</td><td>${w.precip??'-'}%</td></tr>
      <tr><td>風速</td><td>${w.wind} m/s</td></tr></table>
      <button class="act" id="wRefresh">更新</button>`
      :'<p>天気を取得できませんでした。</p><button class="act" id="wRefresh">再取得</button>');
    $('#wRefresh').onclick=async()=>{await loadWeather();sheets.weather()};
  },
  health(){
    const s=todaySteps(),goal=settings.stepsGoal;
    const all=store.get('steps',{});
    const days=[...Array(7)].map((_,i)=>{
      const d=new Date();d.setDate(d.getDate()-(6-i));
      const k=d.toISOString().slice(0,10);
      return `<tr><td>${d.getMonth()+1}/${d.getDate()}（${'日月火水木金土'[d.getDay()]}）</td><td>${(all[k]||0).toLocaleString()}歩</td></tr>`;
    }).join('');
    openSheet('健康',`<p>今日の歩数: <b>${s.toLocaleString()}歩</b> / 目標 ${goal.toLocaleString()}歩（${Math.min(100,Math.round(s/goal*100))}%）</p>
    <table>${days}</table>
    <p class="note">Web版はHealthKitに直接アクセスできないため、手入力で記録します。</p>
    <label>今日の歩数<input id="stepsIn" type="number" value="${s}"></label>
    <label>目標歩数<input id="goalIn" type="number" value="${goal}"></label>
    <button class="act" id="stepsSave">保存</button>`);
    $('#stepsSave').onclick=()=>{
      const a=store.get('steps',{});a[new Date().toISOString().slice(0,10)]=+$('#stepsIn').value||0;
      store.set('steps',a);settings.stepsGoal=+$('#goalIn').value||8000;saveSettings();
      refreshSteps();sheets.health();
    };
  },
  async stocks(){
    openSheet('株価','<p>取得中…</p>');
    const p=await stockPrices();
    let total=0,cost=0;
    const rows=holdings.map(h=>{
      const price=p[h[1]];const val=price?price*h[2]:0;total+=val;cost+=h[3]*h[2];
      const pct=price?((price-h[3])/h[3]*100):null;
      return `<tr><td>${h[0]}<br><small>${h[1]}・${h[2]}株・取得${h[3]}円</small></td><td>${price?price.toLocaleString()+'円':'取得失敗'}</td><td>${pct===null?'-':(pct>=0?'+':'')+pct.toFixed(1)+'%'}</td></tr>`;
    }).join('');
    const crows=candidates.map(c=>`<tr><td>${c[0]}<br><small>${c[1]}・候補</small></td><td>${p[c[1]]?p[c[1]].toLocaleString()+'円':'取得失敗'}</td><td>-</td></tr>`).join('');
    const diff=total-cost;
    openSheet('株価',`<table><tr><th>銘柄</th><th>価格</th><th>含み損益</th></tr>${rows}${crows}</table>
    <p>保有評価額 ${Math.round(total).toLocaleString()}円 / 取得金額 ${cost.toLocaleString()}円<br>
    含み損益 <b>${diff>=0?'+':''}${Math.round(diff).toLocaleString()}円</b></p>
    <p class="note">Stooqの遅延価格です。売買判断は証券会社の画面で確認してください。</p>`);
  },
  sns(){openSheet('X・注目トピック',`<a class="act" href="https://x.com" target="_blank" rel="noopener">Xを開く</a>
    <a class="act" href="https://www.instagram.com/orafol202/" target="_blank" rel="noopener">Instagram</a>
    <a class="act" href="https://www.threads.net/@orafol202" target="_blank" rel="noopener">Threads</a>`)},
  mail(){openSheet('メール',`<p>Web版はGmailを直接開きます。</p><a class="act" href="https://mail.google.com" target="_blank" rel="noopener">Gmailを開く</a>`)},
  music(){openSheet('音楽（Spotify）',`<p>Spotify Webプレイヤーを開きます。</p><a class="act" href="https://open.spotify.com" target="_blank" rel="noopener">Spotifyを開く</a>`)},
  calendar(){openSheet('カレンダー',`<p>Googleカレンダーを開きます。</p><a class="act" href="https://calendar.google.com" target="_blank" rel="noopener">Googleカレンダーを開く</a>`)},
  log(){
    const html=log.length?log.slice().reverse().map(m=>`<div class="log"><small>${new Date(m.at).toLocaleString('ja-JP')} ${m.role==='user'?'あなた':"μ's"} ${esc(m.provider||'')}</small><br>${esc(m.text)}</div>`).join(''):'<p>まだログがありません。</p>';
    openSheet('ログ・ファイル',html+'<button class="act sub" id="logClear">ログを消去</button>');
    $('#logClear').onclick=()=>{log=[];store.set('chatlog',log);renderChat();sheets.log()};
  },
  settings(){
    openSheet('設定',`
    <label>プレイヤー名<input id="sPlayer" value="${esc(settings.playerName)}"></label>
    <label>キャラクター名<input id="sChar" value="${esc(settings.charName)}"></label>
    <label>読み上げ <select id="sTts"><option value="1">ON</option><option value="0">OFF</option></select></label>
    <label>AI担当 <select id="sProvider">
      <option value="auto">自動(μ's)</option><option value="desktop">Qwen思考</option>
      <option value="mac">Qwen軽作業</option><option value="custom">外部AI</option>
      <option value="offline">オフライン</option></select></label>
    <label>都市名<input id="sCity" value="${esc(settings.city)}"></label>
    <label>緯度<input id="sLat" type="number" step="0.0001" value="${settings.lat}"></label>
    <label>経度<input id="sLon" type="number" step="0.0001" value="${settings.lon}"></label>
    <h3>ローカルQwen</h3>
    <p class="note">例: http://100.x.x.x:1235（Tailscale）。httpsで公開したPWAからhttpへはブラウザがブロックするため、Tailscale Serve等でhttps化するか、ローカルhttpで開いてください。PC/Macがスリープ中・Bionic停止中は接続できません。</p>
    <label>デスクトップQwen URL（思考用）<input id="sDesk" placeholder="http://100.x.x.x:1235" value="${esc(settings.desktopUrl)}"></label>
    <label>Mac Qwen URL（軽作業用）<input id="sMac" placeholder="http://100.x.x.x:1235" value="${esc(settings.macUrl)}"></label>
    <h3>外部AI（OpenAI互換）</h3>
    <p class="note">APIキーはこの端末のlocalStorageに保存されます。共有端末では入れないでください。ブラウザ版の契約とは別課金です。</p>
    <label>Base URL<input id="sCustomUrl" value="${esc(settings.customUrl)}"></label>
    <label>モデル<input id="sCustomModel" value="${esc(settings.customModel)}"></label>
    <label>APIキー<input id="sCustomKey" type="password" value="${esc(settings.customKey)}"></label>
    <button class="act" id="sSave">保存</button>
    <button class="act sub" id="sTest">Qwen接続テスト</button>
    <p id="sMsg" class="note"></p>
    <h3>iPhoneホーム画面に追加</h3>
    <p>Safariで開く → 共有ボタン →「ホーム画面に追加」→ 追加。</p>`);
    $('#sTts').value=settings.tts?'1':'0';
    $('#sProvider').value=settings.provider;
    $('#sSave').onclick=()=>{
      settings.playerName=$('#sPlayer').value;settings.charName=$('#sChar').value;
      settings.tts=$('#sTts').value==='1';settings.provider=$('#sProvider').value;
      settings.city=$('#sCity').value;
      settings.lat=+$('#sLat').value;settings.lon=+$('#sLon').value;
      settings.desktopUrl=$('#sDesk').value.trim();settings.macUrl=$('#sMac').value.trim();
      settings.customUrl=$('#sCustomUrl').value.trim();settings.customModel=$('#sCustomModel').value.trim();
      settings.customKey=$('#sCustomKey').value.trim();
      saveSettings();loadWeather();refreshVoiceToggle();
      $('#playerName').textContent=settings.playerName;
      $('#bubbleName').textContent=settings.charName;
      $('#sMsg').textContent='保存しました。';
    };
    $('#sTest').onclick=async()=>{
      $('#sMsg').textContent='接続テスト中…';
      try{
        const base=($('#sDesk').value||$('#sMac').value).trim().replace(/\/$/,'');
        if(!base)throw new Error('URL未入力');
        const r=await fetch(base+'/v1/models');
        $('#sMsg').textContent=r.ok?'接続できました。':'HTTP '+r.status;
      }catch(e){$('#sMsg').textContent='接続できません: '+e.message+'（https→httpブロック、CORS、Bionic停止、スリープを確認）'}
    };
  }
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
