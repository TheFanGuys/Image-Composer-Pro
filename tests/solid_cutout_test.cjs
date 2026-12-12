const assert=require('node:assert/strict'), fs=require('node:fs'),vm=require('node:vm');
const w=100,h=80,n=w*h, rgba=new Uint8ClampedArray(n*4),inside=new Uint8Array(n);
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const i=y*w+x,body=x>=20&&x<80&&y>=20&&y<61;
 const highlight=x>=29&&x<40&&y>=27&&y<42;
 const gap=x>=45&&x<55&&y>=52;
 const transparent=x>=62&&x<68&&y>=30&&y<35;
 rgba.set(body&&!highlight&&!gap?[25,31,38,transparent?0:255]:[185,195,211,255],4*i);
 inside[i]=x>=11&&x<89&&y>=11&&y<69?1:0;
}
function run(whole){
 let alpha;const ctx={self:{postMessage(r){assert(!r.error,r.error);alpha=new Uint8ClampedArray(r.alpha);}}};
 vm.createContext(ctx);vm.runInContext(fs.readFileSync('cutout-worker.js','utf8'),ctx);
 ctx.self.onmessage({data:{rgba:rgba.buffer,inside:inside.buffer,w,h,whole}});return alpha;
}
const ordinary=run(false),solid=run(true);
assert.equal(ordinary[34*w+33],0);
assert.equal(solid[34*w+33],255);
assert.equal(solid[52*w+34],255);
assert.equal(solid[57*w+49],0);
assert.equal(solid[32*w+65],0);
assert.equal(solid[9*w+5],0);
console.log('PASS: whole mode keeps bright details, preserves open gaps and source transparency');
