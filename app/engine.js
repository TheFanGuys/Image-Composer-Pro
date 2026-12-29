// Draws a project. No page elements here: the editor, thumbnails, export and motion all call render().
import {size as shapeSize,paintShape,traceShape} from './shapes.js';
import {textSize,textMatrix,paintText,boxPath} from './text.js';
import {paintFrame} from './frames.js';

export const bitmaps=new Map();          // asset id -> decoded image or canvas
const masked=new Map(),baked=new Map();  // derived photo canvases
const plane=(w,h)=>Object.assign(document.createElement('canvas'),{width:Math.max(1,Math.round(w)),height:Math.max(1,Math.round(h))});
export const isPhoto=l=>!!l&&!l.shape&&!l.text;
export const blends={'source-over':'Normal',multiply:'Multiply',screen:'Screen',overlay:'Overlay','soft-light':'Soft light',darken:'Darken',lighten:'Lighten'};
export const adjustKeys={light:'Brightness',contrast:'Contrast',color:'Color',warm:'Warmth',fade:'Fade',blur:'Blur'};
export const looks={None:{},Vivid:{contrast:18,color:34},Warm:{warm:38,color:10,light:4},Cool:{warm:-36,contrast:6},Punch:{contrast:42,color:12},Faded:{fade:46,contrast:-12,color:-16},Mono:{color:-100,contrast:14},Ink:{color:-100,contrast:78,light:8}};

export function maskPhoto(l){
  if(!l.mask)return;
  const key=l.asset+':'+l.mask+':'+l.feather;if(masked.has(key))return masked.get(key);
  const im=bitmaps.get(l.asset),mask=bitmaps.get(l.mask);if(!im||!mask)return;
  const cv=plane(im.width,im.height),x=cv.getContext('2d');
  if(l.feather>0&&'filter'in x)x.filter='blur('+l.feather*im.width/mask.width+'px)';
  x.drawImage(mask,0,0,cv.width,cv.height);if('filter'in x)x.filter='none';
  x.globalCompositeOperation='source-in';x.drawImage(im,0,0);
  masked.set(key,cv);return cv;
}
const full=l=>maskPhoto(l)||bitmaps.get(l.asset);
const cropOf=l=>l.crop||{x:0,y:0,w:1,h:1};
const active=a=>a&&Object.keys(adjustKeys).some(k=>a[k]);

