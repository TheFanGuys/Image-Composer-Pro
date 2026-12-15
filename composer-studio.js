import {createAnimate} from './animate.js?v=5';
import {loadOfflinePack,importOfflinePack} from './meme-offline.js';
import {stickers} from './sticker-originals.js';
import {put,get,all,id,storage,saveCreation} from './store.js';
import {kinds,valid as validShape,size as shapeSize,paintShape,traceShape} from './shapes-studio4.js';
import {fonts,textDefaults,validText,safeText,textSize,textMatrix,paintText} from './text-layers.js';
import {cutLayer} from './cutout.js';
import {frameStyles,frameDefault,validFrame,paintFrame} from './frames.js';
import {artSizes,reframe,getPalette,imageBlob} from './studio-tools.js';
const $=s=>document.getElementById(s), c=$('stage'), ctx=c.getContext('2d');
const blank=()=>({id:id(),name:'',width:1200,height:900,layers:[]});
const clone=structuredClone;
let scene=blank(), selected=null, undo=[], redo=[], busy=false, timer, pending=Promise.resolve(), ready=false;
let revision=0, savedRevision=0, galleryLimit=24, galleryRequest=0;
const bitmaps=new Map(), assetCache=new Map(), renderMasks=new Map();
const customName=s=>s.name&&s.name!=='Untitled composition'?s.name:'';
const projectTitle=s=>customName(s)||(s.number?'Image '+String(s.number).padStart(3,'0'):'Untitled image');
const status=s=>$('status').textContent=s;
const drawers=[...document.querySelectorAll('[data-drawer]')];
function openDrawer(id){
  if(id==='projectPanel'&&ready){galleryLimit=24;library().catch(()=>status('Could not open saved creations.'));}
  for(const b of drawers)b.setAttribute('aria-pressed',b.dataset.drawer===id);
  for(const panel of document.querySelectorAll('.inspector .drawer'))panel.hidden=panel.id!==id;
  document.body.dataset.panel=id||'';
  document.querySelector('.inspector').scrollTop=0;
  if(id==='photoPanel'&&ready)photoControls();
  if(id==='stickerPanel'&&!$('stickerGrid').childElementCount)showStickers();
  if(id==='framePanel'&&ready)syncFrame();
  if(id==='projectPanel'&&ready)loadVersions().catch(()=>status('Could not load versions.'));
}
for(const b of drawers)b.onclick=()=>openDrawer(document.body.dataset.panel===b.dataset.drawer?'':b.dataset.drawer);
$('closeSheet').onclick=()=>openDrawer('');
$('emptyPhoto').onclick=()=>$('images').click();
$('objectEdit').onclick=()=>{
  const l=layer();if(!l)return;const next=l.text?'textPanel':l.shape?'shapePanel':'inspectPanel';
  openDrawer(document.body.dataset.panel===next?'':next);
};
$('objectDelete').onclick=()=>$('delete').click();
$('objectCopy').onclick=()=>$('duplicate').click();
$('gallery').onclick=()=>openDrawer(document.body.dataset.panel==='projectPanel'?'':'projectPanel');
$('jumpShape').onclick=()=>{openDrawer('shapePanel');$('shapeFill').focus({preventScroll:true});};
const layer=()=>scene.layers.find(x=>x.id===selected);
const cap=(n,a,b)=>Math.min(b,Math.max(a,n));
const settings=['scale','angle','opacity'];
const factors={scale:100,angle:1,opacity:100};
const changeIds=['up','down','duplicate','delete','hide','lock','flip','flipY','fit','cutout','clearMask',...settings];
const selectionHistory=new WeakMap();
function snapshot(){const next=clone(scene);selectionHistory.set(next,selected);return next;}
function checkpoint(){undo.push(snapshot());if(undo.length>45)undo.shift();redo=[];}
function layerImage(l){
  const original=bitmaps.get(l.asset);
  return l.mask?renderMasks.get(l.asset+':'+l.mask+':'+l.feather)||original:original;
}
function layerSize(l){
  if(l.shape)return shapeSize(l.shape);
  if(l.text)return textSize(l.text);
  const im=layerImage(l);return im?[im.width,im.height]:[0,0];
}
const pixel=document.createElement('canvas');pixel.width=pixel.height=1;
const pickCtx=pixel.getContext('2d',{willReadFrequently:true});
function hitAt(p){
  for(let i=scene.layers.length-1;i>=0;i--){
    const l=scene.layers[i];if(l.hidden||l.opacity<=0)continue;
    const [w,h]=layerSize(l),a=l.angle*Math.PI/180;
    const dx=p.x-l.x*c.width,dy=p.y-l.y*c.height;
    const x=(dx*Math.cos(a)+dy*Math.sin(a))/(l.scale*l.flip);
    const y=(-dx*Math.sin(a)+dy*Math.cos(a))/(l.scale*l.flipY);
    if(l.text){
      const [u,v,s,t]=textMatrix(l.text),det=u*t-v*s;
      const xx=(t*x-s*y)/det,yy=(u*y-v*x)/det;
      if(Math.abs(xx)<=w/2&&Math.abs(yy)<=h/2)return l;
    }else if(l.shape){
      traceShape(pickCtx,l.shape);
      // Give narrow outlines a few extra screen pixels for touch selection.
      pickCtx.lineWidth=Math.max(l.shape.line,6*c.width/(c.clientWidth*l.scale));
      pickCtx.lineJoin='round';
      if((l.shape.fill!=='outline'&&pickCtx.isPointInPath(x,y))||
        ((l.shape.border||l.shape.fill==='outline')&&pickCtx.isPointInStroke(x,y)))return l;
    }else if(w&&x>=-w/2&&x<w/2&&y>=-h/2&&y<h/2){
      if(l.photoBorder?.on&&Math.min(w/2-Math.abs(x),h/2-Math.abs(y))<=borderWidth(l,w,h))return l;
      pickCtx.clearRect(0,0,1,1);
      pickCtx.drawImage(layerImage(l),Math.floor(x+w/2),Math.floor(y+h/2),1,1,0,0,1,1);
      if(pickCtx.getImageData(0,0,1,1).data[3]>12)return l;
    }
  }
  return null;
}
function selectionRing(){
  const ring=$('selectionRing'),l=layer(),view=c.getBoundingClientRect();
  ring.hidden=!l||l.hidden||!view.width;if(ring.hidden)return;
  const [w,h]=layerSize(l),parent=c.parentElement.getBoundingClientRect();
  ring.style.left=(view.left-parent.left-c.parentElement.clientLeft+l.x*view.width)+'px';
  ring.style.top=(view.top-parent.top-c.parentElement.clientTop+l.y*view.height)+'px';
  ring.style.width=(w*l.scale*view.width/c.width)+'px';
  ring.style.height=(h*l.scale*view.height/c.height)+'px';
  const matrix=l.text?textMatrix(l.text):null;
  ring.style.transform='translate(-50%,-50%) rotate('+l.angle+'deg)'+(matrix?' scale('+l.flip+','+l.flipY+') matrix('+matrix.join(',')+',0,0)':'');
}
if(typeof ResizeObserver==='function')new ResizeObserver(selectionRing).observe(c);
const basePhotoBorder={on:false,color:'#ffffff',width:3};
function borderWidth(l,w,h){return Math.min(w,h)*(l.photoBorder?.width||3)/100;}
function drawPhotoBorder(ctx,l,w,h){
  if(!l.photoBorder?.on)return;
  const n=borderWidth(l,w,h);
  ctx.fillStyle=l.photoBorder.color;
  ctx.beginPath();ctx.rect(-w/2,-h/2,w,h);ctx.rect(-w/2+n,-h/2+n,w-2*n,h-2*n);
  ctx.fill('evenodd');
}
function render(target,ctx,doc,underlay){
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,target.width,target.height);
  if(underlay)underlay(ctx,target);
  ctx.save();ctx.scale(target.width/doc.width,target.height/doc.height);
  for(const l of doc.layers){
    const im=bitmaps.get(l.asset);
    if(l.hidden||(!im&&!l.shape&&!l.text))continue;
    ctx.save();ctx.translate(l.x*doc.width,l.y*doc.height);ctx.rotate(l.angle*Math.PI/180);
    ctx.scale(l.scale*l.flip,l.scale*l.flipY);ctx.globalAlpha=l.opacity;
    if(l.text){ctx.transform(...textMatrix(l.text),0,0);paintText(ctx,l.text);}
    else if(l.shape)paintShape(ctx,l.shape);
    else {ctx.drawImage(layerImage(l),-im.width/2,-im.height/2);drawPhotoBorder(ctx,l,im.width,im.height);}
    ctx.restore();
  }
  paintFrame(ctx,doc.width,doc.height,doc.frame);
  ctx.restore();
}
function draw(){
  if(c.width!==scene.width)c.width=scene.width;
  if(c.height!==scene.height)c.height=scene.height;
  render(c,ctx,scene);selectionRing();
}
function setIconState(id,on,offLabel,onLabel){
  const button=$(id),[off,active]=button.querySelectorAll('svg'),label=on?onLabel:offLabel;
  button.title=label;button.setAttribute('aria-label',label);
  off.toggleAttribute('hidden',on);active.toggleAttribute('hidden',!on);
}
function sync(){
  draw();const l=layer(), items=$('layers');
  $('empty').hidden=!!scene.layers.length;
  $('export').disabled=!scene.layers.length;
  $('dimensions').textContent=scene.width+' × '+scene.height+' px';
  $('undo').disabled=!undo.length;$('redo').disabled=!redo.length;
  setIconState('hide',!!l?.hidden,'Hide layer','Show layer');
  setIconState('lock',!!l?.locked,'Lock layer','Unlock layer');
  for(const k of changeIds)$(k).disabled=!l||(l.locked&&!['lock','hide'].includes(k));
  for(const k of settings)if(l)$(k).value=l[k]*factors[k];
  $('cutout').disabled||=!!(l?.shape||l?.text);
  $('layerControls').hidden=!l;
  $('objectBar').hidden=!l;
  $('objectName').textContent=l?.name??'';
  $('objectType').textContent=l?(l.locked?'LOCKED · ':l.hidden?'HIDDEN · ':'')+(l.text?'TEXT':l.shape?'SHAPE':'PHOTO'):'';
  $('inspectName').textContent=l?.name??'';
  $('objectDelete').disabled=!l||l.locked;
  $('objectCopy').disabled=!l||l.locked;
  $('objectEdit').disabled=!l;
  $('objectEdit').lastElementChild.textContent='Edit';
  $('docName').textContent=projectTitle(scene);
  if(!l&&document.body.dataset.panel==='inspectPanel')openDrawer('');
  $('photoOnly').hidden=!l||!!(l.shape||l.text);
  $('jumpText').hidden=!l?.text;
  syncText(l);
  syncPhotoBorder(l);
  $('noLayers').hidden=!!l;
  $('shapeHint').hidden=!!l?.shape;
  $('jumpShape').hidden=!l?.shape;
  syncShape(l);
  syncShapeTransform(l);
  refreshOpenPalettes();
  photoControls();syncFrame();
  $('clearMask').disabled=!l?.mask||l.locked;
  $('replacePhoto').disabled=!l||l.locked;
  if(document.body.dataset.panel==='resizePanel')resizeProof();
  if(document.body.dataset.panel==='exportPanel')queueExport();
  const buttons=[...scene.layers].reverse().map(x=>{
    const b=document.createElement('button');b.textContent=x.name+(x.hidden?' · hidden':'')+(x.locked?' · locked':'');
    b.setAttribute('aria-pressed',x.id===selected);b.onclick=()=>{selected=x.id;sync();};return b;
  });
  items.replaceChildren(...buttons);
}
function saveBadge(text){$('saveState').textContent=text;$('miniSave').textContent=text==='Autosaved on this device'?'Saved on device':text==='Autosave on'?'Local workspace':text;}
function saveFailure(){saveBadge('Not saved');status('Autosave failed. Try Save now or back up this project.');}
function schedule(){
  if(!ready)return;
  revision++;saveBadge('Saving…');
  clearTimeout(timer);timer=setTimeout(()=>persist().catch(saveFailure),180);
}
function thumbnail(){
  if(!scene.layers.length)return '';
  const mini=document.createElement('canvas'), q=Math.min(1,220/Math.max(c.width,c.height));
  mini.width=Math.max(1,Math.round(c.width*q));mini.height=Math.max(1,Math.round(c.height*q));
  mini.getContext('2d').drawImage(c,0,0,mini.width,mini.height);
  return mini.toDataURL('image/webp',.72);
}
function persist(png=null){
  clearTimeout(timer);const record=clone(scene), at=revision;
  try{record.thumbnail=thumbnail();}catch{record.thumbnail='';}
  const write=pending.catch(()=>{}).then(async()=>{
    const saved=await saveCreation({...record,updated:Date.now()},png);
    if(scene.id===record.id){
      scene.number=saved.number;
      $('name').placeholder=scene.number?projectTitle({...scene,name:''}):'Auto-numbered if blank';
      savedRevision=Math.max(savedRevision,at);
      if(savedRevision===revision)saveBadge(record.layers.length?'Autosaved on this device':'Autosave on');$('docName').textContent=projectTitle(scene);
    }
    if(!$('projectPanel').hidden)library().catch(()=>{});
  });
  pending=write;return write;
}
function flushAutosave(){
  if(ready&&savedRevision!==revision)persist().catch(saveFailure);
}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flushAutosave();});
window.addEventListener('pagehide',flushAutosave);
function changed(){sync();schedule();}
function syncPhotoBorder(l){
  const visible=!!l&&!l.shape&&!l.text,b=l?.photoBorder||basePhotoBorder;
  $('photoBorder').hidden=!visible;
  $('photoBorderOptions').hidden=!b.on;
  $('photoBorderOn').checked=b.on;
  if($('photoBorderColor').value!==b.color)$('photoBorderColor').value=b.color;
  if(Number($('photoBorderWidth').value)!==b.width)$('photoBorderWidth').value=b.width;
  $('photoBorderValue').textContent=b.width+'%';
  for(const key of ['photoBorderOn','photoBorderColor','photoBorderWidth'])$(key).disabled=!visible||l.locked;
}
const validPhotoBorder=b=>b&&typeof b.on==='boolean'&&typeof b.color==='string'&&/^#[0-9a-f]{6}$/i.test(b.color)&&Number.isInteger(b.width)&&b.width>=1&&b.width<=20;
function setPhotoBorder(field,value,historyStep=true){
  const l=layer();if(!l||l.shape||l.text||l.locked||busy)return;
  const b=l.photoBorder||basePhotoBorder;if(b[field]===value)return;
  if(historyStep)checkpoint();l.photoBorder={...b,[field]:value};changed();
}
$('photoBorderOn').onchange=e=>setPhotoBorder('on',e.target.checked);
$('photoBorderColor').onchange=e=>setPhotoBorder('color',e.target.value);
let borderDrag=false;
$('photoBorderWidth').onpointerdown=()=>{borderDrag=false;};
$('photoBorderWidth').oninput=e=>{setPhotoBorder('width',Number(e.target.value),!borderDrag);borderDrag=true;};
$('photoBorderWidth').onchange=()=>{borderDrag=false;};
$('photoBorderWidth').onkeydown=()=>{borderDrag=false;};
function mutate(fn){const l=layer();if(!l||busy||!ready)return;checkpoint();fn(l);changed();}
async function decode(blob){
  const u=URL.createObjectURL(blob);
  try{const im=new Image();im.src=u;await im.decode();if(!im.naturalWidth||im.naturalWidth*im.naturalHeight>42e6)throw Error('Image is too large for this editor. Resize it first.');return im;}
  finally{URL.revokeObjectURL(u);}
}
async function openProject(record){
  for(const asset of new Set(record.layers.filter(l=>!l.shape&&!l.text).flatMap(l=>l.mask?[l.asset,l.mask,...(l.rawMask?[l.rawMask]:[])]:[l.asset])))if(!bitmaps.has(asset)){
    const blob=await get('assets',asset);if(!blob)throw Error('A saved image is missing.');
    bitmaps.set(asset,await decode(blob));assetCache.set(asset,blob);
  }
  for(const l of record.layers)makeMaskBitmap(l);
  scene=clone(record);delete scene.updated;delete scene.thumbnail;savedRevision=revision;saveBadge(scene.layers.length?'Autosaved on this device':'Autosave on');selected=scene.layers.at(-1)?.id??null;
  $('name').value=customName(scene);$('name').placeholder=scene.number?projectTitle({...scene,name:''}):'Auto-numbered if blank';undo=[];redo=[];sync();
}
async function library(){
  const version=++galleryRequest;
  const records=(await all('projects')).filter(x=>x&&typeof x==='object'&&Array.isArray(x.layers)&&(x.layers.length||customName(x))).sort((a,b)=>b.updated-a.updated);
  if(version!==galleryRequest)return;
  const q=$('projectSearch').value.trim().toLowerCase(), results=records.filter(p=>projectTitle(p).toLowerCase().includes(q));
  $('projectCount').textContent=records.length+' saved';
  $('projectEmpty').textContent=q?'No matching creations.':'Your creations will appear here as you work.';
  $('projectEmpty').hidden=!!results.length;
  $('projectMore').hidden=results.length<=galleryLimit;
  $('projects').replaceChildren(...results.slice(0,galleryLimit).map(p=>{
    const b=document.createElement('button');b.className='projectCard';b.setAttribute('aria-label',projectTitle(p));
    if(p.id===scene.id)b.setAttribute('aria-current','true');
    if(/^data:image\/(webp|png);base64,/.test(p.thumbnail||'')){
      const im=document.createElement('img');im.src=p.thumbnail;im.alt='';im.loading='lazy';b.append(im);
    } else {const placeholder=document.createElement('span');placeholder.className='projectThumb';placeholder.textContent='▧';placeholder.setAttribute('aria-hidden','true');b.append(placeholder);}
    const caption=document.createElement('span');caption.className='projectTitle';caption.textContent=projectTitle(p);b.append(caption);
    b.onclick=()=>run(async()=>{if(p.id!==scene.id){await persist();await openProject(await get('projects',p.id));await persist();}status('Project opened.');openDrawer('');});
    return b;
  }));
}
$('projectSearch').oninput=()=>{galleryLimit=24;library().catch(()=>{});};
$('projectMore').onclick=()=>{galleryLimit+=24;library().catch(()=>{});};
async function run(job){
  if(busy||!ready)return;
  busy=true;try{await job();}catch(e){status(e.message||'Could not complete this action.');}finally{busy=false;}
}
const fit=l=>{const [w,h]=layerSize(l);const [a,b,d,e]=l.text?textMatrix(l.text):[1,0,0,1];l.scale=Math.min(20,scene.width/(Math.abs(a)*w+Math.abs(d)*h),scene.height/(Math.abs(b)*w+Math.abs(e)*h));l.x=l.y=.5;};
function makeLayer(asset,name){const l={id:id(),asset,name,x:.5,y:.5,scale:1,angle:0,opacity:1,flip:1,flipY:1,hidden:false,locked:false};fit(l);if(scene.layers.length)l.scale*=.62;return l;}
async function importPhotos(files){
  if(!files.length)return;
  if(scene.layers.length+files.length>50)throw Error('This project can hold up to 50 layers.');
  const prepared=[];
  for(const f of files){
    if(f.size>30*1024*1024)throw Error('Use images smaller than 30 MB.');
    const im=await decode(f), key=id();prepared.push([f,im,key]);
  }
  await storage('assets','readwrite',t=>{for(const [f,,key] of prepared)t.put(f,key);return t.count();});
  checkpoint();
  for(const [f,im,key] of prepared){assetCache.set(key,f);bitmaps.set(key,im);const l=makeLayer(key,f.name);scene.layers.push(l);selected=l.id;}
  changed();await persist();status(files.length+' image'+(files.length===1?'':'s')+' added.');await library();
}
$('images').onchange=e=>{const files=[...e.target.files];e.target.value='';run(async()=>{await importPhotos(files);if(files.length)openDrawer('');});};
$('name').oninput=()=>{scene.name=$('name').value.trim();schedule();};
$('save').onclick=()=>run(async()=>{await persist();await library();status('Saved on this device.');});
$('new').onclick=()=>run(async()=>{await persist();await openProject(blank());await persist();await library();openDrawer('');status('New composition.');});
function undoRedo(from,to){if(!from.length||busy)return;to.push(snapshot());const number=scene.number;scene=from.pop();scene.number=number;selected=selectionHistory.get(scene)??scene.layers.at(-1)?.id??null;$('name').value=customName(scene);$('name').placeholder=scene.number?projectTitle({...scene,name:''}):'Auto-numbered if blank';changed();}
$('undo').onclick=()=>undoRedo(undo,redo);$('redo').onclick=()=>undoRedo(redo,undo);
$('hide').onclick=()=>mutate(l=>l.hidden=!l.hidden);$('lock').onclick=()=>mutate(l=>l.locked=!l.locked);
$('flip').onclick=()=>mutate(l=>l.flip*=-1);$('flipY').onclick=()=>mutate(l=>l.flipY*=-1);$('fit').onclick=()=>mutate(fit);
$('duplicate').onclick=()=>{if(scene.layers.length>=50)return status('This project already has 50 layers.');
  mutate(l=>{const n={...l,id:id(),x:l.x+.03,y:l.y+.03};scene.layers.splice(scene.layers.indexOf(l)+1,0,n);selected=n.id;});};
