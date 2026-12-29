export const kinds={arrow:'Arrow',double:'Double arrow',star:'Star',circle:'Circle',oval:'Oval',square:'Square',rectangle:'Rectangle',round:'Rounded rectangle',triangle:'Triangle',diamond:'Diamond',heart:'Heart',hexagon:'Hexagon',pentagon:'Pentagon',octagon:'Octagon',burst:'Burst',shield:'Shield',speech:'Speech bubble',thought:'Thought bubble',chevron:'Chevron',check:'Check mark',cross:'Plus',bolt:'Lightning bolt',half:'Semicircle',banner:'Ribbon banner',trapezoid:'Trapezoid',parallelogram:'Parallelogram',pointer:'Map pin',bookmark:'Bookmark'};
const hex=/^#[0-9a-f]{6}$/i;
// An icon is a shape that carries its own outline: absolute M L H V C Q Z steps, centered on 0,0 in a 256 box.
const iconPath=d=>typeof d==='string'&&d.length<40000&&/^M[MLHVCQZ\d .\-]+$/.test(d);
// Ink is drawn by finger: runs of x,y pairs from -0.5 to 0.5, stretched over w by h.
const inkRuns=a=>Array.isArray(a)&&a.length>0&&a.length<=400&&a.every(r=>Array.isArray(r)&&r.length>=4&&r.length%2===0&&r.every(n=>Number.isFinite(n)&&Math.abs(n)<=.51))&&a.reduce((t,r)=>t+r.length,0)<=60000;
function traceInk(c,runs,w,h){
 c.beginPath();
 for(const r of runs){
  c.moveTo(r[0]*w,r[1]*h);
  // Three points or fewer are a straight mark; longer runs are rounded off so a finger line looks smooth.
  if(r.length<=6)for(let i=2;i<r.length;i+=2)c.lineTo(r[i]*w,r[i+1]*h);
  else{for(let i=2;i<r.length-2;i+=2)c.quadraticCurveTo(r[i]*w,r[i+1]*h,(r[i]+r[i+2])/2*w,(r[i+1]+r[i+3])/2*h);c.lineTo(r.at(-2)*w,r.at(-1)*h);}
 }
}
export function valid(s){
 return s&&(s.kind==='icon'?iconPath(s.d):s.kind==='ink'?inkRuns(s.ink)&&s.w>0&&s.h>0:Object.hasOwn(kinds,s.kind))&&['solid','outline','gradient'].includes(s.fill)&&[s.color,s.end,s.stroke].every(x=>typeof x==='string'&&hex.test(x))&&Number.isFinite(s.line)&&s.line>=1&&s.line<=30&&Number.isFinite(s.direction)&&s.direction>=0&&s.direction<=360&&typeof s.border==='boolean'&&[s.w,s.h].every(n=>n===undefined||(Number.isFinite(n)&&n>0&&n<=1e6));
}
// w and h are only there once a side has been dragged; otherwise a shape has its usual proportions.
export function size(s){const [w,h]=usual(s);return [s.w||w,s.h||h];}
function usual(s){return s.kind==='icon'?[256,256]:['arrow','double','oval','rectangle','round','speech','thought','banner','trapezoid','parallelogram','half'].includes(s.kind)?[288,176]:[240,240];}
function polygon(c,points){c.moveTo(...points[0]);for(const v of points.slice(1))c.lineTo(...v);c.closePath();}
const parsed=new Map();
function steps(d){
 let a=parsed.get(d);if(a)return a;a=[];
 for(const [,op,rest] of d.matchAll(/([MLHVCQZ])([^MLHVCQZ]*)/g)){const n=(rest.match(/-?\d*\.?\d+/g)||[]).map(Number),k={M:2,L:2,H:1,V:1,C:6,Q:4,Z:0}[op];
  if(!k)a.push(['Z']);else for(let i=0;i+k<=n.length;i+=k)a.push([op==='M'&&i?'L':op,...n.slice(i,i+k)]);}
 if(parsed.size>80)parsed.delete(parsed.keys().next().value);parsed.set(d,a);return a;
}
function traceIcon(c,d,kx,ky){
 let x=0,y=0;c.beginPath();
 for(const [op,...raw] of steps(d)){
  const n=op==='V'?[raw[0]*ky]:raw.map((v,i)=>v*(i%2?ky:kx));
  if(op==='Z'){c.closePath();continue;}
  if(op==='H')c.lineTo(x=n[0],y);else if(op==='V')c.lineTo(x,y=n[0]);
  else{[x,y]=n.slice(-2);if(op==='M')c.moveTo(x,y);else if(op==='L')c.lineTo(x,y);else if(op==='C')c.bezierCurveTo(...n);else c.quadraticCurveTo(...n);}
 }
}
export function traceShape(c,s){
 const [w,h]=size(s),x=w/2,y=h/2;
 if(s.kind==='ink')return traceInk(c,s.ink,w,h);
 if(s.kind==='icon')return traceIcon(c,s.d,w/256,h/256);
 c.beginPath();
 switch(s.kind){
  case 'circle':case 'oval':c.ellipse(0,0,x,y,0,0,2*Math.PI);break;
  case 'square':case 'rectangle':c.rect(-x,-y,w,h);break;
  case 'round':{const r=Math.min(24,x,y);c.moveTo(-x+r,-y);c.arcTo(x,-y,x,y,r);c.arcTo(x,y,-x,y,r);c.arcTo(-x,y,-x,-y,r);c.arcTo(-x,-y,x,-y,r);c.closePath();break;}
  case 'arrow': polygon(c,[[-x,-y*.34],[x*.13,-y*.34],[x*.13,-y],[x,0],[x*.13,y],[x*.13,y*.34],[-x,y*.34]]);break;
  case 'double':polygon(c,[[-x,0],[-x*.44,-y],[-x*.44,-y*.34],[x*.44,-y*.34],[x*.44,-y],[x,0],[x*.44,y],[x*.44,y*.34],[-x*.44,y*.34],[-x*.44,y]]);break;
  case 'triangle':polygon(c,[[0,-y],[x,y],[-x,y]]);break;
  case 'diamond':polygon(c,[[0,-y],[x,0],[0,y],[-x,0]]);break;
  case 'heart':c.moveTo(0,y);c.bezierCurveTo(-2*x,-y*.35,-x*.64,-y*1.6,0,-y*.5);c.bezierCurveTo(x*.64,-y*1.6,2*x,-y*.35,0,y);c.closePath();break;
  case 'pentagon':case 'octagon':case 'burst':{
   const n={pentagon:5,octagon:8,burst:24}[s.kind];
   polygon(c,Array.from({length:n},(_,i)=>{const a=i*2*Math.PI/n-Math.PI/2,k=s.kind==='burst'&&i%2?.77:1;return [Math.cos(a)*x*k,Math.sin(a)*y*k];}));break;
  }
  case 'shield':c.moveTo(-x,-y);c.lineTo(x,-y);c.lineTo(x,y*.05);c.quadraticCurveTo(x,y*.62,0,y);c.quadraticCurveTo(-x,y*.62,-x,y*.05);c.closePath();break;
  case 'speech':{const r=Math.min(22,x*.48,y*.8);c.moveTo(-x+r,-y);c.arcTo(x,-y,x,y,r);c.arcTo(x,y*.62,-x,y*.62,r);c.lineTo(-x*.12,y*.62);c.lineTo(-x*.62,y);c.lineTo(-x*.52,y*.62);c.arcTo(-x,y*.62,-x,-y,r);c.arcTo(-x,-y,x,-y,r);c.closePath();break;}
  case 'thought':c.ellipse(0,-y*.22,x,y*.78,0,0,2*Math.PI);for(const [u,v,k] of [[-x*.48,y*.67,.16],[-x*.65,y*.88,.09]]){const r=Math.min(y,x)*k;c.moveTo(u+r,v);c.arc(u,v,r,0,2*Math.PI);}break;
  case 'chevron':polygon(c,[[-x,-y],[-x*.17,-y],[x,0],[-x*.17,y],[-x,y],[x*.18,0]]);break;
  case 'check':polygon(c,[[-x,-y*.02],[-x*.66,-y*.35],[-x*.23,y*.20],[x*.68,-y*.8],[x,-y*.48],[-x*.22,y*.8]]);break;
  case 'cross':polygon(c,[[-x*.31,-y],[x*.31,-y],[x*.31,-y*.31],[x,-y*.31],[x,y*.31],[x*.31,y*.31],[x*.31,y],[-x*.31,y],[-x*.31,y*.31],[-x,y*.31],[-x,-y*.31],[-x*.31,-y*.31]]);break;
  case 'bolt':polygon(c,[[x*.36,-y],[-x*.80,y*.10],[-x*.06,y*.10],[-x*.39,y],[x*.81,-y*.13],[x*.12,-y*.13]]);break;
  case 'half':c.ellipse(0,y,x,y*2,0,Math.PI,2*Math.PI);c.closePath();break;
  case 'banner':polygon(c,[[-x,-y*.7],[x,-y*.7],[x*.72,0],[x,y*.7],[-x,y*.7],[-x*.72,0]]);break;
  case 'trapezoid':polygon(c,[[-x*.57,-y],[x*.57,-y],[x,y],[-x,y]]);break;
  case 'parallelogram':polygon(c,[[-x*.52,-y],[x,-y],[x*.52,y],[-x,y]]);break;
  case 'pointer':c.moveTo(0,y);c.bezierCurveTo(-x*.40,y*.46,-x,-y*.01,-x,-y*.25);c.bezierCurveTo(-x,-y*1.25,x,-y*1.25,x,-y*.25);c.bezierCurveTo(x,-y*.01,x*.40,y*.46,0,y);c.closePath();c.moveTo(x*.30,-y*.29);c.ellipse(0,-y*.29,x*.30,y*.30,0,0,-2*Math.PI,true);break;
  case 'bookmark':polygon(c,[[-x*.6,-y],[x*.6,-y],[x*.6,y],[0,y*.55],[-x*.6,y]]);break;
  case 'star':case 'hexagon':{
   const n=s.kind==='star'?10:6;
   polygon(c,Array.from({length:n},(_,i)=>{const a=i*2*Math.PI/n-Math.PI/2,k=n===10&&i%2?.43:1;return [Math.cos(a)*x*k,Math.sin(a)*y*k];}));break;
  }
 }
}
export function paintShape(c,s,shadowDone=()=>{}){
 const [w,h]=size(s),x=w/2,y=h/2;
 traceShape(c,s);
 if(s.fill!=='outline'){
  if(s.fill==='gradient'){
   const a=s.direction*Math.PI/180,dx=Math.cos(a),dy=Math.sin(a),d=Math.abs(dx)*x+Math.abs(dy)*y;
   const g=c.createLinearGradient(-dx*d,-dy*d,dx*d,dy*d);g.addColorStop(0,s.color);g.addColorStop(1,s.end);c.fillStyle=g;
  }else c.fillStyle=s.color;
  c.fill();shadowDone();
 }
 if(s.border||s.fill==='outline'){c.strokeStyle=s.stroke;c.lineWidth=s.line;c.lineJoin='round';if(s.kind==='ink')c.lineCap='round';c.stroke();}
}
