export const artSizes = [
  ['Same as current',0,0],['Square post',1080,1080],['Portrait post',1080,1350],['Story or Reel',1080,1920],['Wide thumbnail',1280,720],['Landscape',1600,1200]
];
const cap = (v,a,b)=>Math.max(a,Math.min(b,v));

export function reframe(scene,w,h,mode,hasPhoto){
  const next=structuredClone(scene), fit=Math.min(w/scene.width,h/scene.height), fill=Math.max(w/scene.width,h/scene.height);
  const base=mode==='smart'?next.layers.find(x=>hasPhoto(x)&&!x.hidden&&Math.abs(x.x-.5)<.16&&Math.abs(x.y-.5)<.16&&Math.abs(x.angle)<.01):null;
  next.width=w;next.height=h;
  for(const l of next.layers){
    if(l===base){
      l.scale*=fill;l.x=.5;l.y=.5;
    } else if(mode==='smart'){
      l.scale*=fit;l.x=cap(l.x,.0,1);l.y=cap(l.y,.0,1);
    } else {
      l.scale*=fit;l.x=.5+(l.x-.5)*scene.width*fit/w;l.y=.5+(l.y-.5)*scene.height*fit/h;
    }
    l.scale=cap(l.scale,.0001,20);
  }
  return next;
}
export function getPalette(photo){
  const mini=document.createElement('canvas');mini.width=96;mini.height=96;
  const g=mini.getContext('2d',{willReadFrequently:true});g.drawImage(photo,0,0,96,96);
  const d=g.getImageData(0,0,96,96).data, groups=new Map();
  for(let i=0;i<d.length;i+=4){
    if(d[i+3]<190)continue;
    const r=d[i],g=d[i+1],b=d[i+2];
    const k=(r>>5)*64+(g>>5)*8+(b>>5), sum=groups.get(k)||[0,0,0,0];
    sum[0]++;sum[1]+=r;sum[2]+=g;sum[3]+=b;groups.set(k,sum);
  }
  const colors=[];
  for(const [n,...rgb] of [...groups.values()].sort((a,b)=>b[0]-a[0])){
    const p=rgb.map(v=>Math.round(v/n));
    if(colors.every(c=>Math.hypot(...c.map((v,i)=>v-p[i]))>47))colors.push(p);
    if(colors.length===6)break;
  }
  return colors.map(c=>'#'+c.map(v=>v.toString(16).padStart(2,'0')).join(''));
}
export const imageBlob=(canvas,mime,quality)=>new Promise((resolve,reject)=>canvas.toBlob(
  data=>data?resolve(data):reject(Error('This browser could not encode the image.')),mime,quality));
