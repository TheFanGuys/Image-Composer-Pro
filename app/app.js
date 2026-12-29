import {get,put,all,id,storage,saveCreation} from './store.js';
import {bitmaps,isPhoto,blends,adjustKeys,looks,bakePhoto,maskPhoto,setDraft,layerSize,layerBox,corners,bgDefault,validBg,paintBackground,shadowDefault,validShadow,render,hits,inBox,forget,paintHides,validHides} from './engine.js';
import {fonts,fontsReady,textDefaults,validText,safeText,cleanTextMotion,textSize,textMatrix} from './text.js';
import {kinds,valid as validShape,size as shapeSize,paintShape} from './shapes.js';
import {frameStyles,frameDefault,validFrame,paintFrame} from './frames.js';
import {reframe,getPalette,imageBlob} from './tools.js';
import {photoDate} from './photo-date.js';
import {cutLayer} from './cutout.js';
import {stickers} from './sticker-originals.js';
import {loadOfflinePack,importOfflinePack} from './meme-offline.js';
import {createAnimate} from './animate.js';

/* ---------- small helpers ---------- */
const $=i=>document.getElementById(i),clone=structuredClone,cap=(n,a,b)=>Math.min(b,Math.max(a,n)),turn=a=>((a+180)%360+360)%360-180;
const P={
 projects:'<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
 undo:'<path d="M9 5 4 10l5 5M4 10h10a5 5 0 1 1 0 10h-2"/>',redo:'<path d="m15 5 5 5-5 5m5-5H10a5 5 0 1 0 0 10h2"/>',
 layers:'<path d="m3 8.5 9-5 9 5-9 5-9-5Zm0 5 9 5 9-5"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 4H6a2 2 0 0 0-2 2v10"/>',
 trash:'<path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/>',photo:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9" r="1.5"/><path d="m4 17 5-4 4 3 4-6 4 5"/>',
 text:'<path d="M4 7V4h16v3M12 4v16m-4 0h8"/>',shape:'<rect x="3" y="3" width="11" height="11" rx="2"/><circle cx="15.5" cy="15.5" r="5.5"/>',sticker:'<path d="M17.5 4h-11A2.5 2.5 0 0 0 4 6.5v11A2.5 2.5 0 0 0 6.5 20h7.8L20 14.3V6.5A2.5 2.5 0 0 0 17.5 4Z"/><path d="M14.2 20v-4a1.8 1.8 0 0 1 1.8-1.8h4"/>',
 back:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 15 15 4M4 20 20 4M9 20 20 9"/>',frame:'<rect x="3" y="3" width="18" height="18" rx="1"/><rect x="7" y="7" width="10" height="10"/>',motion:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m10 8 6 4-6 4z"/>',
 words:'<path d="M4 20h16M6 15.5 15.5 6l3 3L9 18.5H6z"/>',font:'<path d="m3 18 5-13 5 13M5 13.5h6"/><path d="M20.5 11v7m0-3.5a2.8 2.8 0 1 1-5.6 0 2.8 2.8 0 0 1 5.6 0Z"/>',color:'<path d="M12 3.5s6.5 6.6 6.5 10.8a6.5 6.5 0 0 1-13 0C5.500 10.100 12 3.500 12 3.500Z"/>',
 outline:'<path d="M5 5h14v14H5z"/><path d="M9 9h6v6H9z" stroke-dasharray="2 2"/>',shadow:'<rect x="3.500" y="3.500" width="12" height="12" rx="2"/><path d="M19 8.500v9a2 2 0 0 1-2 2H8"/>',spacing:'<path d="M4 4v16M20 4v16M8 12h8m-6-2.500L7.500 12l2.500 2.500m4-5 2.500 2.500-2.500 2.500"/>',
 arrange:'<path d="M12 3v18M3 12h18M9.500 5.500 12 3l2.500 2.500m-5 13L12 21l2.500-2.500M5.500 9.500 3 12l2.500 2.500m13-5L21 12l-2.500 2.500"/>',crop:'<path d="M7 2v15h15M2 7h15v15"/>',cut:'<circle cx="6" cy="6" r="2.500"/><circle cx="6" cy="18" r="2.500"/><path d="M8 7.500 20 18M8 16.500 20 6"/>',adjust:'<path d="M4 7h9m5 0h2M4 17h3m5 0h8"/><circle cx="15.500" cy="7" r="2.300"/><circle cx="9.500" cy="17" r="2.300"/>',
 replace:'<path d="M4 9h13l-3-3m6 9H7l3 3"/>',eye:'<path d="M2 12s3.600-6 10-6 10 6 10 6-3.600 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.800"/>',eyeoff:'<path d="m4 4 16 16M9.500 6.300A11 11 0 0 1 12 6c6.400 0 10 6 10 6a17 17 0 0 1-2.800 3.300M6 8.300A17 17 0 0 0 2 12s3.600 6 10 6a10 10 0 0 0 3.500-.6"/>',
 lock:'<path d="M6 10.500h12V20H6zM8.500 10.500V7a3.500 3.500 0 0 1 7 0v3.500"/>',unlock:'<path d="M6 10.500h12V20H6zM8.500 10.500V7a3.500 3.500 0 0 1 6.700-1.400"/>',grip:'<path d="M5 9h14M5 15h14"/>',up:'<path d="m6 14 6-6 6 6"/>',down:'<path d="m6 10 6 6 6-6"/>',
 fit:'<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>',fliph:'<path d="M12 3v18M8.500 7v10H3zM15.500 7v10H21z"/>',flipv:'<path d="M3 12h18M7 8.500h10V3zM7 15.500h10V21z"/>',centerh:'<path d="M12 3v18M5 8h14v8H5z"/>',centerv:'<path d="M3 12h18M8 5v14h8V5z"/>',draw:'<path d="M14.500 5.500 18.500 9.500 8 20H4v-4z"/><path d="M12 20h8"/>',curve:'<path d="M3 17a9 9 0 0 1 18 0"/><path d="m8.500 20 3.500-9 3.500 9M9.700 17h4.600"/>',brand:'<path d="M12 3l2.400 2.200 3.200-.4.600 3.200 2.800 1.600L19.600 12.500l1.400 2.900-2.800 1.600-.6 3.200-3.200-.4L12 22l-2.400-2.200-3.200.4-.6-3.200L3 15.400l1.400-2.900L3 9.600 5.800 8l.6-3.200 3.200.4z"/><path d="m8.800 12.500 2.200 2.200 4.200-4.400"/>',size:'<rect x="5" y="3.500" width="14" height="17" rx="1.500"/>'};
const icon=n=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('class','i');s.setAttribute('aria-hidden','true');s.innerHTML=P[n];return s;};
function h(tag,props={},...kids){
  const e=document.createElement(tag);
  for(const [k,v] of Object.entries(props)){
    if(v==null||v===false)continue;
    if(k.startsWith('on'))e[k.toLowerCase()]=v;else if(k==='class')e.className=v;else if(k==='style')Object.assign(e.style,v);else if(k in e&&typeof v!=='string')e[k]=v;else e.setAttribute(k,v);
  }
  e.append(...kids.flat().filter(x=>x!=null&&x!==false));return e;
}
const pressed=(b,on)=>b.setAttribute('aria-pressed',on);
const plane=(w,hh)=>Object.assign(document.createElement('canvas'),{width:Math.max(1,Math.round(w)),height:Math.max(1,Math.round(hh))});
let toastTimer;
function toast(text,label,act,ms=label?7000:3600){
  const t=$('toast'),[s,b]=t.children;s.textContent=text;b.hidden=!label;b.textContent=label||'';b.onclick=()=>{t.hidden=true;act();};t.hidden=false;
  // A message raised inside an open sheet has to live in that sheet to be seen.
  (document.querySelector('dialog[open] .pad')||$('mat')).append(t);t.style.position=t.parentNode===$('mat')?'':'sticky';
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>{t.hidden=true;},ms);
}

/* ---------- project state ---------- */
const c=$('stage'),ctx=c.getContext('2d'),mat=$('mat'),marks=$('marks'),MAX=50;
const blank=(w=1080,hh=1350)=>({id:id(),name:'',width:w,height:hh,layers:[]});
let scene=blank(),selected=null,undo=[],redo=[],busy=false,ready=false,revision=0,savedRev=0,saveTimer,pending=Promise.resolve();
const blobs=new Map(),chosen=new WeakMap();
const layer=()=>scene.layers.find(l=>l.id===selected);
const customName=s=>s.name&&s.name!=='Untitled composition'?s.name:'';
const titleOf=s=>customName(s)||(s.number?'Image '+String(s.number).padStart(3,'0'):'Untitled');
const wide=()=>matchMedia('(min-width:900px)').matches;
function snap(){const s=clone(scene);chosen.set(s,selected);return s;}
let lastEdit='';
function checkpoint(){undo.push(snap());if(undo.length>60)undo.shift();redo=[];lastEdit='';}
// One drag of a slider, or one run of typing, is one undo step.
function edit(key,fn){
  const l=layer();if(busy||!l)return;if(l.locked)return toast('This layer is locked.','Unlock',()=>{checkpoint();l.locked=false;changed();});
  const k=key+l.id;if(lastEdit!==k){checkpoint();lastEdit=k;}
  fn(l);touch();
}
function editDoc(key,fn){if(busy)return;if(lastEdit!==key){checkpoint();lastEdit=key;}fn(scene);touch();}
const act=fn=>{const l=layer();if(!l||busy)return;if(l.locked)return toast('This layer is locked.');checkpoint();fn(l);changed();};
let drawQueued=0;
function queueDraw(){if(!drawQueued)drawQueued=requestAnimationFrame(()=>{drawQueued=0;draw();});}
function touch(){queueDraw();schedule();syncBars();}
function settle(){lastEdit='';setDraft(false);queueDraw();paintLayers();}
function changed(){lastEdit='';sync();schedule();}
function time(from,to){
  if(!from.length||busy)return;to.push(snap());const n=scene.number;scene=from.pop();scene.number=n;selected=chosen.get(scene)??null;if(!layer())selected=null;changed();
}

/* ---------- saving ---------- */
const saved=t=>{$('saved').textContent=t;};
function schedule(){if(!ready)return;revision++;saved('Saving…');clearTimeout(saveTimer);saveTimer=setTimeout(()=>persist().catch(saveFailed),350);}
function saveFailed(){saved('Not saved');toast('This phone could not save the project. Free up space in Projects, or back it up.');}
function thumb(){
  if(!scene.layers.length&&!scene.bg)return '';
  const q=Math.min(1,360/Math.max(scene.width,scene.height)),m=plane(scene.width*q,scene.height*q);render(m,m.getContext('2d'),scene);
  return m.toDataURL('image/webp',.75);
}
function persist(){
  clearTimeout(saveTimer);const rec=clone(scene),at=revision;try{rec.thumbnail=thumb();}catch{rec.thumbnail='';}
  const w=pending.catch(()=>{}).then(async()=>{
    const s=await saveCreation({...rec,updated:Date.now()});
    if(scene.id===rec.id){scene.number=s.number;savedRev=Math.max(savedRev,at);if(savedRev===revision)saved('Saved on this device');$('docName').textContent=titleOf(scene);}
  });
  pending=w;return w;
}
const flush=()=>{if(ready&&savedRev!==revision)persist().catch(saveFailed);};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flush();});addEventListener('pagehide',flush);
async function run(job){
  if(busy||!ready)return;busy=true;
  try{await job();}catch(e){toast(e.message||'That did not work. Try again.');}finally{busy=false;syncBars();}
}

/* ---------- drawing the table ---------- */
const view={z:1,x:0,y:0};let guides=[],liveMark=null;
function place(){
  const r=mat.getBoundingClientRect(),phone=r.width<600,pad=phone?12:30,kn=layer()&&phone?18:0;if(!r.width||!r.height)return;
  const q=Math.max(.01,Math.min((r.width-2*pad)/scene.width,(r.height-2*pad-kn)/scene.height))*view.z,w=scene.width*q,hh=scene.height*q;
  const mx=Math.max(0,(w-r.width)/2+40),my=Math.max(0,(hh-r.height)/2+40);
  if(view.z===1)view.x=view.y=0;view.x=cap(view.x,-mx,mx);view.y=cap(view.y,-my,my);
  view.q=q;view.left=(r.width-w)/2+view.x;view.top=(r.height-kn-hh)/2+view.y;
  Object.assign(c.style,{width:w+'px',height:hh+'px',left:view.left+'px',top:view.top+'px'});$('unzoom').hidden=view.z===1;
  overlay();
}
const toScreen=p=>({x:view.left+p.x*view.q,y:view.top+p.y*view.q});
function knobs(l){
  const pts=corners(l,scene).map(toScreen),bot={x:(pts[2].x+pts[3].x)/2,y:(pts[2].y+pts[3].y)/2},m={x:view.left+l.x*scene.width*view.q,y:view.top+l.y*scene.height*view.q};
  const a=l.angle*Math.PI/180,d=Math.hypot(bot.x-m.x,bot.y-m.y),sides=[];let far=d+26;
  if(l.shape){
    // Handles on the four sides stretch a shape. On a thin shape they sit a little outside it, so the middle can still be grabbed.
    const half=layerSize(l).map(n=>n*l.scale*view.q/2);
    for(const [i,j] of [[0,-1],[1,0],[0,1],[-1,0]]){
      const out={x:i*Math.cos(a)-j*Math.sin(a),y:i*Math.sin(a)+j*Math.cos(a)},n=Math.max(26,half[i?0:1]);
      sides.push({x:m.x+out.x*n,y:m.y+out.y*n,out,axis:i?'w':'h',short:half[i?1:0]<22});
    }
    far=Math.max(26,half[1])+28;
  }
  return {pts,bot,mid:m,sides,spin:{x:m.x-Math.sin(a)*far,y:m.y+Math.cos(a)*far}};
}
function overlay(){
  const l=layer(),w=scene.width*view.q,hh=scene.height*view.q,L=view.left,T=view.top;let s='';
  for(const [x,y,i,j] of [[L,T,-1,-1],[L+w,T,1,-1],[L,T+hh,-1,1],[L+w,T+hh,1,1]])s+=`<path class="reg" d="M${x+i*3} ${y}h${i*9}M${x} ${y+j*3}v${j*9}"/>`;
  for(const g of guides)s+=g.x!=null?`<path class="snap" d="M${L+g.x*view.q} 0V4000"/>`:`<path class="snap" d="M0 ${T+g.y*view.q}H4000"/>`;
  if(l&&!l.hidden){
    const k=knobs(l),p=k.pts.map(a=>a.x.toFixed(1)+','+a.y.toFixed(1)).join(' ');
    s+=`<polygon class="box" points="${p}"/><polygon class="box2${l.locked?' lock':''}" points="${p}"/>`;
    if(!l.locked)s+=k.pts.map(a=>`<circle class="knob" cx="${a.x}" cy="${a.y}" r="6"/>`).join('')+k.sides.map(a=>`<rect class="knob side" x="-9" y="-4" width="18" height="8" rx="4" transform="translate(${a.x} ${a.y}) rotate(${l.angle+(a.axis==='w'?90:0)})"/>`).join('')+`<circle class="knob" cx="${k.spin.x}" cy="${k.spin.y}" r="10"/><path class="turn" transform="translate(${k.spin.x} ${k.spin.y})" d="M4 -2.500A4.500 4.500 0 1 0 4.300 1.500M4.600 -5v3h-3"/>`;
  }
  marks.innerHTML=s;
}
function draw(){
  if(c.width!==scene.width)c.width=scene.width;if(c.height!==scene.height)c.height=scene.height;
  render(c,ctx,liveMark?{...scene,layers:[...scene.layers,liveMark]}:scene);place();
}
new ResizeObserver(place).observe(mat);
$('unzoom').onclick=()=>{view.z=1;place();};
const vv=window.visualViewport;
function viewport(){
  if(!vv)return;const gap=innerHeight-vv.height;document.documentElement.style.setProperty('--h',vv.height+'px');
  document.body.classList.toggle('typing',gap>130&&!wide()&&vv.scale<1.05);if(gap>130)scrollTo(0,0);
}
vv?.addEventListener('resize',viewport);