$('delete').onclick=()=>mutate(l=>{scene.layers=scene.layers.filter(x=>x!==l);selected=scene.layers.at(-1)?.id??null;});
for(const [key,step] of [['up',1],['down',-1]])$(key).onclick=()=>mutate(l=>{
  const i=scene.layers.indexOf(l),j=i+step;if(j>=0&&j<scene.layers.length)[scene.layers[i],scene.layers[j]]=[scene.layers[j],scene.layers[i]];
});
const shapeTransforms={shapeScale:'scale',shapeAngle:'angle'};
const shapeSteps={
  shapeSmaller:l=>{l.scale=cap(l.scale/1.15,.005,20);},
  shapeLarger:l=>{l.scale=cap(l.scale*1.15,.005,20);},
  shapeLeft:l=>{l.angle=wrapAngle(l.angle-15);},
  shapeRight:l=>{l.angle=wrapAngle(l.angle+15);}
};
const wrapAngle=a=>((a+180)%360+360)%360-180;
function syncShapeTransform(l){
  $('shapeTransform').hidden=!l?.shape;if(!l?.shape)return;
  $('shapeScale').max=Math.max(500,Math.ceil(l.scale*100));
  $('shapeSizeReadout').textContent=Math.round(l.scale*100)+'%';
  $('shapeAngleReadout').textContent=Math.round(l.angle)+'°';
  for(const [key,k] of Object.entries(shapeTransforms)){$(key).disabled=l.locked;$(key).value=l[k]*factors[k];}
  for(const key of Object.keys(shapeSteps))$(key).disabled=l.locked;
}
for(const [key,fn] of Object.entries(shapeSteps))$(key).onclick=()=>{if(layer()?.shape&&!layer().locked)mutate(fn);};
for(const [key,k] of [...settings.map(k=>[k,k]),...Object.entries(shapeTransforms)]){
  const target=$(key),canEdit=()=>!busy&&!layer()?.locked&&!!layer()&&(!Object.hasOwn(shapeTransforms,key)||!!layer().shape);
  target.onpointerdown=()=>{if(canEdit())checkpoint();};
  target.onkeydown=e=>{if(canEdit()&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','PageUp','PageDown'].includes(e.key))checkpoint();};
  target.oninput=()=>{if(canEdit()){layer()[k]=Number(target.value)/factors[k];changed();}};
}
// Keep the browser's scroll and zoom gestures outside the active canvas.
function isolateTouch(e){
  if(layer()&&!layer().locked&&!busy&&e.cancelable)e.preventDefault();
}
for(const event of ['touchmove','gesturestart','gesturechange'])c.addEventListener(event,isolateTouch,{passive:false});
const pts=new Map();let prev=null, moved=false, emptyTouch=false;
const point=e=>{const r=c.getBoundingClientRect();return {x:(e.clientX-r.left)*c.width/r.width,y:(e.clientY-r.top)*c.height/r.height};};
function geometry(){
  const [a,b]=pts.values();return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y),t:Math.atan2(b.y-a.y,b.x-a.x)}:{...a,d:0,t:0};
}
c.onpointerdown=e=>{
  if(busy||pts.size===2||e.button!==0)return;
  if(e.cancelable)e.preventDefault();
  const p=point(e);
  if(!pts.size){
    moved=false;const hit=hitAt(p);emptyTouch=!hit;
    if(hit){
      const last=layer();selected=hit.id;
      const panel=document.body.dataset.panel;
      if(last?.id!==hit.id&&['textPanel','shapePanel','inspectPanel'].includes(panel))
        openDrawer(hit.text?'textPanel':hit.shape?'shapePanel':'inspectPanel');
      sync();
    }else if(document.body.dataset.panel!=='projectPanel'){
      selected=null;if(document.body.dataset.panel==='inspectPanel')openDrawer('');sync();
    }
  }
  c.setPointerCapture(e.pointerId);pts.set(e.pointerId,p);prev=geometry();
};
c.onpointermove=e=>{
  if(!pts.has(e.pointerId))return;
  pts.set(e.pointerId,point(e));
  const g=geometry(),l=layer();
  if(!l||l.locked||(emptyTouch&&pts.size<2&&!moved))return;
  if(!moved){
    const threshold=2*c.width/c.clientWidth;
    if(Math.hypot(g.x-prev.x,g.y-prev.y)<threshold&&Math.abs(g.d-prev.d)<threshold&&Math.abs(g.t-prev.t)<.02)return;
    checkpoint();moved=true;
  }
  if(prev.d>1&&g.d>1){
    const ratio=cap(l.scale*g.d/prev.d,.005,20)/l.scale,rad=g.t-prev.t,dx=l.x*c.width-prev.x,dy=l.y*c.height-prev.y;
    l.x=(g.x+ratio*(dx*Math.cos(rad)-dy*Math.sin(rad)))/c.width;l.y=(g.y+ratio*(dx*Math.sin(rad)+dy*Math.cos(rad)))/c.height;
    l.scale*=ratio;l.angle=wrapAngle(l.angle+rad*180/Math.PI);
  }else{l.x+=(g.x-prev.x)/c.width;l.y+=(g.y-prev.y)/c.height;}
  draw();syncShapeTransform(l);if(l.text)syncText(l);prev=g;schedule();
};
c.onpointerup=c.onpointercancel=c.onlostpointercapture=e=>{
  if(!pts.delete(e.pointerId))return;
  prev=pts.size?geometry():null;
  if(!pts.size&&moved)changed();
};
function download(blob,name){
  const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000);
}
let lastImage=null;
const shareData=file=>({files:[file]});
function canShareFile(file){
  try{return typeof navigator.share==='function'&&navigator.canShare?.(shareData(file))===true;}
  catch{return false;}
}
function imageMenu(file){lastImage=file;$('imageShare').hidden=!canShareFile(file);$('imageActions').showModal();}
$('imageClose').onclick=()=>$('imageActions').close();
$('imageDownload').onclick=()=>{if(lastImage)download(lastImage,lastImage.name);$('imageActions').close();};
$('imageShare').onclick=async()=>{
  if(!lastImage)return;
  try{await navigator.share(shareData(lastImage));$('imageActions').close();}
  catch(e){if(e.name==='AbortError')$('imageActions').close();else {$('imageShare').hidden=true;}}
};
const dataURL=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(b);});
$('backup').onclick=()=>run(async()=>{
  const snapshot=clone(scene), assets={};
  for(const key of new Set(snapshot.layers.filter(x=>!x.shape&&!x.text).flatMap(x=>x.mask?[x.asset,x.mask,...(x.rawMask?[x.rawMask]:[])]:[x.asset])))assets[key]=await dataURL(assetCache.get(key));
  download(new Blob([JSON.stringify({format:'icp-project',version:1,scene:snapshot,assets})],{type:'application/json'}),'composition-backup.json');status('Project backup exported.');
});
const inlineImage=/^data:image\/[a-z0-9.+-]+;base64,/i;
async function restoreImport(file){
  if(!file||file.size>160*1024*1024)throw Error('Backup file is missing or too large.');
  const p=JSON.parse(await file.text());let record,assets;
  if(p?.format==='icp-project'&&p.version===1){record=p.scene;assets=p.assets;}
  else if(Array.isArray(p?.L)&&p.L.length===2&&p.w&&p.h){
    record={...blank(),width:p.w,height:p.h,name:'Restored classic project'}; assets={};
    for(const a of p.L.filter(Boolean)){const key=id();assets[key]=a.src;record.layers.push({asset:key,name:'Classic layer',x:a.x/p.w,y:a.y/p.h,scale:a.scale,angle:a.angle,opacity:a.opacity,flip:a.fx,flipY:a.fy,hidden:!!a.hidden,locked:false});}
  }else throw Error('Not an Image Composer backup.');
  if(!record||!assets||typeof assets!=='object'||typeof record.name!=='string'||!Array.isArray(record.layers)||record.layers.length>50||
    ![record.width,record.height].every(x=>Number.isInteger(x)&&x>=1&&x<=6000)||record.width*record.height>28e6)throw Error('Invalid canvas or layer count.');
  const prepared=new Map(), clean={...blank(),name:record.name.slice(0,100),width:record.width,height:record.height};
  if(validFrame(record.frame))clean.frame={...record.frame};
  for(const v of record.layers){
    if(!v||typeof v.name!=='string'||(v.text?v.shape||!validText(v.text):v.shape?!validShape(v.shape):typeof v.asset!=='string'||!Object.hasOwn(assets,v.asset))||
      ![v.x,v.y,v.scale,v.angle,v.opacity].every(Number.isFinite)||v.scale<=0||v.scale>20||v.opacity<0||v.opacity>1||
      Math.abs(v.x)>1000||Math.abs(v.y)>1000||![1,-1].includes(v.flip)||![1,-1].includes(v.flipY))throw Error('Invalid layer in backup.');
    if(v.text){
      const {name,x,y,scale,angle,opacity,flip,flipY,hidden,locked}=v;
      clean.layers.push({id:id(),name:name.slice(0,160),x,y,scale,angle,opacity,flip,flipY,hidden:!!hidden,locked:!!locked,text:safeText(v.text)});
      continue;
    }
    if(v.shape){
      const {name,x,y,scale,angle,opacity,flip,flipY,hidden,locked}=v;
      const {kind,fill,color,end,stroke,line,direction,border}=v.shape;
      clean.layers.push({id:id(),name:name.slice(0,160),x,y,scale,angle,opacity,flip,flipY,hidden:!!hidden,locked:!!locked,shape:{kind,fill,color,end,stroke,line,direction,border}});
      continue;
    }
    if(v.mask!=null&&(typeof v.mask!=='string'||!Object.hasOwn(assets,v.mask)||!Number.isFinite(v.feather)||v.feather<0||v.feather>5))throw Error('Invalid mask in backup.');
    if(v.rawMask!=null&&(!v.mask||typeof v.rawMask!=='string'||!Object.hasOwn(assets,v.rawMask)))throw Error('Invalid editable mask in backup.');
    for(const key of (v.mask?[v.asset,v.mask,...(v.rawMask?[v.rawMask]:[])]:[v.asset]))if(!prepared.has(key)){
      const src=assets[key];if(typeof src!=='string'||!inlineImage.test(src))throw Error('Backup contains a nonlocal image reference.');
      const blob=await (await fetch(src)).blob();if(blob.size>30*1024*1024)throw Error('Backup image is too large.');
      prepared.set(key,{key:id(),blob,im:await decode(blob)});
    }
    const {name,x,y,scale,angle,opacity,flip,flipY,hidden,locked}=v;
    clean.layers.push({id:id(),asset:prepared.get(v.asset).key,name:name.slice(0,160),...(validPhotoBorder(v.photoBorder)?{photoBorder:{on:v.photoBorder.on,color:v.photoBorder.color,width:v.photoBorder.width}}:{}),...(v.mask?{mask:prepared.get(v.mask).key,feather:v.feather,...(v.rawMask?{rawMask:prepared.get(v.rawMask).key,...(v.edgeSettings&&[v.edgeSettings.smooth,v.edgeSettings.feather].every(x=>Number.isFinite(x)&&x>=0&&x<=5)?{edgeSettings:{smooth:v.edgeSettings.smooth,feather:v.edgeSettings.feather}}:{})}:{})}:{}),x,y,scale,angle,opacity,flip,flipY,hidden:!!hidden,locked:!!locked});
  }
  await persist();
  for(const {key,blob,im} of prepared.values()){bitmaps.set(key,im);assetCache.set(key,blob);}
  await storage('assets','readwrite',t=>{for(const {key,blob} of prepared.values())t.put(blob,key);return t.count();});
  await openProject(clean);await persist();await library();status('Backup restored as a separate project.');
}
$('restore').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)run(()=>restoreImport(f));};
const shapeFields={shapeFill:'fill',shapeColor:'color',shapeEnd:'end',shapeStroke:'stroke',shapeWidth:'line',shapeDirection:'direction',shapeBorder:'border'};
function syncShape(l){
  const s=l?.shape;$('shapeStyle').hidden=!s;if(!s)return;
  for(const [key,field] of Object.entries(shapeFields)){
    const e=$(key);e.disabled=l.locked;
    if(e.type==='checkbox')e.checked=s[field];else if(e.value!==String(s[field]))e.value=s[field];
  }
  $('shapeFillOptions').hidden=s.fill==='outline';$('shapeGradientOptions').hidden=s.fill!=='gradient';
  $('shapeBorderOption').hidden=s.fill==='outline';$('shapeStrokeOptions').hidden=s.fill!=='outline'&&!s.border;
}
for(const [kind,name] of Object.entries(kinds))$('shapeKind').add(new Option(name,kind));
$('addShape').onclick=()=>{
  if(!ready||busy)return;
  if(scene.layers.length>=50)return status('This project can hold up to 50 layers.');
  const kind=$('shapeKind').value;
  checkpoint();
  const l={id:id(),name:kinds[kind],x:.5,y:.5,angle:0,opacity:1,flip:1,flipY:1,hidden:false,locked:false,
    shape:{kind,fill:'solid',color:'#f3c269',end:'#e65979',stroke:'#ffffff',border:false,line:6,direction:0}};
  const [w,h]=shapeSize(l.shape);l.scale=Math.min(scene.width*.36/w,scene.height*.36/h);
  scene.layers.push(l);selected=l.id;changed();status(l.name+' added.');
};
const styleEdits=new Map();
for(const [key,field] of Object.entries(shapeFields)){
 const e=$(key);
 function style(){
  const l=layer();if(!l?.shape||l.locked||busy)return;
  const val=e.type==='checkbox'?e.checked:e.type==='range'?Number(e.value):e.value;
  if(val===l.shape[field])return;
  if(styleEdits.get(key)!==l.id){checkpoint();styleEdits.set(key,l.id);}
  l.shape={...l.shape,[field]:val};changed();
 }
 e.addEventListener('input',style);
 e.addEventListener('change',()=>{style();styleEdits.delete(key);});
 e.addEventListener('blur',()=>styleEdits.delete(key));
}
const typeFields=[...Object.keys(textDefaults),'scale','angle'];
for(const [key,[label,family]] of Object.entries(fonts)){
  const option=new Option(label,key);option.style.fontFamily=family;$('type-font').append(option);
}
const typeEdits=new Map();
function syncText(l){
  const t=l?.text;
  $('textHint').hidden=!!t;$('textControls').hidden=!t;$('textControls').disabled=!t||l.locked;
  if(!t)return;
  for(const key of typeFields){
    const el=$('type-'+key), val=key==='scale'?Math.round(l.scale*100):key==='angle'?Math.round(l.angle):t[key];
    if(el.type==='checkbox')el.checked=val;
    else if((el.type!=='number'||document.activeElement!==el)&&el.value!==String(val))el.value=val;
    const out=$('value-'+key);if(out)out.value=val+el.dataset.unit;
  }
  $('typeGradient').hidden=t.fill!=='gradient';
  $('typeTextureAmount').hidden=t.texture==='none';
}
function editText(key,el){
  const l=layer();if(!l?.text||l.locked||busy)return;
  if(el.type==='number'&&(!el.value||!el.validity.valid))return;
  const v=el.type==='checkbox'?el.checked:['range','number'].includes(el.type)?Number(el.value):el.value;
  const current=key==='scale'?l.scale*100:key==='angle'?l.angle:l.text[key];
  if(v===current)return;
  if(typeEdits.get(key)!==l.id){checkpoint();typeEdits.set(key,l.id);}
  if(key==='scale')l.scale=v/100;
  else if(key==='angle')l.angle=v;
  else {
    const next={...l.text,[key]:v};
    if(!validText(next))return;
    l.text=next;
    if(key==='value')l.name=v.trim().replace(/\s+/g,' ').slice(0,65)||'Text';
  }
  changed();
}
for(const key of typeFields){
  const el=$('type-'+key);
  el.oninput=()=>editText(key,el);
  el.onchange=()=>{editText(key,el);typeEdits.delete(key);};
  el.onblur=()=>{typeEdits.delete(key);if(el.type==='number'&&layer()?.text)el.value=layer().text.size;};
  el.onpointerdown=()=>typeEdits.delete(key);
}
$('jumpText').onclick=()=>openDrawer('textPanel');
$('addText').onclick=()=>{
  if(!ready||busy)return;
  if(scene.layers.length>=50){status('This project already has 50 layers.');return;}
  checkpoint();
  const t={...textDefaults,size:Math.round(cap(scene.width*.08,24,250))};
  const l={id:id(),name:t.value,text:t,x:.5,y:.5,scale:1,angle:0,opacity:1,flip:1,flipY:1,hidden:false,locked:false};
  scene.layers.push(l);selected=l.id;openDrawer('textPanel');changed();
  const el=$('type-value');el.focus({preventScroll:true});el.select();
};
async function loadSample(){
  const blob=await (await fetch('./sample-expedition.webp')).blob(), im=await decode(blob), key=id();
  await persist();await put('assets',key,blob);assetCache.set(key,blob);bitmaps.set(key,im);
  const doc={...blank(),name:'Desert Field Notes',width:1080,height:1350};
  const base=(name,x,y,scale=1)=>({id:id(),name,x,y,scale,angle:0,opacity:1,flip:1,flipY:1,hidden:false,locked:false});
  const photo={...base('Canyon photograph',.5,.5,Math.max(1080/im.width,1350/im.height)),asset:key,locked:true};
  const line=(name,value,x,y,size,color,bold=true,font='clean')=>({...base(name,x,y),text:{...textDefaults,value,size,color,bold,font}});
  const stamp=line('Series number','F I E L D   N O T E S     /     0 1',.5,.117,25,'#ffdabb');
  const title=line('Desert Roads','DESERT\nROADS',.5,.294,144,'#fff2e0',true,'editorial');
  const deck=line('Route caption','M O N U M E N T   V A L L E Y',.5,.54,24,'#ffe1c3');
  doc.layers=[photo,stamp,title,deck];
  await openProject(doc);selected=title.id;openDrawer('');changed();await persist();status('Sample is editable. Tap any title to select it.');
}
$('loadSample').onclick=$('emptySample').onclick=()=>run(loadSample);

