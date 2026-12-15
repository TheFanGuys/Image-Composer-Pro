const UI=`
<header class="animHead"><div><small>COMPOSER PRO / MOTION</small><h2 id="animTitle">Animate</h2></div><button data-k="close" aria-label="Close Animate">Done</button></header>
<div class="animContent">
<figure class="animPreview"><div class="animScreen"><canvas aria-label="Animation preview"></canvas></div>
<div class="animToolbar"><button type="button" data-k="play">Play</button><input data-k="scrub" type="range" min="0" max="3" value="0" step=".01" aria-label="Preview position"><output class="animStamp" data-k="stamp"></output></div></figure>
<div class="animTools">
<section class="animGroup"><h3>Source</h3><div class="animToolbar"><button data-k="video">Add video</button><button data-k="remove" hidden>Remove video</button><input data-k="file" type="file" accept="video/*,.mp4,.mov,.m4v,.webm" hidden></div><p class="animSub" data-k="source">Using the layers on your canvas.</p></section>
<section class="animGroup"><h3 data-k="lengthTitle">Timing</h3><div class="animFields">
<label data-k="durationLabel">Duration<select data-k="duration"><option value="2">2 seconds</option><option value="3" selected>3 seconds</option><option value="4">4 seconds</option><option value="6">6 seconds</option><option value="8">8 seconds</option></select></label>
<label data-k="startLabel" hidden>In (seconds)<input type="number" data-k="start" min="0" value="0" step=".1" inputmode="decimal"></label>
<label data-k="endLabel" hidden>Out (seconds)<input type="number" data-k="end" min=".1" value="3" step=".1" inputmode="decimal"></label>
<label>Loop<select data-k="loop"><option value="repeat">Repeat</option><option value="bounce">Back and forth</option><option value="once">Play once</option></select></label></div></section>
<section class="animGroup"><h3>Layer motion</h3><div data-k="layers" class="animLayers"></div><div class="animToolbar"><button data-k="addText">Add text</button><button data-k="stickers">Add stickers</button></div><p class="animSub">Add and position layers on the canvas. Reopen Animate to preview them.</p></section>
<section class="animGroup"><h3>Export</h3><div class="animFields"><label>Size<select data-k="size"><option value="360">360 px · compact</option><option value="540" selected>540 px · standard</option><option value="720">720 px · large</option></select></label><label>Frame rate<select data-k="fps"><option value="8">8 fps</option><option value="12" selected>12 fps</option><option value="18">18 fps</option></select></label></div>
<div class="animActions"><button data-k="gif" data-primary>Make GIF</button><button data-k="mp4">Make MP4</button><button data-k="cancel" hidden>Cancel export</button></div>
<p class="animSub">GIF is silent. MP4 plays once and can keep your clip’s sound. For the first release, clips are trimmed to 8 seconds or less.</p></section></div></div>
<div class="animFoot"><progress data-k="progress" max="1" value="0" hidden></progress><p role="status" data-k="status"></p><div class="animActions" data-k="result" hidden><button data-k="save" data-primary>Save file</button><button data-k="share" hidden>Share…</button></div></div>`;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const ease=n=>{n=clamp(n,0,1);return n*n*(3-2*n)};
const even=n=>Math.max(2,Math.round(n/2)*2);
const abort=()=>new DOMException('Export canceled','AbortError');
function eventWait(target,name,signal,ms=8000){
  return new Promise((res,rej)=>{
    const timer=setTimeout(()=>done(new Error('The video did not respond. Try a shorter MP4 or MOV clip.')),ms);
    function done(e){clearTimeout(timer);target.removeEventListener(name,on);target.removeEventListener('error',err);signal?.removeEventListener('abort',stop);e?rej(e):res();}
    const on=()=>done(),err=()=>done(new Error('This video format could not be decoded on this device.')),stop=()=>done(abort());
    target.addEventListener(name,on,{once:true});target.addEventListener('error',err,{once:true});signal?.addEventListener('abort',stop,{once:true});if(signal?.aborted)stop();
  });
}
async function seek(video,time,signal){
  const t=clamp(time,0,Math.max(0,video.duration-.005));
  if(Math.abs(video.currentTime-t)<.004&&video.readyState>=2&&!video.seeking)return;
  const p=eventWait(video,'seeked',signal);video.currentTime=t;await p;
}
const opts=[['still','Still'],['zoom','Slow zoom'],['pan','Pan'],['pop','Pop in'],['slide','Slide up'],['fade','Fade in']];
function timed(l,e,t,d){
  if(!e||e==='still')return l;
  const v={...l},end=ease(t/d),entry=ease(t/Math.min(.66,d*.44));
  if(e==='zoom')v.scale*=1+.17*end;
  if(e==='pan')v.x+=.08*(end-.5);
  if(e==='pop'){v.scale*=.72+.28*entry+.12*Math.sin(Math.PI*entry);v.opacity*=entry;}
  if(e==='slide'){v.y+=.15*(1-entry);v.opacity*=entry;}
  if(e==='fade')v.opacity*=entry;
  if(e==='type'&&l.text){const chars=Array.from(l.text.value);v.text={...l.text,value:chars.slice(0,Math.ceil(chars.length*clamp(t/Math.min(1.6,d*.67),0,1))).join('')};}
  return v;
}
export function createAnimate({getScene,render,download,title,addText,openStickers}){
  const dialog=document.createElement('dialog');dialog.className='animateDialog';dialog.setAttribute('aria-labelledby','animTitle');dialog.innerHTML=UI;document.body.append(dialog);
  const el=k=>dialog.querySelector('[data-k="'+k+'"]'), view=dialog.querySelector('canvas'), ctx=view.getContext('2d');
  const states=new Map();
  let key,state,raf=0,playing=false,clock=0,t=0,job=null,output=null,loading=null,previousFocus=null;
  function note(msg='',err=false){el('status').textContent=msg;el('status').dataset.error=err;}
  function box(){const doc=getScene(),v=state.video;return !doc.layers.length&&v?{...doc,width:v.videoWidth,height:v.videoHeight}:doc;}
  const seconds=()=>state.video?state.end-state.start:state.seconds;
  function timeFor(u){const d=seconds();return state.loop==='bounce'?(u>d?2*d-u:u):u;}
  const duration=()=>seconds()*(state.loop==='bounce'?2:1);
  function dimensions(max){const {width,height}=box();return [even(width*max/Math.max(width,height)),even(height*max/Math.max(width,height))];}
  function paint(cv,g,u,video=state.video){
    const base=box(),at=clamp(timeFor(u),0,seconds());
    const layers=base.layers.map(l=>timed(l,state.fx.get(l.id),at,seconds()));
    render(cv,g,{...base,layers},(g,c)=>{
      g.fillStyle='#101116';g.fillRect(0,0,c.width,c.height);
      if(video?.readyState>=2){
        const f=Math.min(c.width/video.videoWidth,c.height/video.videoHeight),w=video.videoWidth*f,h=video.videoHeight*f;
        g.drawImage(video,(c.width-w)/2,(c.height-h)/2,w,h);
      }
    });
  }
  function stamp(){el('scrub').value=t;el('stamp').value=t.toFixed(1)+' / '+duration().toFixed(1)+'s';}
  function frame(){if(!dialog.open||!state)return;paint(view,ctx,t);stamp();}
  function refresh(){
    const has=!!state.video, d=duration();let [w,h]=dimensions(640);
    if(view.width!==w||view.height!==h){view.width=w;view.height=h;}
    el('durationLabel').hidden=has;el('startLabel').hidden=!has;el('endLabel').hidden=!has;el('remove').hidden=!has;
    el('source').textContent=has?state.name+' · Canvas layers appear on top. The clip is not saved with the still project.':'Using the layers on your canvas.';
    el('lengthTitle').textContent=has?'Trim clip':'Timing';el('duration').value=state.seconds;el('loop').value=state.loop;
    if(has){el('start').max=state.video.duration;el('end').max=state.video.duration;el('start').value=state.start.toFixed(2);el('end').value=state.end.toFixed(2);}
    el('scrub').max=d;t=clamp(t,0,d);frame();actions();
  }
  function actions(){
    const ok=!!(state.video||getScene().layers.some(l=>!l.hidden));
    el('play').disabled=!ok||!!job;el('gif').disabled=!ok||!!job;
    el('mp4').disabled=!ok||!!job||!mp4Type();el('mp4').title=mp4Type()?'Make an MP4':'This browser does not support MP4 recording.';
    el('cancel').hidden=!job;
    for(const k of ['loop','video','remove','start','end','duration','size','fps','scrub','addText','stickers'])el(k).disabled=!!job;
    for(const x of el('layers').querySelectorAll('select'))x.disabled=!!job;
  }
  function rows(){
    const parent=el('layers');parent.replaceChildren();
    const source=getScene().layers.filter(l=>!l.hidden).slice().reverse();
    if(!source.length){const p=document.createElement('p');p.className='animSub';p.textContent='No visible layers yet. Add a photo, text, or sticker to the canvas.';parent.append(p);}
    for(const l of source){
      const label=document.createElement('label');label.className='animLayer';
      const name=document.createElement('span');name.textContent=l.name||'Layer';name.title=name.textContent;
      const select=document.createElement('select');select.setAttribute('aria-label','Motion for '+name.textContent);
      for(const [value,text] of [...opts,...(l.text?[['type','Type on']]:[])])select.add(new Option(text,value));
      select.value=state.fx.get(l.id)||'still';select.onchange=()=>{stop();state.fx.set(l.id,select.value);clearResult();frame();};
      label.append(name,select);parent.append(label);
    }
  }
  function clearResult(){output=null;el('result').hidden=true;note();}
  function stop(){playing=false;cancelAnimationFrame(raf);state?.video?.pause();el('play').textContent='Play';}
  function scrub(){
    if(state.video){
      const v=state.video,target=state.start+timeFor(t);
      if(Math.abs(v.currentTime-target)>.035)v.currentTime=clamp(target,0,v.duration-.005);
    }
    frame();
  }
  function play(){
    if(playing){stop();return;}
    if(t>=duration()-.02)t=0;playing=true;el('play').textContent='Pause';clock=performance.now()-t*1000;
    if(state.video&&state.loop!=='bounce'){state.video.currentTime=state.start+t;state.video.play().catch(()=>{});}
    const advance=now=>{
      if(!playing)return;
      t=(now-clock)/1000;
      if(t>=duration()){
        if(state.loop==='once'){t=duration();scrub();stop();return;}
        t=0;clock=now;if(state.video&&state.loop!=='bounce'){state.video.currentTime=state.start;state.video.play().catch(()=>{});}
      }
      if(state.video&&state.loop==='bounce'){state.video.pause();if(!state.video.seeking)scrub();else frame();}
      else frame();
      raf=requestAnimationFrame(advance);
    };raf=requestAnimationFrame(advance);
  }
  function disposeVideo(s){
    if(!s?.video)return;
    s.video.pause();s.video.removeAttribute('src');s.video.load();URL.revokeObjectURL(s.url);s.video=null;s.url=null;
  }
  async function importVideo(file){
    if(!file)return;
    stop();clearResult();
    if(file.size>150*1024*1024){note('Choose a clip under 150 MB. Trim a larger video in Photos first.',true);return;}
    loading?.abort();const ctl=new AbortController();loading=ctl;
    const v=document.createElement('video');v.playsInline=true;v.muted=true;v.preload='auto';const url=URL.createObjectURL(file);
    try{
      note('Opening clip…');const p=eventWait(v,'loadeddata',ctl.signal,12000);v.src=url;await p;
      if(!(v.videoWidth&&v.videoHeight&&Number.isFinite(v.duration)&&v.duration>.1))throw Error('Choose a playable clip longer than a tenth of a second.');
      disposeVideo(state);Object.assign(state,{video:v,url,name:file.name,start:0,end:Math.min(3,v.duration)});t=0;
      v.addEventListener('seeked',()=>{if(dialog.open&&!job&&state.video===v)frame();});refresh();note('Clip ready. Set the in and out points.');
    }catch(e){v.removeAttribute('src');v.load();URL.revokeObjectURL(url);if(e.name!=='AbortError')note(e.message,true);}
    finally{if(loading===ctl)loading=null;}
  }
  function trim(key){
    stop();clearResult();
    const v=state.video;if(!v)return;
    if(key==='start'){
      state.start=clamp(Number(el('start').value)||0,0,v.duration-.1);state.end=clamp(state.end,state.start+.1,Math.min(v.duration,state.start+8));
    }else state.end=clamp(Number(el('end').value)||state.start+.1,state.start+.1,Math.min(v.duration,state.start+8));
    t=key==='end'?seconds():0;refresh();scrub();
  }
  function rpc(worker,signal){
    return (m,transfer=[])=>new Promise((res,rej)=>{
      if(signal.aborted){rej(abort());return;}
      const timeout=setTimeout(()=>done(new Error('GIF encoding stopped responding. Try a smaller size.')),20000);
      function done(e,data){clearTimeout(timeout);worker.onmessage=null;worker.onerror=null;signal.removeEventListener('abort',onAbort);e?rej(e):res(data);}
      const onAbort=()=>done(abort());signal.addEventListener('abort',onAbort,{once:true});
      worker.onmessage=e=>done(e.data.error?Error(e.data.error):null,e.data);
      worker.onerror=()=>done(Error('The GIF encoder could not start.'));
      try{worker.postMessage(m,transfer);}catch(e){done(e);}
    });
  }
  async function gif(cv,g,fps,signal){
    const worker=new Worker(new URL('./animate-worker.js',import.meta.url),{type:'module'}),call=rpc(worker,signal);
    try{
      await call({type:'start'});
      const count=Math.max(2,Math.round(duration()*fps)),v=state.video;
      for(let i=0;i<count;i++){
        if(signal.aborted)throw abort();
        const u=Math.min(duration()-.005,i/fps);
        if(v)await seek(v,state.start+timeFor(u),signal);
        paint(cv,g,u);
        const pixels=g.getImageData(0,0,cv.width,cv.height).data.buffer,delay=(Math.round((i+1)*100/fps)-Math.round(i*100/fps))*10;
        await call({type:'frame',pixels,width:cv.width,height:cv.height,delay,repeat:state.loop==='once'?-1:0},[pixels]);el('progress').value=(i+1)/count;
      }
      const r=await call({type:'finish'});return new Blob([r.bytes],{type:'image/gif'});
    }finally{worker.terminate();}
  }
  function mp4Type(){
    if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream)return '';
    for(const x of ['video/mp4;codecs=avc1.42001f,mp4a.40.2','video/mp4'])if(MediaRecorder.isTypeSupported(x))return x;
    return '';
  }
  async function movie(cv,g,fps,signal){
    const mime=mp4Type();if(!mime)throw Error('MP4 recording is unavailable on this browser. GIF export still works.');
    // Use a separate video element so the preview stays muted and is reusable for later exports.
    const v=state.video?document.createElement('video'):null;
    const Audio=window.AudioContext||window.webkitAudioContext;
    let ac,source,dest,stream,rec,tick=0,timer=0;let onAbort;
    try{
      // Resume Web Audio before the first awaited media operation (iPhone user gesture).
      if(v){if(!Audio)throw Error('This browser cannot preserve video audio. Try GIF or open in Safari.');ac=new Audio();const resuming=ac.resume();resuming.catch(()=>{});v.playsInline=true;v.preload='auto';v.volume=1;source=ac.createMediaElementSource(v);dest=ac.createMediaStreamDestination();source.connect(dest);const p=eventWait(v,'loadeddata',signal);v.src=state.url;await Promise.all([p,resuming]);await seek(v,state.start,signal);}
      if(signal.aborted)throw abort();
      paint(cv,g,0,v);stream=cv.captureStream(fps);if(dest)for(const track of dest.stream.getAudioTracks())stream.addTrack(track);
      // A standard MP4 is one playback. Bounce remains available in GIF.
      const d=seconds();rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:2200000,audioBitsPerSecond:128000});
      const chunks=[];
      const stopped=new Promise((resolve,reject)=>{
        rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
        rec.onstop=()=>resolve(new Blob(chunks,{type:'video/mp4'}));
        rec.onerror=e=>reject(e.error||Error('MP4 recording failed.'));
      });stopped.catch(()=>{});
      if(signal.aborted)throw abort();
      rec.start();
      if(v)await v.play();
      const started=performance.now();
      await new Promise((resolve,reject)=>{
        onAbort=()=>reject(abort());signal.addEventListener('abort',onAbort,{once:true});
        const animate=now=>{
          const at=v?Math.max(0,v.currentTime-state.start):(now-started)/1000;
          paint(cv,g,Math.min(d,at),v);el('progress').value=Math.min(1,at/d);
          if(at>=d||v?.ended)resolve();else tick=requestAnimationFrame(animate);
        };
        tick=requestAnimationFrame(animate);timer=setTimeout(()=>reject(Error('Video recording timed out. Keep Composer visible during export.')),Math.ceil(d*1000)+5000);
      });
      if(v)v.pause();rec.stop();
      const b=await stopped;
      const sig=await b.slice(4,8).text();
      if(b.size<200||sig!=='ftyp')throw Error('This browser did not produce an MP4. Try GIF instead.');
      return b;
    } finally{
      signal.removeEventListener('abort',onAbort);clearTimeout(timer);cancelAnimationFrame(tick);
      if(rec?.state!=='inactive'&&rec)try{rec.stop();}catch{}
      stream?.getTracks().forEach(tr=>tr.stop());dest?.stream.getTracks().forEach(tr=>tr.stop());
      if(v){v.pause();v.removeAttribute('src');v.load();}if(ac)ac.close().catch(()=>{});
    }
  }
  async function produce(format){
    if(job||loading)return;
    stop();clearResult();const ctl=new AbortController();job=ctl;actions();el('progress').hidden=false;el('progress').value=0;note('Making '+format.toUpperCase()+'… Keep this screen open.');
    const cv=document.createElement('canvas'),[w,h]=dimensions(Number(el('size').value)),fps=Number(el('fps').value);
    cv.width=w;cv.height=h;const g=cv.getContext('2d',{alpha:false,willReadFrequently:format==='gif'});
    try{
      const blob=await (format==='gif'?gif(cv,g,fps,ctl.signal):movie(cv,g,fps,ctl.signal));
      if(ctl.signal.aborted)throw abort();
      const name=(title().replace(/[^\p{L}\p{N} _-]/gu,'').trim().slice(0,60)||'Composer')+'.'+format;
      output=new File([blob],name,{type:blob.type});el('result').hidden=false;
      try{el('share').hidden=!(navigator.share&&navigator.canShare?.({files:[output]}));}catch{el('share').hidden=true;}
      note(format.toUpperCase()+' ready · '+(blob.size/1048576).toFixed(2)+' MB');el('save').focus({preventScroll:true});
    }catch(e){note(e.name==='AbortError'?'Export canceled.':e.message,e.name!=='AbortError');}
    finally{cv.width=cv.height=2;job=null;el('progress').hidden=true;actions();if(dialog.open)scrub();}
  }
  el('play').onclick=play;el('scrub').oninput=()=>{stop();t=Number(el('scrub').value);scrub();};
  el('video').onclick=()=>el('file').click();el('file').onchange=()=>{const file=el('file').files[0];el('file').value='';importVideo(file);};
  el('remove').onclick=()=>{stop();loading?.abort();disposeVideo(state);t=0;clearResult();refresh();};
  el('start').onchange=()=>trim('start');el('end').onchange=()=>trim('end');
  el('loop').onchange=()=>{stop();state.loop=el('loop').value;t=0;clearResult();refresh();scrub();};
  el('duration').onchange=()=>{stop();state.seconds=Number(el('duration').value);t=0;clearResult();refresh();};
  for(const k of ['size','fps'])el(k).onchange=clearResult;
  el('gif').onclick=()=>produce('gif');el('mp4').onclick=()=>produce('mp4');el('cancel').onclick=()=>job?.abort();
  el('save').onclick=()=>{if(output)download(output,output.name);};
  el('share').onclick=async()=>{if(!output)return;try{await navigator.share({files:[output]});}catch(e){if(e.name!=='AbortError')note('Sharing failed. Use Save file instead.',true);}};
  function close(restore=true){if(job){note('Cancel export before closing.',true);return false;}stop();loading?.abort();dialog.close();if(restore)previousFocus?.focus();return true;}
  el('close').onclick=()=>close();el('addText').onclick=()=>{if(close(false))addText();};
  el('stickers').onclick=()=>{if(close(false))openStickers();};dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
  return {open(){
    const id=getScene().id;
    if(id!==key){disposeVideo(state);key=id;}
    if(!states.has(id)){if(states.size>=12)states.delete(states.keys().next().value);states.set(id,{fx:new Map(),seconds:3,loop:'repeat',video:null});}
    state=states.get(id);t=0;clearResult();previousFocus=document.activeElement;dialog.showModal();rows();refresh();scrub();
  }};
}