/* ---------- bars, tools and the settings tray ---------- */
let tray='';
const toolsets={
  none:[['addphoto','Photo','photo'],['addtext','Text','text'],['draw','Draw','draw'],['addshape','Shapes','shape'],['stickers','Stickers','sticker'],['background','Backdrop','back'],['frame','Frame','frame'],['brand','Brand','brand'],['motion','Animate','motion']],
  text:[['words','Words','words'],['font','Font','font'],['tcolor','Color','color'],['toutline','Outline','outline'],['shadow','Shadow','shadow'],['curve','Curve','curve'],['spacing','Spacing','spacing'],['arrange','Arrange','arrange']],
  photo:[['cutout','Cut out','cut'],['crop','Crop','crop'],['hide','Hide','eyeoff'],['adjust','Adjust','adjust'],['pborder','Border','frame'],['shadow','Shadow','shadow'],['replace','Replace','replace'],['arrange','Arrange','arrange']],
  ink:[['soutline','Line','draw'],['shadow','Shadow','shadow'],['arrange','Arrange','arrange']],
  shape:[['skind','Shape','shape'],['scolor','Color','color'],['soutline','Outline','outline'],['shadow','Shadow','shadow'],['arrange','Arrange','arrange']]
};
const kindOf=l=>!l?'none':l.text?'text':l.shape?(l.shape.kind==='ink'?'ink':'shape'):'photo';
const instant={addphoto:()=>pickPhotos(),addtext:()=>addText(),motion:()=>{if(ready&&!busy)animate.open();},cutout:()=>cutout(),crop:()=>openCrop(),hide:()=>openHide(),replace:()=>$('replace').click()};
let toolKind='';
function syncBars(){
  const l=layer(),kind=kindOf(l);
  $('undo').disabled=!undo.length;$('redo').disabled=!redo.length;$('export').disabled=!scene.layers.length&&!scene.bg;
  $('docName').textContent=titleOf(scene);$('size').replaceChildren(icon('size'),scene.width+' × '+scene.height);
  $('size').hidden=!!l;for(const k of ['done','dup','del'])$(k).hidden=!l;$('dup').disabled=$('del').disabled=!!l?.locked;
  $('what').textContent=l?l.name:'';$('layersBtn').replaceChildren(icon('layers'),String(scene.layers.length));$('layersBtn').setAttribute('aria-label','Layers, '+scene.layers.length);
  if(toolKind!==kind){
    toolKind=kind;
    $('tools').replaceChildren(...toolsets[kind].map(([key,label,ic])=>{const b=h('button',{'data-tool':key,onClick:()=>instant[key]?instant[key]():openTray(tray===key?'':key)},icon(ic),label);return b;}));
  }
  for(const b of $('tools').children)if(!instant[b.dataset.tool])pressed(b,b.dataset.tool===tray);
  pressed($('layersBtn'),tray==='layers');
}
const trays={};
function openTray(key,keep=false){
  const l=layer(),top=$('trayBody').scrollTop;
  if(key&&key!=='layers'&&!(toolsets[kindOf(l)].some(t=>t[0]===key)))key='';
  tray=key;const box=$('tray');
  $('layers').hidden=!(wide()||key==='layers');box.hidden=!key||key==='layers';
  if(!box.hidden){
    const [title,...body]=trays[key](l);box.querySelector('h2').textContent=title;
    $('trayBody').replaceChildren(...body.flat().filter(Boolean));$('trayBody').scrollTop=keep?top:0;
    box.classList.toggle('tall',key==='stickers');
  }
  $('app').style.setProperty('--trayh',wide()&&!box.hidden?box.offsetHeight+'px':'0px');
  syncBars();paintLayers();place();
}
const redraw=()=>openTray(tray,true);
$('trayClose').onclick=()=>openTray('');
matchMedia('(min-width:900px)').addEventListener('change',()=>openTray(tray==='layers'?'':tray,true));
function sync(){
  if(tray&&tray!=='layers'&&!(toolsets[kindOf(layer())].some(t=>t[0]===tray)))tray='';
  draw();openTray(tray,true);$('empty').hidden=!!(scene.layers.length||scene.bg);
}
function select(lid,key){
  const prev=kindOf(layer());selected=lid;const now=kindOf(layer());lastEdit='';
  openTray(key??(prev===now&&tray!=='layers'||tray==='layers'?tray:''),true);
}

/* controls */
function slide(label,min,max,value,set,unit='',step=1){
  const r=h('input',{type:'range',min:String(min),max:String(max),step:String(step),'aria-label':label}),n=h('input',{type:'number',min:String(min),max:String(max),step:String(step),inputmode:min<0?'text':'numeric','aria-label':label+' value'+(unit?' in '+unit:'')});
  r.value=value;n.value=value;
  r.oninput=()=>{n.value=r.value;setDraft(true);set(+r.value);};r.onchange=settle;
  n.onchange=()=>{if(n.value==='')return;const v=cap(Math.round(+n.value),min,max);n.value=r.value=v;set(v);settle();};
  return h('div',{class:'slide'},h('span',{},label),r,n);
}
function seg(label,opts,value,set){return h('div',{class:'seg',role:'group','aria-label':label},opts.map(([v,t])=>{const b=h('button',{onClick:()=>{set(v);settle();redraw();}},t);pressed(b,v===value);return b;}));}
const swatches=['#ffffff','#16181a','#8b9296','#d92d20','#f08c1a','#ffd23f','#2f9e52','#1f6feb','#7a4de0','#f25fa6'];
const paletteCache=new Map();let brand={logo:null,colors:[],font:'',job:''};
function photoColors(){
  const p=[...scene.layers].find(l=>isPhoto(l)&&!l.hidden&&bitmaps.has(l.asset));if(!p)return [];
  if(!paletteCache.has(p.asset))paletteCache.set(p.asset,getPalette(bitmaps.get(p.asset)));return paletteCache.get(p.asset);
}
function colors(label,value,set,none,first=[]){
  const row=h('div',{class:'scroller',role:'group','aria-label':label}),mark=v=>{for(const b of row.children)if(b.dataset.c)pressed(b,b.dataset.c===v);};
  const input=h('input',{type:'color','aria-label':label+', any color'});input.value=value||'#ffffff';input.oninput=()=>{set(input.value);mark(input.value);};input.onchange=settle;
  row.append(h('span',{class:'sw pick',title:'Any color'},input));
  if(none)row.append(h('button',{class:'sw off','aria-label':none.label,'data-c':'none',onClick:()=>{none.set();settle();redraw();}}));
  for(const x of [...new Set([...first,...brand.colors,...swatches.slice(0,2),...photoColors(),...swatches])])row.append(h('button',{class:'sw','data-c':x,'aria-label':label+' '+x,style:{background:x},onClick:()=>{set(x);mark(x);settle();if(none)redraw();}}));
  mark(value??'none');return row;
}
const field=(label,el)=>h('label',{class:'field'},label,el);

/* trays */
const setT=(k,v)=>edit('t'+k,l=>{const n={...safeText(l.text),[k]:v};if(validText(n))l.text=n;});
trays.words=l=>{
  const a=h('textarea',{rows:'2',maxlength:'800','aria-label':'Words',placeholder:'Type here'});a.value=l.text.value;
  a.oninput=()=>edit('words',x=>{x.text={...x.text,value:a.value};if(x.textMotion?.cues.length)x.textMotion={...x.textMotion,cues:[]};x.name=a.value.trim().replace(/\s+/g,' ').slice(0,60)||'Text';});a.onblur=settle;
  return ['Words',a,h('div',{class:'two wordrow'},seg('Alignment',[['left','Left'],['center','Center'],['right','Right']],l.text.align,v=>setT('align',v)),seg('Letter case',[[false,'Aa'],[true,'AA']],!!l.text.caps,v=>setT('caps',v)))];
};
trays.font=l=>{
  const row=h('div',{class:'scroller',role:'group','aria-label':'Font'},Object.entries(fonts).map(([k,[n,fam]])=>{const b=h('button',{class:'fontpick',style:{fontFamily:fam},onClick:()=>{setT('font',k);settle();for(const o of row.children)pressed(o,o===b);bold.hidden=!!fonts[k][2];}},n);pressed(b,k===l.text.font);return b;}));
  const tog=(k,n)=>{const b=h('button',{onClick:()=>{setT(k,!layer().text[k]);settle();pressed(b,layer().text[k]);}},n);pressed(b,l.text[k]);return b;};
  const bold=tog('bold','Bold');bold.hidden=!!fonts[l.text.font][2];
  requestAnimationFrame(()=>{const b=row.querySelector('[aria-pressed=true]');if(b)row.scrollLeft=b.offsetLeft-120;});
  return ['Font',row,slide('Size',8,560,l.text.size,v=>setT('size',v),'pixels'),h('div',{class:'seg'},bold,tog('italic','Italic'))];
};
trays.tcolor=l=>{const t=safeText(l.text);return ['Color',seg('Fill',[['solid','One color'],['gradient','Blend']],t.fill,v=>setT('fill',v)),colors('Text color',t.color,v=>setT('color',v)),
  t.fill==='gradient'&&colors('Second color',t.end,v=>setT('end',v)),t.fill==='gradient'&&slide('Direction',0,360,t.direction,v=>setT('direction',v),'degrees'),
  field('Texture',(()=>{const s=h('select',{},[['none','Smooth'],['grain','Grain'],['linen','Linen'],['hatch','Hatch'],['metal','Brushed metal']].map(([v,n])=>new Option(n,v)));s.value=t.texture;s.onchange=()=>{setT('texture',s.value);settle();redraw();};return s;})()),
  t.texture!=='none'&&slide('Strength',0,100,t.textureStrength,v=>setT('textureStrength',v),'%')];};
trays.toutline=l=>{const t=safeText(l.text);return ['Outline and label',slide('Outline',0,30,t.strokeWidth,v=>setT('strokeWidth',v),'%'),colors('Outline color',t.stroke,v=>edit('tstroke',x=>{x.text={...safeText(x.text),stroke:v,strokeWidth:x.text.strokeWidth||8};})),
  seg('Label behind text',[['none','No label'],['box','One block'],['lines','Each line']],t.plate,v=>setT('plate',v)),t.plate!=='none'&&colors('Label color',t.plateColor,v=>setT('plateColor',v))];};
trays.spacing=l=>{const t=safeText(l.text);return ['Spacing',slide('Letters',-10,60,t.spacing,v=>setT('spacing',v),'%'),slide('Lines',70,220,t.leading,v=>setT('leading',v),'%'),slide('Width',40,250,t.stretchX,v=>setT('stretchX',v),'%'),slide('Height',40,250,t.stretchY,v=>setT('stretchY',v),'%'),slide('Slant',-35,35,t.skewX,v=>setT('skewX',v),'degrees'),slide('Tilt',-35,35,t.skewY,v=>setT('skewY',v),'degrees')];};
trays.curve=l=>{const t=safeText(l.text);return ['Curve',slide('Curve',-100,100,t.curve,v=>setT('curve',v),'%'),seg('Curve presets',[[60,'Arch'],[-60,'Smile'],[100,'Circle'],[0,'Straight']],t.curve,v=>setT('curve',v)),h('p',{class:'note'},'More curve bends the words tighter. One line of text works best.')];};
trays.shadow=l=>{const s=l.shadow||shadowDefault,set=(k,v)=>edit('sh'+k,x=>{x.shadow={...(x.shadow||shadowDefault),[k]:v};});
  return ['Shadow',slide('Size',0,100,s.size,v=>set('size',v),'%'),slide('Strength',0,100,s.strength,v=>set('strength',v),'%'),colors('Shadow color',s.color,v=>edit('shcol',x=>{const o=x.shadow||shadowDefault;x.shadow={...o,color:v,size:o.size||20};})),seg('Shadow style',[[false,'Drop shadow'],[true,'Glow']],s.glow,v=>edit('shglow',x=>{const o=x.shadow||shadowDefault;x.shadow={...o,glow:v,size:o.size||20};}))];};
const A=(ic,name,fn)=>h('button',{onClick:fn},icon(ic),name);
const fit=l=>{l.scale=1;const [w,hh]=layerBox(l);l.scale=cap(Math.min(scene.width/w,scene.height/hh),.0001,20);l.x=l.y=.5;};
const shift=d=>act(l=>{const i=scene.layers.indexOf(l),j=i+d;if(scene.layers[j])[scene.layers[i],scene.layers[j]]=[scene.layers[j],scene.layers[i]];});
trays.arrange=l=>{
  const blend=h('select',{},Object.entries(blends).map(([v,n])=>new Option(n,v)));blend.value=l.blend||'source-over';blend.onchange=()=>{edit('blend',x=>{if(blend.value==='source-over')delete x.blend;else x.blend=blend.value;});settle();};
  const name=h('input',{maxlength:'160'});name.value=l.name;name.oninput=()=>edit('name',x=>{x.name=name.value||'Layer';});name.onchange=settle;
  return ['Arrange',h('div',{class:'acts'},A('up','Forward',()=>shift(1)),A('down','Back',()=>shift(-1)),A('centerh','Center',()=>act(x=>{x.x=.5;})),A('centerv','Middle',()=>act(x=>{x.y=.5;})),A('fit','Fit',()=>act(fit)),A('fliph','Flip',()=>act(x=>{x.flip*=-1;})),A('flipv','Upend',()=>act(x=>{x.flipY*=-1;})),A('lock','Lock',()=>act(x=>{x.locked=true;}))),
  slide('Size',1,Math.max(500,Math.ceil(l.scale*100)),Math.round(l.scale*100),v=>edit('scale',x=>{x.scale=v/100;}),'%'),slide('Turn',-180,180,Math.round(l.angle),v=>edit('angle',x=>{x.angle=v;}),'degrees'),slide('Opacity',0,100,Math.round(l.opacity*100),v=>edit('opacity',x=>{x.opacity=v/100;}),'%'),h('div',{class:'two'},field('Blend with layers below',blend),field('Layer name',name))];
};
trays.adjust=l=>{
  const a=l.adjust||{},im=bitmaps.get(l.asset),q=144/Math.max(im.width,im.height),mini=plane(im.width*q,im.height*q);mini.getContext('2d').drawImage(im,0,0,mini.width,mini.height);
  bitmaps.set('look',mini);const same=b=>Object.keys(adjustKeys).every(k=>k==='blur'||(a[k]||0)===(b[k]||0));
  const row=h('div',{class:'scroller',role:'group','aria-label':'Looks'},Object.entries(looks).map(([n,v])=>{
    setDraft(true);const pic=bakePhoto({asset:'look',adjust:v}),cv=plane(144,120),q2=Math.max(144/pic.width,120/pic.height);setDraft(false);cv.getContext('2d').drawImage(pic,(144-pic.width*q2)/2,(120-pic.height*q2)/2,pic.width*q2,pic.height*q2);
    const b=h('button',{class:'look',onClick:()=>{edit('look'+n,x=>{x.adjust={...v,...(x.adjust?.blur?{blur:x.adjust.blur}:{})};});settle();redraw();}},cv,n);pressed(b,same(v));return b;}));
  bitmaps.delete('look');
  return ['Adjust',row,...Object.entries(adjustKeys).map(([k,n])=>slide(n,['blur','fade'].includes(k)?0:-100,100,a[k]||0,v=>edit('a'+k,x=>{x.adjust={...x.adjust,[k]:v};}))),h('button',{onClick:()=>{edit('areset',x=>{delete x.adjust;});settle();redraw();}},'Reset photo')];
};
trays.pborder=l=>{const b=l.photoBorder||{on:false,color:'#ffffff',width:3},set=o=>edit('pb'+Object.keys(o),x=>{x.photoBorder={...b,...x.photoBorder,on:true,...o};});
  return ['Border and corners',colors('Border color',b.on?b.color:null,v=>set({color:v}),{label:'No border',set:()=>edit('pboff',x=>{delete x.photoBorder;})}),b.on&&slide('Width',1,20,b.width,v=>set({width:v}),'%'),slide('Round',0,50,l.round||0,v=>edit('round',x=>{if(v)x.round=v;else delete x.round;}),'%')];};
const shapeTile=(kind,fn,on)=>{const cv=plane(92,92),g=cv.getContext('2d'),[w,hh]=shapeSize({kind});g.translate(46,46);g.scale(84/Math.max(w,hh),84/Math.max(w,hh));paintShape(g,{kind,fill:'solid',color:on?'#0e2a34':parseInt(getComputedStyle(document.body).color.slice(4))>128?'#f3f4f4':'#16181a',end:'#000000',stroke:'#000000',line:1,direction:0,border:false});const b=h('button',{class:'tile','aria-label':kinds[kind],title:kinds[kind],onClick:()=>fn(kind)},cv);if(on!=null)pressed(b,on);return b;};
trays.addshape=()=>['Shapes',h('div',{class:'tiles'},Object.keys(kinds).map(k=>shapeTile(k,addShape)))];
const setS=(k,v)=>edit('s'+k,l=>{l.shape={...l.shape,[k]:v};});
trays.skind=l=>['Shape',h('div',{class:'tiles'},Object.keys(kinds).map(k=>shapeTile(k,v=>{edit('skind'+v,x=>{if(x.name===kinds[x.shape.kind])x.name=kinds[v];x.shape={...x.shape,kind:v};delete x.shape.d;if(v==='square'||v==='circle'){delete x.shape.w;delete x.shape.h;}delete x.credit;});settle();redraw();},k===l.shape.kind)))];
trays.scolor=l=>{const s=l.shape;return ['Color',seg('Fill',[['solid','One color'],['gradient','Blend'],['outline','No fill']],s.fill,v=>setS('fill',v)),s.fill!=='outline'&&colors('Fill color',s.color,v=>setS('color',v)),s.fill==='gradient'&&colors('Second color',s.end,v=>setS('end',v)),s.fill==='gradient'&&slide('Direction',0,360,s.direction,v=>setS('direction',v),'degrees')];};
trays.soutline=l=>{const s=l.shape,on=s.border||s.fill==='outline';return [s.kind==='ink'?'Line':'Outline',colors('Outline color',on?s.stroke:null,v=>edit('sstroke',x=>{x.shape={...x.shape,stroke:v,border:true};}),s.fill==='outline'?null:{label:'No outline',set:()=>setS('border',false)}),on&&slide('Width',1,30,s.line,v=>setS('line',v),'pixels')];};
// Drawing on the picture. Each arrow, line, circle or box is its own layer; pen strokes made in a row share one.
const inkPen={tool:'pen',color:'#d92d20',line:10};let penRun=null;
const markNames={pen:'Drawing',arrow:'Arrow',line:'Line',circle:'Circle',box:'Box'};
trays.draw=()=>['Draw',seg('Drawing tool',[['pen','Pen'],['arrow','Arrow'],['line','Line'],['circle','Circle'],['box','Box']],inkPen.tool,v=>{inkPen.tool=v;penRun=null;}),
  colors('Drawing color',inkPen.color,v=>{inkPen.color=v;},null,['#d92d20','#ffd23f','#ffffff','#1f6feb','#2f9e52']),slide('Thickness',3,30,inkPen.line,v=>{inkPen.line=v;}),
  h('button',{onClick:()=>addNote()},'Add a note'),h('p',{class:'note'},'Drag one finger on the picture to draw. Use two fingers to zoom in. Close this when you are done, then tap a mark to move it or change it.')];