function tune(cv,a){
  const g=cv.getContext('2d',{willReadFrequently:true}),data=g.getImageData(0,0,cv.width,cv.height),d=data.data;
  const light=(a.light||0)*1.1,con=(a.contrast||0)/100,k=con>=0?1+con*1.4:1+con*.75,warm=(a.warm||0)*.42,fade=(a.fade||0)/100;
  const lut=shift=>Uint8ClampedArray.from({length:256},(_,v)=>{let n=(v-128)*k+128+light+shift;return n*(1-fade*.34)+fade*62;});
  const R=lut(warm),G=lut(warm*.12),B=lut(-warm),sat=1+(a.color||0)/100;
  for(let i=0;i<d.length;i+=4){
    const r=R[d[i]],gr=G[d[i+1]],b=B[d[i+2]];
    if(sat===1){d[i]=r;d[i+1]=gr;d[i+2]=b;continue;}
    const y=.299*r+.587*gr+.114*b;
    d[i]=y+(r-y)*sat;d[i+1]=y+(gr-y)*sat;d[i+2]=y+(b-y)*sat;
  }
  g.putImageData(data,0,0);
}
// Blur by repeated shrinking: canvas filters do not exist on older iPhones and iPads.
function soften(cv,amount){
  const side=Math.max(cv.width,cv.height),goal=Math.max(8,side/(1+amount*amount*.012+amount*.09));
  let cur=cv;
  while(Math.max(cur.width,cur.height)/2>goal){const n=plane(cur.width/2,cur.height/2);n.getContext('2d').drawImage(cur,0,0,n.width,n.height);cur=n;}
  const last=plane(cv.width*goal/side,cv.height*goal/side);last.getContext('2d').drawImage(cur,0,0,last.width,last.height);cur=last;
  while(cur.width*2<cv.width){const n=plane(cur.width*2,cur.height*2),g=n.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(cur,0,0,n.width,n.height);cur=n;}
  const g=cv.getContext('2d');g.clearRect(0,0,cv.width,cv.height);g.imageSmoothingQuality='high';g.drawImage(cur,0,0,cv.width,cv.height);
}
// Hidden spots belong to the photo, as fractions of the whole uncropped picture, so they follow every move, crop and resize.
export const validHides=a=>Array.isArray(a)&&a.length>0&&a.length<=40&&a.every(s=>s&&[s.x,s.y,s.w,s.h].every(n=>Number.isFinite(n)&&n>=0&&n<=1)&&s.w>0&&s.h>0&&['blur','blocks','solid'].includes(s.style)&&typeof s.oval==='boolean'&&Number.isInteger(s.strength)&&s.strength>=0&&s.strength<=100);
// The spot is averaged down to a few cells and the original pixels are cleared first, so nothing underneath is left in an export.
export function paintHides(g,cv,hides,c={x:0,y:0,w:1,h:1}){
  const W=cv.width,H=cv.height;
  for(const s of hides){
    const fx=(s.x-c.x)/c.w*W,fy=(s.y-c.y)/c.h*H,fw=s.w/c.w*W,fh=s.h/c.h*H;
    const x=Math.max(0,Math.floor(fx)),y=Math.max(0,Math.floor(fy)),w=Math.min(W,Math.ceil(fx+fw))-x,h=Math.min(H,Math.ceil(fy+fh))-y;if(w<=0||h<=0)continue;
    let cur=null;
    if(s.style!=='solid'){
      const cell=Math.max(1,Math.min(fw,fh)/(4.5-3*s.strength/100)),nw=Math.max(1,Math.round(w/cell)),nh=Math.max(1,Math.round(h/cell));
      cur=plane(w,h);cur.getContext('2d').drawImage(cv,x,y,w,h,0,0,w,h);
      while(cur.width>nw||cur.height>nh){const n=plane(Math.max(nw,Math.ceil(cur.width/2)),Math.max(nh,Math.ceil(cur.height/2)));n.getContext('2d').drawImage(cur,0,0,n.width,n.height);cur=n;}
      if(s.style==='blur')while(cur.width*2<w||cur.height*2<h){const n=plane(Math.min(w,cur.width*2),Math.min(h,cur.height*2)),k=n.getContext('2d');k.imageSmoothingQuality='high';k.drawImage(cur,0,0,n.width,n.height);cur=n;}
    }
    g.save();g.beginPath();if(s.oval)g.ellipse(fx+fw/2,fy+fh/2,fw/2,fh/2,0,0,2*Math.PI);else g.rect(x,y,w,h);g.clip();g.clearRect(x,y,w,h);
    if(cur){g.imageSmoothingEnabled=s.style==='blur';g.imageSmoothingQuality='high';g.drawImage(cur,x,y,w,h);}else{g.fillStyle='#16181a';g.fillRect(x,y,w,h);}
    g.restore();
  }
}
let draft=false;
export const setDraft=v=>{draft=v;};
// Crop, color, rounded corners and border become one canvas, so shadows follow the finished edge.
export function bakePhoto(l){
  const im=full(l);if(!im)return null;
  const border=l.photoBorder?.on;
  if(!active(l.adjust)&&!l.crop&&!l.round&&!border&&!l.hides?.length)return im;
  const key=JSON.stringify([l.asset,l.mask,l.feather,l.adjust,l.crop,l.round,border&&l.photoBorder,l.hides]);
  const hit=baked.get(key);
  if(hit){baked.delete(key);baked.set(key,hit);return hit;}
  const c=cropOf(l),q=draft?Math.min(1,900/Math.max(im.width*c.w,im.height*c.h)):1;
  const cv=plane(im.width*c.w*q,im.height*c.h*q),g=cv.getContext('2d',{willReadFrequently:active(l.adjust)}),w=cv.width,h=cv.height;
  g.drawImage(im,im.width*c.x,im.height*c.y,im.width*c.w,im.height*c.h,0,0,w,h);
  if(l.hides?.length)paintHides(g,cv,l.hides,c);
  if(active(l.adjust)){if(l.adjust.blur)soften(cv,l.adjust.blur);tune(cv,l.adjust);}
  const side=Math.min(w,h),r=side*(l.round||0)/100;
  if(border){
    const n=side*l.photoBorder.width/100;g.fillStyle=l.photoBorder.color;g.beginPath();
    if(r){boxPath(g,0,0,w,h,r);boxPath(g,n,n,w-2*n,h-2*n,Math.max(0,r-n));}
    else{g.rect(0,0,w,h);g.rect(n,n,w-2*n,h-2*n);}
    g.fill('evenodd');
  }
  if(r){g.globalCompositeOperation='destination-in';g.beginPath();boxPath(g,0,0,w,h,r);g.fillStyle='#000';g.fill();g.globalCompositeOperation='source-over';}
  if(!draft){baked.set(key,cv);if(baked.size>14)baked.delete(baked.keys().next().value);}
  return cv;
}
// Finished photos are kept ready for the editor. A batch lets go of each one, or a phone runs out of memory.
export const forget=key=>{bitmaps.delete(key);for(const k of [...baked.keys()])if(k.startsWith('['+JSON.stringify(key)+','))baked.delete(k);};
export function layerSize(l){
  if(l.shape)return shapeSize(l.shape);
  if(l.text)return textSize(l.text);
  const im=bitmaps.get(l.asset);if(!im)return [0,0];
  const c=cropOf(l);return [im.width*c.w,im.height*c.h];
}
// Upright size of a layer on the canvas, in project pixels.
export function layerBox(l){
  const [w,h]=layerSize(l),a=l.angle*Math.PI/180,[p,q,r,s]=l.text?textMatrix(l.text):[1,0,0,1];
  const ax=(p*Math.cos(a)-q*Math.sin(a))*w,bx=(r*Math.cos(a)-s*Math.sin(a))*h,ay=(p*Math.sin(a)+q*Math.cos(a))*w,by=(r*Math.sin(a)+s*Math.cos(a))*h;
  return [(Math.abs(ax)+Math.abs(bx))*l.scale,(Math.abs(ay)+Math.abs(by))*l.scale];
}
export function corners(l,doc){
  const [w,h]=layerSize(l),a=l.angle*Math.PI/180,[p,q,r,s]=l.text?textMatrix(l.text):[1,0,0,1];
  return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{
    const u=i*w/2,v=j*h/2,x=(p*u+r*v)*l.scale,y=(q*u+s*v)*l.scale;
    return {x:l.x*doc.width+x*Math.cos(a)-y*Math.sin(a),y:l.y*doc.height+x*Math.sin(a)+y*Math.cos(a)};
  });
}
export const bgDefault={kind:'none',color:'#ffffff',end:'#9fb4bd',direction:180};
const hex=/^#[0-9a-f]{6}$/i;
export const validBg=b=>!!b&&['none','solid','gradient'].includes(b.kind)&&hex.test(b.color)&&hex.test(b.end)&&Number.isInteger(b.direction)&&b.direction>=0&&b.direction<=360;
export function paintBackground(g,w,h,b){
  if(!b||b.kind==='none')return;
  g.fillStyle=b.color;
  if(b.kind==='gradient'){
    const a=b.direction*Math.PI/180,x=Math.sin(a),y=-Math.cos(a),n=(Math.abs(x)*w+Math.abs(y)*h)/2;
    const f=g.createLinearGradient(w/2-x*n,h/2-y*n,w/2+x*n,h/2+y*n);f.addColorStop(0,b.color);f.addColorStop(1,b.end);g.fillStyle=f;
  }
  g.fillRect(0,0,w,h);
}
export const shadowDefault={size:0,strength:60,color:'#000000',glow:false};
export const validShadow=s=>!!s&&[s.size,s.strength].every(n=>Number.isInteger(n)&&n>=0&&n<=100)&&hex.test(s.color)&&typeof s.glow==='boolean';
export function render(target,g,doc,underlay){
  g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.clearRect(0,0,target.width,target.height);
  g.imageSmoothingQuality='high';
  if(underlay)underlay(g,target);else paintBackground(g,target.width,target.height,doc.bg);
  const q=target.width/doc.width;
  g.save();g.scale(q,target.height/doc.height);
  for(const l of doc.layers){
    if(l.hidden||(isPhoto(l)&&!bitmaps.has(l.asset)))continue;
    g.save();g.translate(l.x*doc.width,l.y*doc.height);g.rotate(l.angle*Math.PI/180);g.scale(l.scale*l.flip,l.scale*l.flipY);
    g.globalAlpha=l.opacity;if(l.blend)g.globalCompositeOperation=l.blend;
    const off=()=>{g.shadowColor='transparent';g.shadowBlur=g.shadowOffsetX=g.shadowOffsetY=0;};
    if(l.shadow?.size){
      const n=Math.min(doc.width,doc.height)*l.shadow.size/100*.11*q;
      g.shadowColor=l.shadow.color+Math.round(l.shadow.strength*2.55).toString(16).padStart(2,'0');
      g.shadowBlur=n;g.shadowOffsetY=l.shadow.glow?0:n*.42;
    }
    if(l.text){g.transform(...textMatrix(l.text),0,0);paintText(g,l.text,off,l.wordMotion);}
    else if(l.shape)paintShape(g,l.shape,off);
    else{const im=bakePhoto(l),[w,h]=layerSize(l);g.drawImage(im,-w/2,-h/2,w,h);}
    g.restore();
  }
  paintFrame(g,doc.width,doc.height,doc.frame);
  g.restore();
}
const pixel=plane(1,1),pick=pixel.getContext('2d',{willReadFrequently:true});
// reach: extra touch margin in project pixels.
export function hits(l,p,doc,reach=0){
  if(l.hidden||l.opacity<=0)return false;
  const [w,h]=layerSize(l),a=l.angle*Math.PI/180,dx=p.x-l.x*doc.width,dy=p.y-l.y*doc.height,m=reach/l.scale;
  const x=(dx*Math.cos(a)+dy*Math.sin(a))/(l.scale*l.flip),y=(-dx*Math.sin(a)+dy*Math.cos(a))/(l.scale*l.flipY);
  if(l.text){
    const [u,v,s,t]=textMatrix(l.text),det=u*t-v*s,xx=(t*x-s*y)/det,yy=(u*y-v*x)/det;
    return Math.abs(xx)<=w/2+m&&Math.abs(yy)<=h/2+m;
  }
  if(l.shape){
    traceShape(pick,l.shape);pick.lineWidth=Math.max(l.shape.line,2*m);pick.lineJoin='round';
    return (l.shape.fill!=='outline'&&pick.isPointInPath(x,y))||pick.isPointInStroke(x,y);
  }
  if(!w||Math.abs(x)>=w/2||Math.abs(y)>=h/2)return false;
  const im=bakePhoto(l);pick.clearRect(0,0,1,1);
  pick.drawImage(im,Math.floor((x/w+.5)*im.width),Math.floor((y/h+.5)*im.height),1,1,0,0,1,1);
  return pick.getImageData(0,0,1,1).data[3]>12;
}
// Is the point inside the layer's box, transparent parts included?
export function inBox(l,p,doc){
  const c=corners(l,doc);let sign=0;
  for(let i=0;i<4;i++){const a=c[i],b=c[(i+1)%4],s=Math.sign((b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x));if(s&&sign&&s!==sign)return false;sign=s||sign;}
  return true;
}
