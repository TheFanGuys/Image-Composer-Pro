const prefix='icp-shell-';
const cacheName=prefix+'studio-20261215r7';
const files=['./', './index.html', './studio.css', './studio.css?v=studio2', './composer-studio.js', './composer-studio.js?v=animate4', './animate.js?v=4', './animate-worker.js', './animate-sample.mp4', './animate.css?v=4', './vendor/gifenc.js', './sticker-originals.js', './stickers.css', './meme-catalog.json', './meme-offline.js', './text-layers.js', './workspace-studio4.css', './studio-tools.js', './frames.js', './sample-expedition.webp', './store.js', './shapes-studio4.js', './cutout.js', './edge-mask.js', './cutout-worker.js', './meme-vault.html', './legacy-composer.html', './app.webmanifest', './icon.svg', './apple-touch-icon.png', './icon-192.png', './icon-512.png', './stickers/blackwork-01.webp', './stickers/blackwork-02.webp', './stickers/blackwork-03.webp', './stickers/blackwork-04.webp', './stickers/blackwork-05.webp', './stickers/blackwork-06.webp', './stickers/chrome-01.webp', './stickers/chrome-02.webp', './stickers/chrome-03.webp', './stickers/chrome-04.webp', './stickers/chrome-05.webp', './stickers/chrome-06.webp', './stickers/mashup-01.webp', './stickers/mashup-02.webp', './stickers/mashup-03.webp', './stickers/mashup-04.webp', './stickers/mashup-05.webp', './stickers/mashup-06.webp', './stickers/night-01.webp', './stickers/night-02.webp', './stickers/night-03.webp', './stickers/night-04.webp', './stickers/night-05.webp', './stickers/night-06.webp', './stickers/press-01.webp', './stickers/press-02.webp', './stickers/press-03.webp', './stickers/press-04.webp', './stickers/press-05.webp', './stickers/press-06.webp', './stickers/reaction-01.webp', './stickers/reaction-02.webp', './stickers/reaction-03.webp', './stickers/reaction-04.webp', './stickers/reaction-05.webp', './stickers/reaction-06.webp', './stickers/strange-01.webp', './stickers/strange-02.webp', './stickers/strange-03.webp', './stickers/strange-04.webp', './stickers/strange-05.webp', './stickers/strange-06.webp'];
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
  // Revalidate the editor entrypoints so a new HTML version cannot load stale motion code.
  if(/\/(composer-studio\.js|animate\.js|animate\.css)$/.test(u.pathname)){
    event.respondWith(fetch(event.request,{cache:'no-cache'}).then(res=>res.ok?res:caches.match(event.request).then(hit=>hit||res))
      .catch(()=>caches.match(event.request).then(hit=>hit||caches.match(u.pathname,{ignoreSearch:true}))));
    return;
  }
  event.respondWith(caches.match(event.request,{ignoreSearch:true}).then(hit=>hit||fetch(event.request)));
});
