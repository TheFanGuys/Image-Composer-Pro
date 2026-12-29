// Pages and code: newest copy first, saved copy when offline. Pictures and fonts: saved copy first.
const prefix='icp-shell-',cacheName=prefix+'text-motion-1';
const app=['app.js','app.css','engine.js','text.js','shapes.js','frames.js','tools.js','photo-date.js','store.js','cutout.js','cutout-worker.js','edge-mask.js','sticker-originals.js','meme-offline.js','animate.js','animate-worker.js','animate.css','gifenc.js'].map(f=>'./app/'+f);
const fonts=['archivo-ui','anton-400','bebas-neue-400','oswald-400','oswald-700','archivo-black-400','playfair-display-400','playfair-display-700','permanent-marker-400','bangers-400','pacifico-400','special-elite-400'].map(f=>'./app/fonts/'+f+'.woff2');
const core=['./','./index.html','./app.webmanifest','./icon.svg',...app,...fonts];
const sets=['blackwork','chrome','mashup','night','press','reaction','strange'];
const extra=['./sample-expedition.webp','./animate-sample.mp4','./meme-catalog.json','./meme-vault.html','./legacy-composer.html','./apple-touch-icon.png','./icon-192.png','./icon-512.png','./emoji/index.json','./icons/fill.json','./icons/bold.json','./icons/work.json','./icons/faith.json',...Array.from({length:18},(_,i)=>'./stickers/faith-'+String(i+1).padStart(2,'0')+'.webp'),'./emoji/states.json','./emoji/us.json','./emoji/us-small-00.webp',...'ak al ar az ca co ct dc de fl ga hi ia id il in ks ky la ma md me mi mn mo ms mt nc nd ne nh nj nm nv ny oh ok or pa ri sc sd tn tx ut va vt wa wi wv wy'.split(' ').map(k=>'./emoji/us/'+k+'.webp'),'./emoji/state-small-00.webp','./emoji/state-full-00.webp',...Array.from({length:30},(_,i)=>String(i).padStart(2,'0')).flatMap(n=>['./emoji/small-'+n+'.webp','./emoji/full-'+n+'.webp']),...sets.flatMap(s=>[1,2,3,4,5,6].map(n=>'./stickers/'+s+'-0'+n+'.webp'))];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(cacheName).then(async c=>{await c.addAll(core.map(u=>new Request(u,{cache:'reload'})));
  // One picture failing on a weak signal should not block the whole install.
  await Promise.allSettled(extra.map(async u=>(await c.match(u))||c.add(u)));}));});
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==cacheName)await caches.delete(k);await clients.claim();})()));
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin||!u.pathname.startsWith(new URL(self.registration.scope).pathname))return;
  const kept=()=>caches.match(r,{ignoreSearch:true});
  if(r.mode==='navigate'||/\.(js|css|html|webmanifest)$/.test(u.pathname)){
    e.respondWith((async()=>{try{const res=await fetch(r,r.mode==="navigate"?{}:{cache:"no-cache"});if(res.ok){const copy=res.clone();e.waitUntil(caches.open(cacheName).then(c=>c.put(u.origin+u.pathname,copy)));}return res;}
      catch{return (await kept())||(r.mode==='navigate'?caches.match('./index.html'):Response.error());}})());return;
  }
  // The two biggest packs are saved the first time they are opened.
  e.respondWith(kept().then(hit=>hit||fetch(r).then(res=>{if(res.ok&&/\/(emoji|icons)\//.test(u.pathname)){const copy=res.clone();e.waitUntil(caches.open(cacheName).then(c=>c.put(u.origin+u.pathname,copy)));}return res;})));
});