function makeMaskBitmap(l){
 if(!l.mask)return;
 const key=l.asset+':'+l.mask+':'+l.feather;if(renderMasks.has(key))return;
 const im=bitmaps.get(l.asset),mask=bitmaps.get(l.mask),cv=document.createElement('canvas');
 cv.width=im.width;cv.height=im.height;
 const x=cv.getContext('2d'),q=im.width/mask.width;
 if(l.feather>0&&'filter'in x)x.filter='blur('+l.feather*q+'px)';
 x.drawImage(mask,0,0,cv.width,cv.height);if('filter'in x)x.filter='none';
 x.globalCompositeOperation='source-in';x.drawImage(im,0,0);
 renderMasks.set(key,cv);
}
$('cutout').onclick=()=>{const l=layer();if(!l||l.shape||l.text||l.locked||busy)return;
 cutLayer(bitmaps.get(l.asset),bitmaps.get(l.rawMask||l.mask),async(blob,feather,raw,settings)=>{
  const key=id(),rawKey=id(),im=await decode(blob),rawIm=await decode(raw);
  await storage('assets','readwrite',t=>{t.put(blob,key);return t.put(raw,rawKey);});
  assetCache.set(rawKey,raw);bitmaps.set(rawKey,rawIm);assetCache.set(key,blob);bitmaps.set(key,im);
  checkpoint();l.mask=key;l.rawMask=rawKey;l.edgeSettings=settings;l.feather=feather;makeMaskBitmap(l);changed();await persist();status('Cutout applied. Original kept.');
 },l.edgeSettings);
};
$('clearMask').onclick=()=>mutate(l=>{delete l.mask;delete l.rawMask;delete l.edgeSettings;delete l.feather;});
const photoLayer=l=>!l.shape&&!l.text&&bitmaps.has(l.asset);
function populateResize(){
  const select=$('resizePreset');select.replaceChildren(...artSizes.map(([label,w,h])=>new Option(w?label+' · '+w+' × '+h:label,w?w+'x'+h:'')),new Option('Custom','custom'));
  $('resizeW').value=scene.width;$('resizeH').value=scene.height;
  $('resizeMode').value='smart';$('resizeFine').open=false;resizeProof();
}
function resizeTarget(){
  const w=$('resizeW').valueAsNumber,h=$('resizeH').valueAsNumber;
  if(![w,h].every(n=>Number.isInteger(n)&&n>=64&&n<=4096))return null;
  return reframe(scene,w,h,$('resizeMode').value,l=>{const im=bitmaps.get(l.asset);return photoLayer(l)&&im.width*l.scale>=scene.width*.9&&im.height*l.scale>=scene.height*.9;});
}
function resizeProof(){
  const target=resizeTarget(), node=$('resizeProof');$('resizeCopy').disabled=!target||!scene.layers.length;
  node.hidden=!target;
  $('resizeMessage').textContent=!target?'Set each side between 64 and 4,096 px.':!scene.layers.length?'Add a layer before making a copy.':'';
  if(!target)return;
  const q=132/Math.max(target.width,target.height);
  node.width=Math.max(1,Math.round(target.width*q));node.height=Math.max(1,Math.round(target.height*q));
  render(node,node.getContext('2d'),target);
}
$('artboard').onclick=()=>{
  if(!ready||busy)return;
  if(document.body.dataset.panel==='resizePanel')return openDrawer('');
  populateResize();openDrawer('resizePanel');
};
$('resizePreset').onchange=()=>{
  const value=$('resizePreset').value;
  if(value==='custom')$('resizeFine').open=true;
  if(value!=='custom'){const [w,h]=value?value.split('x'):[scene.width,scene.height];$('resizeW').value=w;$('resizeH').value=h;}
  resizeProof();
};
for(const key of ['resizeW','resizeH'])$(key).oninput=()=>{$('resizePreset').value='custom';resizeProof();};
$('resizeMode').onchange=resizeProof;
$('resizeSwap').onclick=()=>{
  const w=$('resizeW').value;$('resizeW').value=$('resizeH').value;$('resizeH').value=w;
  $('resizePreset').value='custom';resizeProof();
};
async function openCopy(doc,suffix){
  await persist();const newDoc={...doc,id:id(),name:(projectTitle(scene).slice(0,68)+' · '+suffix).slice(0,100)};delete newDoc.number;delete newDoc.finishedAt;
  await openProject(newDoc);openDrawer('');await persist();
}
$('resizeCopy').onclick=()=>run(async()=>{
  const doc=resizeTarget();if(!doc||!scene.layers.length)return;
  await openCopy(doc,doc.width+' × '+doc.height);status('Resized copy created. Original unchanged.');
});
$('replacePhoto').onclick=()=>$('replacement').click();
$('replacement').onchange=e=>{
  const f=e.target.files[0], target=layer();e.target.value='';
  if(!f||!target||!photoLayer(target)||target.locked)return;
  run(async()=>{
    if(f.size>30*1024*1024)throw Error('Use an image smaller than 30 MB.');
    const im=await decode(f), before=bitmaps.get(target.asset), key=id();await put('assets',key,f);
    bitmaps.set(key,im);assetCache.set(key,f);
    checkpoint();const masked=!!target.mask;
    target.scale=cap(target.scale*Math.max(before.width,before.height)/Math.max(im.width,im.height),.0001,20);
    target.asset=key;target.name=f.name.slice(0,160);
    for(const k of ['mask','rawMask','edgeSettings','feather'])delete target[k];
    changed();refreshOpenPalettes();
    status(masked?'Photo replaced. The old cutout is available through Undo.':'Photo replaced. Position and rotation kept.');
  });
};

