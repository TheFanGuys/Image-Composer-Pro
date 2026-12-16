// Text stays editable. One painter drives the canvas, thumbnails, motion and export.
// Each font: label, CSS family, and whether it only ships in one weight.
export const fonts={
  poster:['Meme','Impact, Anton, "Arial Black", sans-serif',true],
  anton:['Poster','Anton, Impact, sans-serif',true],
  bebas:['Tall caps','"Bebas Neue", Impact, sans-serif',true],
  oswald:['Condensed','Oswald, "Arial Narrow", sans-serif'],
  heavy:['Heavy','"Archivo Black", "Arial Black", sans-serif',true],
  clean:['Clean','Arial, sans-serif'],
  system:['System','system-ui, sans-serif'],
  round:['Rounded','"Trebuchet MS", sans-serif'],
  technical:['Technical','Verdana, sans-serif'],
  playfair:['Headline','"Playfair Display", Georgia, serif'],
  editorial:['Editorial','Georgia, serif'],
  classic:['Classic','"Times New Roman", serif'],
  marker:['Marker','"Permanent Marker", cursive',true],
  comic:['Comic','Bangers, Impact, cursive',true],
  script:['Script','Pacifico, cursive',true],
  elite:['Old type','"Special Elite", "Courier New", monospace',true],
  typewriter:['Typewriter','"Courier New", monospace']
};
const faces=[['Anton','anton-400'],['Bebas Neue','bebas-neue-400'],['Oswald','oswald-400'],['Oswald','oswald-700',700],['Archivo Black','archivo-black-400'],['Playfair Display','playfair-display-400'],['Playfair Display','playfair-display-700',700],['Permanent Marker','permanent-marker-400'],['Bangers','bangers-400'],['Pacifico','pacifico-400'],['Special Elite','special-elite-400']];
let epoch=0;
export const fontsReady=Promise.allSettled(faces.map(async([family,file,weight=400])=>{
  const face=new FontFace(family,'url('+new URL('./fonts/'+file+'.woff2',import.meta.url)+')',{weight:String(weight)});
  document.fonts.add(await face.load());
})).then(()=>{epoch++;});

