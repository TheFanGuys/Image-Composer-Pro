import {refineAlpha} from './edge-mask.js';
const el=id=>document.getElementById(id), canvas=el('cutPreview'), ctx=canvas.getContext('2d'), d=el('cutDialog');
const plane=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const context=c=>c.getContext('2d',{willReadFrequently:true});
const message=s=>el('cutStatus').textContent=s;
const asBlob=c=>new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('Cannot encode mask.')),'image/png'));
let base, mask, overlay, cleaned, source, dirty=true, pendingPreview=0, lastLoop=[], path=[], mode, pointer, prior, generation=0, submit;
function refined(){
 if(!dirty)return cleaned;
 const w=mask.width,h=mask.height,m=context(mask).getImageData(0,0,w,h).data;
 const a=Uint8ClampedArray.from({length:w*h},(_,i)=>m[4*i+3]);
 const sm=Number(el('smoothEdge').value),ft=Number(el('feather').value);
 const alpha=refineAlpha(a,w,h,{smooth:sm,feather:ft,source});
 const result=new ImageData(w,h);
 for(let i=0;i<alpha.length;i++)result.data[4*i+3]=alpha[i];
 context(cleaned).putImageData(result,0,0);dirty=false;return cleaned;
}
function queuePreview(){
 cancelAnimationFrame(pendingPreview);
 pendingPreview=requestAnimationFrame(()=>{pendingPreview=0;if(d.open)redraw();});
}
function redraw(raw=false){
 ctx.clearRect(0,0,canvas.width,canvas.height);
 if(mask){const x=overlay.getContext('2d');x.clearRect(0,0,overlay.width,overlay.height);x.drawImage(base,0,0);
  x.globalCompositeOperation='destination-in';x.drawImage(raw?mask:refined(),0,0);x.globalCompositeOperation='source-over';ctx.drawImage(overlay,0,0);}
 else ctx.drawImage(base,0,0);
 if(path.length>1&&mode==='loop'){
  ctx.beginPath();ctx.moveTo(path[0].x,path[0].y);for(const p of path.slice(1))ctx.lineTo(p.x,p.y);
  ctx.closePath();ctx.lineWidth=2;ctx.strokeStyle='#f3c269';ctx.setLineDash([5,4]);ctx.stroke();ctx.setLineDash([]);
 }
 el('applyCut').disabled=!mask;el('smoothEdge').disabled=!mask;el('feather').disabled=!mask;
}
export function cutLayer(original, existing, apply, settings={}){
 generation++;cancelAnimationFrame(pendingPreview);submit=apply;dirty=true;
 el('smoothEdge').value=settings.smooth??2;el('feather').value=settings.feather??0;path=[];lastLoop=[];mode='loop';pointer=null;prior=null;
 const q=Math.min(1,896/Math.max(original.width,original.height)),w=Math.max(1,Math.round(q*original.width)),h=Math.max(1,Math.round(q*original.height));
 canvas.width=w;canvas.height=h;base=plane(w,h);overlay=plane(w,h);context(base).drawImage(original,0,0,w,h);
 cleaned=plane(w,h);source=context(base).getImageData(0,0,w,h).data;
 mask=existing?plane(w,h):null;if(mask)context(mask).drawImage(existing,0,0,w,h);
 el('detect').disabled=false;el('keepWhole').disabled=false;message('');redraw();d.showModal();
 document.documentElement.classList.add('cutout-open');
}
el('drawLoop').onclick=()=>{mode='loop';path=[];lastLoop=[];redraw();message('Draw around the subject.');};
for(const [id,key] of [['keep','keep'],['erase','erase']])el(id).onclick=()=>{
 if(!mask){dirty=true;mask=plane(canvas.width,canvas.height);if(key==='erase'){const x=context(mask);x.fillRect(0,0,mask.width,mask.height);}}
 mode=key;path=[];message(key==='keep'?'Paint to bring pixels back.':'Paint to remove pixels.');redraw();
};
const point=e=>{const b=canvas.getBoundingClientRect();return{x:(e.clientX-b.left)*canvas.width/b.width,y:(e.clientY-b.top)*canvas.height/b.height};};
function paint(p1,p2){dirty=true;const x=context(mask);x.globalCompositeOperation=mode==='erase'?'destination-out':'source-over';
 x.strokeStyle=x.fillStyle='#fff';x.lineCap='round';x.lineWidth=Number(el('brush').value);x.beginPath();x.moveTo(p1.x,p1.y);x.lineTo(p2.x+.01,p2.y);x.stroke();}
