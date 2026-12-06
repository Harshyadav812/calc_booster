/* Offline support: app files are cached on install and refreshed in the background (stale-while-revalidate); Google Fonts are cached on first use. */
const VERSION='20261206132327';
const CACHE='calc-booster-'+VERSION;
const SHELL=['./','./index.html','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png','./icons/apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('calc-booster-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin===location.origin){
    e.respondWith(caches.open(CACHE).then(async c=>{
      const key=req.mode==='navigate'?'./index.html':req;
      const hit=await c.match(key,{ignoreSearch:true});
      const net=fetch(req).then(r=>{if(r.ok)c.put(key,r.clone());return r;}).catch(()=>null);
      if(hit){e.waitUntil(net);return hit;}
      return (await net)||new Response('Offline',{status:503});
    }));
  }else if(/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)){
    e.respondWith(caches.open(CACHE).then(async c=>{const hit=await c.match(req);if(hit)return hit;try{const r=await fetch(req);c.put(req,r.clone());return r;}catch(err){return new Response('',{status:503});}}));
  }
});
