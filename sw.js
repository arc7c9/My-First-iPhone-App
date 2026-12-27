const CACHE="workout-log-cache-v482-preserve-organizer-selections";
const FILES=["./","./index.html","./style.css","./app.js","./manifest.json","./icon-192.png","./icon-512.png","./apple-touch-icon.png","./exercise-media/manifest.json","./exercise-media/dumbbell-biceps-curl.png","./exercise-media/reverse-dumbbell-fly.png"];
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("workout-log-cache-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
 if(e.request.method!=="GET")return;
 e.respondWith(caches.match(e.request).then(cached=>{
  if(cached)return cached;
  return fetch(e.request).then(r=>{
   if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy))}
   return r;
  }).catch(()=>caches.match("./index.html"));
 }));
});