// Points come in project pixels; the layer is sized so a line looks as thick on a big canvas as on a small one.
function makeMark(tool,runs){
  const q=Math.max(scene.width,scene.height)/1350,[a,b]=[runs[0][0],runs[0].at(-1)];
  if(tool==='arrow'){const t=Math.atan2(b.y-a.y,b.x-a.x),n=Math.min(Math.hypot(b.x-a.x,b.y-a.y)*.6,(inkPen.line*3.2+28)*q),wing=s=>({x:b.x-Math.cos(t+s*.55)*n,y:b.y-Math.sin(t+s*.55)*n});runs=[[a,b],[wing(1),b,wing(-1)]];}
  else if(tool!=='pen')runs=[[a,b]];
  const all=runs.flat();let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const p of all){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y);}
  const w=Math.max(2*q,x1-x0),hh=Math.max(2*q,y1-y0),cx=(x0+x1)/2,cy=(y0+y1)/2,l={...base(markNames[tool],cx/scene.width,cy/scene.height,q),shadow:{size:7,strength:55,color:'#000000',glow:false}};
  l.shape={kind:tool==='circle'?'oval':tool==='box'?'rectangle':'ink',fill:'outline',color:inkPen.color,end:'#d92d20',stroke:inkPen.color,border:true,line:inkPen.line,direction:0,w:w/q,h:hh/q};
  if(l.shape.kind==='ink')l.shape.ink=runs.map(r=>r.flatMap(p=>[Math.round((p.x-cx)/w*1e4)/1e4,Math.round((p.y-cy)/hh*1e4)/1e4]));
  return l;
}
// The pen layer that the next stroke can join: still on top, and not touched since.
function openRun(){const r=penRun,l=scene.layers.at(-1);return r&&l?.id===r.id&&!l.locked&&!l.hidden&&JSON.stringify([l.shape,l.x,l.y,l.scale,l.angle,l.opacity])===r.look&&l.shape.stroke===inkPen.color&&l.shape.line===inkPen.line&&r.runs.length<200&&r.runs.flat().length<20000?r:null;}
function finishMark(run){
  const tool=inkPen.tool,join=tool==='pen'&&openRun();
  try{if(!join)room();}catch(e){return toast(e.message);}
  const runs=join?[...join.runs,run]:[run],l=makeMark(tool,runs);checkpoint();
  if(join){l.id=join.id;scene.layers[scene.layers.length-1]=l;}else scene.layers.push(l);
  penRun=tool==='pen'?{id:l.id,runs,look:JSON.stringify([l.shape,l.x,l.y,l.scale,l.angle,l.opacity])}:null;changed();
}
const addNote=()=>guard(()=>{const l=insertText('#ffffff');Object.assign(l,{y:.5});l.text={...l.text,value:'Note',size:Math.round(cap(scene.width*.05,20,200)),plate:'box',plateColor:inkPen.color};if(parseInt(inkPen.color.slice(1,3),16)*.3+parseInt(inkPen.color.slice(3,5),16)*.59+parseInt(inkPen.color.slice(5,7),16)*.11>150)l.text.color='#16181a';l.name='Note';changed();openWords(true);})();
trays.background=()=>{const b=scene.bg||bgDefault,set=o=>editDoc('bg'+Object.keys(o),s=>{s.bg={...(s.bg||bgDefault),...o,kind:o.kind||(s.bg?.kind==='gradient'?'gradient':'solid')};$('empty').hidden=true;});
  return ['Backdrop',seg('Backdrop',[['none','See-through'],['solid','One color'],['gradient','Blend']],b.kind,v=>v==='none'?editDoc('bgnone',s=>{delete s.bg;}):set({kind:v})),b.kind!=='none'&&colors('Backdrop color',b.color,v=>set({color:v})),b.kind==='gradient'&&colors('Second color',b.end,v=>set({end:v})),b.kind==='gradient'&&slide('Direction',0,360,b.direction,v=>set({direction:v}),'degrees'),b.kind==='none'&&h('p',{class:'note'},'PNG and WebP keep see-through areas clear. JPEG turns them white.')];};
trays.frame=()=>{const f=scene.frame||frameDefault,set=o=>editDoc('fr'+Object.keys(o),s=>{const n={...(s.frame||frameDefault),...o};if(validFrame(n))s.frame=n;});
  return ['Frame',h('div',{class:'scroller',role:'group','aria-label':'Frame style'},Object.entries(frameStyles).map(([k,n])=>{const cv=plane(144,120),g=cv.getContext('2d');g.fillStyle='#8b9296';g.fillRect(0,0,144,120);paintFrame(g,144,120,{style:k,color:'#ffffff',width:12});const b=h('button',{class:'look',style:{width:'88px'},onClick:()=>{set({style:k});settle();redraw();}},cv,n);cv.style.width='88px';pressed(b,k===f.style);return b;})),
  f.style!=='none'&&colors('Frame color',f.color,v=>set({color:v})),f.style!=='none'&&slide('Width',1,18,f.width,v=>set({width:v}),'%')];};

/* ---------- layers list ---------- */
const thumbs=new Map();let layersQueued=0;
function paintLayers(){if($('layers').hidden||layersQueued)return;layersQueued=requestAnimationFrame(()=>{layersQueued=0;listLayers();});}
function layerThumb(l){
  const key=JSON.stringify([l.asset,l.mask,l.adjust,l.crop,l.round,l.photoBorder,l.text,l.shape,l.hides]),old=thumbs.get(l.id);if(old?.key===key)return old.cv;
  const cv=plane(88,88),m={...l,x:.5,y:.5,scale:1,angle:0,opacity:1,hidden:false,shadow:null,blend:undefined},[w,hh]=layerBox(m);m.scale=80/Math.max(w,hh,1);
  render(cv,cv.getContext('2d'),{width:88,height:88,layers:[m]});thumbs.set(l.id,{key,cv});return cv;
}
function listLayers(){
  const list=$('layerList');
  list.replaceChildren(...[...scene.layers].reverse().map(l=>{
    const flip=(k,on,off,names)=>h('button',{class:'ic'+(l[k]===(k==='locked')?'':' dim'),'aria-label':l[k]?names[1]:names[0],onClick:()=>{checkpoint();l[k]=!l[k];changed();}},icon(l[k]?on:off));
    const grip=h('button',{class:'ic grip','aria-label':'Move '+l.name+'. Use up and down arrow keys.'},icon('grip'));
    const row=h('div',{class:'layer'+(l.id===selected?' sel':'')+(l.hidden?' hid':''),'data-id':l.id},h('button',{class:'pick','aria-pressed':String(l.id===selected),onClick:()=>select(l.id,wide()?undefined:'layers')},layerThumb(l),h('span',{},l.name)),flip('hidden','eyeoff','eye',['Hide '+l.name,'Show '+l.name]),flip('locked','lock','unlock',['Lock '+l.name,'Unlock '+l.name]),grip);
    const move=d=>{const i=scene.layers.indexOf(l),j=cap(i+d,0,scene.layers.length-1);if(i===j)return;checkpoint();scene.layers.splice(i,1);scene.layers.splice(j,0,l);changed();};
    grip.onkeydown=e=>{const d={ArrowUp:1,ArrowDown:-1}[e.key];if(d){e.preventDefault();move(d);setTimeout(()=>list.querySelector(`[data-id="${l.id}"] .grip`)?.focus(),60);}};
    grip.onpointerdown=e=>{
      e.preventDefault();grip.setPointerCapture(e.pointerId);const y=e.clientY,size=row.offsetHeight;let d=0;row.classList.add('drag');
      grip.onpointermove=m=>{const i=scene.layers.indexOf(l),n=scene.layers.length;d=cap(Math.round((y-m.clientY)/size),-i,n-1-i);row.style.transform=`translateY(${m.clientY-y}px)`;
        const at=n-1-i;[...list.children].forEach((r,k)=>{if(r!==row)r.style.transform=d>0&&k<at&&k>=at-d?`translateY(${size}px)`:d<0&&k>at&&k<=at-d?`translateY(${-size}px)`:'';});};
      grip.onpointerup=grip.onpointercancel=()=>{grip.onpointermove=grip.onpointerup=grip.onpointercancel=null;if(d)move(d);else listLayers();};
    };
    return row;
  }),scene.layers.length?'':h('p',{class:'note',style:{padding:'4px 8px 10px'}},'Nothing here yet. Photos, text, shapes and stickers each become a layer you can move and reorder.'));
}
$('layersBtn').onclick=()=>openTray(tray==='layers'?'':'layers');

/* ---------- touch on the canvas ---------- */
const pts=new Map();let g=null;
const local=e=>{const r=mat.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};};
const toDoc=p=>({x:(p.x-view.left)/view.q,y:(p.y-view.top)/view.q});
// Text boxes are mostly empty space, so a small line tucked against a big headline wins the tap.
const top=p=>{
  const open=[...scene.layers].reverse().filter(l=>!l.locked),first=open.find(l=>hits(l,p,scene,0)),area=l=>layerSize(l).reduce((m,n)=>m*n,1)*l.scale**2;
  if(first?.text){const small=open.find(l=>l!==first&&l.text&&hits(l,p,scene,0)&&area(l)<area(first)*.4);if(small)return small;}
  return first||open.find(l=>hits(l,p,scene,(l.text?8:10)/view.q));
};
const pair=()=>{const [a,b]=pts.values();return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(8,Math.hypot(a.x-b.x,a.y-b.y)),t:Math.atan2(b.y-a.y,b.x-a.x)};};
const pose=l=>l&&{x:l.x,y:l.y,scale:l.scale,angle:l.angle,size:l.shape&&layerSize(l)};
mat.addEventListener('pointerdown',e=>{
  if(e.target.closest('button')||!ready||busy||e.button||pts.size>1)return;
  e.preventDefault();document.activeElement?.blur?.();mat.setPointerCapture(e.pointerId);const p=local(e);pts.set(e.pointerId,p);
  if(pts.size===1&&tray==='draw'&&!layer()){const d=toDoc(p);g={start:p,mode:'draw',moved:false,hit:null,view:{...view},run:[d]};return;}
  if(pts.size===1){
    const l=layer(),d=toDoc(p);g={start:p,mode:'',moved:false,hit:top(d),from:pose(l),view:{...view}};
    if(l&&!l.hidden&&!l.locked){
      const k=knobs(l),far=a=>Math.hypot(a.x-p.x,a.y-p.y),near=(a,r)=>far(a)<r;
      const side=k.sides.filter(a=>near(a,20)).sort((a,b)=>far(a)-far(b))[0];
      if(side&&far(side)<=far(k.spin)&&(side.short||k.pts.every(a=>far(side)<=far(a)))){g.mode='side';g.side=side;}
      else if(near(k.spin,24))g.mode='spin';else if(k.pts.some(a=>near(a,18)))g.mode='size';else if(inBox(l,d,scene))g.mode='move';
      g.mid=k.mid;
    }
    if(!g.mode)g.mode=g.hit?'grab':'pan';
  }else if(g){
    if(g.mode==='draw'){liveMark=null;queueDraw();}
    // Two fingers always act on the layer that is already selected, whatever is under them.
    if(!layer()&&g.hit)select(g.hit.id);
    const l=layer();g.from=pose(l);g.pair=pair();g.mode=l&&!l.locked?'pinch':'zoom';g.view={...view};
  }
});
function magnet(l){
  guides=[];const tol=7/view.q,[w,hh]=layerBox(l),W=scene.width,H=scene.height,x=l.x*W,y=l.y*H;
  const pull=(v,opts)=>{let best=null;for(const [at,line] of opts)if(Math.abs(v-at)<tol&&(!best||Math.abs(v-at)<Math.abs(v-best[0])))best=[at,line];return best;};
  const a=pull(x,[[W/2,W/2],[w/2,0],[W-w/2,W]]),b=pull(y,[[H/2,H/2],[hh/2,0],[H-hh/2,H]]);
  if(a){l.x=a[0]/W;guides.push({x:a[1]});}if(b){l.y=b[0]/H;guides.push({y:b[1]});}
}
const square=a=>{const n=Math.round(a/45)*45;return Math.abs(a-n)<3?turn(n):turn(a);};
mat.addEventListener('pointermove',e=>{
  if(!pts.has(e.pointerId)||!g)return;const p=local(e);pts.set(e.pointerId,p);
  const dx=p.x-g.start.x,dy=p.y-g.start.y;
  if(g.mode==='draw'){
    // Phones report several finger positions per frame; using them all keeps fast curves round.
    const more=e.getCoalescedEvents?.()||[];
    for(const q of (more.length?more:[e]).map(local)){const d=toDoc(q),last=g.run.at(-1);if(Math.hypot(d.x-last.x,d.y-last.y)*view.q>=2)g.run.push(d);}
    if(Math.hypot(dx,dy)>=5)g.moved=true;
    if(g.run.length>1&&(g.moved||inkPen.tool==='pen')){liveMark=makeMark(inkPen.tool,[g.run]);queueDraw();}
    return;
  }
  if(!g.moved){
    if(pts.size===1&&Math.hypot(dx,dy)<5)return;
    if(g.mode==='grab'){select(g.hit.id);g.from=pose(layer());g.mode='move';}
    if(['move','size','side','spin','pinch'].includes(g.mode))checkpoint();g.moved=true;
  }
  const l=layer(),f=g.from;
  if(g.mode==='pan'){if(view.z>1){view.x=g.view.x+dx;view.y=g.view.y+dy;place();}return;}
  if(g.mode==='zoom'){const n=pair();view.z=cap(g.view.z*n.d/g.pair.d,1,8);if(view.z<1.04)view.z=1;const k=view.z/g.view.z,r=mat.getBoundingClientRect();view.x=(n.x-r.width/2)-k*(g.pair.x-r.width/2-g.view.x);view.y=(n.y-r.height/2)-k*(g.pair.y-r.height/2-g.view.y);place();return;}
  if(!l||!f)return;
  if(g.mode==='move'&&pts.size===1){l.x=f.x+dx/view.q/scene.width;l.y=f.y+dy/view.q/scene.height;magnet(l);}
  else if(g.mode==='size'){const k=Math.hypot(p.x-g.mid.x,p.y-g.mid.y)/Math.max(6,Math.hypot(g.start.x-g.mid.x,g.start.y-g.mid.y));l.scale=cap(f.scale*k,.005,20);}
  else if(g.mode==='side'&&l.shape){
    // Only this side moves; the opposite one stays put. Width and height catch when they match, for a true square or circle.
    const {out,axis}=g.side,[w,hh]=f.size,was=(axis==='w'?w:hh)*f.scale,other=(axis==='w'?hh:w)*f.scale;
    let n=cap(was+(dx*out.x+dy*out.y)/view.q,4,20000);if(Math.abs(n-other)<7/view.q)n=other;
    l.shape={...l.shape,w,h:hh,[axis]:n/f.scale};l.x=f.x+out.x*(n-was)/2/scene.width;l.y=f.y+out.y*(n-was)/2/scene.height;
  }
  else if(g.mode==='spin'){const t=q=>Math.atan2(q.y-g.mid.y,q.x-g.mid.x);l.angle=square(f.angle+(t(p)-t(g.start))*180/Math.PI);}
  else if(g.mode==='pinch'&&pts.size===2){
    const n=pair();l.scale=cap(f.scale*n.d/g.pair.d,.005,20);l.angle=square(f.angle+(n.t-g.pair.t)*180/Math.PI);
    l.x=f.x+(n.x-g.pair.x)/view.q/scene.width;l.y=f.y+(n.y-g.pair.y)/view.q/scene.height;
  }else return;
  queueDraw();schedule();
});
let lastTap=0;
function lift(e){
  if(!pts.delete(e.pointerId)||!g)return;
  if(pts.size)return;
  const k=g;g=null;guides=[];
  if(k.mode==='draw'){
    liveMark=null;queueDraw();if(e.type==='pointercancel')return;
    if(inkPen.tool==='pen'){if(k.run.length<2)k.run.push({x:k.run[0].x+.5,y:k.run[0].y});finishMark(k.run);}
    else if(k.moved&&k.run.length>1)finishMark(k.run);
    return;
  }
  if(k.moved){queueDraw();syncBars();if(['move','size','side','spin','pinch'].includes(k.mode)){lastEdit='';if(tray==='arrange')redraw();else paintLayers();}return;}
  if(e.type==='pointercancel'||k.pair)return overlay();
  // A clean tap: pick what is under the finger, or let go of the current layer.
  if(['spin','size','side'].includes(k.mode))return;
  if(k.hit&&k.hit.id!==selected)select(k.hit.id);
  else if(k.hit){if(Date.now()-lastTap<450&&k.hit.text)openWords();}
  else if(selected)select(null);
  else{const d=toDoc(k.start),lock=[...scene.layers].reverse().find(l=>l.locked&&hits(l,d,scene));if(lock)toast(lock.name+' is locked.','Unlock',()=>{checkpoint();lock.locked=false;selected=lock.id;changed();});}
  lastTap=Date.now();
}
for(const n of ['pointerup','pointercancel'])mat.addEventListener(n,lift);
for(const n of ['touchmove','gesturestart','gesturechange'])mat.addEventListener(n,e=>{if(e.cancelable)e.preventDefault();},{passive:false});
mat.addEventListener('wheel',e=>{e.preventDefault();const p=local(e),r=mat.getBoundingClientRect(),z=view.z;if(e.ctrlKey||e.metaKey){view.z=cap(z*Math.exp(-e.deltaY*.01),1,8);const k=view.z/z;view.x=(p.x-r.width/2)-k*(p.x-r.width/2-view.x);view.y=(p.y-r.height/2)-k*(p.y-r.height/2-view.y);}else{view.x-=e.deltaX;view.y-=e.deltaY;}place();},{passive:false});
document.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]')||e.target.closest?.('input,textarea,select'))return;const mod=e.metaKey||e.ctrlKey,k=e.key.toLowerCase();
  if(mod&&k==='z'){e.preventDefault();e.shiftKey?time(redo,undo):time(undo,redo);}else if(mod&&k==='y'){e.preventDefault();time(redo,undo);}
  else if(mod&&k==='d'&&layer()){e.preventDefault();duplicate();}
  else if((k==='delete'||k==='backspace')&&layer()){e.preventDefault();remove();}
  else if(k==='escape'){if(tray)openTray('');else if(selected)select(null);}
  else if(k.startsWith('arrow')&&layer()&&!e.target.closest?.('.grip')){e.preventDefault();const n=e.shiftKey?10:1;edit('nudge',l=>{l.x+=({arrowleft:-n,arrowright:n}[k]||0)/scene.width;l.y+=({arrowup:-n,arrowdown:n}[k]||0)/scene.height;});}
});

