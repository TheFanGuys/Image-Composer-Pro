// Smooth alpha only. Keep the original RGB pixels and the editable raw mask.
export function refineAlpha(mask,width,height,{smooth=2,feather=0,source=null}={}){
  const count=width*height;
  if(count!==mask.length||!count)throw Error('Invalid cutout mask.');
  if(smooth<=0&&feather<=0)return new Uint8ClampedArray(mask);
  const sigma=Math.max(.55,smooth*.7,feather*.65),radius=Math.ceil(sigma*2.5);
  const weights=Float32Array.from({length:radius+1},(_,i)=>Math.exp(-.5*(i/sigma)**2));
  const total=weights[0]+2*weights.slice(1).reduce((a,b)=>a+b,0);
  const temp=new Float32Array(count),blur=new Float32Array(count);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    let v=0;for(let k=-radius;k<=radius;k++)v+=mask[y*width+Math.max(0,Math.min(width-1,x+k))]*weights[Math.abs(k)];
    temp[y*width+x]=v/total;
  }
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    let v=0;for(let k=-radius;k<=radius;k++)v+=temp[Math.max(0,Math.min(height-1,y+k))*width+x]*weights[Math.abs(k)];
    blur[y*width+x]=v/total;
  }
  const out=new Uint8ClampedArray(count),half=28+Math.max(0,feather)*8;
  const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
  const sample=(x,y)=>clamp(Math.round(y),0,height-1)*width+clamp(Math.round(x),0,width-1);
  const reach=Math.max(2.5,sigma*2.6);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=y*width+x;let a=blur[i];
    if(source&&smooth>0&&a>50&&a<205){
      // Follow nearby, distinct source-color edges only when they agree with the mask's sides.
      const dx=blur[sample(x+1,y)]-blur[sample(x-1,y)],dy=blur[sample(x,y+1)]-blur[sample(x,y-1)],len=Math.hypot(dx,dy);
      if(len>9){
        const f=sample(x+dx*reach/len,y+dy*reach/len),b=sample(x-dx*reach/len,y-dy*reach/len);
        if(blur[f]>205&&blur[b]<50&&source[f*4+3]>240&&source[b*4+3]>240){
          let dot=0,norm=0,energy=0;
          for(let k=0;k<3;k++){const v=source[4*f+k]-source[4*b+k],u=source[4*i+k]-source[4*b+k];dot+=v*u;norm+=v*v;energy+=u*u;}
          if(norm>2600){
            const projection=clamp(dot/norm,0,1);
            if(energy-2*projection*dot+projection**2*norm<1200)a=.66*a+.34*(255*projection);
          }
        }
      }
    }
    const u=clamp((a-(127.5-half))/(2*half),0,1);
    out[i]=255*u*u*(3-2*u);
  }
  return out;
}
