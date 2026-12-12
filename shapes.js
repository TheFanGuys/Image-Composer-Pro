export const kinds={arrow:'Arrow',double:'Double arrow',star:'Star',circle:'Circle',oval:'Oval',square:'Square',rectangle:'Rectangle',round:'Rounded rectangle',triangle:'Triangle',diamond:'Diamond',heart:'Heart',hexagon:'Hexagon'};
const hex=/^#[0-9a-f]{6}$/i;
export function valid(s){
 return s&&Object.hasOwn(kinds,s.kind)&&['solid','outline','gradient'].includes(s.fill)&&[s.color,s.end,s.stroke].every(x=>typeof x==='string'&&hex.test(x))&&Number.isFinite(s.line)&&s.line>=1&&s.line<=30&&Number.isFinite(s.direction)&&s.direction>=0&&s.direction<=360&&typeof s.border==='boolean';
}
export function size(s){return ['arrow','double','oval','rectangle','round'].includes(s.kind)?[288,176]:[240,240];}
function polygon(c,points){c.moveTo(...points[0]);for(const v of points.slice(1))c.lineTo(...v);c.closePath();}
export function traceShape(c,s){
 const [w,h]=size(s),x=w/2,y=h/2;
 c.beginPath();
 switch(s.kind){
  case 'circle':case 'oval':c.ellipse(0,0,x,y,0,0,2*Math.PI);break;
  case 'square':case 'rectangle':c.rect(-x,-y,w,h);break;
  case 'round':c.moveTo(-x+24,-y);c.arcTo(x,-y,x,y,24);c.arcTo(x,y,-x,y,24);c.arcTo(-x,y,-x,-y,24);c.arcTo(-x,-y,x,-y,24);c.closePath();break;
  case 'arrow': polygon(c,[[-x,-y*.34],[x*.13,-y*.34],[x*.13,-y],[x,0],[x*.13,y],[x*.13,y*.34],[-x,y*.34]]);break;
  case 'double':polygon(c,[[-x,0],[-x*.44,-y],[-x*.44,-y*.34],[x*.44,-y*.34],[x*.44,-y],[x,0],[x*.44,y],[x*.44,y*.34],[-x*.44,y*.34],[-x*.44,y]]);break;
  case 'triangle':polygon(c,[[0,-y],[x,y],[-x,y]]);break;
  case 'diamond':polygon(c,[[0,-y],[x,0],[0,y],[-x,0]]);break;
  case 'heart':c.moveTo(0,y);c.bezierCurveTo(-2*x,-y*.35,-x*.64,-y*1.6,0,-y*.5);c.bezierCurveTo(x*.64,-y*1.6,2*x,-y*.35,0,y);c.closePath();break;
  case 'star':case 'hexagon':{
   const n=s.kind==='star'?10:6;
   polygon(c,Array.from({length:n},(_,i)=>{const a=i*2*Math.PI/n-Math.PI/2,k=n===10&&i%2?.43:1;return [Math.cos(a)*x*k,Math.sin(a)*y*k];}));break;
  }
 }
}
export function paintShape(c,s){
 const [w,h]=size(s),x=w/2,y=h/2;
 traceShape(c,s);
 if(s.fill!=='outline'){
  if(s.fill==='gradient'){
   const a=s.direction*Math.PI/180,dx=Math.cos(a),dy=Math.sin(a),d=Math.abs(dx)*x+Math.abs(dy)*y;
   const g=c.createLinearGradient(-dx*d,-dy*d,dx*d,dy*d);g.addColorStop(0,s.color);g.addColorStop(1,s.end);c.fillStyle=g;
  }else c.fillStyle=s.color;
  c.fill();
 }
 if(s.border||s.fill==='outline'){c.strokeStyle=s.stroke;c.lineWidth=s.line;c.lineJoin='round';c.stroke();}
}
