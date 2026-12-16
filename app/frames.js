export const frameStyles={none:'No frame',line:'Keyline',mat:'Gallery mat',double:'Double rule',film:'Film strip',instant:'Instant print',corners:'Corner marks',stamp:'Postage stamp'};
export const frameDefault={style:'none',color:'#f5e9d0',width:5};
export const validFrame=f=>f&&Object.hasOwn(frameStyles,f.style)&&typeof f.color==='string'&&/^#[0-9a-f]{6}$/i.test(f.color)&&Number.isInteger(f.width)&&f.width>=1&&f.width<=18;
export function paintFrame(g,w,h,f){
 if(!validFrame(f)||f.style==='none')return;
 const t=Math.min(w,h)*f.width/100;g.save();g.fillStyle=g.strokeStyle=f.color;
 const rect=(x,y,b,c)=>g.fillRect(x,y,b,c);
 function band(n,bottom=n){rect(0,0,w,n);rect(0,h-bottom,w,bottom);rect(0,n,n,h-n-bottom);rect(w-n,n,n,h-n-bottom);}
 if(f.style==='line')band(t*.45);
 if(f.style==='mat')band(t);
 if(f.style==='double'){
   band(t*.22);g.lineWidth=t*.14;g.strokeRect(t*.65,t*.65,w-t*1.3,h-t*1.3);
 }
 if(f.style==='instant')band(t,Math.min(h*.43,t*3.2));
 if(f.style==='corners'){
   const n=t*.48,j=Math.min(w,h)*.135;
   for(const x of [n,w-n])for(const y of [n,h-n]){
     const dx=x===n?1:-1,dy=y===n?1:-1;g.beginPath();g.moveTo(x+dx*j,y);g.lineTo(x,y);g.lineTo(x,y+dy*j);g.lineWidth=Math.max(1,t*.17);g.stroke();
   }
 }
 if(f.style==='stamp'||f.style==='film'){
   const film=f.style==='film',n=film?t:t*.61;g.beginPath();g.rect(0,0,w,n);g.rect(0,h-n,w,n);
   if(!film){g.rect(0,n,n,h-2*n);g.rect(w-n,n,n,h-2*n);}
   const rows=Math.max(2,Math.round(w/(t*1.35)));
   const cols=Math.max(2,Math.round(h/(t*1.35)));
   for(let i=0;i<rows;i++)for(const y of [n/2,h-n/2]){
     const x=(i+.5)*w/rows;
     if(film)g.rect(x-t*.29,y-t*.15,t*.58,t*.30);
     else{g.moveTo(x+t*.17,y);g.arc(x,y,t*.17,0,2*Math.PI);}
   }
   if(!film)for(let i=1;i<cols-1;i++)for(const x of [n/2,w-n/2]){
     const y=(i+.5)*h/cols;g.moveTo(x+t*.17,y);g.arc(x,y,t*.17,0,2*Math.PI);
   }
   g.fill('evenodd');
 }
 g.restore();
}
