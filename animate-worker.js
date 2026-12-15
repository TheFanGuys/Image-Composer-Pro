import {GIFEncoder,quantize,applyPalette} from './vendor/gifenc.js';
let gif;
self.onmessage=({data:m})=>{
  try{
    if(m.type==='start')gif=GIFEncoder();
    else if(m.type==='frame'){
      const rgba=new Uint8ClampedArray(m.pixels);
      const palette=quantize(rgba,256,{format:'rgb565'});
      gif.writeFrame(applyPalette(rgba,palette,'rgb565'),m.width,m.height,{palette,delay:m.delay,repeat:m.repeat});
    }else if(m.type==='finish'){
      gif.finish();const bytes=gif.bytes();postMessage({bytes:bytes.buffer},[bytes.buffer]);gif=null;return;
    }
    postMessage({ok:true});
  }catch(e){postMessage({error:e.message});}
};
