const CACHE='homeapp-v13';
const ASSETS=['./','./index.html','./style.css','./app.js','./icons.js','./bg.js','./manifest.webmanifest',
'./assets/bg-room.jpg','./assets/tachie-ghost-front.png','./assets/tachie-ghost-side.png',
'./icons/icon-192.png','./icons/icon-512.png','./icons/apple-touch-icon.png'];
// chibi.js（chibi-tts）は設定で選んだときだけ読み込むので事前キャッシュしない。
// 読み込んだ後は下の js 用ハンドラがキャッシュし、モデルは chibi-tts-models に残る。
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k!=='chibi-tts-models').map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(u.origin!==location.origin)return;
  if(e.request.mode==='navigate'||/\.(html|css|js)$/.test(u.pathname)){
    e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(CACHE).then(cache=>cache.put(e.request,c));return r}).catch(()=>caches.match(e.request)));
    return;
  }
  e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request)));
});
