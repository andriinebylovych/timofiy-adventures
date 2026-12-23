const CACHE='kartun-ket-v8';
const FILES=['./','./index.html','./style.css?v=8','./game.js?v=8','./model.js?v=8','./scene.js?v=8','./voices.js?v=8','./assets/cartoon-cat.svg','./offline.html?v=8'];
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('kartun-ket-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);
 if(event.request.method!=='GET'||url.origin!==self.location.origin)return;
 if(event.request.mode==='navigate'){
   event.respondWith(fetch(event.request).catch(()=>caches.match('./index.html')));return;
 }
 if(FILES.some(file=>new URL(file,self.location.href).pathname===url.pathname))event.respondWith(caches.match(event.request).then(hit=>hit||fetch(event.request)));
});