const paletteCache=new Map();
function populatePalette(kind){
  const p=scene.layers.find(x=>photoLayer(x)&&!x.hidden), box=$(kind+'Palette'), info=$(kind+'PaletteNote');
  let colors=[];
  if(p){
    if(!paletteCache.has(p.asset)){
      if(paletteCache.size>=30)paletteCache.delete(paletteCache.keys().next().value);
      paletteCache.set(p.asset,getPalette(bitmaps.get(p.asset)));
    }
    colors=paletteCache.get(p.asset);
  }
  box.hidden=!colors.length;
  const field=kind==='text'?'type-color':'shapeColor', l=layer();
  const canApply=!!(kind==='text'?l?.text:l?.shape)&&!l.locked;
  info.textContent=!colors.length?'Add a visible photo to pull its colors.':canApply?'Tap a swatch to use it as the fill.':'Select a '+kind+' layer to apply a color.';
  box.replaceChildren(...colors.map(hex=>{
    const b=document.createElement('button');b.type='button';b.style.backgroundColor=hex;
    b.title=hex;b.setAttribute('aria-label','Apply '+hex+' to '+kind);b.disabled=!canApply;
    b.setAttribute('aria-pressed',$(field).value===hex);
    b.onclick=()=>{const input=$(field);input.value=hex;input.dispatchEvent(new Event('input'));input.dispatchEvent(new Event('change'));};
    return b;
  }));
}
function refreshOpenPalettes(){
  for(const kind of ['text','shape'])if($(kind+'Palette').closest('details').open){
    const details=$(kind+'Palette').closest('details');
    const key=[scene.layers.find(x=>photoLayer(x)&&!x.hidden)?.asset,layer()?.id,layer()?.locked,$(kind==='text'?'type-color':'shapeColor').value].join('|');
    if(details.dataset.paletteKey!==key){details.dataset.paletteKey=key;populatePalette(kind);}
  }
}
for(const kind of ['text','shape'])$(kind+'Palette').closest('details').ontoggle=refreshOpenPalettes;