// Safari can hand a touch to the dialog or viewport before pointer capture alone
// would stop it. Cancel only gestures that start on the drawing surface.
let drawingTouch=false;
function blockGesture(e){if(e.cancelable)e.preventDefault();}
canvas.addEventListener('touchstart',e=>{drawingTouch=true;},{passive:true});
document.addEventListener('touchmove',e=>{if(d.open&&drawingTouch)blockGesture(e);},{capture:true,passive:false});
function endTouch(e){if(!e.touches.length)drawingTouch=false;}
document.addEventListener('touchend',endTouch,{capture:true,passive:true});
document.addEventListener('touchcancel',endTouch,{capture:true,passive:true});
for(const name of ['gesturestart','gesturechange'])canvas.addEventListener(name,blockGesture,{passive:false});
d.addEventListener('close',()=>{if(d.open)return;drawingTouch=false;pointer=null;document.documentElement.classList.remove('cutout-open');});
canvas.onpointerdown=e=>{if(pointer!=null||e.button!==0)return;if(e.cancelable)e.preventDefault();canvas.setPointerCapture(e.pointerId);pointer=e.pointerId;prior=point(e);
 if(mode==='loop')path=[prior];else paint(prior,prior);redraw(mode!=='loop');};
canvas.onpointermove=e=>{if(pointer!==e.pointerId)return;const p=point(e);
 if(mode==='loop'){if(Math.hypot(p.x-prior.x,p.y-prior.y)>1)path.push(p);}else paint(prior,p);prior=p;redraw(mode!=='loop');};
canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=e=>{if(pointer===e.pointerId){pointer=null;if(dirty&&mask)queuePreview();}};
el('detect').onclick=()=>{
 const loop=path.length>=5?path:lastLoop;
 if(loop.length<5)return message('Draw a closed loop around a subject first.');
 lastLoop=loop;
 const stamp=++generation, ratio=Math.min(1,288/Math.max(canvas.width,canvas.height)),w=Math.max(1,Math.round(canvas.width*ratio)),h=Math.max(1,Math.round(canvas.height*ratio));
 const sample=plane(w,h),s=context(sample);s.drawImage(base,0,0,w,h);const rgba=s.getImageData(0,0,w,h).data.buffer;
 s.clearRect(0,0,w,h);s.beginPath();s.moveTo(loop[0].x*w/canvas.width,loop[0].y*h/canvas.height);
 for(const p of loop.slice(1))s.lineTo(p.x*w/canvas.width,p.y*h/canvas.height);s.closePath();s.fill();
 const pixels=s.getImageData(0,0,w,h).data, inside=Uint8Array.from({length:w*h},(_,i)=>pixels[4*i+3]>128?1:0).buffer;
 el('detect').disabled=true;el('keepWhole').disabled=true;message('Finding the subject on this device…');
 let worker, timeout;
 function done(error,alpha){
  clearTimeout(timeout);worker?.terminate();if(stamp!==generation||!d.open)return;
  el('detect').disabled=false;el('keepWhole').disabled=false;if(error)return message(error);
  const data=new ImageData(w,h),a=new Uint8ClampedArray(alpha);
  for(let i=0;i<a.length;i++)data.data[4*i+3]=a[i];
  s.putImageData(data,0,0);dirty=true;mask=plane(canvas.width,canvas.height);context(mask).drawImage(sample,0,0,mask.width,mask.height);
  mode='keep';path=[];redraw();message('Refine the edges with Smooth edge or the brushes, then apply the mask.');
 }
 try{worker=new Worker(new URL('./cutout-worker.js',import.meta.url));worker.onerror=()=>done('Automatic cutout could not run. Use the brushes.');worker.onmessage=({data})=>done(data.error,data.alpha);
 timeout=setTimeout(()=>done('Automatic cutout timed out. Try a tighter loop.'),12000);worker.postMessage({rgba,inside,w,h,whole:el('keepWhole').checked},[rgba,inside]);}catch{done('Automatic cutout is unavailable. Use the brushes.');}
};
for(const key of ['smoothEdge','feather'])el(key).oninput=()=>{dirty=true;queuePreview();};
el('cutCancel').onclick=()=>d.close();
el('applyCut').onclick=async()=>{
 if(!mask)return;
 el('applyCut').disabled=true;try{
  const raw=await asBlob(mask), clean=await asBlob(refined());await submit(clean,0,raw,{smooth:Number(el('smoothEdge').value),feather:Number(el('feather').value)});d.close();
 }catch(e){message(e.message||'Could not save mask.');el('applyCut').disabled=false;}
};
