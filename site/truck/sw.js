const prefix='monster-trip:'+self.registration.scope+':'
const cacheName=prefix+'BUILD_ID'
const files=['index.html','192.png','512.png','manifest.webmanifest']
async function fill(){
  const cache=await caches.open(cacheName)
  await cache.addAll(files.map(f=>new Request(new URL(f,self.registration.scope),{cache:'reload'})))
}
self.oninstall=e=>e.waitUntil(fill())
self.onactivate=e=>e.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key)
  await clients.claim()
})())
self.onmessage=e=>{
  if(e.data==='activate')e.waitUntil(self.skipWaiting())
  if(e.data==='verify')e.waitUntil((async()=>{
    const cache=await caches.open(cacheName)
    try{
      if(!(await Promise.all(files.map(f=>cache.match(f)))).every(Boolean))await fill()
      e.ports[0].postMessage(true)
    }catch{e.ports[0].postMessage(false)}
  })())
}
self.onfetch=e=>{
  const url=new URL(e.request.url)
  const file=url.href.split('?')[0].slice(self.registration.scope.length)||'index.html'
  if(url.href.startsWith(self.registration.scope)&&files.includes(file))
    e.respondWith(caches.open(cacheName).then(cache=>cache.match(file)).then(r=>r||fetch(e.request)))
}