/* ---------- adding things ---------- */
const base=(name,x=.5,y=.5,scale=1)=>({id:id(),name,x,y,scale,angle:0,opacity:1,flip:1,flipY:1,hidden:false,locked:false});
const room=(n=1)=>{if(scene.layers.length+n>MAX)throw Error('A project holds up to '+MAX+' layers. Remove one first.');};
async function decode(blob){const u=URL.createObjectURL(blob);try{const im=new Image();im.src=u;await im.decode();if(!im.naturalWidth)throw Error();return im;}catch{throw Error('That file is not a picture this phone can open.');}finally{URL.revokeObjectURL(u);}}
// Phone cameras now shoot 48 megapixels. Keep a working copy that is sharp at any export size here and safe for memory.
async function takeIn(blob,name=''){
  if(blob.size>120e6)throw Error('That picture is over 120 MB. Save a smaller copy first.');
  let im=await decode(blob),store=blob;const side=Math.max(im.naturalWidth,im.naturalHeight),q=Math.min(1,3200/side,Math.sqrt(8.5e6/(im.naturalWidth*im.naturalHeight)));
  if(q<1){const cv=plane(im.naturalWidth*q,im.naturalHeight*q),x=cv.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(im,0,0,cv.width,cv.height);const clear=/png|webp|gif|svg|avif/.test(blob.type);store=await imageBlob(cv,clear?'image/png':'image/jpeg',.93);im=await decode(store);}
  const key=id();await put('assets',key,store);bitmaps.set(key,im);blobs.set(key,store);return {key,im,name:(name||'Photo').replace(/\.(jpe?g|png|webp|heic|gif)$/i,'').slice(0,160)};
}
// A photo layer cropped to exactly cover a box given in project pixels.
function cover({key,im,name},x,y,w,hh,doc){
  const q=Math.max(w/im.width,hh/im.height),cw=Math.min(1,w/(im.width*q)),ch=Math.min(1,hh/(im.height*q)),l={...base(name,(x+w/2)/doc.width,(y+hh/2)/doc.height,q),asset:key};
  if(cw<.999||ch<.999)l.crop={x:(1-cw)/2,y:(1-ch)/2,w:cw,h:ch};return l;
}
let pickFor=null;
function pickPhotos(then=null){pickFor=then;$('images').click();}
async function addPhotos(files){
  room(files.length);const got=[];for(const f of files)got.push(await takeIn(f,f.name));
  const first=!scene.layers.length&&!scene.bg;checkpoint();
  for(const p of got){
    const l={...base(p.name),asset:p.key};
    if(first&&got.length===1&&!customName(scene)&&!undo.some(s=>s.layers.length)){const q=Math.min(1,2000/Math.max(p.im.width,p.im.height));scene.width=Math.round(p.im.width*q);scene.height=Math.round(p.im.height*q);l.scale=q;}
    else{fit(l);if(scene.layers.length)l.scale*=.62;}
    scene.layers.push(l);selected=l.id;
  }
  changed();await persist();
}
$('images').onchange=e=>{const f=[...e.target.files],then=pickFor;pickFor=null;e.target.value='';if(f.length)run(()=>then?then(f):addPhotos(f));};
$('emptyPhoto').onclick=()=>pickPhotos();
function add(l,key){checkpoint();scene.layers.push(l);selected=l.id;tray=key||'';changed();}
const guard=fn=>(...a)=>{if(!ready||busy)return;try{fn(...a);}catch(e){toast(e.message);}};
function openWords(all){openTray('words');const t=$('trayBody').querySelector('textarea');t.focus({preventScroll:true});if(all)t.select();}
function insertText(color,motion){
  room();const l={...base('Your text'),text:{...textDefaults,font:brand.font||'heavy',size:Math.round(cap(scene.width*.09,24,250)),color:color??(scene.bg?.kind==='solid'&&parseInt(scene.bg.color.slice(1,3),16)>150?'#16181a':'#ffffff')}};
  if(motion){l.textMotion=motion;if(color==='#ffffff')l.text.strokeWidth=5;}
  add(l);return l;
}
const addText=guard(()=>{insertText();openWords(true);});
const addShape=guard(kind=>{room();const l={...base(kinds[kind]),shape:{kind,fill:'solid',color:photoColors()[2]||'#ffd23f',end:'#d92d20',stroke:'#ffffff',border:false,line:6,direction:0}},[w,hh]=shapeSize(l.shape);l.scale=Math.min(scene.width*.4/w,scene.height*.4/hh);add(l,'scolor');});
function duplicate(){try{room();}catch(e){return toast(e.message);}act(l=>{const n={...clone(l),id:id(),x:l.x+.03,y:l.y+.03};scene.layers.splice(scene.layers.indexOf(l)+1,0,n);selected=n.id;});}
function remove(){const l=layer();if(!l||l.locked)return;act(()=>{scene.layers=scene.layers.filter(x=>x!==l);selected=null;});toast('Deleted '+l.name+'.','Undo',()=>time(undo,redo));}
$('dup').onclick=duplicate;$('del').onclick=remove;$('done').onclick=()=>{tray='';select(null);};
$('undo').onclick=()=>time(undo,redo);$('redo').onclick=()=>time(redo,undo);
$('replace').onchange=e=>{const f=e.target.files[0],l=layer();e.target.value='';if(!f||!isPhoto(l)||l.locked)return;run(async()=>{
  const [w,hh]=layerSize(l),p=await takeIn(f,f.name),n=cover(p,0,0,w*l.scale,hh*l.scale,scene);checkpoint();Object.assign(l,{asset:p.key,name:p.name,scale:n.scale});
  for(const k of ['mask','rawMask','edgeSettings','feather','crop','hides'])delete l[k];if(n.crop)l.crop=n.crop;changed();await persist();});};
document.addEventListener('paste',e=>{
  if(!ready||busy||e.target.closest?.('input,textarea'))return;const f=[...(e.clipboardData?.files||[])].filter(x=>x.type.startsWith('image/'));if(f.length){e.preventDefault();run(()=>addPhotos(f));}
});
mat.addEventListener('dragover',e=>e.preventDefault());mat.addEventListener('drop',e=>{e.preventDefault();const f=[...e.dataTransfer.files].filter(x=>x.type.startsWith('image/'));if(f.length)run(()=>addPhotos(f));});
function cutout(){
  const l=layer();if(!isPhoto(l)||busy)return;if(l.locked)return toast('This layer is locked.');
  cutLayer(bitmaps.get(l.asset),bitmaps.get(l.rawMask||l.mask),async(blob,feather,raw,settings)=>{
    const key=id(),rawKey=id(),im=await decode(blob),rawIm=await decode(raw);await put('assets',key,blob);await put('assets',rawKey,raw);
    blobs.set(key,blob);blobs.set(rawKey,raw);bitmaps.set(key,im);bitmaps.set(rawKey,rawIm);
    checkpoint();Object.assign(l,{mask:key,rawMask:rawKey,edgeSettings:settings,feather});changed();await persist();
    toast('Background removed.','Put it back',()=>{checkpoint();for(const k of ['mask','rawMask','edgeSettings','feather'])delete l[k];changed();});
  },l.edgeSettings);
}

/* ---------- crop ---------- */
const ratios=[['Free',0],['Square',1],['4:5',.8],['5:4',1.25],['9:16',9/16],['16:9',16/9],['3:2',1.5],['2:3',2/3]];let cr=null;
function paintCrop(){
  const v=$('cropView'),x=v.getContext('2d'),{im,r}=cr;x.clearRect(0,0,v.width,v.height);x.drawImage(im,0,0,v.width,v.height);x.fillStyle='#000a';x.beginPath();x.rect(0,0,v.width,v.height);
  const a=r.x*v.width,b=r.y*v.height,w=r.w*v.width,hh=r.h*v.height;x.rect(a,b,w,hh);x.fill('evenodd');const u=v.width/(v.clientWidth||v.width);x.strokeStyle='#fff';x.lineWidth=2*u;x.strokeRect(a,b,w,hh);
  x.lineWidth=.8*u;x.globalAlpha=.6;x.beginPath();for(const t of [1/3,2/3]){x.moveTo(a+w*t,b);x.lineTo(a+w*t,b+hh);x.moveTo(a,b+hh*t);x.lineTo(a+w,b+hh*t);}x.stroke();x.globalAlpha=1;
  x.fillStyle='#fff';x.strokeStyle='#1d9fce';x.lineWidth=2*u;for(const [i,j] of [[a,b],[a+w,b],[a,b+hh],[a+w,b+hh]]){x.beginPath();x.arc(cap(i,7*u,v.width-7*u),cap(j,7*u,v.height-7*u),7*u,0,7);x.fill();x.stroke();}
}
function setRatio(q){cr.ratio=q;if(q){const A=cr.im.width/cr.im.height;let w=cr.r.w,hh=w*A/q;if(hh>1){hh=1;w=q/A;}const X=cr.r.x+cr.r.w/2,Y=cr.r.y+cr.r.h/2;cr.r={w,h:hh,x:cap(X-w/2,0,1-w),y:cap(Y-hh/2,0,1-hh)};}
  [...$('cropRatios').children].forEach((b,i)=>pressed(b,ratios[i][1]===q));paintCrop();}
$('cropRatios').append(...ratios.map(([n,q])=>h('button',{onClick:()=>setRatio(q)},n)));
function openCrop(){
  const l=layer();if(!isPhoto(l))return;if(l.locked)return toast('This layer is locked.');const im=maskPhoto(l)||bitmaps.get(l.asset),q=Math.min(1,1100/Math.max(im.width,im.height)),v=$('cropView');
  v.width=Math.round(im.width*q);v.height=Math.round(im.height*q);cr={l,im,r:{...(l.crop||{x:0,y:0,w:1,h:1})},ratio:0};$('crop').showModal();setRatio(0);
}
$('cropView').onpointerdown=e=>{
  const v=$('cropView'),b=v.getBoundingClientRect(),at=m=>({x:(m.clientX-b.left)/b.width,y:(m.clientY-b.top)/b.height}),s=at(e),o={...cr.r},A=cr.im.width/cr.im.height;v.setPointerCapture(e.pointerId);
  const cs=[[0,0],[1,0],[0,1],[1,1]].map(([i,j])=>({i,j,d:Math.hypot((o.x+i*o.w-s.x)*b.width,(o.y+j*o.h-s.y)*b.height)})).sort((m,n)=>m.d-n.d)[0],corner=cs.d<34?cs:null;
  v.onpointermove=m=>{const p=at(m),dx=p.x-s.x,dy=p.y-s.y;
    if(!corner)cr.r={...o,x:cap(o.x+dx,0,1-o.w),y:cap(o.y+dy,0,1-o.h)};
    else{const fx=corner.i?o.x:o.x+o.w,fy=corner.j?o.y:o.y+o.h,mw=corner.i?1-fx:fx,mh=corner.j?1-fy:fy;let w=cap((corner.i?1:-1)*(cap(p.x,0,1)-fx),.04,mw),hh=cap((corner.j?1:-1)*(cap(p.y,0,1)-fy),.04,mh);
      if(cr.ratio){w=Math.min(Math.max(w,hh*cr.ratio/A),mw,mh*cr.ratio/A);hh=w*A/cr.ratio;}cr.r={x:corner.i?fx:fx-w,y:corner.j?fy:fy-hh,w,h:hh};}
    paintCrop();};
  v.onpointerup=v.onpointercancel=()=>{v.onpointermove=null;};
};
$('cropReset').onclick=()=>{cr.r={x:0,y:0,w:1,h:1};setRatio(0);};
$('cropApply').onclick=()=>{
  const {l,r,im}=cr,o=l.crop||{x:0,y:0,w:1,h:1},a=l.angle*Math.PI/180;checkpoint();
  const u=((r.x+r.w/2)-(o.x+o.w/2))*im.width*l.scale*l.flip,v=((r.y+r.h/2)-(o.y+o.h/2))*im.height*l.scale*l.flipY;
  l.x+=(u*Math.cos(a)-v*Math.sin(a))/scene.width;l.y+=(u*Math.sin(a)+v*Math.cos(a))/scene.height;
  if(r.w>.998&&r.h>.998)delete l.crop;else l.crop={...r};$('crop').close();changed();
};

/* ---------- hide something in a photo ---------- */
let hd=null;const hideSet={style:'blur',oval:false,strength:70},hideView=$('hideView');
const hideSpot=()=>hd?.list[hd.sel];
function openHide(){
  const l=layer();if(!isPhoto(l))return;if(l.locked)return toast('This layer is locked.','Unlock',()=>{checkpoint();l.locked=false;changed();});
  const im=maskPhoto(l)||bitmaps.get(l.asset),q=Math.min(1,1600/Math.max(im.width,im.height)),photo=plane(im.width*q,im.height*q);photo.getContext('2d').drawImage(im,0,0,photo.width,photo.height);
  const k=Math.min(1,1100/Math.max(photo.width,photo.height));hideView.width=Math.round(photo.width*k);hideView.height=Math.round(photo.height*k);
  hd={l,photo,proof:plane(photo.width,photo.height),list:clone(l.hides||[]),sel:-1,z:1,x:0,y:0,g:null,pts:new Map(),frame:0};hideBar();$('hide').showModal();paintHide();
}
function paintHide(){if(hd&&!hd.frame)hd.frame=requestAnimationFrame(()=>{
  if(!hd)return;hd.frame=0;const {photo,proof,list,sel,z,x,y}=hd,p=proof.getContext('2d'),v=hideView,g=v.getContext('2d'),u=v.width/(v.clientWidth||v.width);
  p.clearRect(0,0,proof.width,proof.height);p.drawImage(photo,0,0);paintHides(p,proof,list);
  g.clearRect(0,0,v.width,v.height);g.drawImage(proof,x,y,v.width*z,v.height*z);
  list.forEach((s,i)=>{const a=x+s.x*v.width*z,b=y+s.y*v.height*z,w=s.w*v.width*z,hh=s.h*v.height*z;
    for(const [c,n] of [['#fff',i===sel?4:2.5],['#1d9fce',i===sel?2:1]]){g.strokeStyle=c;g.lineWidth=n*u;g.beginPath();if(s.oval)g.ellipse(a+w/2,b+hh/2,w/2,hh/2,0,0,7);else g.rect(a,b,w,hh);g.stroke();}
    if(i===sel)for(const [c,d] of [[a,b],[a+w,b],[a,b+hh],[a+w,b+hh]]){g.fillStyle='#fff';g.lineWidth=2*u;g.beginPath();g.arc(c,d,7*u,0,7);g.fill();g.stroke();}});
});}
function hideBar(){
  const s=hideSpot()||hideSet,set=(k,v)=>{hideSet[k]=v;const o=hideSpot();if(o)o[k]=v;hideBar();paintHide();};
  for(const b of $('hideStyle').children){pressed(b,b.dataset.v===s.style);b.onclick=()=>set('style',b.dataset.v);}
  for(const b of $('hideShape').children){pressed(b,(b.dataset.v==='oval')===s.oval);b.onclick=()=>set('oval',b.dataset.v==='oval');}
  $('hideStrength').value=s.strength;$('hideStrengthRow').hidden=s.style==='solid';$('hideStrength').oninput=e=>{const v=+e.target.value;hideSet.strength=v;const o=hideSpot();if(o)o.strength=v;paintHide();};
  $('hideRemove').disabled=!hideSpot();$('hideFit').hidden=hd.z===1;
  $('hideNote').textContent=!hd.list.length?'Drag a box over what you want hidden. Pinch with two fingers to zoom in.':hideSpot()?'These buttons change the spot with round corners. Tap an empty area first to set up the next one.':'Drag to hide more, or tap a spot to change it. Solid is safest for account numbers and anything private.';
}
hideView.onpointerdown=e=>{
  if(!hd||e.button||hd.pts.size>1)return;e.preventDefault();hideView.setPointerCapture(e.pointerId);
  const b=hideView.getBoundingClientRect(),at={x:(e.clientX-b.left)/b.width,y:(e.clientY-b.top)/b.height};hd.pts.set(e.pointerId,at);
  if(hd.pts.size===2){if(hd.g?.back){hd.list=hd.g.back;hd.sel=hd.g.was;}const [p,q]=hd.pts.values();hd.g={mode:'zoom',mx:(p.x+q.x)/2,my:(p.y+q.y)/2,d:Math.max(.02,Math.hypot((p.x-q.x)*b.width,(p.y-q.y)*b.height)),z:hd.z,x:hd.x/hideView.width,y:hd.y/hideView.height};hideBar();return paintHide();}
  const to=p=>({x:cap((p.x-hd.x/hideView.width)/hd.z,0,1),y:cap((p.y-hd.y/hideView.height)/hd.z,0,1)}),p=to(at),px=(dx,dy)=>Math.hypot(dx*hd.z*b.width,dy*hd.z*b.height),s=hideSpot(),g={back:clone(hd.list),was:hd.sel,start:p,moved:false,px};
  const knob=s&&[[0,0],[1,0],[0,1],[1,1]].map(([i,j])=>({i,j,d:px(s.x+i*s.w-p.x,s.y+j*s.h-p.y)})).sort((m,n)=>m.d-n.d)[0],inside=t=>p.x>=t.x&&p.x<=t.x+t.w&&p.y>=t.y&&p.y<=t.y+t.h;
  const middle=s&&inside(s)&&px(p.x-s.x-s.w/2,p.y-s.y-s.h/2)<knob.d;
  if(knob&&knob.d<24&&!middle){g.mode='size';g.fix={x:knob.i?s.x:s.x+s.w,y:knob.j?s.y:s.y+s.h};}
  else{const n=s&&inside(s)?hd.sel:hd.list.findLastIndex(inside);if(n>=0){hd.sel=n;g.mode='move';g.from={...hd.list[n]};}else{g.mode='new';g.fix=p;hd.sel=-1;}}
  hd.g=g;hideBar();paintHide();
};
hideView.onpointermove=e=>{
  if(!hd?.g||!hd.pts.has(e.pointerId))return;const b=hideView.getBoundingClientRect(),at={x:(e.clientX-b.left)/b.width,y:(e.clientY-b.top)/b.height},g=hd.g,W=hideView.width,H=hideView.height;hd.pts.set(e.pointerId,at);
  if(g.mode==='zoom'){if(hd.pts.size<2)return;const [p,q]=hd.pts.values(),mx=(p.x+q.x)/2,my=(p.y+q.y)/2;hd.z=cap(g.z*Math.hypot((p.x-q.x)*b.width,(p.y-q.y)*b.height)/g.d,1,10);if(hd.z<1.05)hd.z=1;const k=hd.z/g.z;hd.x=cap((mx-k*(g.mx-g.x))*W,W-W*hd.z,0);hd.y=cap((my-k*(g.my-g.y))*H,H-H*hd.z,0);$('hideFit').hidden=hd.z===1;return paintHide();}
  const p={x:cap((at.x-hd.x/W)/hd.z,0,1),y:cap((at.y-hd.y/H)/hd.z,0,1)};
  if(!g.moved&&g.px(p.x-g.start.x,p.y-g.start.y)<5)return;g.moved=true;
  if(g.mode==='move'){const s=hd.list[hd.sel];s.x=cap(g.from.x+p.x-g.start.x,0,1-s.w);s.y=cap(g.from.y+p.y-g.start.y,0,1-s.h);}
  else{
    if(g.mode==='new'&&hd.sel<0){if(hd.list.length>=40)return;hd.list.push({x:p.x,y:p.y,w:0,h:0,...hideSet});hd.sel=hd.list.length-1;}
    const s=hd.list[hd.sel];Object.assign(s,{x:Math.min(p.x,g.fix.x),y:Math.min(p.y,g.fix.y),w:Math.max(.002,Math.abs(p.x-g.fix.x)),h:Math.max(.002,Math.abs(p.y-g.fix.y))});s.x=Math.min(s.x,1-s.w);s.y=Math.min(s.y,1-s.h);
  }
  paintHide();
};
hideView.onpointerup=hideView.onpointercancel=e=>{
  if(!hd?.pts.delete(e.pointerId))return;const g=hd.g;if(hd.pts.size)return;hd.g=null;
  if(e.type==='pointercancel'&&g?.back){hd.list=g.back;hd.sel=g.was;}
  else if(g?.mode==='new'&&hd.sel>=0){const s=hd.list[hd.sel];if(g.px(s.w,0)<6||g.px(0,s.h)<6){hd.list.splice(hd.sel,1);hd.sel=-1;}}
  hideBar();paintHide();
};
for(const n of ['touchmove','gesturestart','gesturechange'])hideView.addEventListener(n,e=>{if(e.cancelable)e.preventDefault();},{passive:false});
$('hideFit').onclick=()=>{hd.z=1;hd.x=hd.y=0;hideBar();paintHide();};
$('hideRemove').onclick=()=>{hd.list.splice(hd.sel,1);hd.sel=-1;hideBar();paintHide();};
$('hideApply').onclick=()=>{const {l,list}=hd;if(scene.layers.includes(l)&&JSON.stringify(list)!==JSON.stringify(l.hides||[])){checkpoint();if(list.length)l.hides=list;else delete l.hides;changed();}$('hide').close();};
$('hide').addEventListener('close',()=>{if(hd){cancelAnimationFrame(hd.frame);hd.photo.width=hd.proof.width=1;hd=null;}});

