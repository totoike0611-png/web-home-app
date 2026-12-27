const PREFIX='homeapp-v';
const VERSION=16;
const CACHE=PREFIX+VERSION;
const ASSETS=['./','./index.html','./style.css','./app.js','./vendor/window-box-standalone.mjs','./icons.js','./bg.js','./manifest.webmanifest',
'./assets/bg-room.jpg','./assets/tachie-ghost-front.png','./assets/tachie-ghost-side.png',
'./icons/icon-192.png','./icons/icon-512.png','./icons/apple-touch-icon.png'];
// chibi.js（chibi-tts）は設定で選んだときだけ読み込むので事前キャッシュしない。
// 読み込んだ後は下の js 用ハンドラがキャッシュし、モデルは chibi-tts-models に残る。
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    for(const key of await caches.keys()){
      if(!key.startsWith(PREFIX))continue;
      const version=key.slice(PREFIX.length);
      if(/^\d+$/.test(version)&&Number(version)<VERSION)await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return;
  const path=new URL(req.url).pathname;
  if(path.endsWith('/assets/Seed-san.vrm'))return; // 通常のHTTP取得
  const cached=()=>caches.match(req,{cacheName:CACHE});
  if(req.mode==='navigate'||/\.(html|css|m?js)$/.test(path)){
    const network=fetch(req);
    e.waitUntil(network.then(r=>{
      if(!r.ok||r.status===206)return;
      const copy=r.clone();
      return caches.open(CACHE).then(cache=>cache.put(req,copy));
    }).catch(()=>{}));
    e.respondWith(network.catch(cached));
    return;
  }
  e.respondWith(cached().then(hit=>hit||fetch(req)));
});
