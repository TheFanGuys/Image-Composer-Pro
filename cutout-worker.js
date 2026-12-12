// Seeded graph cut: a free local preview, not an OpenCV GrabCut build.
// Color models are fitted to outside-lasso and interior seeds, then cut with 4-neighbor edge costs.
self.onmessage=({data:{rgba,inside,w,h,whole=false}})=>{
 try{
  const n=w*h,S=n,T=n+1, src=new Uint8ClampedArray(rgba), region=new Uint8Array(inside);
  const d=new Uint16Array(n);d.fill(60000);
  for(let i=0;i<n;i++)if(!region[i])d[i]=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(x)d[i]=Math.min(d[i],d[i-1]+1);if(y)d[i]=Math.min(d[i],d[i-w]+1);}
  for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){const i=y*w+x;if(x<w-1)d[i]=Math.min(d[i],d[i+1]+1);if(y<h-1)d[i]=Math.min(d[i],d[i+w]+1);}
  const depth=d.reduce((a,b)=>Math.max(a,b),0);
  if(depth<3||depth>n/2||!d.some(x=>x===0))throw Error('Draw a wider loop with some background outside it.');
  const feature=i=>((src[4*i]>>4)<<8)|((src[4*i+1]>>4)<<4)|(src[4*i+2]>>4);
  const fg=new Float64Array(4096),bg=new Float64Array(4096);let nf=0,nb=0;
  const seed=Math.max(2,Math.round(depth*.55));
  for(let i=0;i<n;i++){
   if(d[i]>=seed&&src[4*i+3]>10){fg[feature(i)]++;nf++;}
   if(!d[i]){bg[feature(i)]++;nb++;}
  }
  if(!nf||!nb)throw Error('The loop needs both visible subject and background.');
  const smooth=(hist,k)=>{
   const a=k>>8,b=(k>>4)&15,c=k&15;let v=hist[k]+.04;
   for(let z=-1;z<=1;z++)for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){
    if((x||y||z)&&a+x>=0&&a+x<16&&b+y>=0&&b+y<16&&c+z>=0&&c+z<16)v+=hist[((a+x)<<8)|((b+y)<<4)|(c+z)]*.16;
   }
   return v;
  };
  const score=new Float32Array(4096);
  for(let k=0;k<4096;k++)score[k]=Math.log((smooth(fg,k)/nf)/(smooth(bg,k)/nb));
  const g=Array.from({length:n+2},()=>[]);
  function edge(a,b,c,reverse=0){g[a].push({to:b,rev:g[b].length,c});g[b].push({to:a,rev:g[a].length-1,c:reverse});}
  function cost(a,b){const i=a*4,j=b*4,q=(src[i]-src[j])**2+(src[i+1]-src[j+1])**2+(src[i+2]-src[j+2])**2;return .2+4*Math.exp(-q/1700);}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=y*w+x;
   if(!d[i]||src[4*i+3]<8) edge(i,T,1000);
   else{
    const core=Math.min(1,d[i]/Math.max(3,depth*.35));
    const s=Math.min(7,Math.max(-7,score[feature(i)]))+.22+(whole?1.55*core:0);
    edge(S,i,Math.max(.02,s));edge(i,T,Math.max(.02,-s));
   }
   if(x+1<w){const a=cost(i,i+1);edge(i,i+1,a,a);}if(y+1<h){const a=cost(i,i+w);edge(i,i+w,a,a);}
  }
  const lev=new Int32Array(n+2),next=new Int32Array(n+2),q=new Int32Array(n+2);
  function bfs(){
   lev.fill(-1);q[0]=S;lev[S]=0;let k=1;
   for(let j=0;j<k;j++){const v=q[j];for(const e of g[v])if(e.c>1e-5&&lev[e.to]<0){lev[e.to]=lev[v]+1;q[k++]=e.to;}}
   return lev[T]>=0;
  }
  function send(v,f){if(v===T)return f;
   for(;next[v]<g[v].length;next[v]++){const e=g[v][next[v]];
    if(e.c>1e-5&&lev[e.to]===lev[v]+1){const z=send(e.to,Math.min(f,e.c));if(z>1e-5){e.c-=z;g[e.to][e.rev].c+=z;return z;}}
   }return 0;
  }
  while(bfs()){next.fill(0);while(send(S,1000)>1e-5){}}
  const alpha=new Uint8ClampedArray(n);let count=0;
  for(let i=0;i<n;i++)if(lev[i]>=0){alpha[i]=255;count++;}
  if(count<n*.002)throw Error('No clear subject found. Try a tighter loop or use the Keep brush.');
  if(whole){
   // Enclosed holes in a solid object often correspond to reflections or highlights.
   // Preserve actual transparent source pixels and gaps connected to the outside.
   const seen=new Uint8Array(n);
   const minArea=Math.max(6,Math.round(n*.0003));
   for(let i=0;i<n;i++){
    if(seen[i]||alpha[i])continue;
    let end=1,enclosed=true,transparent=false;q[0]=i;seen[i]=1;
    for(let j=0;j<end;j++){
     const a=q[j],x=a%w;
     if(!region[a]||x===0||x===w-1||a<w||a>=n-w)enclosed=false;
     if(src[a*4+3]<8)transparent=true;
     for(const b of [x?a-1:-1,x<w-1?a+1:-1,a-w,a+w]){
      if(b>=0&&b<n&&!seen[b]&&!alpha[b]){seen[b]=1;q[end++]=b;}
     }
    }
    if(enclosed&&!transparent&&end>=minArea)for(let j=0;j<end;j++)alpha[q[j]]=255;
   }
  }
  self.postMessage({alpha:alpha.buffer},[alpha.buffer]);
 }catch(e){self.postMessage({error:e.message});}
};