/* ---------- canvas size ---------- */
const sizes=[['Portrait',1080,1350],['Square',1080,1080],['Story',1080,1920],['Wide',1920,1080],['Landscape',1600,1200],['Banner',1500,500]];
const sizeTarget=()=>{const [w,hh]=[+$('sizeW').value,+$('sizeH').value];if(![w,hh].every(n=>Number.isInteger(n)&&n>=64&&n<=4096))return null;return reframe(scene,w,hh,$('sizeMode').value,l=>{if(!isPhoto(l)||!bitmaps.has(l.asset))return false;const [a,b]=layerBox(l);return a>=scene.width*.9&&b>=scene.height*.9;});};
function proofOf(cv,doc,side=480){const q=side/Math.max(doc.width,doc.height);cv.width=Math.max(1,doc.width*q);cv.height=Math.max(1,doc.height*q);render(cv,cv.getContext('2d'),doc);}
function sizeProof(){const t=sizeTarget();$('sizeNote').textContent=t?'':'Use 64 to 4096 pixels on each side.';$('sizeApply').disabled=$('sizeCopy').disabled=!t;if(t)proofOf($('sizeProof'),t);[...$('sizePresets').children].forEach((b,i)=>pressed(b,+$('sizeW').value===sizes[i][1]&&+$('sizeH').value===sizes[i][2]));}
$('sizePresets').append(...sizes.map(([n,w,hh])=>h('button',{onClick:()=>{$('sizeW').value=w;$('sizeH').value=hh;sizeProof();}},n)));
$('sizeW').oninput=$('sizeH').oninput=$('sizeMode').onchange=sizeProof;
$('size').onclick=()=>{if(!ready||busy)return;$('sizeW').value=scene.width;$('sizeH').value=scene.height;$('resize').showModal();sizeProof();};
$('sizeApply').onclick=()=>{const t=sizeTarget();if(!t)return;checkpoint();scene=t;view.z=1;$('resize').close();changed();};
$('sizeCopy').onclick=()=>run(async()=>{const t=sizeTarget();await openCopy(t,t.width+' × '+t.height);$('resize').close();toast('Made a copy. The original is in Projects.');});

