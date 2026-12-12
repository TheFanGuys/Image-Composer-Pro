const el=id=>document.getElementById(id), canvas=el('cutPreview'), ctx=canvas.getContext('2d'), d=el('cutDialog');
const plane=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const context=c=>c.getContext('2d',{willReadFrequently:true});
const message=s=>el('cutStatus').textContent=s;
const asBlob=c=>new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('Cannot encode mask.')),'image/png'));
let base, mask, overlay, path=[], mode, pointer, prior, generation=0, submit;
function redraw(){
 ctx.clearRect(0,0,canvas.width,canvas.height);
 if(mask){const x=overlay.getContext('2d');x.clearRect(0,0,overlay.width,overlay.height);x.drawImage(base,0,0);
  x.globalCompositeOperation='destination-in';x.drawImage(mask,0,0);x.globalCompositeOperation='source-over';ctx.drawImage(overlay,0,0);}
 else ctx.drawImage(base,0,0);
 if(path.length>1&&mode==='loop'){
  ctx.beginPath();ctx.moveTo(path[0].x,path[0].y);for(const p of path.slice(1))ctx.lineTo(p.x,p.y);
  ctx.closePath();ctx.lineWidth=2;ctx.strokeStyle='#f3c269';ctx.setLineDash([5,4]);ctx.stroke();ctx.setLineDash([]);
 }
 el('applyCut').disabled=!mask;
}
export function cutLayer(original, existing, apply){
 generation++;submit=apply;path=[];mode='loop';pointer=null;prior=null;
 const q=Math.min(1,640/Math.max(original.width,original.height)),w=Math.max(1,Math.round(q*original.width)),h=Math.max(1,Math.round(q*original.height));
 canvas.width=w;canvas.height=h;base=plane(w,h);overlay=plane(w,h);context(base).drawImage(original,0,0,w,h);
 mask=existing?plane(w,h):null;if(mask)context(mask).drawImage(existing,0,0,w,h);
 el('detect').disabled=false;message('');redraw();d.showModal();
}
el('drawLoop').onclick=()=>{mode='loop';path=[];redraw();message('Draw around the subject.');};
for(const [id,key] of [['keep','keep'],['erase','erase']])el(id).onclick=()=>{
 if(!mask){mask=plane(canvas.width,canvas.height);if(key==='erase'){const x=context(mask);x.fillRect(0,0,mask.width,mask.height);}}
 mode=key;path=[];message(key==='keep'?'Paint to bring pixels back.':'Paint to remove pixels.');redraw();
};
const point=e=>{const b=canvas.getBoundingClientRect();return{x:(e.clientX-b.left)*canvas.width/b.width,y:(e.clientY-b.top)*canvas.height/b.height};};
function paint(p1,p2){const x=context(mask);x.globalCompositeOperation=mode==='erase'?'destination-out':'source-over';
 x.strokeStyle=x.fillStyle='#fff';x.lineCap='round';x.lineWidth=Number(el('brush').value);x.beginPath();x.moveTo(p1.x,p1.y);x.lineTo(p2.x+.01,p2.y);x.stroke();}
canvas.onpointerdown=e=>{if(pointer!=null)return;canvas.setPointerCapture(e.pointerId);pointer=e.pointerId;prior=point(e);
 if(mode==='loop')path=[prior];else paint(prior,prior);redraw();};
canvas.onpointermove=e=>{if(pointer!==e.pointerId)return;const p=point(e);
 if(mode==='loop'){if(Math.hypot(p.x-prior.x,p.y-prior.y)>1)path.push(p);}else paint(prior,p);prior=p;redraw();};
canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=e=>{if(pointer===e.pointerId)pointer=null;};
el('detect').onclick=()=>{
 if(path.length<5)return message('Draw a closed loop around a subject first.');
 const stamp=++generation, ratio=Math.min(1,220/Math.max(canvas.width,canvas.height)),w=Math.max(1,Math.round(canvas.width*ratio)),h=Math.max(1,Math.round(canvas.height*ratio));
 const sample=plane(w,h),s=context(sample);s.drawImage(base,0,0,w,h);const rgba=s.getImageData(0,0,w,h).data.buffer;
 s.clearRect(0,0,w,h);s.beginPath();s.moveTo(path[0].x*w/canvas.width,path[0].y*h/canvas.height);
 for(const p of path.slice(1))s.lineTo(p.x*w/canvas.width,p.y*h/canvas.height);s.closePath();s.fill();
 const pixels=s.getImageData(0,0,w,h).data, inside=Uint8Array.from({length:w*h},(_,i)=>pixels[4*i+3]>128?1:0).buffer;
 el('detect').disabled=true;message('Finding the subject on this device…');
 let worker, timeout;
 function done(error,alpha){
  clearTimeout(timeout);worker?.terminate();if(stamp!==generation||!d.open)return;
  el('detect').disabled=false;if(error)return message(error);
  const data=new ImageData(w,h),a=new Uint8ClampedArray(alpha);
  for(let i=0;i<a.length;i++)data.data[4*i+3]=a[i];
  s.putImageData(data,0,0);mask=plane(canvas.width,canvas.height);context(mask).drawImage(sample,0,0,mask.width,mask.height);
  mode='keep';path=[];redraw();message('Refine the edges with the brushes, then apply the mask.');
 }
 try{worker=new Worker(new URL('./cutout-worker.js',import.meta.url));worker.onerror=()=>done('Automatic cutout could not run. Use the brushes.');worker.onmessage=({data})=>done(data.error,data.alpha);
 timeout=setTimeout(()=>done('Automatic cutout timed out. Try a tighter loop.'),12000);worker.postMessage({rgba,inside,w,h},[rgba,inside]);}catch{done('Automatic cutout is unavailable. Use the brushes.');}
};
el('cutCancel').onclick=()=>d.close();
el('applyCut').onclick=async()=>{
 if(!mask)return;
 el('applyCut').disabled=true;try{
  const raw=await asBlob(mask);await submit(raw,Number(el('feather').value));d.close();
 }catch(e){message(e.message||'Could not save mask.');el('applyCut').disabled=false;}
};