export const textDefaults=Object.freeze({
  value:'Your text',font:'clean',size:96,bold:true,italic:false,align:'center',
  fill:'solid',color:'#ffffff',end:'#ff6527',direction:90,texture:'none',
  textureStrength:40,skewX:0,skewY:0,stretchX:100,stretchY:100,
  caps:false,spacing:0,leading:118,stroke:'#000000',strokeWidth:0,plate:'none',plateColor:'#000000'
});
const hex=/^#[0-9a-f]{6}$/i;
const num=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
// Older projects have no outline, spacing or plate fields; they take the defaults.
export const safeText=t=>Object.fromEntries(Object.keys(textDefaults).map(k=>[k,t[k]??textDefaults[k]]));
export function validText(raw){
  if(!raw||typeof raw!=='object')return false;
  const t=safeText(raw);
  return typeof t.value==='string'&&t.value.length<=800&&Object.hasOwn(fonts,t.font)&&num(t.size,8,560)&&
    [t.bold,t.italic,t.caps].every(b=>typeof b==='boolean')&&
    ['left','center','right'].includes(t.align)&&['solid','gradient'].includes(t.fill)&&
    [t.color,t.end,t.stroke,t.plateColor].every(c=>hex.test(c))&&num(t.direction,0,360)&&
    ['none','grain','linen','hatch','metal'].includes(t.texture)&&num(t.textureStrength,0,100)&&
    [t.skewX,t.skewY].every(n=>num(n,-35,35))&&[t.stretchX,t.stretchY].every(n=>num(n,40,250))&&
    num(t.spacing,-10,60)&&num(t.leading,70,220)&&num(t.strokeWidth,0,30)&&['none','box','lines'].includes(t.plate);
}
export function cleanTextMotion(v){
  if(!v||!['still','slam','karaoke','roll','zoom','pan','pop','slide','fade','type'].includes(v.kind))return null;
  const within=(x,min,max,fallback)=>Number.isFinite(x)?Math.min(max,Math.max(min,x)):fallback;
  const start=within(v.start,0,59.85,0),span=within(v.span,.15,60-start,1.6);
  const cues=[];if(Array.isArray(v.cues))for(const c of v.cues.slice(0,400)){
    if(!Number.isFinite(c)||c<0||c>=span||(cues.length&&c<=cues.at(-1)))break;
    cues.push(c);
  }
  return {kind:v.kind,start,span,cues};
}
export function textMatrix(t){
  return [t.stretchX/100,Math.tan(t.skewY*Math.PI/180)*t.stretchX/100,Math.tan(t.skewX*Math.PI/180)*t.stretchY/100,t.stretchY/100];
}
const textFont=t=>[t.italic?'italic':'normal',t.bold&&!fonts[t.font][2]?'bold':'normal',t.size+'px',fonts[t.font][1]].join(' ');
const measure=document.createElement('canvas').getContext('2d');
const metrics=new WeakMap();
function layout(raw){
  const key=epoch+JSON.stringify(raw),old=metrics.get(raw);if(old?.key===key)return old;
  const t=safeText(raw);
  measure.font=textFont(t);measure.textBaseline='alphabetic';measure.textAlign='left';
  const gap=t.size*t.spacing/100,value=t.caps?t.value.toUpperCase():t.value;
  const lines=value.split(/\r\n|\r|\n/),sizes=lines.map(s=>{
    const m=measure.measureText(s);
    if(!gap)return {width:m.width,up:m.actualBoundingBoxAscent||0,down:m.actualBoundingBoxDescent||0,left:m.actualBoundingBoxLeft||0,right:m.actualBoundingBoxRight||0};
    const chars=[...s],at=[];let x=0;
    for(const ch of chars){at.push(x);x+=measure.measureText(ch).width+gap;}
    x=Math.max(0,x-gap);
    return {width:x,up:m.actualBoundingBoxAscent||0,down:m.actualBoundingBoxDescent||0,left:m.actualBoundingBoxLeft||0,right:x,chars,at};
  });
  const edge=t.size*t.strokeWidth/100,plate=t.plate==='none'?0:t.size*.16;
  const pad=Math.ceil(t.size*.14+edge+plate),stride=t.size*t.leading/100;
  const ascent=Math.max(t.size*.84,...sizes.map(m=>m.up)),descent=Math.max(t.size*.22,...sizes.map(m=>m.down));
  const left=Math.max(pad,...sizes.map(m=>m.left+edge+plate)),ink=Math.max(1,...sizes.map(m=>Math.max(m.width,m.right)));
  const result={key,t,lines,sizes,stride,ascent,descent,left,ink,edge,w:left+ink+pad,h:ascent+descent+(lines.length-1)*stride+2*pad,pad};
  metrics.set(raw,result);return result;
}
export function textSize(t){const {w,h}=layout(t);return [w,h];}
const tiles=new Map();
function textureTile(type,strength){
  const key=type+strength;if(tiles.has(key))return tiles.get(key);
  const cv=document.createElement('canvas');cv.width=cv.height=64;
  const g=cv.getContext('2d'),data=g.createImageData(64,64);let n=73939;
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
    n=(Math.imul(n,1664525)+1013904223)>>>0;
    let v=(n>>>24)/255-.5;
    if(type==='linen')v=v*.36+.36*Math.sin(y*Math.PI/2)+.3*Math.sin(x*Math.PI/2);
    if(type==='metal')v=v*.27+.62*Math.sin(y*Math.PI/16)+.16*Math.cos(y*Math.PI/2);
    if(type==='hatch')v=(x+y)%8<2?-.66:.16;
    const at=(y*64+x)*4;data.data[at]=data.data[at+1]=data.data[at+2]=v>0?255:0;
    data.data[at+3]=Math.min(230,Math.abs(v)*strength*3.5);
  }
  g.putImageData(data,0,0);if(tiles.size>=32)tiles.delete(tiles.keys().next().value);tiles.set(key,cv);return cv;
}
// shadowDone runs after the first mark so a drop shadow is only cast once.
export function paintText(ctx,raw,shadowDone=()=>{},motion){
  const {t,lines,sizes,stride,ascent,descent,left,ink,edge,w,h,pad}=layout(raw);
  ctx.font=textFont(t);ctx.textBaseline='alphabetic';ctx.textAlign='left';
  const place=i=>{const extra=ink-sizes[i].width;return [-w/2+left+(t.align==='right'?extra:t.align==='center'?extra/2:0),-h/2+pad+ascent+i*stride];};
  const wordRuns=motion?layoutWords(raw,lines,sizes,place,t):null;
  const current=motion?.kind==='karaoke'?wordRuns.reduce((last,_,i)=>motion.at>=wordTime(motion,i,wordRuns.length)?i:last,-1):-1;
  const each=(draw,highlight=false)=>{
    if(wordRuns){
      wordRuns.forEach(({glyphs,x,y,width},i)=>{
        const elapsed=motion.at-wordTime(motion,i,wordRuns.length);
        const step=motion.span/Math.max(1,wordRuns.length);
        const u=Math.max(0,Math.min(1,elapsed/Math.min(.3,Math.max(.06,step*.83))));
        const rest=1-u;
        if(motion.kind!=='karaoke'&&u===0)return;
        ctx.save();
        if(motion.kind==='slam'){
          const q=1+.64*rest*rest-.15*Math.sin(2*Math.PI*u)*rest;
          ctx.translate(x+width/2,y-t.size*.27);ctx.scale(q,q);
          ctx.translate(-x-width/2,-y+t.size*.27);
          ctx.translate(0,-t.size*.58*rest*rest);ctx.globalAlpha*=Math.min(1,u*4);
        }else if(motion.kind==='roll'&&u<1){
          const edgeX=x-t.size*.24+(width+t.size*.48)*(1-rest*rest);
          ctx.beginPath();ctx.rect(x-t.size*.24,y-t.size*1.4,edgeX-x+t.size*.24,t.size*2);ctx.clip();
          ctx.translate(0,t.size*.35*rest*rest);
        }else if(motion.kind==='karaoke'&&highlight){
          if(current===i){ctx.fillStyle='#ffd24c';ctx.strokeStyle='#19130a';ctx.lineWidth=Math.max(2,t.size*.045);ctx.lineJoin='round';glyphs.forEach(([ch,gx])=>ctx.strokeText(ch,gx,y));}
          else {if(current>=0)ctx.globalAlpha*=i<current?.82:.7;}
        }
        glyphs.forEach(([ch,gx])=>draw(ch,gx,y));
        ctx.restore();
      });
      return;
    }
    lines.forEach((line,i)=>{
    const [x,y]=place(i),s=sizes[i];
    if(s.chars)s.chars.forEach((ch,n)=>draw(ch,x+s.at[n],y));else draw(line,x,y);
    });
  };
  if(t.plate!=='none'){
    const m=t.size*.16,r=t.size*.1;ctx.fillStyle=t.plateColor;ctx.beginPath();
    if(t.plate==='box')boxPath(ctx,-w/2+left-m*1.4-edge,-h/2+pad-m-edge,ink+m*2.8+2*edge,ascent+descent+(lines.length-1)*stride+2*m+2*edge,r);
    else lines.forEach((line,i)=>{if(line.trim()){const [x,y]=place(i);boxPath(ctx,x-m*1.4,y-ascent-m*.3,sizes[i].width+m*2.8,ascent+descent+m*.6,r*.5);}});
    ctx.fill();shadowDone();
  }
  if(t.strokeWidth){
    ctx.strokeStyle=t.stroke;ctx.lineWidth=edge*2;ctx.lineJoin='round';ctx.miterLimit=2;
    each((s,x,y)=>ctx.strokeText(s,x,y));shadowDone();
  }
  ctx.fillStyle=t.color;
  if(t.fill==='gradient'){
    const a=t.direction*Math.PI/180,x=Math.sin(a),y=-Math.cos(a),span=(Math.abs(x)*w+Math.abs(y)*h)/2;
    const g=ctx.createLinearGradient(-span*x,-span*y,span*x,span*y);
    g.addColorStop(0,t.color);g.addColorStop(1,t.end);ctx.fillStyle=g;
  }
  each((s,x,y)=>ctx.fillText(s,x,y),true);shadowDone();
  if(t.texture!=='none'&&t.textureStrength){
    const pattern=ctx.createPattern(textureTile(t.texture,t.textureStrength),'repeat');
    if(pattern){ctx.fillStyle=pattern;each((s,x,y)=>ctx.fillText(s,x,y));}
  }
}
const wordCache=new WeakMap();
function layoutWords(raw,lines,sizes,place,t){
  const saved=wordCache.get(raw);if(saved?.epoch===epoch)return saved.runs;
  measure.font=textFont(t);const runs=[];
  lines.forEach((line,i)=>{
    const [left,y]=place(i),size=sizes[i];
    let offset=0;const at=new Map();
    if(size.chars)size.chars.forEach((ch,n)=>{at.set(offset,{x:size.at[n],n});offset+=ch.length;});
    for(const m of line.matchAll(/\S+/gu)){
      const word=m[0],width=measure.measureText(word).width;
      const entry=at.get(m.index),x=left+(entry?.x??measure.measureText(line.slice(0,m.index)).width);
      const glyphs=entry?[...word].map((ch,n)=>[ch,left+size.at[entry.n+n]]):[[word,x]];
      runs.push({glyphs,x,y,width:entry?glyphs.at(-1)[1]-x+measure.measureText(glyphs.at(-1)[0]).width:width});
    }
  });
  wordCache.set(raw,{epoch,runs});return runs;
}
function wordTime(m,i,count){return m.cues?.[i]??i*m.span/Math.max(1,count);}
export function boxPath(c,x,y,w,h,r){
  r=Math.max(0,Math.min(r,w/2,h/2));
  c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();
}