/* ---------- export ---------- */
let downloads=null;const hosted=!!window.claude?.use;if(hosted)window.claude.use('downloads').then(d=>{downloads=d;}).catch(()=>{});
async function saveFile(file){
  if(hosted){if(!downloads)throw Error('Saving is not available in this preview.');await downloads.save({filename:file.name,data:file});return;}
  const u=URL.createObjectURL(file),a=h('a',{href:u,download:file.name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000);
}
const canShare=f=>{try{return !hosted&&!!navigator.share&&navigator.canShare?.({files:[f]})===true;}catch{return false;}};
let fmt='jpeg',mult='1',outFile=null,outPass=0,outTimer;
const notes={jpeg:'Smallest file. Good for texting and posting photos.',png:'Sharpest edges and keeps see-through areas.',webp:'Small file that keeps see-through areas. Some older apps cannot open it.'};
const fileName=()=>titleOf(scene).replace(/[\\/:*?"<>|]/g,'-');
function prepare(){
  const pass=++outPass,w=Math.round(scene.width*mult),hh=Math.round(scene.height*mult),q=+$('outQ').value/100;clearTimeout(outTimer);outFile=null;
  for(const [box,v] of [['outFormat',fmt],['outScale',mult]])for(const b of $(box).children)pressed(b,b.dataset.v===v);
  $('outNote').textContent=notes[fmt]+(scene.layers.some(l=>l.credit&&!l.hidden)?' This design uses art that needs a credit. When you post it, add: Icons by game-icons.net, CC BY 3.0.':'');$('outQRow').hidden=fmt==='png';$('outQv').value=$('outQ').value;for(const k of ['outSave','outShare','outCopy'])$(k).disabled=true;
  if(w>8192||hh>8192||w*hh>16e6){$('outInfo').textContent=w+' × '+hh+' is too big for a phone to make. Pick a smaller size.';return;}
  $('outInfo').textContent=w+' × '+hh+' pixels, working…';
  outTimer=setTimeout(async()=>{try{
    const cv=plane(w,hh),x=cv.getContext('2d');render(cv,x,scene);if(fmt==='jpeg'){x.globalCompositeOperation='destination-over';x.fillStyle='#fff';x.fillRect(0,0,w,hh);}
    const b=await imageBlob(cv,'image/'+fmt,q);cv.width=cv.height=1;if(pass!==outPass)return;if(b.type!=='image/'+fmt)throw Error('This browser cannot make '+fmt.toUpperCase()+' files. Pick another type.');
    outFile=new File([b],fileName()+'.'+(fmt==='jpeg'?'jpg':fmt),{type:b.type});$('outInfo').textContent=w+' × '+hh+' pixels, '+(b.size>1e6?(b.size/1e6).toFixed(1)+' MB':Math.ceil(b.size/1e3)+' KB');
    const s=canShare(outFile);$('outShare').hidden=!s;$('outSave').classList.toggle('go',!s);for(const k of ['outSave','outShare','outCopy'])$(k).disabled=false;
  }catch(e){if(pass===outPass)$('outInfo').textContent=e.message;}},120);
}
$('export').onclick=()=>{if(!ready||busy)return;$('out').showModal();proofOf($('outProof'),scene);$('outShare').hidden=!navigator.share||hosted;$('outCopy').hidden=hosted||!window.ClipboardItem;
  prepare();};
for(const b of $('outFormat').children)b.onclick=()=>{fmt=b.dataset.v;prepare();};for(const b of $('outScale').children)b.onclick=()=>{mult=b.dataset.v;prepare();};$('outQ').oninput=prepare;
$('outSave').onclick=async()=>{if(!outFile)return;try{await saveFile(outFile);toast('Saved '+outFile.name+'.');}catch(e){toast(e.message||'The file was not saved.');}};
$('outShare').onclick=async()=>{if(!outFile)return;try{await navigator.share({files:[outFile]});$('out').close();}catch(e){if(e.name!=='AbortError')toast('Sharing failed. Use Download instead.');}};
$('outCopy').onclick=async()=>{try{await navigator.clipboard.write([new ClipboardItem({'image/png':(async()=>{const cv=plane(scene.width,scene.height);render(cv,cv.getContext('2d'),scene);return imageBlob(cv,'image/png');})()})]);toast('Image copied.');}catch{toast('This browser would not copy the image. Use Download.');}};
$('outMotion').onclick=()=>{$('out').close();animate.open();};

/* ---------- brand ---------- */
// One brand per device: a logo, up to six colors and a font. Kept beside the projects, never sent anywhere.
const keepBrand=async o=>{const n={...brand,...o};await put('projects','brand',n);brand=n;};
async function brandLogo(){const key='brand-logo';if(brand.logo&&!bitmaps.has(key))bitmaps.set(key,await decode(brand.logo));return brand.logo?{key,im:bitmaps.get(key),name:'Logo'}:null;}
let logoUrl='';
function logoSrc(){URL.revokeObjectURL(logoUrl);return logoUrl=URL.createObjectURL(brand.logo);}
const corner4=[['tl','Top left'],['tr','Top right'],['bl','Bottom left'],['br','Bottom right']];
function logoLayer(im,asset,w,hh,{corner='br',size=22,strength=100}={}){
  const q=Math.min(Math.min(w,hh)*1.25*size/100/im.width,hh*.6/im.height),m=Math.min(w,hh)*.035,lw=im.width*q/2+m,lh=im.height*q/2+m;
  return {...base('Logo',corner[1]==='l'?lw/w:1-lw/w,corner[0]==='t'?lh/hh:1-lh/hh,q),asset,opacity:strength/100};
}
trays.brand=()=>{
  const pickLogo=h('input',{type:'file',accept:'image/*','aria-label':'Choose a logo picture'});
  pickLogo.onchange=()=>{const f=pickLogo.files[0];if(f)run(async()=>{
    if(f.size>40e6)throw Error('That logo file is too big. Use one under 40 MB.');
    const im=await decode(f),q=Math.min(1,1400/Math.max(im.naturalWidth,im.naturalHeight)),cv=plane(im.naturalWidth*q,im.naturalHeight*q);cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);
    const logo=await imageBlob(cv,'image/png'),found=brand.colors.length?brand.colors:getPalette(cv).slice(0,4);
    await keepBrand({logo,colors:found});forget('brand-logo');brandAsset='';redraw();toast('Logo saved to your brand.');});};
  const loader=h('input',{type:'file',accept:'.json,application/json','aria-label':'Load a brand file'});loader.onchange=()=>{const f=loader.files[0];if(f)run(()=>loadBrand(f));};
  const add=h('input',{type:'color','aria-label':'Add a brand color'});add.value=brand.colors.at(-1)||'#1f6feb';
  add.onchange=()=>{const v=add.value;if(!brand.colors.includes(v))run(async()=>{await keepBrand({colors:[...brand.colors,v].slice(0,6)});redraw();});};
  const font=h('select',{},new Option('App default',''),...Object.entries(fonts).map(([k,[n]])=>new Option(n,k)));font.value=brand.font;font.onchange=()=>run(()=>keepBrand({font:font.value}));
  return ['Brand',
    h('div',{class:'brandrow'},brand.logo&&h('span',{class:'logo'},h('img',{src:logoSrc(),alt:'Your logo'})),h('label',{class:'btn'},brand.logo?'Change logo':'Add your logo',pickLogo),
      brand.logo&&h('button',{class:'ic','aria-label':'Remove logo',onClick:()=>run(async()=>{const old=brand.logo;await keepBrand({logo:null});forget('brand-logo');brandAsset='';redraw();toast('Removed the logo.','Undo',()=>run(async()=>{await keepBrand({logo:old});redraw();}));})},icon('trash'))),
    brand.logo&&h('div',{class:'two'},h('button',{class:'go',onClick:()=>run(addLogo)},'Put on design'),h('button',{onClick:()=>openBulk('photos','stamp')},'Stamp many photos')),
    !brand.logo&&h('button',{onClick:()=>openBulk('photos','stamp')},'Stamp job and date on photos'),
    !brand.logo&&h('p',{class:'note'},'Save your logo, colors and font once. Your colors then show first everywhere you pick a color. A logo with a see-through background works best.'),
    h('div',{class:'field'},'Brand colors',h('div',{class:'scroller',role:'group','aria-label':'Brand colors'},brand.colors.length<6&&h('span',{class:'sw pick',title:'Add a color'},add),
      ...brand.colors.map(x=>h('button',{class:'sw rmc','aria-label':'Remove brand color '+x,style:{background:x},onClick:()=>run(async()=>{const old=brand.colors;await keepBrand({colors:old.filter(y=>y!==x)});redraw();toast('Removed that color.','Undo',()=>run(async()=>{await keepBrand({colors:old});redraw();}));})})))),
    field('Font for new text',font),
    h('div',{class:'field'},'Use this on your other devices',h('div',{class:'two'},h('button',{onClick:()=>run(sendBrand)},'Send brand file'),h('label',{class:'btn'},'Load brand file',loader))),
    h('p',{class:'note'},'The file holds your logo, colors, font and templates. Send it to your other device, then load it there.')];
};
// The brand file carries templates too, with the pictures they use.
async function sendBrand(){
  const list=await get('projects','templates')||[];if(!brand.logo&&!brand.colors.length&&!brand.font&&!list.length)throw Error('Add a logo, a color or a template first.');
  const assets={};for(const t of list)for(const k of new Set(photoKeys(t.doc)))if(!assets[k]){const b=await get('assets',k);if(!b)throw Error('A picture in the template '+t.name+' is missing from this device.');assets[k]=await dataURL(b);}
  const file=new File([JSON.stringify({format:'icp-brand',version:1,brand:{logo:brand.logo?await dataURL(brand.logo):null,colors:brand.colors,font:brand.font},templates:list.map(({name,doc,created,thumbnail})=>({name,doc,created,thumbnail})),assets})],'Composer brand.json',{type:'application/json'});
  if(!canShare(file)){await saveFile(file);return toast('Brand file saved. Load it on your other device under Brand.');}
  // Building the file can outlast the tap that allows sharing, so offer the tap again.
  const go=()=>navigator.share({files:[file]});
  try{await go();}catch(e){if(e.name==='AbortError')return;if(e.name==='NotAllowedError')toast('Your brand file is ready.','Send',()=>go().catch(()=>{}),20000);else{await saveFile(file);toast('Brand file saved.');}}
}
async function loadBrand(f){
  if(f.size>400e6)throw Error('That file is too big to open here.');let p;try{p=JSON.parse(await f.text());}catch{}
  if(p?.format!=='icp-brand'||p.version!==1||!p.brand||!Array.isArray(p.templates)||!p.assets||typeof p.assets!=='object')throw Error('That is not a brand file. Make one under Brand on your other device.');
  let logo=null;if(p.brand.logo){if(typeof p.brand.logo!=='string'||!inline.test(p.brand.logo))throw Error('The logo in that file is damaged.');logo=toBlob(p.brand.logo);await decode(logo);}
  const have=await get('projects','templates')||[],add=[];
  for(const t of p.templates){if(!t||typeof t.name!=='string'||!t.doc||have.some(o=>o.name===t.name&&o.created===t.created))continue;if(have.length+add.length>=MAXT)break;const u=await unpack(t.doc,p.assets);await u.store();add.push({id:id(),name:t.name.slice(0,60),doc:u.doc,created:Number.isFinite(t.created)?t.created:Date.now(),thumbnail:/^data:image\/(webp|png|jpeg);base64,/.test(t.thumbnail||'')?t.thumbnail:''});}
  if(add.length)await put('projects','templates',[...add,...have]);
  const old={...brand},colors=(Array.isArray(p.brand.colors)?p.brand.colors:[]).filter(x=>/^#[0-9a-f]{6}$/i.test(x)).slice(0,6);
  await keepBrand({logo:logo||brand.logo,colors:colors.length?colors:brand.colors,font:Object.hasOwn(fonts,p.brand.font)?p.brand.font:brand.font});forget('brand-logo');brandAsset='';redraw();
  toast('Brand loaded'+(add.length?' with '+add.length+(add.length===1?' template.':' templates.'):'.'),'Undo brand',()=>run(async()=>{await keepBrand(old);forget('brand-logo');brandAsset='';redraw();}));
}
let brandAsset='';
async function addLogo(){
  room();if(!brandAsset||!bitmaps.has(brandAsset)){brandAsset=(await takeIn(brand.logo,'Logo')).key;keptStickers.add(brandAsset);}
  add(logoLayer(bitmaps.get(brandAsset),brandAsset,scene.width,scene.height));await persist();
}

// A new photo in the exact place and style of an old one.
function swapIn(p,old,doc){
  const [w,hh]=layerSize(old),l=cover(p,0,0,w*old.scale,hh*old.scale,doc);
  for(const k of ['x','y','angle','flip','flipY','opacity','locked','round','photoBorder','shadow','adjust','blend'])if(old[k]!=null)l[k]=clone(old[k]);return l;
}

/* ---------- many pictures at once ---------- */
let bulk=null;const BULK=30;
const photoFills=l=>{if(!isPhoto(l)||l.hidden||!bitmaps.has(l.asset))return 0;const [w,hh]=layerBox(l);return w*hh/scene.width/scene.height;};
const mainPhoto=()=>scene.layers.filter(l=>photoFills(l)>=.3).sort((a,b)=>photoFills(b)-photoFills(a))[0];
const everySize=()=>sizes.map(([n,w,hh])=>{
  const covers=l=>{if(!isPhoto(l)||!bitmaps.has(l.asset))return false;const [a,b]=layerBox(l);return a>=scene.width*.9&&b>=scene.height*.9;};
  const smart=scene.layers.some(covers)||!mainPhoto();return {name:n,doc:reframe(scene,w,hh,smart?'smart':'fit',covers)};
});
// A photo with no camera date shows the date typed in by hand, or none at all.
function stampDate(taken){
  if(bulk.date==='off')return '';const [y,m,d]=(bulk.spare||'').split('-').map(Number),when=taken||(y&&m&&d?new Date(y,m-1,d):null);if(!when||isNaN(when))return '';
  return new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',...(bulk.date==='time'&&taken?{hour:'numeric',minute:'2-digit'}:{})}).format(when);
}
// The words sit in the chosen corner, or across from the logo when there is one, and shrink to fit beside it.
function stampLayer(words,W,H,logoWide){
  const side=Math.min(W,H),m=side*.035,left=(bulk.corner[1]==='l')!==!!logoWide,up=bulk.corner[0]==='t',room=W-2*m-(logoWide?logoWide+m:0);
  const l={...base('Job stamp'),text:{...textDefaults,value:words,font:brand.font||'clean',bold:true,size:Math.round(cap(side*.036,10,160)),align:left?'left':'right',plate:'box',plateColor:'#16181a',leading:124}};
  const [w,hh]=textSize(l.text);l.scale=Math.min(1,room/w);const a=w*l.scale/2+m,b=hh*l.scale/2+m;l.x=(left?a:W-a)/W;l.y=(up?b:H-b)/H;return l;
}
function photoDoc(p){
  const W=p.im.width,H=p.im.height;
  if(bulk.what==='stamp'){
    const d=blank(W,H),lg=bulk.logo&&bitmaps.get('brand-logo');d.layers=[cover(p,0,0,W,H,d)];if(lg)d.layers.push(logoLayer(lg,'brand-logo',W,H,bulk));
    const words=[bulk.job.trim(),stampDate(p.date)].filter(Boolean).join('\n');if(words)d.layers.push(stampLayer(words,W,H,lg&&layerSize(d.layers[1])[0]*d.layers[1].scale));return d;
  }
  const main=mainPhoto(),src=clone(scene),i=main?scene.layers.indexOf(main):0,own=bulk.shape==='own';if(main)src.layers.splice(i,1);
  const d=own?reframe(src,W,H,'smart',()=>false):src;let l;
  if(own||!main){l=cover(p,0,0,d.width,d.height,d);if(main){l.opacity=main.opacity;for(const k of ['adjust','blend'])if(main[k])l[k]=clone(main[k]);}}
  else l=swapIn(p,main,d);
  d.layers.splice(i,0,l);return d;
}
// Batch photos live in memory only while they are being worked on, and are never saved on the device.
async function borrow(file){
  if(file.size>120e6)throw Error(file.name+' is over 120 MB.');
  const im=await decode(file),W=im.naturalWidth,H=im.naturalHeight,q=Math.min(1,3200/Math.max(W,H),Math.sqrt(8.5e6/(W*H))),cv=plane(W*q,H*q),x=cv.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(im,0,0,cv.width,cv.height);
  const key='bulk-'+id();bitmaps.set(key,cv);return {key,im:cv,date:await photoDate(file),name:file.name.replace(/\.\w+$/,'')||'Photo'};
}
const giveBack=p=>{if(p){forget(p.key);p.im.width=p.im.height=1;}};
async function toFile(doc,name,type,q){
  setDraft(false);const cv=plane(doc.width,doc.height),x=cv.getContext('2d');render(cv,x,doc);if(type==='jpeg'){x.globalCompositeOperation='destination-over';x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height);}
  const b=await imageBlob(cv,'image/'+type,q);cv.width=cv.height=1;if(b.type!=='image/'+type)throw Error('This browser cannot make '+type.toUpperCase()+' files. Pick another type in Export.');
  return new File([b],name.replace(/[\\/:*?"<>|]/g,'-')+'.'+(type==='jpeg'?'jpg':type),{type:b.type});
}
const canShareAll=f=>{try{return !hosted&&!!navigator.share&&navigator.canShare?.({files:f})===true;}catch{return false;}};
function bulkStale(){if(!bulk)return;bulk.out=[];bulkBar();}
function bulkBar(){
  const n=bulk.mode==='sizes'?bulk.on.size:bulk.files.length,made=bulk.out.length,share=made&&canShareAll(bulk.out);
  const blankStamp=bulk.mode==='photos'&&bulk.what==='stamp'&&!(bulk.logo&&brand.logo)&&!bulk.job.trim()&&bulk.date==='off';
  $('bulkMake').hidden=!!made;$('bulkMake').disabled=!n||bulk.busy||blankStamp;$('bulkMake').textContent=n===1?'Make 1 picture':'Make '+n+' pictures';
  $('bulkSave').hidden=!made;$('bulkSave').classList.toggle('go',!share);$('bulkShare').hidden=!share;$('bulkPick').disabled=!!bulk.busy;
  if(!bulk.busy)$('bulkInfo').textContent=made?made+(made===1?' picture':' pictures')+' ready, '+mb(bulk.out.reduce((t,f)=>t+f.size,0))+'.'+(bulk.missed.length?' Could not open: '+bulk.missed.join(', ')+'.':''):bulk.note||'';
}
function bulkProof(){
  bulkStale();cancelAnimationFrame(bulk.frame);bulk.frame=requestAnimationFrame(()=>{if(!bulk||bulk.busy)return;setDraft(false);
    if(bulk.mode==='photos'&&bulk.first){const d=photoDoc(bulk.first);proofOf($('bulkProof'),d);}});
}
function bulkControls(){
  const b=bulk,range=(label,k,lo,hi)=>{const r=h('input',{type:'range',min:String(lo),max:String(hi),'aria-label':label}),o=h('output',{},b[k]+'%');r.value=b[k];r.oninput=()=>{b[k]=+r.value;o.textContent=b[k]+'%';bulkProof();};return h('label',{class:'slide'},h('span',{},label),r,o);};
  const pick=(label,opts,k)=>h('div',{class:'seg',role:'group','aria-label':label},opts.map(([v,t])=>{const x=h('button',{onClick:()=>{b[k]=v;bulkControls();bulkProof();}},t);pressed(x,b[k]===v);return x;}));
  const has=scene.layers.length>0;
  const jobBox=()=>{const e=h('input',{maxlength:'80',autocomplete:'off',placeholder:'2026-43 Wesco Irving TX'});e.value=b.job;e.oninput=()=>{b.job=e.value;bulkProof();};return e;};
  const spareBox=()=>{const e=h('input',{type:'date'});e.value=b.spare;e.onchange=()=>{b.spare=e.value;bulkProof();};return e;};
  $('bulkOpts').replaceChildren(...(b.mode==='sizes'?[]:[
    has&&pick('What to add',[['stamp','Logo, job and date'],['design','This design']],'what'),
    b.what==='stamp'&&field('Job name',jobBox()),
    b.what==='stamp'&&pick('Date',[['off','No date'],['day','Date'],['time','Date and time']],'date'),
    b.what==='stamp'&&b.date!=='off'&&b.undated>0&&field(b.undated===b.files.length?'These photos carry no date. Set one, or leave it off':b.undated+(b.undated===1?' photo carries':' photos carry')+' no date. Set one, or leave it off',spareBox()),
    b.what==='stamp'&&brand.logo&&pick('Logo',[[true,'My logo'],[false,'No logo']],'logo'),
    b.what==='stamp'&&pick(b.logo&&brand.logo?'Logo corner':'Corner',corner4,'corner'),b.what==='stamp'&&b.logo&&brand.logo&&range('Logo size','size',8,50),b.what==='stamp'&&b.logo&&brand.logo&&range('Strength','strength',20,100),
    b.what==='design'&&pick('Picture shape',[['own','Keep each photo’s shape'],['canvas','Match this design']],'shape'),
    b.what==='design'&&h('p',{class:'note'},mainPhoto()?'Your new photos take the place of the main photo. Everything else stays.':'Your new photos go behind everything in this design.')
  ].filter(Boolean)));
}
function openBulk(mode,what='design'){
  if(!ready||busy)return;if($('out').open)$('out').close();
  bulk={mode,what:mode==='photos'&&!scene.layers.length?'stamp':what,logo:!!brand.logo,job:what==='stamp'?brand.job:'',date:'day',spare:'',undated:0,shape:'own',corner:'br',size:22,strength:100,files:[],first:null,out:[],missed:[],note:'',on:new Set(),busy:false};
  $('bulkTitle').textContent=mode==='sizes'?'Every size at once':'Many photos at once';$('bulkPick').hidden=$('bulkStage').hidden=mode==='sizes';$('bulkGrid').hidden=mode!=='sizes';
  if(mode==='sizes'){
    bulk.docs=everySize();bulk.docs.forEach(d=>bulk.on.add(d.name));bulk.note='Tap a size to leave it out.';
    $('bulkGrid').replaceChildren(...bulk.docs.map(d=>{const cv=plane(1,1),b=h('button',{class:'sizecard',onClick:()=>{if(bulk.busy)return;bulk.on.has(d.name)?bulk.on.delete(d.name):bulk.on.add(d.name);pressed(b,bulk.on.has(d.name));bulkStale();}},cv,h('span',{},d.name,h('small',{},d.doc.width+' × '+d.doc.height)));proofOf(cv,d.doc,320);pressed(b,true);return b;}));
  }else{$('bulkProof').width=$('bulkProof').height=1;bulk.note='Pick up to '+BULK+' photos. The first one shows here so you can set things up.';}
  bulkControls();bulkBar();$('bulk').showModal();if(mode==='photos')brandLogo().catch(()=>toast('Your logo could not be opened. Add it again under Brand.'));
}
$('bulk').addEventListener('close',()=>{if(bulk){bulk.stop=true;giveBack(bulk.first);bulk=null;}forget('brand-logo');$('bulkGrid').replaceChildren();});
$('bulkFiles').onchange=e=>{const all=[...e.target.files],f=all.slice(0,BULK),b=bulk;e.target.value='';if(!b||!f.length)return;run(async()=>{
  b.busy=true;$('bulkInfo').textContent='Opening…';bulkBar();let first=null,bad='';
  let undated=0;
  try{await brandLogo();first=await borrow(f[0]);for(const x of f)if(!await photoDate(x))undated++;}catch(x){bad=x.message;}
  b.busy=false;if(bulk!==b)return giveBack(first);
  if(bad){bulkBar();throw Error(bad);}
  giveBack(b.first);b.first=first;b.files=f;b.undated=undated;b.missed=[];b.note=f.length+(f.length===1?' photo':' photos')+' picked.'+(all.length>BULK?' Only the first '+BULK+' are used at a time.':'')+' Saved copies leave out the photo’s date and location.';$('bulkPick').firstChild.textContent='Pick different photos';bulkControls();bulkProof();});};
$('bulkMake').onclick=()=>run(async()=>{
  const b=bulk,out=[],missed=[],names=new Set(),uniq=n=>{let k=n,i=2;while(names.has(k))k=n+' '+i++;names.add(k);return k;};b.busy=true;bulkBar();$('bulkOpts').inert=true;
  const job=b.what==='stamp'?b.job.trim():'';if(job&&job!==brand.job)await keepBrand({job}).catch(()=>{});
  try{
    if(b.mode==='sizes'){
      const list=b.docs.filter(d=>b.on.has(d.name));
      for(const [i,d] of list.entries()){$('bulkInfo').textContent='Making '+(i+1)+' of '+list.length+'…';await new Promise(r=>setTimeout(r));if(b.stop)return;out.push(await toFile(d.doc,fileName()+' '+d.name,fmt,+$('outQ').value/100));}
    }else for(const [i,f] of b.files.entries()){
      $('bulkInfo').textContent='Making '+(i+1)+' of '+b.files.length+'…';await new Promise(r=>setTimeout(r));if(b.stop)return;
      let p=null;try{p=await borrow(f);if(b.stop)return;out.push(await toFile(photoDoc(p),uniq(job?job+' '+String(i+1).padStart(2,'0'):p.name+(b.what==='stamp'?' stamped':' design')),'jpeg',.92));}catch{missed.push(f.name);}finally{giveBack(p);}
    }
    if(!b.stop){b.out=out;b.missed=missed;if(!out.length)throw Error('None of those photos could be opened.');}
  }finally{b.busy=false;$('bulkOpts').inert=false;if(bulk===b)bulkBar();}
});
$('bulkShare').onclick=async()=>{try{await navigator.share({files:bulk.out});toast('Done.');}catch(e){if(e.name!=='AbortError')toast('Sharing failed. Use Download instead.');}};
$('bulkSave').onclick=()=>run(async()=>{const f=bulk.out;for(const [i,x] of f.entries()){await saveFile(x);if(i<f.length-1)await new Promise(r=>setTimeout(r,350));}toast(f.length===1?'Saved 1 picture.':'Saved '+f.length+' pictures.');});
$('bulkPick').onclick=()=>$('bulkFiles').click();
$('outSizes').onclick=()=>openBulk('sizes');$('outMany').onclick=()=>openBulk('photos');

/* ---------- projects ---------- */
const photoKeys=doc=>(doc?.layers||[]).filter(isPhoto).flatMap(l=>[l.asset,l.mask,l.rawMask].filter(Boolean));
async function openProject(rec){
  for(const k of new Set(photoKeys(rec)))if(!bitmaps.has(k)){const b=await get('assets',k);if(!b)throw Error('A picture in this project is missing from this phone.');bitmaps.set(k,await decode(b));blobs.set(k,b);}
  scene=clone(rec);for(const k of ['updated','thumbnail','finishedAt'])delete scene[k];selected=null;tray='';undo=[];redo=[];savedRev=revision;view.z=1;thumbs.clear();
  // Let go of pictures that belong to other projects, so a long session does not run the phone out of memory.
  const keep=new Set(photoKeys(scene));for(const k of [...bitmaps.keys()])if(!keep.has(k)&&!keptStickers.has(k))bitmaps.delete(k);for(const k of [...blobs.keys()])if(!keep.has(k)&&!keptStickers.has(k))blobs.delete(k);
  saved('Saved on this device');sync();
}
const keptStickers=new Set();
async function openCopy(doc,suffix){await persist();const n={...clone(doc),id:id(),name:(titleOf(scene).slice(0,68)+', '+suffix).slice(0,100)};delete n.number;delete n.finishedAt;await openProject(n);await persist();}
const records=async()=>(await all('projects')).filter(x=>x&&typeof x==='object'&&Array.isArray(x.layers)&&(x.layers.length||x.bg||customName(x))).sort((a,b)=>b.updated-a.updated);
let limit=24,gridPass=0,openCard='';
async function library(){
  const pass=++gridPass,list=await records();if(pass!==gridPass)return;const q=$('projectSearch').value.trim().toLowerCase(),found=list.filter(p=>titleOf(p).toLowerCase().includes(q));
  $('projectEmpty').hidden=!!found.length;$('projectEmpty').textContent=q?'No project by that name.':'Projects show up here as soon as you add something to the canvas.';$('projectMore').hidden=found.length<=limit;
  $('projectGrid').replaceChildren(...found.slice(0,limit).map(p=>{
    const im=/^data:image\/(webp|png|jpeg);base64,/.test(p.thumbnail||'')?h('img',{src:p.thumbnail,alt:'',loading:'lazy'}):icon('photo'),cur=p.id===scene.id;
    const open=()=>run(async()=>{if(!cur){await persist();await openProject(await get('projects',p.id));await put('projects','active',p.id);}$('projects').close();});
    const dots=h('button',{class:'ic','aria-label':'Options for '+titleOf(p),'aria-expanded':String(openCard===p.id),onClick:()=>{openCard=openCard===p.id?'':p.id;library();}});dots.textContent='•••';
    return h('div',{class:'card'+(cur?' cur':'')},h('button',{class:'pic','aria-label':'Open '+titleOf(p),onClick:open},im),h('b',{},titleOf(p)),dots,openCard===p.id&&h('div',{class:'more'},
      h('button',{onClick:()=>run(async()=>{const src=cur?{...clone(scene),thumbnail:p.thumbnail}:p,n={...src,id:id(),name:(titleOf(p).slice(0,90)+' copy'),updated:Date.now()};delete n.number;delete n.finishedAt;await saveCreation(n);await put('projects','active',scene.id);openCard='';await library();})},'Duplicate'),
      h('button',{onClick:()=>run(()=>removeProject(p,cur))},'Delete')));
  }));
}
const drop=(store,key)=>storage(store,'readwrite',t=>t.delete(key));
async function removeProject(p,cur){
  const vers=await get('projects','versions:'+p.id);if(cur){clearTimeout(saveTimer);await pending.catch(()=>{});}
  await drop('projects',p.id);await drop('projects','versions:'+p.id);openCard='';
  if(cur){await openProject(blank());await persist();syncNow();}
  await library();toast('Deleted '+titleOf(p)+'.','Undo',()=>run(async()=>{await put('projects',p.id,p);if(vers)await put('projects','versions:'+p.id,vers);await library();}));
}
$('projectSearch').oninput=()=>{limit=24;library();};$('projectMore').onclick=()=>{limit+=24;library();};
$('openProjects').onclick=$('doc').onclick=()=>{if(!ready||busy)return;openCard='';limit=24;$('projectSearch').value='';$('projects').showModal();$('projects').scrollTop=0;syncNow();flush();library();storageInfo();};
function syncNow(){$('name').value=customName(scene);$('name').placeholder=titleOf(scene);versions().catch(()=>{});}
$('name').oninput=()=>{scene.name=$('name').value.trim();syncBars();schedule();};$('name').onchange=()=>persist().then(library).catch(saveFailed);
async function versions(){
  const key='versions:'+scene.id,list=await get('projects',key)||[];$('saveVersion').disabled=list.length>=12||!scene.layers.length;$('saveTemplate').disabled=!scene.layers.length;
  $('versions').replaceChildren(...list.map(v=>h('div',{class:'ver'},h('img',{src:v.thumbnail,alt:''}),h('div',{},v.name,h('small',{},new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}).format(v.created))),
    h('button',{onClick:()=>run(async()=>{await openCopy(v.doc,v.name);$('projects').close();toast('Opened as a new project. Nothing was replaced.');})},'Open'),
    h('button',{class:'ic','aria-label':'Delete version '+v.name,onClick:()=>run(async()=>{const now=await get('projects',key)||[];await put('projects',key,now.filter(x=>x.created!==v.created));await versions();toast('Deleted '+v.name+'.','Undo',()=>run(async()=>{await put('projects',key,now);await versions();}));})},icon('trash')))));
}
$('saveVersion').onclick=()=>run(async()=>{const key='versions:'+scene.id,list=await get('projects',key)||[];const n=1+Math.max(0,...list.map(v=>+(/^Version (\d+)$/.exec(v.name)?.[1]||0)));await put('projects',key,[{doc:clone(scene),name:'Version '+n,thumbnail:thumb(),created:Date.now()},...list]);await versions();toast('Saved version '+n+'. Keep editing; you can open it any time.');});
// Pictures no project, version or undo step points to any more.
async function unused(){
  const keys=await storage('assets','readonly',t=>t.getAllKeys()),vals=await all('assets'),used=new Set(keptStickers);
  for(const r of await all('projects'))for(const d of Array.isArray(r)?r.map(v=>v.doc):[r])photoKeys(d).forEach(k=>used.add(k));
  for(const d of [scene,...undo,...redo])photoKeys(d).forEach(k=>used.add(k));
  let total=0,spare=0;const gone=[];keys.forEach((k,i)=>{const s=vals[i]?.size||0;total+=s;if(!used.has(k)){spare+=s;gone.push(k);}});return {total,spare,gone};
}
const mb=n=>n<1e5?'under 0.1 MB':(n/1e6).toFixed(1)+' MB';
async function storageInfo(){
  const u=await unused(),safe=await navigator.storage?.persisted?.().catch(()=>false);$('clean').disabled=!u.gone.length;
  $('storage').textContent='Your pictures use '+mb(u.total)+' on this device.'+(u.gone.length?' '+mb(u.spare)+' of that belongs to nothing any more.':'')+(safe?'':' The browser can clear this if space runs low, so back up work you care about.');
}
$('clean').onclick=()=>run(async()=>{await pending.catch(()=>{});const u=await unused();await storage('assets','readwrite',t=>{for(const k of u.gone)t.delete(k);return t.count();});await storageInfo();toast('Cleared '+mb(u.spare)+'.');});
const dataURL=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(b);});
$('backup').onclick=()=>run(async()=>{
  const s=clone(scene),assets={};for(const k of new Set(photoKeys(s)))assets[k]=await dataURL(blobs.get(k)||await get('assets',k));
  await saveFile(new File([JSON.stringify({format:'icp-project',version:1,scene:s,assets})],fileName()+' backup.json',{type:'application/json'}));toast('Backup saved. Restore it here or on another device.');});
const inline=/^data:image\/[a-z0-9.+-]+;base64,/i,unit=n=>Number.isFinite(n)&&n>=0&&n<=1;
function cleanLayer(v,key){
  const bad=()=>{throw Error('That backup has a damaged layer.');};
  if(!v||typeof v.name!=='string'||![v.x,v.y,v.scale,v.angle,v.opacity].every(Number.isFinite)||v.scale<=0||v.scale>20||v.opacity<0||v.opacity>1||Math.abs(v.x)>1000||Math.abs(v.y)>1000||![1,-1].includes(v.flip)||![1,-1].includes(v.flipY))bad();
  const l={id:id(),name:v.name.slice(0,160),x:v.x,y:v.y,scale:v.scale,angle:v.angle,opacity:v.opacity,flip:v.flip,flipY:v.flipY,hidden:!!v.hidden,locked:!!v.locked};
  if(Object.hasOwn(blends,v.blend)&&v.blend!=='source-over')l.blend=v.blend;if(validShadow(v.shadow))l.shadow={size:v.shadow.size,strength:v.shadow.strength,color:v.shadow.color,glow:v.shadow.glow};
  if(v.credit===gameCredit)l.credit=gameCredit;if(v.text){if(v.shape||!validText(v.text))bad();l.text=safeText(v.text);const motion=cleanTextMotion(v.textMotion);if(motion)l.textMotion=motion;return l;}
  if(v.shape){if(!validShape(v.shape))bad();l.shape=Object.fromEntries(['kind','fill','color','end','stroke','line','direction','border'].map(k=>[k,v.shape[k]]));if(v.shape.kind==='icon')l.shape.d=v.shape.d;if(v.shape.kind==='ink')l.shape.ink=v.shape.ink.map(r=>[...r]);for(const k of ['w','h'])if(v.shape[k])l.shape[k]=v.shape[k];return l;}
  l.asset=key(v.asset);
  if(v.mask!=null){if(!Number.isFinite(v.feather)||v.feather<0||v.feather>5)bad();l.mask=key(v.mask);l.feather=v.feather;if(v.rawMask!=null){l.rawMask=key(v.rawMask);const e=v.edgeSettings;if(e&&[e.smooth,e.feather].every(n=>Number.isFinite(n)&&n>=0&&n<=5))l.edgeSettings={smooth:e.smooth,feather:e.feather};}}
  const b=v.photoBorder,k=v.crop;if(b&&typeof b.on==='boolean'&&/^#[0-9a-f]{6}$/i.test(b.color)&&Number.isInteger(b.width)&&b.width>=1&&b.width<=20)l.photoBorder={on:b.on,color:b.color,width:b.width};
  if(k&&[k.x,k.y,k.w,k.h].every(unit)&&k.w>.001&&k.h>.001&&k.x+k.w<1.0001&&k.y+k.h<1.0001)l.crop={x:k.x,y:k.y,w:k.w,h:k.h};
  if(v.hides!=null){if(!validHides(v.hides))bad();l.hides=v.hides.map(s=>({x:s.x,y:s.y,w:s.w,h:s.h,style:s.style,oval:s.oval,strength:s.strength}));}
  if(Number.isInteger(v.round)&&v.round>0&&v.round<=50)l.round=v.round;
  if(v.adjust)l.adjust=Object.fromEntries(Object.keys(adjustKeys).filter(a=>Number.isFinite(v.adjust[a])).map(a=>[a,cap(Math.round(v.adjust[a]),-100,100)]));
  return l;
}
const toBlob=raw=>{const [head,body]=raw.split(',');return new Blob([Uint8Array.from(atob(body),ch=>ch.charCodeAt(0))],{type:head.slice(5,head.indexOf(';'))});};
// Checks a design that came from a file. Nothing is kept until store() runs.
async function unpack(rec,assets){
  if(!rec||!assets||typeof assets!=='object'||!Array.isArray(rec.layers)||rec.layers.length>MAX||![rec.width,rec.height].every(n=>Number.isInteger(n)&&n>=1&&n<=6000)||rec.width*rec.height>28e6)throw Error('That file is not a Composer backup.');
  const ids=new Map(),key=k=>{if(typeof k!=='string'||!Object.hasOwn(assets,k)||!inline.test(assets[k]))throw Error('That backup is missing a picture.');if(!ids.has(k))ids.set(k,id());return ids.get(k);};
  const doc={...blank(rec.width,rec.height),name:String(rec.name||'').slice(0,100)};doc.layers=rec.layers.map(v=>cleanLayer(v,key));if(validFrame(rec.frame))doc.frame={...rec.frame};if(validBg(rec.bg))doc.bg={...rec.bg};
  const ready2=[];for(const [from,to] of ids){const b=toBlob(assets[from]);await decode(b);ready2.push([to,b]);}
  return {doc,store:async()=>{for(const [k,b] of ready2)await put('assets',k,b);}};
}
$('restore').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)run(async()=>{
  if(f.size>250e6)throw Error('That backup is too big to open here.');let p;try{p=JSON.parse(await f.text());}catch{throw Error('That file is not a Composer backup.');}
  let rec,assets;
  if(p?.format==='icp-project'&&p.version===1){rec=p.scene;assets=p.assets;}
  else if(Array.isArray(p?.L)&&p.L.length===2&&p.w&&p.h){assets={};rec={name:'Restored classic project',width:p.w,height:p.h,layers:p.L.filter(Boolean).map((a,i)=>{assets['c'+i]=a.src;return {asset:'c'+i,name:'Classic layer',x:a.x/p.w,y:a.y/p.h,scale:a.scale,angle:a.angle,opacity:a.opacity,flip:a.fx,flipY:a.fy,hidden:!!a.hidden};})};}
  if(p?.format==='icp-brand')throw Error('That is a brand file. Load it under Brand.');
  const u=await unpack(rec,assets);await persist();await u.store();await openProject(u.doc);await persist();$('projects').close();toast('Backup restored as its own project.');});};

