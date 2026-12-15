const prefix='icp-shell-';
const cacheName=prefix+'v17';
const files=['./','./index.html','./studio.css','./studio.css?v=17','./composer.js','./composer.js?v=17','./text-layers.js','./store.js','./shapes.js','./cutout.js','./edge-mask.js','./cutout-worker.js','./meme-vault.html','./legacy-composer.html','./app.webmanifest','./icon.svg','./apple-touch-icon.png','./icon-192.png','./icon-512.png'];
self.addEventListener('install',event=>{self.skipWaiting();event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(files)));});
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const key of await caches.keys()) if(key.startsWith(prefix)&&key!==cacheName) await caches.delete(key); await clients.claim();})()));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const u=new URL(event.request.url);
  if(u.origin!==location.origin || !u.pathname.startsWith(new URL(self.registration.scope).pathname))return;
  if(event.request.mode==='navigate'){
    event.respondWith(fetch(event.request).then(res=>{const copy=res.clone();caches.open(cacheName).then(c=>c.put(event.request,copy));return res;}).catch(()=>caches.match(event.request,{ignoreSearch:true}).then(hit=>hit||caches.match('./index.html'))));
    return;
  }
  event.respondWith(caches.match(event.request,{ignoreSearch:true}).then(hit=>hit||fetch(event.request)));
});
