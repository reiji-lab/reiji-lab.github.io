/* Independent experiment: keep both scope and cache ownership local. */
const SCOPE = self.registration.scope;
const PREFIX = 'tanaka-exp3:' + encodeURIComponent(SCOPE) + ':';
const CACHE = PREFIX + 'v18-exp3-ui1-20261219';
const FILES = ['./','index.html','style.css','temperament.js','app.js','README.txt'].map(path=>new URL(path,SCOPE).href);
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const path=new URL(SCOPE).pathname;
    if(path==='/'||/^\/(?:tanaka-organ|tanaka-organ-variable)\//.test(path))throw new Error('Use a dedicated directory');
    const cache=await caches.open(CACHE);
    await cache.addAll(FILES.map(url=>new Request(url,{cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  url.search='';
  url.hash='';
  if(!FILES.includes(url.href))return;
  event.respondWith((async()=>{
    let response;
    try {response=await fetch(request);} catch {}
    if(response && response.ok){
      if(request.url===url.href && !response.redirected){
        try {await (await caches.open(CACHE)).put(url.href,response.clone());} catch {}
      }
      return response;
    }
    const saved=await (await caches.open(CACHE)).match(url.href);
    return saved || response || Response.error();
  })());
});