/* ---------- new project ---------- */
const T=(name,value,x,y,size,o={})=>({...base(name,x,y),text:{...textDefaults,value,size,...o}});
async function begin(doc){await persist();await openProject(doc);await persist();for(const d of ['start','projects'])$(d).open&&$(d).close();}
const tag=(t,x,y)=>T(t,t,x,y,54,{font:'heavy',color:'#ffffff',plate:'box',plateColor:'#16181a'});
const kits=[
  ['Before and after','Pick two photos',2,async f=>{const d=blank(1080,1350);d.bg={...bgDefault,kind:'solid'};const p=[await takeIn(f[0],f[0].name),await takeIn(f[1]||f[0],(f[1]||f[0]).name)];d.layers=[cover(p[0],0,0,1080,669,d),cover(p[1],0,681,1080,669,d),tag('Before',.17,.055),tag('After',.142,.56)];return d;},
    g2=>{g2.fillStyle='#7d8a91';g2.fillRect(0,0,200,78);g2.fillStyle='#a9dff0';g2.fillRect(0,82,200,78);g2.fillStyle='#16181a';g2.fillRect(8,8,50,17);g2.fillRect(8,90,42,17);}],
  ['Meme','Pick one photo',1,async f=>{const p=await takeIn(f[0],f[0].name),w=1200,hh=Math.round(cap(p.im.height/p.im.width,.5,1.8)*w),d=blank(w,hh),o={font:'poster',caps:true,strokeWidth:7};d.layers=[{...cover(p,0,0,w,hh,d),locked:true},T('Top text','Top text',.5,0,120,o),T('Bottom text','Bottom text',.5,1,120,o)];for(const [i,s] of [[1,1],[2,-1]]){const t=d.layers[i];t.y+=s*(textSize(t.text)[1]/2+6)/hh;}return d;},
    g2=>{g2.fillStyle='#7d8a91';g2.fillRect(0,0,200,160);g2.font='34px Anton,Impact';g2.textAlign='center';g2.lineWidth=5;g2.strokeStyle='#000';g2.fillStyle='#fff';for(const [s,y] of [['TOP TEXT',42],['BOTTOM TEXT',146]]){g2.strokeText(s,100,y);g2.fillText(s,100,y);}}],
  ['Photo grid','Pick two to six photos',6,async f=>{const n=Math.min(6,f.length),d=blank(1080,1080),gap=10,rows={1:[1],2:[2],3:[1,2],4:[2,2],5:[2,3],6:[3,3]}[n];d.bg={...bgDefault,kind:'solid'};let i=0;const rh=(1080-gap*(rows.length+1))/rows.length;for(const [r,k] of rows.entries()){const cw=(1080-gap*(k+1))/k;for(let j=0;j<k;j++)d.layers.push(cover(await takeIn(f[i],f[i++].name),gap+j*(cw+gap),gap+r*(rh+gap),cw,rh,d));}return d;},
    g2=>{g2.fillStyle='#fff';g2.fillRect(0,0,200,160);[[4,4,94,74,'#7d8a91'],[102,4,94,74,'#a9dff0'],[4,82,94,74,'#c9ced1'],[102,82,94,74,'#5a666c']].forEach(([x,y,w,hh,k])=>{g2.fillStyle=k;g2.fillRect(x,y,w,hh);});}],
  ['Quote card','Words on a color',0,async()=>{const d=blank(1080,1080);d.bg={...bgDefault,kind:'solid',color:'#a9dff0'};d.layers=[T('Quote','Say something\nworth saving',.5,.46,118,{font:'playfair',color:'#0e2a34',leading:112}),T('Name','Your name',.5,.72,40,{font:'system',bold:false,color:'#0e2a34'})];return d;},
    g2=>{g2.fillStyle='#a9dff0';g2.fillRect(0,0,200,160);g2.fillStyle='#0e2a34';g2.font='700 27px "Playfair Display",Georgia';g2.textAlign='center';g2.fillText('Say something',100,74);g2.fillText('worth saving',100,106);}],
  ['Desert Roads sample','See how layers work',0,()=>sample(),null]
];
async function sample(){
  const p=await takeIn(await (await fetch('./sample-expedition.webp')).blob(),'Canyon photo'),d={...blank(1080,1350),name:'Desert Roads sample'};
  d.layers=[{...cover(p,0,0,1080,1350,d),locked:true},T('Top line','Field notes',.5,.115,40,{font:'oswald',caps:true,spacing:34,color:'#ffdabb'}),{...T('Desert Roads','Desert\nRoads',.5,.285,196,{font:'playfair',color:'#fff2e0',leading:94}),shadow:{size:16,strength:45,color:'#101820',glow:false}},T('Place','Monument Valley',.5,.485,36,{font:'oswald',caps:true,spacing:30,color:'#ffe1c3'})];return d;
}
let kitsDrawn=false;
function openStart(){
  if(!ready||busy)return;
  if(!kitsDrawn){kitsDrawn=true;
    $('starters').append(...kits.map(([n,s,max,make,pic])=>{const cv=plane(200,160),x=cv.getContext('2d');if(pic)pic(x);else{const im=new Image();im.onload=()=>{const q=Math.max(200/im.width,160/im.height);x.drawImage(im,0,(160-im.height*q)*.72,200,im.height*q);};im.src='./sample-expedition.webp';}
      const b=h('button',{onClick:()=>{if(!max)return run(async()=>begin(await make()));$('images').multiple=max>1;pickPhotos(async f=>begin(await make(f)));$('images').multiple=true;}},cv,h('span',{},n,h('small',{},s)));return b;}));
    $('blanks').append(...sizes.map(([n,w,hh])=>h('button',{onClick:()=>run(()=>begin(blank(w,hh)))},h('i',{style:{width:44*Math.min(1,w/hh)+'px',height:44*Math.min(1,hh/w)+'px'}}),n,h('small',{},w+' × '+hh))));
  }
  showTemplates().catch(()=>{});$('start').showModal();
}
$('newProject').onclick=$('emptyNew').onclick=openStart;

/* ---------- templates ---------- */
// Kept as one list beside the projects. Pictures they use are counted as in use, so clearing storage leaves them alone.
const MAXT=30,slotsOf=doc=>doc.layers.filter(l=>{if(!isPhoto(l)||l.hidden||!bitmaps.has(l.asset))return false;const [w,hh]=layerBox(l);return w*hh/doc.width/doc.height>=.12;}).sort((a,b)=>Math.abs(a.y-b.y)>.08?a.y-b.y:a.x-b.x);
$('saveTemplate').onclick=()=>run(async()=>{
  const list=await get('projects','templates')||[];if(list.length>=MAXT)throw Error('You have '+MAXT+' templates. Delete one under New project first.');
  const doc=clone(scene);for(const k of ['number','name','updated','thumbnail','finishedAt'])delete doc[k];const slots=slotsOf(doc).length;
  let name=(customName(scene)||'Template '+(list.length+1)).slice(0,60),n=2;const plain=name;while(list.some(t=>t.name===name))name=plain+' '+n++;
  await persist();await put('projects','templates',[{id:id(),name,doc,slots,thumbnail:thumb(),created:Date.now()},...list]);toast('Saved the template '+name+'. Find it under New project.');});