const versionKey=source=>'versions:'+source;
let versionRender=0;
async function loadVersions(){
  const pass=++versionRender, source=scene.id;
  const versions=(await get('projects',versionKey(source)))||[];
  if(scene.id!==source||pass!==versionRender)return;
  $('saveVersion').disabled=!scene.layers.length||versions.length>=12;
  $('versionCount').textContent=versions.length+'/12';
  const options=versions.map(v=>{
    const line=document.createElement('div');line.className='versionCard';
    const image=document.createElement('img');image.src=v.thumbnail;image.alt='';
    const caption=document.createElement('div'), name=document.createElement('strong'), date=document.createElement('time');
    name.textContent=v.name;date.dateTime=new Date(v.created).toISOString();
    date.textContent=new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}).format(v.created);caption.append(name,date);
    const btn=document.createElement('button');btn.type='button';btn.textContent='Open copy';btn.setAttribute('aria-label','Open copy of '+v.name);
    btn.onclick=()=>run(async()=>{await openCopy(v.doc,v.name);status('Version opened as a separate project.');});
    const remove=document.createElement('button');remove.type='button';remove.textContent='Remove';remove.setAttribute('aria-label','Remove version '+v.name);
    remove.onclick=()=>run(async()=>{
      if(!confirm('Remove the saved version “'+v.name+'”? This does not change your current project.'))return;
      const latest=(await get('projects',versionKey(source)))||[];
      await put('projects',versionKey(source),latest.filter(x=>x.created!==v.created));
      await loadVersions();status('Saved version removed.');
    });
    const actions=document.createElement('div');actions.className='versionActions';actions.append(btn,remove);
    line.append(image,caption,actions);return line;
  });
  $('versionList').replaceChildren(...options);
}
$('saveVersion').onclick=()=>run(async()=>{
  if(!scene.layers.length)return;const key=versionKey(scene.id), versions=(await get('projects',key))||[];
  if(versions.length>=12)throw Error('Remove a saved version before adding another.');
  const doc=clone(scene), name=$('versionName').value.trim()||('Version '+(versions.length+1));
  await put('projects',key,[{doc,name,thumbnail:thumbnail(),created:Date.now()},...versions]);
  $('versionName').value='';await loadVersions();status(name+' saved on this device.');
});

