// Text stays editable; the same painter drives the preview, thumbnails and PNG export.
export const fonts = {
  clean:['Clean Sans','Arial, sans-serif'],
  editorial:['Editorial Serif','Georgia, serif'],
  classic:['Classic Serif','"Times New Roman", serif'],
  poster:['Poster Heavy','Impact, "Arial Black", sans-serif'],
  round:['Rounded','"Trebuchet MS", sans-serif'],
  typewriter:['Typewriter','"Courier New", monospace'],
  technical:['Technical','Verdana, sans-serif'],
  system:['System','system-ui, sans-serif']
};
export const textDefaults = Object.freeze({
  value:'Your text',font:'clean',size:96,bold:true,italic:false,align:'center',
  fill:'solid',color:'#ffffff',end:'#ff6527',direction:90,texture:'none',
  textureStrength:40,skewX:0,skewY:0,stretchX:100,stretchY:100
});
const hex = /^#[0-9a-f]{6}$/i;
const num = (n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
export function validText(t){
  return !!t && typeof t.value==='string' && t.value.length<=800 &&
    Object.hasOwn(fonts,t.font) && num(t.size,8,560) &&
    typeof t.bold==='boolean' && typeof t.italic==='boolean' &&
    ['left','center','right'].includes(t.align) && ['solid','gradient'].includes(t.fill) &&
    hex.test(t.color) && hex.test(t.end) && num(t.direction,0,360) &&
    ['none','grain','linen','hatch','metal'].includes(t.texture) && num(t.textureStrength,0,100) &&
    [t.skewX,t.skewY].every(n=>num(n,-35,35)) &&
    [t.stretchX,t.stretchY].every(n=>num(n,40,250));
}
export const safeText=t=>Object.fromEntries(Object.keys(textDefaults).map(k=>[k,t[k]]));
export function textMatrix(t){
  return [t.stretchX/100,Math.tan(t.skewY*Math.PI/180)*t.stretchX/100,
    Math.tan(t.skewX*Math.PI/180)*t.stretchY/100,t.stretchY/100];
}
const textFont=t=>[t.italic?'italic':'normal',t.bold?'bold':'normal',t.size+'px',fonts[t.font][1]].join(' ');
const measure=document.createElement('canvas').getContext('2d');
const metrics=new WeakMap();
function layout(t){
  const old=metrics.get(t);if(old&&old.key===JSON.stringify(t))return old;
  measure.font=textFont(t);measure.textBaseline='alphabetic';measure.textAlign='left';
  const lines=t.value.split(/\r\n|\r|\n/), sizes=lines.map(s=>measure.measureText(s));
  const pad=Math.ceil(t.size*.14), stride=t.size*1.18;
  const ascent=Math.max(t.size*.84,...sizes.map(m=>m.actualBoundingBoxAscent||0));
  const descent=Math.max(t.size*.22,...sizes.map(m=>m.actualBoundingBoxDescent||0));
  const left=Math.max(pad,...sizes.map(m=>m.actualBoundingBoxLeft||0));
  const ink=Math.max(1,...sizes.map(m=>Math.max(m.width,m.actualBoundingBoxRight||0)));
  const result={key:JSON.stringify(t),lines,sizes,stride,ascent,left,ink,w:left+ink+pad,
    h:ascent+descent+(lines.length-1)*stride+2*pad,pad};
  metrics.set(t,result);return result;
}
export function textSize(t){const {w,h}=layout(t);return [w,h];}
const tiles=new Map();
function textureTile(type,strength){
  const key=type+strength;if(tiles.has(key))return tiles.get(key);
  const cv=document.createElement('canvas');cv.width=cv.height=64;
  const g=cv.getContext('2d'), data=g.createImageData(64,64);let n=73939;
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
export function paintText(ctx,t){
  const {lines,sizes,stride,ascent,left,ink,w,h,pad}=layout(t);
  ctx.font=textFont(t);ctx.textBaseline='alphabetic';ctx.textAlign='left';
  const paint=()=>{
    for(let i=0;i<lines.length;i++){
      const extra=ink-sizes[i].width;
      ctx.fillText(lines[i],-w/2+left+(t.align==='right'?extra:t.align==='center'?extra/2:0),-h/2+pad+ascent+i*stride);
    }
  };
  ctx.fillStyle=t.color;
  if(t.fill==='gradient'){
    const a=t.direction*Math.PI/180, x=Math.sin(a), y=-Math.cos(a), span=(Math.abs(x)*w+Math.abs(y)*h)/2;
    const g=ctx.createLinearGradient(-span*x,-span*y,span*x,span*y);
    g.addColorStop(0,t.color);g.addColorStop(1,t.end);ctx.fillStyle=g;
  }
  paint();
  if(t.texture!=='none'&&t.textureStrength){
    const pattern=ctx.createPattern(textureTile(t.texture,t.textureStrength),'repeat');
    if(pattern){ctx.fillStyle=pattern;paint();}
  }
}