async function useTemplate(t,files=[]){
  await begin({...clone(t.doc),id:id(),name:''});if(!files.length)return;
  const slots=slotsOf(scene),n=Math.min(files.length,slots.length);
  for(let i=0;i<n;i++){const p=await takeIn(files[i],files[i].name),j=scene.layers.indexOf(slots[i]);scene.layers[j]=swapIn(p,slots[i],scene);}
  changed();await persist();if(n<slots.length)toast('Filled '+n+' of '+slots.length+' photos. Tap an old one and use Replace for the rest.');
}
async function showTemplates(){
  const list=await get('projects','templates')||[];$('templatesHead').hidden=$('templates').hidden=!list.length;
  $('templates').replaceChildren(...list.map(t=>{
    const n=t.slots??t.doc.layers.filter(l=>isPhoto(l)&&!l.hidden).length,pic=t.thumbnail?h('img',{src:t.thumbnail,alt:''}):icon('photo');
    const start=()=>{if(!n)return run(()=>useTemplate(t));$('images').multiple=n>1;pickPhotos(f=>useTemplate(t,f));$('images').multiple=true;};
    return h('div',{class:'card'},h('button',{class:'pic','aria-label':'Use '+t.name,onClick:start},pic),h('b',{},t.name,h('small',{},n?'Pick '+n+(n===1?' new photo':' new photos'):'Ready to edit')),
      h('button',{class:'ic','aria-label':'Delete template '+t.name,onClick:()=>run(async()=>{const now=await get('projects','templates')||[];await put('projects','templates',now.filter(x=>x.id!==t.id));await showTemplates();toast('Deleted '+t.name+'.','Undo',()=>run(async()=>{await put('projects','templates',now);await showTemplates();}));})},icon('trash')),
      n>0&&h('div',{class:'more'},h('button',{onClick:()=>run(()=>useTemplate(t))},'Open with these photos')));
  }));
}

/* ---------- stickers ---------- */
let shelf='emoji',iconStyle='fill',emojiStyle='',stickerMax=40,meme=null,sheets=null,sheetUrls=[],stickerQ='',stickerCat='',caption=true;const stickerKeys=new Map(),sheetIm=new Map();
const packReady=loadOfflinePack().then(setSheets).catch(()=>{});
function setSheets(s){for(const u of sheetUrls)URL.revokeObjectURL(u);sheetIm.clear();sheets=Array.isArray(s)&&s.length===28?s:null;sheetUrls=sheets?sheets.map(b=>URL.createObjectURL(b)):[];}
const vaultDB=()=>new Promise((ok,no)=>{const r=indexedDB.open('meme-vault',1);r.onupgradeneeded=()=>r.result.createObjectStore('images',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});
async function vault(mode,fn){const db=await vaultDB();try{return await new Promise((ok,no)=>{const t=db.transaction('images',mode),q=fn(t.objectStore('images'));t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>no(t.error);});}finally{db.close();}}
const lists={};
// Emoji come 64 to a sheet; icons are outlines, so they stay sharp and can be recolored.
const shelfFile=(url,make)=>lists[url]??=fetch(url).then(r=>{if(!r.ok)throw Error();return r.json();}).then(a=>a.map(make)).catch(()=>{delete lists[url];throw Error('This set did not load. Check your connection.');});
const pictures=(file,set)=>shelfFile('./emoji/'+file+'.json',([name,group,tags,file],i)=>({key:'e-'+set+i,emoji:i,set,name,group,tags,file}));
const emojis=async()=>emojiStyle?pictures('google','google-'):(await pictures('index','')).filter(s=>s.group!=='Flags');
const flags=async()=>{const [us,round,world]=await Promise.all([pictures('us','us-'),pictures('states','state-'),pictures('index','')]),all=world.filter(s=>s.group==='Flags').map(s=>({...s,group:/country/.test(s.tags)?'Countries':'Signals and pride'})),home=all.find(s=>s.name==='United States flag');return [...(home?[home]:[]),...us,...round.map(s=>({...s,name:s.name.replace(/ flag$/,' round flag'),group:'Round state flags'})),...all.filter(s=>s!==home)];};
const gameCredit='game-icons.net';
const icons=()=>{const style=iconStyle;return shelfFile('./icons/'+style+'.json',([name,group,tags,d,owed],i)=>({key:'i-'+style+i,name,group:group[0].toUpperCase()+group.slice(1),tags,d,credit:style==='game'||!!owed}));};
const sheetOf=(s,size)=>'./emoji/'+s.set+size+'-'+String(Math.floor(s.emoji/64)).padStart(2,'0')+'.webp';
const addIcon=s=>{room();const light=scene.bg&&scene.bg.kind!=='none'?parseInt(scene.bg.color.slice(1,3),16)>150:!scene.layers.length,l={...base(s.name),shape:{kind:'icon',d:s.d,fill:'solid',color:light?'#16181a':'#ffffff',end:'#d92d20',stroke:'#16181a',border:false,line:6,direction:0}};l.scale=Math.min(scene.width,scene.height)*.4/256;if(s.credit)l.credit=gameCredit;add(l,'scolor');};
const memes=()=>meme??=fetch('./meme-catalog.json').then(r=>{if(!r.ok)throw Error();return r.json();}).then(a=>a.map(([n,name,group,url,source,alpha,motion,atlas,ax,ay,w,hh])=>({key:'meme-'+n,n,name,group,url,source,atlas,ax,ay,w,h:hh}))).catch(e=>{meme=null;throw Error('The meme list did not load. Check your connection.');});
trays.stickers=()=>{
  const grid=h('div',{id:'stickerGrid'}),note=h('p',{class:'note'}),more=h('button',{class:'wide',hidden:true,onClick:()=>{stickerMax+=40;fill();}},'Show more'),cat=h('select',{'aria-label':'Category'}),q=h('input',{type:'search',placeholder:'Search','aria-label':'Search stickers'}),extra=h('div',{class:'btns',style:{margin:0}});
  q.value=stickerQ;q.oninput=()=>{stickerQ=q.value;stickerMax=40;fill();};cat.onchange=()=>{stickerCat=cat.value;stickerMax=40;fill();};let pass=0;
  async function fill(){
    const me=++pass;let list;note.textContent='';
    try{if(shelf!=='saved'&&shelf!=='original'&&!grid.childElementCount)note.textContent='Loading…';if(shelf==='emoji')list=await emojis();else if(shelf==='flag')list=await flags();else if(shelf==='icon')list=await icons();else if(shelf==='meme'){await packReady;list=await memes();}else if(shelf==='saved')list=(await vault('readonly',s=>s.getAll())).map(x=>({key:'v-'+x.id,vid:x.id,name:x.name,url:x.data,group:'Saved'}));else list=stickers;note.textContent='';}catch(e){list=[];note.textContent=e.message||'These could not be opened.';}
    if(me!==pass)return;
    const groups=[...new Set(list.map(s=>s.group))];cat.replaceChildren(new Option('All',''),...groups.map(x=>new Option(x,x)));if(!groups.includes(stickerCat))stickerCat='';cat.value=stickerCat;cat.hidden=groups.length<2;
    const t=stickerQ.trim().toLowerCase(),hit=list.filter(s=>(!stickerCat||s.group===stickerCat)&&(!t||[s.name,s.n,s.caption,s.tags].join(' ').toLowerCase().includes(t)));
    const small0=['emoji','icon','flag'].includes(shelf),rank=s=>{const n=s.name.toLowerCase();return n===t?0:n.startsWith(t)?1:(' '+n).includes(' '+t)?2:(' '+s.tags+' ').includes(' '+t+' ')?3:4;};if(t&&small0&&hit.length)hit.sort((a,b)=>rank(a)-rank(b));
    const small=shelf==='emoji'||shelf==='icon'||shelf==='flag',show=small?stickerMax*2:stickerMax;grid.classList.toggle('dense',small);
    extra.replaceChildren(...(shelf==='meme'?[h('button',{onClick:()=>$('packFile').click()},sheets?'Replace offline pack':'Install offline pack')]:shelf==='saved'?[h('button',{onClick:()=>$('vaultFiles').click()},'Add pictures to Saved')]:shelf==='icon'?[seg('Icon style',[['fill','Solid'],['bold','Outline'],['work','Work'],['game','Wild'],['faith','Faith']],iconStyle,v=>{iconStyle=v;stickerCat='';stickerMax=40;})]:shelf==='emoji'?[seg('Emoji style',[['','3D'],['google','Flat']],emojiStyle,v=>{emojiStyle=v;stickerMax=40;})]:[]));extra.hidden=shelf==='original'||shelf==='flag';
    if(!note.textContent)note.textContent=!hit.length?(shelf==='saved'&&!t?'Keep logos, reactions and watermarks here to reuse in any project.':'Nothing matches that search.'):shelf==='meme'&&!sheets?'These load from their original sites, so they need a connection. Check the source before using one for business.':shelf==='icon'&&iconStyle==='faith'?'Verse stickers are under Art, in the Faith category.':shelf==='icon'&&iconStyle==='game'?'Free to use, even for business, as long as you credit game-icons.net where you post it.':'';
    note.hidden=!note.textContent;more.hidden=hit.length<=show;
    grid.replaceChildren(...hit.slice(0,show).map(s=>{
      if(small){
        let pic;if(s.d){pic=document.createElementNS('http://www.w3.org/2000/svg','svg');pic.setAttribute('viewBox','-128 -128 256 256');const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',s.d);pic.append(p);}
        else{const n=s.emoji%64;pic=h('span',{class:'em',style:{backgroundImage:`url(${sheetOf(s,'small')})`,backgroundPosition:`${-(n%8)*44}px ${-Math.floor(n/8)*44}px`}});}
        return h('button',{class:'s','aria-label':'Add '+s.name,title:s.name,onClick:()=>s.d?guard(addIcon)(s):run(()=>addSticker(s))},pic);
      }
      let pic;if(s.source&&sheets){const k=Math.min(1,78/s.w,80/s.h);pic=h('span',{class:'atlas',style:{width:s.w*k+'px',height:s.h*k+'px',backgroundImage:`url(${sheetUrls[s.atlas]})`,backgroundSize:960*k+'px',backgroundPosition:`${-s.ax*k}px ${-s.ay*k}px`}});}
      else{pic=h('img',{src:s.url,alt:'',loading:'lazy',decoding:'async',referrerpolicy:'no-referrer'});pic.onerror=()=>pic.replaceWith(h('small',{},'Preview blocked'));}
      return h('div',{class:'stk'},h('button',{class:'s','aria-label':'Add '+s.name,onClick:()=>run(()=>addSticker(s))},pic),h('small',{},s.name),s.source&&h('a',{href:s.source,target:'_blank',rel:'noopener noreferrer'},'Source'),
        s.vid&&h('button',{class:'rm',onClick:()=>run(async()=>{const old=await vault('readonly',x=>x.get(s.vid));await vault('readwrite',x=>x.delete(s.vid));fill();toast('Removed '+s.name+'.','Undo',async()=>{await vault('readwrite',x=>x.put(old));fill();});})},'Remove'));}));
  }
  trays.stickers.fill=fill;fill();
  const chk=h('input',{type:'checkbox'});chk.checked=caption;chk.onchange=()=>{caption=chk.checked;};
  return ['Stickers',seg('Sticker shelf',[['emoji','Emoji'],['flag','Flags'],['icon','Icons'],['original','Art'],['meme','Memes'],['saved','Saved']],shelf,v=>{shelf=v;stickerQ='';stickerCat='';stickerMax=40;}),h('div',{class:'two'},q,cat),(shelf==='original'||shelf==='meme')&&h('label',{class:'check',style:{minHeight:'32px'}},chk,'Add the caption as text you can edit'),extra,note,grid,more];
};
async function stickerBlob(s){
  if(s.file){const b=await fetch('./emoji/us/'+s.file+'.webp');if(!b.ok)throw Error();return b.blob();}
  if(s.emoji!=null){const b=await fetch(sheetOf(s,'full'));if(!b.ok)throw Error();const im=await decode(await b.blob()),n=s.emoji%64,cv=plane(256,256);cv.getContext('2d').drawImage(im,(n%8)*256,Math.floor(n/8)*256,256,256,0,0,256,256);return imageBlob(cv,'image/png');}
  if(s.source&&sheets){if(!sheetIm.has(s.atlas)){if(sheetIm.size>4)sheetIm.delete(sheetIm.keys().next().value);sheetIm.set(s.atlas,await decode(sheets[s.atlas]));}const cv=plane(s.w,s.h);cv.getContext('2d').drawImage(sheetIm.get(s.atlas),s.ax,s.ay,s.w,s.h,0,0,s.w,s.h);return imageBlob(cv,'image/png');}
  if(s.vid){const [head,body]=s.url.split(',');return new Blob([Uint8Array.from(atob(body),x=>x.charCodeAt(0))],{type:head.slice(5,head.indexOf(';'))});}
  const r=await fetch(s.url,{signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error();const b=await r.blob();if(!b.type.startsWith('image/')||b.size>10e6)throw Error();return b;
}
async function addSticker(s){
  const words=caption&&!s.vid&&s.emoji==null&&(s.caption||(s.source?'Your caption':''));room(words?2:1);let key=stickerKeys.get(s.key);
  if(!key||!bitmaps.has(key)){let b;try{b=await stickerBlob(s);}catch{throw Error(s.emoji!=null?'That emoji did not load. Check your connection.':'That site does not let other apps load this picture. Open Source, save it, then add it as a photo.');}key=(await takeIn(b,s.name)).key;stickerKeys.set(s.key,key);keptStickers.add(key);}
  checkpoint();const l={...base(s.name),asset:key},[w,hh]=layerSize(l);l.scale=s.file?Math.min(scene.width*.55/w,scene.height*.5/hh):s.emoji!=null?Math.min(scene.width,scene.height)*.32/256:Math.min(20,scene.width*.52/w,scene.height*(words?.41:.55)/hh);if(words)l.y=.44;scene.layers.push(l);selected=l.id;
  if(words){const t=T(words.replace(/\n/g,' '),words,.5,0,Math.round(cap(scene.width*.07,18,260)),{font:s.group==='Illustrated'?'editorial':'poster',strokeWidth:s.group==='Illustrated'?0:7}),[tw,th]=textSize(t.text);t.scale=Math.min(1,scene.width*.8/tw,scene.height*.22/th);t.y=l.y+(hh*l.scale/2+th*t.scale/2)/scene.height;scene.layers.push(t);}
  tray='';changed();await persist();
}
$('packFile').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)run(async()=>{toast('Installing the pack…');setSheets(await importOfflinePack(f));toast('1,005 stickers now work without a connection.');redraw();});};
$('vaultFiles').onchange=e=>{const f=[...e.target.files];e.target.value='';if(f.length)run(async()=>{for(const x of f){await decode(x);const data=await dataURL(x);await vault('readwrite',s=>s.put({id:id(),name:x.name.replace(/\.\w+$/,''),data}));}trays.stickers.fill?.();toast(f.length===1?'Added to Saved.':f.length+' pictures added to Saved.');});};

/* ---------- start up ---------- */
for(const [k,i] of [['openProjects','projects'],['undo','undo'],['redo','redo'],['dup','copy'],['del','trash'],['trayClose','close'],['cutCancel','close']])$(k).append(icon(i));
for(const b of document.querySelectorAll('[data-close]')){b.append(icon('close'));b.onclick=()=>b.closest('dialog').close();}
for(const d of document.querySelectorAll('dialog.sheet'))d.addEventListener('click',e=>{if(e.target===d&&d.id!=='cutDialog')d.close();});
const animate=createAnimate({getScene:()=>scene,render,paintBackground,download:saveFile,title:()=>titleOf(scene),addText:(video,motion)=>{if(ready&&!busy)return insertText(video?'#ffffff':scene.bg?.kind==='solid'&&parseInt(scene.bg.color.slice(1,3),16)<150?'#ffffff':'#16181a',motion);},
  setTextMotion:(l,value)=>{if(!scene.layers.includes(l))return;const motion=cleanTextMotion(value);if(!motion)return;checkpoint();l.textMotion=motion;changed();},
  editText:(l,value)=>{if(!ready||busy||l.locked||!scene.layers.includes(l))return;selected=l.id;edit('words',x=>{x.text={...x.text,value};if(x.textMotion?.cues.length)x.textMotion={...x.textMotion,cues:[]};x.name=value.trim().replace(/\s+/g,' ').slice(0,60)||'Text';});},finishText:settle,openStickers:()=>{selected=null;openTray('stickers');},canShare});
syncBars();openTray('');
await Promise.race([fontsReady,new Promise(r=>setTimeout(r,2500))]);fontsReady.then(()=>{thumbs.clear();queueDraw();paintLayers();});
try{
  const b=await get('projects','brand').catch(()=>null);if(b)brand={logo:b.logo instanceof Blob?b.logo:null,colors:(Array.isArray(b.colors)?b.colors:[]).filter(x=>/^#[0-9a-f]{6}$/i.test(x)).slice(0,6),font:Object.hasOwn(fonts,b.font)?b.font:'',job:typeof b.job==='string'?b.job.slice(0,80):''};
  const now=await get('projects','active'),p=now&&await get('projects',now);ready=true;
  if(p)await openProject(p);else if(!(await records()).length){await openProject(await sample());await persist();}else await openProject(blank());
}catch(e){ready=true;sync();toast(e.message||'This browser is blocking storage, so nothing will be saved. Use a regular window.');saved('Not saved');}
navigator.storage?.persist?.().catch(()=>{});
const vid=new URL(location.href).searchParams.get('vault');
if(vid)await run(async()=>{const x=await vault('readonly',s=>s.get(vid));if(!x||!inline.test(x.data))throw Error('That saved picture is not on this device.');await addSticker({key:'v-'+x.id,vid:x.id,name:x.name,url:x.data});history.replaceState(null,'',new URL('./',location.href));});
if('serviceWorker'in navigator&&!hosted)navigator.serviceWorker.register('./sw.js').catch(()=>{});
document.documentElement.dataset.ready='1';
