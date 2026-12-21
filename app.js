'use strict';
const $=s=>document.querySelector(s);
const store={
  get(k,d){try{const v=localStorage.getItem('homeapp:'+k);return v?JSON.parse(v):d}catch{return d}},
  set(k,v){localStorage.setItem('homeapp:'+k,JSON.stringify(v))}
};
let settings=Object.assign({
  provider:'auto',tts:true,side:false,city:'横浜',lat:35.4437,lon:139.6380,
  desktopUrl:'',macUrl:'',customUrl:'https://api.openai.com/v1',customKey:'',customModel:'gpt-4o-mini',
  desktopModel:'qwen3.5-4b',macModel:'qwen3.5-2b',stepsGoal:8000
},store.get('settings',{}));
let log=store.get('chatlog',[]);
let weatherText='天気はまだ取得できていません';
const lines=['今日も無理しないでね。','雪の部屋、落ち着くね。','何か手伝えることはある？','水分と休憩、大事だよ。','気になる銘柄、材料を調べようか。','話しかけてくれるとうれしいな。'];
let lineIdx=Math.floor(Math.random()*lines.length);

function saveSettings(){store.set('settings',settings)}
function bubble(t){$('#bubble').textContent=t}
function speak(t){
  if(!settings.tts||!('speechSynthesis' in window))return Promise.resolve();
  return new Promise(res=>{
    speechSynthesis.cancel();
    const chunks=String(t).match(/[^。！？\n]+[。！？]?/g)||[t];
    let i=0;
    const next=()=>{
      if(i>=chunks.length)return res();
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
function tick(){
  const d=new Date();
  $('#clock').textContent=d.toLocaleTimeString('ja-JP',{hour:'2-digit',minute:'2-digit',hour12:false});
  $('#date').textContent=d.toLocaleDateString('ja-JP',{month:'long',day:'numeric',weekday:'short'});
}
setInterval(tick,1000);tick();

const WMO={0:'快晴',1:'晴れ',2:'一部曇り',3:'曇り',45:'霧',48:'霧',51:'小雨',53:'雨',55:'雨',61:'雨',63:'雨',65:'大雨',71:'雪',73:'雪',75:'大雪',80:'にわか雨',81:'にわか雨',82:'激しい雨',95:'雷雨'};
async function loadWeather(){
  try{
    const u=`https://api.open-meteo.com/v1/forecast?latitude=${settings.lat}&longitude=${settings.lon}&current=temperature_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FTokyo`;
    const j=await(await fetch(u)).json();
    const c=j.current,d=j.daily;
    weatherText=`${settings.city} ${WMO[c.weather_code]||''} ${Math.round(c.temperature_2m)}℃（${Math.round(d.temperature_2m_min[0])}〜${Math.round(d.temperature_2m_max[0])}℃）降水${d.precipitation_probability_max[0]??'-'}% 風${(c.wind_speed_10m/3.6).toFixed(1)}m/s`;
  }catch{weatherText='天気を取得できませんでした'}
  $('#weather').textContent=weatherText;
}
loadWeather();setInterval(loadWeather,30*60*1000);

function todaySteps(){const k=new Date().toISOString().slice(0,10);return store.get('steps',{})[k]||0}
function refreshSteps(){$('#stepsBadge').textContent='👣 '+todaySteps().toLocaleString();$('#exp').style.width=Math.min(100,todaySteps()/settings.stepsGoal*100)+'%' }
refreshSteps();

$('#tachie').src=settings.side?'assets/tachie-ghost-side.png':'assets/tachie-ghost-front.png';
$('#tachie').addEventListener('click',()=>{
  settings.side=!settings.side;saveSettings();
  $('#tachie').src=settings.side?'assets/tachie-ghost-side.png':'assets/tachie-ghost-front.png';
  bubble(lines[lineIdx++%lines.length]);
});

function addLog(role,text,provider){
  log.push({role,text,provider:provider||'',at:new Date().toISOString()});
  log=log.slice(-500);store.set('chatlog',log);
}
function offlineReply(text){
  const t=text;
  if(/天気|気温/.test(t))return weatherText+'だよ。';
  if(/歩数|歩いた/.test(t))return `今日は${todaySteps().toLocaleString()}歩だよ。目標は${settings.stepsGoal.toLocaleString()}歩。`;
  if(/何時|時刻/.test(t))return '今は'+new Date().toLocaleTimeString('ja-JP',{hour:'2-digit',minute:'2-digit'})+'だよ。';
  if(/こんにちは|おはよう|こんばんは/.test(t))return 'こんにちは。今日もよろしくね。';
  if(/ありがとう/.test(t))return 'どういたしまして。';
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
  // Bionic / LM Studio native API first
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
    body:JSON.stringify({model,messages:[{role:'system',content:'あなたはμ\'s。短く率直な日本語で答えてください。'},...history,{role:'user',content:text}]})});
  if(!r.ok)throw new Error('Qwen HTTP '+r.status);
  const j=await r.json();
  return (j.choices?.[0]?.message?.content||'').replace(/<think>[\s\S]*?<\/think>/g,'').trim();
}
async function callCustom(text){
  const base=settings.customUrl.replace(/\/$/,'');
  const history=log.slice(-12).map(m=>({role:m.role==='user'?'user':'assistant',content:m.text}));
  const r=await fetch(base+'/chat/completions',{method:'POST',
    headers:{'Content-Type':'application/json','Authorization':'Bearer '+settings.customKey},
    body:JSON.stringify({model:settings.customModel,messages:[{role:'system',content:'あなたはμ\'s。短く率直な日本語で答えてください。'},...history,{role:'user',content:text}]})});
  if(!r.ok)throw new Error('外部AI HTTP '+r.status);
  const j=await r.json();
  return (j.choices?.[0]?.message?.content||'').trim();
}
let busy=false;
async function send(text){
  text=(text||$('#input').value).trim();
  if(!text||busy)return;
  busy=true;$('#input').value='';
  addLog('user',text);
  const p=route(text);
  const names={desktop:'Qwen思考',mac:'Qwen軽作業',custom:'外部AI',offline:'オフライン'};
  bubble(names[p]+'に振りました。考え中…');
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
  bubble(reply);
  busy=false;
  await speak(reply);
}
$('#send').addEventListener('click',()=>send());
$('#input').addEventListener('keydown',e=>{if(e.key==='Enter')send()});
$('#provider').value=settings.provider;
$('#provider').addEventListener('change',e=>{settings.provider=e.target.value;saveSettings()});

// Voice input + continuous call
let recognition=null,callMode=false;
function listen(){
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){bubble('このブラウザは音声入力に対応していないよ。iPhoneではSafariで開いてね。');callMode=false;$('#call').classList.remove('on');return}
  recognition=new SR();
  recognition.lang='ja-JP';recognition.interimResults=true;recognition.continuous=false;
  let finalText='',timer=null;
  $('#mic').classList.add('on');bubble('聞き取り中…');
  recognition.onresult=e=>{
    let interim='';
    for(const r of e.results){if(r.isFinal)finalText+=r[0].transcript;else interim+=r[0].transcript}
    bubble(finalText+interim||'聞き取り中…');
    clearTimeout(timer);
    timer=setTimeout(()=>{try{recognition.stop()}catch{}},1800);
  };
  recognition.onerror=()=>{$('#mic').classList.remove('on')};
  recognition.onend=async()=>{
    $('#mic').classList.remove('on');
    if(finalText.trim())await send(finalText);
    if(callMode)setTimeout(listen,400);
  };
  try{recognition.start()}catch{}
}
$('#mic').addEventListener('click',()=>{callMode=false;$('#call').classList.remove('on');listen()});
$('#call').addEventListener('click',()=>{
  callMode=!callMode;
  $('#call').classList.toggle('on',callMode);
  if(callMode){bubble('通話中。話しかけてね。');listen()}
  else{bubble('通話を終わったよ。');try{recognition&&recognition.stop()}catch{}speechSynthesis&&speechSynthesis.cancel()}
});

// Menu sheets
const menu=[
 ['health','❤️','健康'],['stocks','📈','株価'],['sns','💬','SNS'],['mail','✉️','メール'],
 ['music','🎵','音楽'],['calendar','📅','カレンダー'],['log','🗒️','ログ'],['settings','⚙️','設定']
];
$('#menu').innerHTML=menu.map(m=>`<button data-k="${m[0]}"><b>${m[1]}</b>${m[2]}</button>`).join('');
const holdings=[
 ['三菱UFJ',8306,10,3129],['川崎重工業',7012,10,1566],['野村不動産HD',3231,4,887],['日産自動車',7201,10,279],['NTT',9432,10,170]
];
const candidates=[['古河電気工業',5801],['村田製作所',6981],['任天堂',7974],['富山銀行',8365]];
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function openSheet(title,html){$('#sheetTitle').textContent=title;$('#sheetBody').innerHTML=html;$('#sheet').hidden=false}
$('#sheetClose').addEventListener('click',()=>$('#sheet').hidden=true);
$('#sheet').addEventListener('click',e=>{if(e.target.id==='sheet')$('#sheet').hidden=true});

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
  health(){
    openSheet('健康',`<p>今日の歩数: <b>${todaySteps().toLocaleString()}歩</b> / 目標 ${settings.stepsGoal.toLocaleString()}歩</p>
    <p class="note">Web版はHealthKitに直接アクセスできないため、手入力で記録します。</p>
    <label>今日の歩数<input id="stepsIn" type="number" value="${todaySteps()}"></label>
    <button class="act" id="stepsSave">保存</button>`);
    $('#stepsSave').onclick=()=>{
      const all=store.get('steps',{});all[new Date().toISOString().slice(0,10)]=+$('#stepsIn').value||0;
      store.set('steps',all);refreshSteps();sheets.health();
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
    openSheet('株価',`<table><tr><th>銘柄</th><th>価格</th><th>含み損益</th></tr>${rows}${crows}</table>
    <p>保有評価額 ${Math.round(total).toLocaleString()}円 / 取得金額 ${cost.toLocaleString()}円</p>
    <p class="note">Stooqの遅延価格です。売買判断は証券会社の画面で確認してください。</p>`);
  },
  sns(){openSheet('SNS',`<a class="act" href="https://x.com" target="_blank" rel="noopener">X</a>
    <a class="act" href="https://www.instagram.com" target="_blank" rel="noopener">Instagram</a>
    <a class="act" href="https://www.threads.net" target="_blank" rel="noopener">Threads</a>`)},
  mail(){openSheet('メール',`<p>Web版はGmailを直接開きます。</p><a class="act" href="https://mail.google.com" target="_blank" rel="noopener">Gmailを開く</a>`)},
  music(){openSheet('音楽',`<p>Spotify Webプレイヤーを開きます。</p><a class="act" href="https://open.spotify.com" target="_blank" rel="noopener">Spotifyを開く</a>`)},
  calendar(){openSheet('カレンダー',`<p>Googleカレンダーを開きます。</p><a class="act" href="https://calendar.google.com" target="_blank" rel="noopener">Googleカレンダーを開く</a>`)},
  log(){
    const html=log.length?log.slice().reverse().map(m=>`<div class="log"><small>${new Date(m.at).toLocaleString('ja-JP')} ${m.role==='user'?'あなた':'μ\'s'} ${esc(m.provider||'')}</small><br>${esc(m.text)}</div>`).join(''):'<p>まだログがありません。</p>';
    openSheet('会話ログ',html+'<button class="act sub" id="logClear">ログを消去</button>');
    $('#logClear').onclick=()=>{log=[];store.set('chatlog',log);sheets.log()};
  },
  settings(){
    openSheet('設定',`
    <label>読み上げ <select id="sTts"><option value="1">ON</option><option value="0">OFF</option></select></label>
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
    $('#sSave').onclick=()=>{
      settings.tts=$('#sTts').value==='1';settings.city=$('#sCity').value;
      settings.lat=+$('#sLat').value;settings.lon=+$('#sLon').value;
      settings.desktopUrl=$('#sDesk').value.trim();settings.macUrl=$('#sMac').value.trim();
      settings.customUrl=$('#sCustomUrl').value.trim();settings.customModel=$('#sCustomModel').value.trim();
      settings.customKey=$('#sCustomKey').value.trim();
      saveSettings();loadWeather();$('#sMsg').textContent='保存しました。';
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
$('#menu').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  sheets[b.dataset.k]();
});
if(log.length){
  const last=[...log].reverse().find(m=>m.role==='assistant');
  if(last)bubble(last.text);
}
if('serviceWorker' in navigator){
  window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
}
