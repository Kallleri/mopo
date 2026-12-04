const CACHE="mopo-sw-v1";
const THREE_URL="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
const SHELL=["./","manifest.webmanifest","icon-192.png","icon-512.png",THREE_URL];

self.addEventListener("install",e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",e=>{
  // poistetaan vain tämän pelin vanhat välimuistit (sama osoite voi isännöidä muitakin pelejä)
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("mopo-sw-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener("fetch",e=>{
  const req=e.request, url=new URL(req.url);
  if(req.method!=="GET"||req.cache==="reload") return;
  const own=url.origin===location.origin, map=own&&url.pathname.endsWith(".json");
  if(!own&&req.url!==THREE_URL) return;
  e.respondWith((async()=>{
    const c=await caches.open(CACHE);
    const save=r=>{ if(r.ok) e.waitUntil(c.put(req,r.clone()).catch(()=>{})); return r; };
    // kartat ja 3D-kirjasto: ensin puhelimesta. Pelisivu: ensin verkosta, jotta päivitykset tulevat perille.
    if(map||!own){ return (await c.match(req)) || save(await fetch(req)); }
    try{ return save(await fetch(req)); }
    catch(err){ const hit=await c.match(req,{ignoreSearch:true}); if(hit) return hit; throw err; }
  })());
});
