// Reads the moment a photo was taken from its own camera record (EXIF). Gives null rather than guess:
// a file's saved date is often just the day it was copied.
export function takenAt(bytes){
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  for(let i=0;i<bytes.length-20;i++){
    if(bytes[i]!==0x45||bytes[i+1]!==0x78||bytes[i+2]!==0x69||bytes[i+3]!==0x66||bytes[i+4]||bytes[i+5])continue;
    const t=i+6,le=bytes[t]===0x49&&bytes[t+1]===0x49;if(!le&&!(bytes[t]===0x4d&&bytes[t+1]===0x4d))continue;
    try{
      if(v.getUint16(t+2,le)!==42)continue;
      const read=(at,tag)=>{const n=v.getUint16(t+at,le);for(let k=0;k<n&&k<200;k++){const e=t+at+2+k*12;if(v.getUint16(e,le)===tag)return e;}return 0;};
      const sub=read(v.getUint32(t+4,le),0x8769);if(!sub)continue;const at=v.getUint32(sub+8,le);
      for(const tag of [0x9003,0x9004]){
        const e=read(at,tag);if(!e)continue;const p=t+v.getUint32(e+8,le),m=/^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d)/.exec(String.fromCharCode(...bytes.subarray(p,p+19)));
        if(m){const [y,mo,d,h,mi]=m.slice(1).map(Number);if(y>1970&&mo>=1&&mo<=12&&d>=1&&d<=31&&h<24&&mi<60)return new Date(y,mo-1,d,h,mi);}
      }
    }catch{}
  }
  return null;
}
export const photoDate=async file=>{try{return takenAt(new Uint8Array(await file.slice(0,1500000).arrayBuffer()));}catch{return null;}};