const mime={png:'image/png',jpeg:'image/jpeg',webp:'image/webp'};
const descriptions={png:'Lossless, with transparency. Best for graphics.',jpeg:'Smaller photo file. Transparent areas become white.',webp:'Compact, with transparency when supported.'};
let exportFormat='png',exportRev=0, exportTimer,preparedExport=null;
function exportOptions(){
  const multiplier=Number($('exportScale').value);
  return [Math.max(1,Math.round(scene.width*multiplier)),Math.max(1,Math.round(scene.height*multiplier)),Number($('exportQuality').value)/100];
}
function queueExport(){
  const token=++exportRev;clearTimeout(exportTimer);preparedExport=null;
  const [w,h,q]=exportOptions(),fmt=exportFormat;
  $('formatNote').textContent=descriptions[fmt];$('exportQualityRow').hidden=fmt==='png';$('exportQualityValue').value=Math.round(q*100)+'%';
  $('exportSize').textContent=w+' × '+h+' px';$('saveImage').disabled=true;$('shareImage').hidden=true;
  const estimate=$('exportEstimate');
  if(!scene.layers.length){estimate.textContent='Add a layer first.';return;}
  if(w>8192||h>8192||w*h>16e6){estimate.textContent='Choose a smaller size.';return;}
  estimate.textContent='Preparing…';
  exportTimer=setTimeout(async()=>{
    try{
      const target=document.createElement('canvas');target.width=w;target.height=h;
      const g=target.getContext('2d');if(!g)throw Error('This size isn’t supported on this device.');
      render(target,g,scene);
      if(fmt==='jpeg'){g.globalCompositeOperation='destination-over';g.fillStyle='#fff';g.fillRect(0,0,w,h);}
      const blob=await imageBlob(target,mime[fmt],q);
      if(token!==exportRev)return;
      if(blob.type!==mime[fmt])throw Error('This browser cannot export '+fmt.toUpperCase()+'. Choose another format.');
      const name=projectTitle(scene).replace(/[\\/:*?"<>|]/g,'-');
      preparedExport=new File([blob],name+'.'+(fmt==='jpeg'?'jpg':fmt),{type:blob.type});
      estimate.textContent=blob.size>=1e6?(blob.size/1e6).toFixed(1)+' MB':Math.max(1,Math.round(blob.size/1000))+' KB';
      $('saveImage').disabled=false;$('shareImage').hidden=!canShareFile(preparedExport);
    }catch(e){if(token===exportRev)estimate.textContent=e.message;}
  },140);
}
$('export').onclick=()=>{
  if(!ready||busy||!scene.layers.length)return;
  if(document.body.dataset.panel==='exportPanel')return openDrawer('');
  openDrawer('exportPanel');queueExport();
};
for(const button of document.querySelectorAll('[data-format]'))button.onclick=()=>{
  exportFormat=button.dataset.format;
  for(const b of document.querySelectorAll('[data-format]'))b.setAttribute('aria-pressed',b===button);
  queueExport();
};
$('exportScale').onchange=queueExport;
$('exportQuality').oninput=queueExport;
function exportSaved(file){
  persist(file.type==='image/png'&&$('exportScale').value==='1'?file:null).catch(saveFailure);
}
$('saveImage').onclick=()=>{
  const file=preparedExport;if(!file)return;
  download(file,file.name);exportSaved(file);status(file.name+' exported.');
};
$('shareImage').onclick=async()=>{
  const file=preparedExport;if(!file)return;
  try{await navigator.share(shareData(file));exportSaved(file);status(file.name+' shared.');}
  catch(e){if(e.name!=='AbortError')imageMenu(file);}
};

const stickerAssets=new Map();
let activeStickerShelf='original', stickerLimit=32, memePromise=null, stickerPass=0;
const stickerBase=(name,x,y)=>({id:id(),name,x,y,scale:1,angle:0,opacity:1,flip:1,flipY:1,hidden:false,locked:false});
let localMemeSheets=null, localMemeUrls=[];
const localSheetImages=new Map();
function setLocalMemeSheets(sheets){
 for(const url of localMemeUrls)URL.revokeObjectURL(url);
 localSheetImages.clear();localMemeSheets=Array.isArray(sheets)&&sheets.length===28?sheets:null;
 localMemeUrls=localMemeSheets?localMemeSheets.map(sheet=>URL.createObjectURL(sheet)):[];
 $('offlinePackState').textContent=localMemeSheets?'1,005 installed on this device':'Choose the sticker pack from Files once.';
 $('installMemePack').textContent=localMemeSheets?'Replace offline pack':'Install offline pack';
}
const offlinePackReady=loadOfflinePack().then(sheets=>{if(!localMemeSheets)setLocalMemeSheets(sheets);}).catch(()=>{});
$('installMemePack').onclick=()=>$('memePackFile').click();
$('memePackFile').onchange=async e=>{
 const [f]=e.target.files;e.target.value='';if(!f)return;
 $('installMemePack').disabled=true;$('offlinePackState').textContent='Installing sticker pack…';
 try{const sheets=await importOfflinePack(f);stickerAssets.clear();setLocalMemeSheets(sheets);await showStickers('meme',true);}
 catch(err){$('offlinePackState').textContent=err.message||'Could not install the pack. Try again.';}
 finally{$('installMemePack').disabled=false;}
};
async function localMemeBlob(sticker){
 if(!localSheetImages.has(sticker.atlas)){
  if(localSheetImages.size>=5)localSheetImages.delete(localSheetImages.keys().next().value);
  const promise=decode(localMemeSheets[sticker.atlas]);localSheetImages.set(sticker.atlas,promise);
  promise.catch(()=>localSheetImages.delete(sticker.atlas));
 }
 const image=await localSheetImages.get(sticker.atlas);
 const cv=document.createElement('canvas');cv.width=sticker.w;cv.height=sticker.h;
 cv.getContext('2d').drawImage(image,sticker.ax,sticker.ay,cv.width,cv.height,0,0,cv.width,cv.height);
 return imageBlob(cv,'image/png');
}
async function stickerBlob(sticker){
 if(sticker.source&&localMemeSheets)return localMemeBlob(sticker);
 const r=await fetch(sticker.url,{signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw Error('Could not load sticker');
 const blob=await r.blob();
 if(!blob.type.startsWith('image/')||blob.size>10e6)throw Error('Unsupported source image');
 if(!sticker.source)return blob;
 const im=await decode(blob), cv=document.createElement('canvas'), scale=Math.min(1,1600/Math.max(im.width,im.height));
 cv.width=Math.max(1,Math.round(im.width*scale));cv.height=Math.max(1,Math.round(im.height*scale));
 cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);return imageBlob(cv,'image/png');
}
async function addSticker(sticker){
 const caption=$('withStickerCaption').checked&&(sticker.caption|| (sticker.source?'Your caption':''));
 if(scene.layers.length+(caption?2:1)>50)throw Error('This project can hold up to 50 layers.');
 let key=stickerAssets.get(sticker.key);
 if(!key){
  $('stickerNote').textContent='Loading '+sticker.name+'…';
  try{
   const blob=await stickerBlob(sticker), image=await decode(blob);
   key=id();await put('assets',key,blob);assetCache.set(key,blob);bitmaps.set(key,image);stickerAssets.set(sticker.key,key);
  }catch(e){$('stickerNote').textContent='This source blocked direct import. Open Source, save the image, then use Photo → Add photo.';throw e;}
 }
 checkpoint();
 const l=makeLayer(key,sticker.name),[w,h]=layerSize(l);
 l.scale=Math.min(20,scene.width*.52/w,scene.height*(caption?.41:.55)/h);
 if(caption)l.y=.44;
 scene.layers.push(l);selected=l.id;
 if(caption){
  const t={...textDefaults,value:caption,size:Math.round(cap(scene.width*.054,18,260)),font:sticker.group==='Illustrated'?'editorial':'poster'};
  const text={...stickerBase(caption.replace(/\n/g,' '),.5,l.y+(h*l.scale/scene.height)/2+.069),text:t};
  const [tw,th]=textSize(t);text.scale=Math.min(1,scene.width*.72/tw,scene.height*.22/th);
  scene.layers.push(text);selected=text.id;
 }
 openDrawer(caption?'textPanel':'');changed();await persist();status(sticker.name+' added.'+(caption?' Caption is editable.':''));
}
function memeLibrary(){
 if(!memePromise)memePromise=fetch('./meme-catalog.json').then(r=>{if(!r.ok)throw Error('Could not load library');return r.json();}).then(rows=>rows.map(([n,name,group,url,source,alpha,motion,atlas,ax,ay,w,h])=>({key:'meme-'+n,n,name,group,url,source,alpha,motion,atlas,ax,ay,w,h}))).catch(e=>{memePromise=null;throw e;});
 return memePromise;
}
async function showStickers(filter=activeStickerShelf,reset=false){
 const pass=++stickerPass;
 if(filter!==activeStickerShelf){activeStickerShelf=filter;$('stickerCategory').value='';reset=true;}
 if(reset)stickerLimit=32;
 for(const b of document.querySelectorAll('[data-sticker-filter]'))b.setAttribute('aria-pressed',b.dataset.stickerFilter===filter);
 $('stickerNote').textContent=filter==='meme'?'Online sources, with original links. Added layers are saved on this device.':'Tap a sticker to add it as a layer.';
 let list=stickers;
  $('offlineStickerTools').hidden=filter!=='meme';
 if(filter==='meme'){
  await offlinePackReady;
  if(!memePromise){$('stickerGrid').replaceChildren();$('stickerCount').textContent='Loading…';$('stickerMore').hidden=true;}
  try{list=await memeLibrary();}catch(e){if(pass===stickerPass)$('stickerNote').textContent='Could not load the meme index. Reopen Stickers to retry.';return;}
 }
 if(pass!==stickerPass)return;
 if(filter==='meme'&&localMemeSheets)$('stickerNote').textContent='Installed pack. Tap any sticker to add it offline.';
 const sel=$('stickerCategory'), last=sel.value;
 const options=['',...new Set(list.map(x=>x.group))];
 if(options.join('|')!==[...sel.options].map(o=>o.value).join('|')){sel.replaceChildren(...options.map(g=>new Option(g||'All categories',g)));sel.value=options.includes(last)?last:'';}
 const q=$('stickerQuery').value.trim().toLowerCase();
 const hits=list.filter(s=>(!sel.value||s.group===sel.value)&&(!q||[s.name,s.n,s.caption].join(' ').toLowerCase().includes(q)));
 $('stickerCount').textContent=hits.length.toLocaleString()+' found';
 $('stickerMore').hidden=hits.length<=stickerLimit;
 if(!hits.length)$('stickerNote').textContent='No matching stickers.';
 $('stickerGrid').replaceChildren(...hits.slice(0,stickerLimit).map(s=>{
  const entry=document.createElement('div');entry.className='stickerEntry';
  const b=document.createElement('button');b.type='button';b.className='stickerTile';b.setAttribute('aria-label','Add '+s.name);
  const useLocal=!!(s.source&&localMemeSheets);
  const im=document.createElement(useLocal?'span':'img');
  if(useLocal){
   im.className='atlasTile';im.setAttribute('aria-hidden','true');
   im.style.width=s.w*.6+'px';im.style.height=s.h*.6+'px';
   im.style.backgroundImage='url('+localMemeUrls[s.atlas]+')';im.style.backgroundSize='576px 576px';
   im.style.backgroundPosition=(-s.ax*.6)+'px '+(-s.ay*.6)+'px';
  }else{im.src=s.url;im.alt='';im.loading='lazy';im.decoding='async';im.referrerPolicy='no-referrer';}

  const t=document.createElement('span');t.textContent=s.name;b.append(im,t);b.onclick=()=>run(()=>addSticker(s));entry.append(b);
  if(s.source){const a=document.createElement('a');a.className='stickerSource';a.href=s.source;a.target='_blank';a.rel='noopener noreferrer';a.textContent='#'+s.n+' · Source';entry.append(a);}
  return entry;
 }));
}
for(const b of document.querySelectorAll('[data-sticker-filter]'))b.onclick=()=>showStickers(b.dataset.stickerFilter,true);
$('stickerQuery').oninput=$('stickerCategory').onchange=()=>showStickers(activeStickerShelf,true);
$('stickerMore').onclick=()=>{stickerLimit+=32;showStickers();};
function photoControls(){
 const l=layer(), photo=l&&photoLayer(l), editable=photo&&!l.locked;
 $('quickCut').disabled=$('quickBorder').disabled=!editable;
 $('photoHint').textContent=photo?(l.locked?'Unlock this photo in Layers to edit it.':l.name):'Tap a photo on the canvas or select it in Layers.';
}
$('importPhoto').onclick=()=>$('images').click();
$('quickCut').onclick=()=>$('cutout').click();
$('quickBorder').onclick=()=>{
 openDrawer('inspectPanel');$('photoBorder').open=true;$('photoBorder').scrollIntoView({block:'nearest'});
};
$('photoFrame').onclick=()=>openDrawer('framePanel');
$('frameFromResize').onclick=()=>openDrawer('framePanel');

function pasteTarget(event){
 return event.target instanceof Element && event.target.closest('input:not(#pasteTarget),textarea,[contenteditable=true]');
}
function clipboardImages(data){
 return [...(data?.files||[])].filter(f=>f.type.startsWith('image/'));
}
function acceptPasted(blobs){
 const files=blobs.map((b,i)=>new File([b],'Pasted image'+(i?' '+(i+1):''),{type:b.type}));
 return run(async()=>{
   try{await importPhotos(files);$('pasteFallback').hidden=true;$('photoFeedback').textContent='';openDrawer('');}
   catch(e){$('photoFeedback').textContent=e.message||'Could not paste this image.';throw e;}
 });
}
document.addEventListener('paste',event=>{
 if(pasteTarget(event)||!ready||busy)return;
 const direct=clipboardImages(event.clipboardData);
 const files=direct.length?direct:[...(event.clipboardData?.items||[])].filter(x=>x.kind==='file'&&x.type.startsWith('image/')).map(x=>x.getAsFile()).filter(Boolean);
 if(files.length){event.preventDefault();acceptPasted(files);}
 else if(event.target===$('pasteTarget')){
   event.preventDefault();$('photoFeedback').textContent='Copy the image itself, not its link. Or choose Add photo.';
 }
});
$('pastePhoto').onclick=async()=>{
 if(!ready||busy)return;
 const source=scene.id;
 try{
   if(!navigator.clipboard?.read)throw Error('Use the device paste menu');
   const items=await navigator.clipboard.read();
   if(scene.id!==source)return;
   const blobs=[];
   for(const item of items){
     const type=item.types.find(t=>t.startsWith('image/'));if(type)blobs.push(await item.getType(type));
   }
   if(!blobs.length)$('photoFeedback').textContent='No copied image found. Copy the image itself, not its link.';
   else if(scene.id===source){await acceptPasted(blobs);return;}
 }catch{if(scene.id===source)$('photoFeedback').textContent='You can paste using your device’s menu below.';}
 if(scene.id===source)$('pasteFallback').hidden=false;
};
const frameButtons=Object.entries(frameStyles).map(([style,label])=>{
 const btn=document.createElement('button'), tile=document.createElement('canvas');btn.className='frameTile';btn.type='button';tile.width=70;tile.height=58;tile.setAttribute('aria-hidden','true');
 const g=tile.getContext('2d'), sky=g.createLinearGradient(0,0,70,58);sky.addColorStop(0,'#536279');sky.addColorStop(1,'#8e6955');g.fillStyle=sky;g.fillRect(0,0,70,58);
 paintFrame(g,70,58,{style,color:'#f5e9d0',width:12});
 btn.append(tile,label);btn.onclick=()=>setFrame('style',style);$('frameStyles').append(btn);return [style,btn];
});
function syncFrame(){
 const f=scene.frame||frameDefault, on=f.style!=='none';
 for(const [style,btn] of frameButtons)btn.setAttribute('aria-pressed',f.style===style);
 $('frameColor').value=f.color;$('frameWidth').value=f.width;$('frameWidthLabel').value=f.width+'%';
 $('removeFrame').disabled=!on;
}
function setFrame(key,val,step=true){
 if(!ready||busy)return;
 const prev=scene.frame||frameDefault,next={...prev,[key]:val};
 if(prev[key]===val||!validFrame(next))return;
 if(step)checkpoint();scene.frame=next;changed();
}
let frameDrag=false;
$('frameWidth').onpointerdown=$('frameWidth').onkeydown=()=>{frameDrag=false;};
$('frameWidth').oninput=e=>{setFrame('width',Number(e.target.value),!frameDrag);frameDrag=true;};
$('frameWidth').onchange=()=>{frameDrag=false;};
$('frameColor').onchange=e=>setFrame('color',e.target.value);
$('removeFrame').onclick=()=>setFrame('style','none');

sync();
try{const active=await get('projects','active');if(active){const p=await get('projects',active);if(p)await openProject(p);}await library();ready=true;
  if(!active&&!(await all('projects')).some(x=>x?.layers?.length)&&!new URLSearchParams(location.search).has('vault'))await run(loadSample);
}
catch(e){status('Local storage could not be opened. Try a regular browser window.');}
const animate=createAnimate({getScene:()=>scene,render,download,title:()=>projectTitle(scene),addText:()=>$('addText').click(),openStickers:()=>openDrawer('stickerPanel')});
$('animate').onclick=()=>{if(ready&&!busy)animate.open();};
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
const vaultId=new URL(location.href).searchParams.get('vault');
if(vaultId)await run(async()=>{
  if(scene.layers.length>=50)throw Error('This project already has 50 layers.');
  const old=await new Promise((ok,no)=>{
    const r=indexedDB.open('meme-vault',1);
    r.onupgradeneeded=()=>r.result.createObjectStore('images',{keyPath:'id'});
    r.onerror=()=>no(r.error);
    r.onsuccess=()=>{
      const db=r.result,q=db.transaction('images').objectStore('images').get(vaultId);
      q.onsuccess=()=>{db.close();ok(q.result);};q.onerror=()=>{db.close();no(q.error);};
    };
  });
  if(!old||!inlineImage.test(old.data))throw Error('That vault image is not saved on this device.');
  const blob=await (await fetch(old.data)).blob(), im=await decode(blob), key=id();
  await put('assets',key,blob);bitmaps.set(key,im);assetCache.set(key,blob);
  checkpoint();const l=makeLayer(key,old.name);scene.layers.push(l);selected=l.id;
  changed();await persist();await library();history.replaceState(null,'',new URL('./',location.href));status('Vault image added as a layer.');
});
