const PREFIX='homeapp-v';
const VERSION=28;
const CACHE=PREFIX+VERSION;
const ASSETS=['./','./index.html','./style.css?v=28','./app.js?v=28','./avatar.mjs?v=28','./vendor/window-box-standalone.mjs?v=28','./icons.js?v=28','./assets/classroom.jpg','./vendor/avatar-lib.mjs?v=28','./manifest.webmanifest',
'./icons/icon-192.png','./icons/icon-512.png','./icons/apple-touch-icon.png'];
// chibi.js（chibi-tts）は設定で選んだときだけ読み込むので事前キャッシュしない。
// 読み込んだ後は下の js 用ハンドラがキャッシュし、モデルは chibi-tts-models に残る。
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS.map(url=>new Request(url,{cache:'reload'})))).then(()=>self.skipWaiting()))});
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
  const cached=()=>caches.match(req,{cacheName:CACHE});
  if(req.mode==='navigate'||/\.(html|css|m?js)$/.test(path)){
    const network=fetch(req,{cache:'no-cache'});
    e.waitUntil(network.then(r=>{
      if(!r.ok||r.status===206)return;
      const copy=r.clone();
      return caches.open(CACHE).then(cache=>cache.put(req,copy));
    }).catch(()=>{}));
    e.respondWith(network.catch(async()=>await cached() ||
      (req.mode==='navigate' && await caches.match('./index.html',{cacheName:CACHE})) ||
      Response.error()));
    return;
  }
  e.respondWith(cached().then(hit=>hit||fetch(req)));
});

self.addEventListener('message',event=>{
  if(event.data==='home-version')event.source?.postMessage({homeVersion:VERSION});
});
