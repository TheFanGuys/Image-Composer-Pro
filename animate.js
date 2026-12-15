const UI=`
<header class="animHead"><div><small>COMPOSER PRO / MOTION · IMPORT 4</small><h2 id="animTitle">Animate</h2></div><button data-k="close" aria-label="Close Animate">Done</button></header>
<div class="animContent">
<figure class="animPreview"><div class="animScreen"><canvas aria-label="Animation preview"></canvas></div>
<div class="animToolbar"><button type="button" data-k="play">Play</button><input data-k="scrub" type="range" min="0" max="3" value="0" step=".01" aria-label="Preview position"><output class="animStamp" data-k="stamp"></output></div></figure>
<div class="animTools">
<section class="animGroup animTimeline" data-k="timeline" hidden>
<div class="animTimeHead"><h3>Video timeline</h3><span data-k="cutLength"></span></div>
<div class="animCutTrack" data-k="track" role="group" aria-label="Kept video segments"></div>
<div class="animActions"><button data-k="split" data-primary>Split at playhead</button><button data-k="delete">Delete segment</button><button data-k="undo">Undo cut</button></div>
<p class="animSub" data-k="hint">Drag the preview slider to where you want to cut.</p>
</section>
<section class="animGroup"><h3>Source</h3><div class="animToolbar"><button data-k="video">Add video</button><button data-k="demo">Try sample video</button><button data-k="remove" hidden>Remove video</button><input data-k="file" type="file" accept="video/*,.mp4,.mov,.m4v,.webm" hidden></div><label class="animOverlay" data-k="overlayLabel" hidden><input type="checkbox" data-k="overlay"> Show canvas layers over video</label><button type="button" data-k="unlock" hidden>Tap to open video</button><p class="animSub" data-k="importStatus" role="status"></p><p class="animSub" data-k="source">Using the layers on your canvas.</p></section>
<section class="animGroup"><h3 data-k="lengthTitle">Timing</h3><div class="animFields">
<label data-k="durationLabel">Duration<select data-k="duration"><option value="2">2 seconds</option><option value="3" selected>3 seconds</option><option value="4">4 seconds</option><option value="6">6 seconds</option><option value="8">8 seconds</option></select></label>
<label data-k="startLabel" hidden>In (seconds)<input type="number" data-k="start" min="0" value="0" step=".1" inputmode="decimal"></label>
<label data-k="endLabel" hidden>Out (seconds)<input type="number" data-k="end" min=".1" value="3" step=".1" inputmode="decimal"></label>
<label>Loop<select data-k="loop"><option value="repeat">Repeat</option><option value="bounce">Back and forth</option><option value="once">Play once</option></select></label></div></section>
<section class="animGroup"><h3>Layer motion</h3><div data-k="layers" class="animLayers"></div><div class="animToolbar"><button data-k="addText">Add text</button><button data-k="stickers">Add stickers</button></div><p class="animSub">Add and position layers on the canvas. Reopen Animate to preview them.</p></section>
<section class="animGroup"><h3>Export</h3><div class="animFields"><label>Size<select data-k="size"><option value="360">360 px · compact</option><option value="540" selected>540 px · standard</option><option value="720">720 px · large</option></select></label><label>Frame rate<select data-k="fps"><option value="8">8 fps</option><option value="12" selected>12 fps</option><option value="18">18 fps</option></select></label></div>
<div class="animActions"><button data-k="gif" data-primary>Make GIF</button><button data-k="mp4">Make MP4</button><button data-k="cancel" hidden>Cancel export</button></div>
<p class="animSub">MP4 keeps up to 60 seconds with sound where supported. GIF is silent and limited to 20 seconds, including the reverse pass. Source videos can be up to 1 GB.</p></section></div></div>
<div class="animFoot"><progress data-k="progress" max="1" value="0" hidden></progress><p role="status" data-k="status"></p><div class="animActions" data-k="result" hidden><button data-k="save" data-primary>Save file</button><button data-k="share" hidden>Share…</button></div></div>`;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const ease=n=>{n=clamp(n,0,1);return n*n*(3-2*n)};
const even=n=>Math.max(2,Math.round(n/2)*2);
const abort=()=>new DOMException('Export canceled','AbortError');
const maxClip=60,maxGif=20,maxSource=1_000_000_000;
function videoError(video){
  return new Error(video.error?.code===4
    ?'This browser could not open the video format. Try an H.264 MP4 or a compatible MOV.'
    :'The browser could not decode this video. Try saving a local copy from Photos or Files.');
}
function untilVideo(video,ready,signal,ms,message){
  return new Promise((resolve,reject)=>{
    const events=['loadedmetadata','loadeddata','canplay','seeked','timeupdate','progress','error','durationchange'];
    let timer,poll,settled=false;
    function finish(e){
      if(settled)return;settled=true;clearTimeout(timer);clearInterval(poll);
      for(const event of events)video.removeEventListener(event,check);
      signal?.removeEventListener('abort',stop);
      e?reject(e):resolve();
    }
    function check(){if(video.error)finish(videoError(video));else if(ready())finish();}
    const stop=()=>finish(abort());
    timer=setTimeout(()=>finish(new Error(message)),ms);
    poll=setInterval(check,120);
    for(const event of events)video.addEventListener(event,check);
    signal?.addEventListener('abort',stop,{once:true});
    if(signal?.aborted)stop();else check();
  });
}
function attachVideo(parent=document.body){
  const v=document.createElement('video');
  v.className='animDecoder';v.playsInline=true;v.setAttribute('aria-hidden','true');v.preload='metadata';
  parent.append(v);
  return v;
}
function releaseVideo(v){v.pause();v.removeAttribute('src');v.load();v.remove();}
async function loadVideo(v,url,signal){
  v.src=url;v.load();
  await untilVideo(v,()=>v.readyState>=1,signal,45000,'Composer could not read the video details. Make sure the file is downloaded from iCloud, then select it again.');
}
async function seek(video,time,signal){
  const target=clamp(time,0,Math.max(0,video.duration-.02));
  if(signal?.aborted)throw abort();
  if(Math.abs(video.currentTime-target)<.004&&video.readyState>=2&&!video.seeking)return;
  video.preload='auto';
  // On some iPhone Safari configurations a paused element will not fetch its first frame.
  if(video.readyState<2&&video.muted){
    const prime=video.play();
    if(prime)prime.then(()=>{if(video.muted)video.pause();},()=>{});
  }
  video.currentTime=target;
  await untilVideo(video,()=>video.readyState>=2&&!video.seeking&&Math.abs(video.currentTime-target)<.07,
    signal,25000,'This frame did not decode in time. Try MP4 export, or open a locally saved H.264 copy.');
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
  let pendingVideo=null;
  let key,state,raf=0,playing=false,clock=0,t=0,job=null,output=null,loading=null,previousFocus=null;
  function note(msg='',err=false){el('status').textContent=msg;el('status').dataset.error=err;}
  function box(){const doc=getScene(),v=state.video;return v&&(!state.overlay||!doc.layers.length)?{...doc,width:v.videoWidth,height:v.videoHeight,layers:[],frame:null}:doc;}
  const minPart=.1,maxParts=24;
  const length=({inAt,outAt})=>outAt-inAt;
  const seconds=()=>state.video?state.segments.reduce((sum,seg)=>sum+length(seg),0):state.seconds;
  const offset=index=>state.segments.slice(0,index).reduce((sum,seg)=>sum+length(seg),0);
  function segmentAt(at){
    let before=0;
    for(let i=0;i<state.segments.length;i++){
      const seg=state.segments[i],d=length(seg);
      if(at<before+d||i===state.segments.length-1)
        return {i,seg,before,source:seg.inAt+clamp(at-before,0,Math.max(0,d-.005))};
      before+=d;
    }
  }
  const atPlayhead=()=>segmentAt(clamp(timeFor(t),0,seconds()));
  const stampTime=n=>n.toFixed(2)+'s';
  function canSplit(){
    if(!state.video||state.segments.length>=maxParts)return false;
    const spot=atPlayhead();
    return spot.source-spot.seg.inAt>=minPart-1e-8&&spot.seg.outAt-spot.source>=minPart-1e-8;
  }
  function timeFor(u){const d=seconds();return state.loop==='bounce'?(u>d?2*d-u:u):u;}
  const duration=()=>seconds()*(state.loop==='bounce'?2:1);
  function dimensions(max){const {width,height}=box();return [even(width*max/Math.max(width,height)),even(height*max/Math.max(width,height))];}
  function paint(cv,g,u,video=state.video,forward=false){
    const base=box(),at=clamp(forward?u:timeFor(u),0,seconds());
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
    el('overlayLabel').hidden=!has||!getScene().layers.length;el('overlay').checked=!!state.overlay;
    el('source').textContent=has?state.name+' · Your original video is unchanged.':'Using the layers on your canvas.';
    el('lengthTitle').textContent=has?'Trim selected segment':'Timing';el('duration').value=state.seconds;el('loop').value=state.loop;
    el('timeline').hidden=!has;
    if(has){
      const seg=state.segments[state.selected];
      el('start').max=state.video.duration;el('end').max=state.video.duration;
      el('start').value=seg.inAt.toFixed(2);el('end').value=seg.outAt.toFixed(2);
      timeline();
    }
    el('scrub').max=d;t=clamp(t,0,d);frame();actions();
  }
  function actions(){
    const ok=!!(state.video||getScene().layers.some(l=>!l.hidden));
    el('play').disabled=!ok||!!job;el('gif').disabled=!ok||!!job;
    el('mp4').disabled=!ok||!!job||!mp4Type();el('mp4').title=mp4Type()?'Make an MP4':'This browser does not support MP4 recording.';
    el('cancel').hidden=!job;
    for(const k of ['loop','video','demo','remove','start','end','duration','size','fps','scrub','addText','stickers','overlay'])el(k).disabled=!!job;
    for(const x of el('layers').querySelectorAll('select'))x.disabled=!!job;
    cutActions();
  }
  function cutActions(){
    if(!state?.video)return;
    el('split').disabled=!!job||!canSplit();el('delete').disabled=!!job||state.segments.length<2;el('undo').disabled=!!job||!state.undo.length;
    for(const b of el('track').querySelectorAll('button'))b.disabled=!!job;
  }
  function timeline(){
    const track=el('track'),focused=track.contains(document.activeElement);
    track.replaceChildren();
    el('cutLength').textContent=stampTime(seconds())+' kept';
    const label=(seg,i)=>'Segment '+(i+1)+', source '+stampTime(seg.inAt)+' to '+stampTime(seg.outAt);
    for(const [i,seg] of state.segments.entries()){
      const b=document.createElement('button');b.type='button';b.dataset.segment=i;b.setAttribute('aria-label',label(seg,i));b.setAttribute('aria-pressed',i===state.selected);
      const title=document.createElement('strong'),sub=document.createElement('span');
      title.textContent=String(i+1).padStart(2,'0');sub.textContent=stampTime(length(seg));b.append(title,sub);
      b.onclick=()=>{stop();state.selected=i;t=offset(i);refresh();scrub();};
      track.append(b);
    }
    if(focused)track.children[state.selected]?.focus({preventScroll:true});
    el('hint').textContent='Selected '+label(state.segments[state.selected],state.selected).toLowerCase()+'. Move the playhead to split.';
  }
  function checkpointCut(){
    if(state.undo.length>=40)state.undo.shift();
    state.undo.push({segments:state.segments.map(s=>({...s})),selected:state.selected,t:clamp(timeFor(t),0,seconds())});
  }
  function commitCut(msg){clearResult();refresh();scrub();note(msg);}
  function splitCut(){
    stop();if(!canSplit())return;
    const {i,seg,source,before}=atPlayhead();
    checkpointCut();state.segments.splice(i,1,{...seg,outAt:source},{...seg,inAt:source});state.selected=i+1;t=before+source-seg.inAt;
    commitCut('Segment split. Tap a piece to select it.');
  }
  function deleteCut(){
    stop();if(state.segments.length<2)return;
    checkpointCut();const cut=state.selected;t=offset(cut);state.segments.splice(cut,1);state.selected=Math.min(cut,state.segments.length-1);
    commitCut('Segment removed. The remaining clips are joined.');
  }
  function undoCut(){
    const snap=state.undo.pop();if(!snap)return;
    stop();state.segments=snap.segments;state.selected=snap.selected;t=snap.t;commitCut('Last timeline edit undone.');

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
      const v=state.video,target=atPlayhead().source;
      if(Math.abs(v.currentTime-target)>.008)v.currentTime=clamp(target,0,v.duration-.005);
    }
    frame();cutActions();
  }
  function play(){
    if(playing){stop();return;}
    if(t>=duration()-.02)t=0;playing=true;el('play').textContent='Pause';clock=performance.now()-t*1000;
    let clip=-1;
    const syncVideo=()=>{
      if(!state.video)return;
      const v=state.video,spot=atPlayhead();
      if(state.loop==='bounce'&&t>seconds()){v.pause();if(!v.seeking)scrub();return;}
      if(!v.seeking&&(clip!==spot.i||Math.abs(v.currentTime-spot.source)>.65)){
        clip=spot.i;v.currentTime=spot.source;
      }
      if(v.paused&&!v.seeking)v.play().catch(()=>{});
    };
    syncVideo();
    const advance=now=>{
      if(!playing)return;
      t=(now-clock)/1000;
      if(t>=duration()){
        if(state.loop==='once'){t=duration();scrub();stop();return;}
        t=0;clock=now;clip=-1;
      }
      syncVideo();if(!state.video?.seeking)frame();else stamp();
      cutActions();raf=requestAnimationFrame(advance);
    };raf=requestAnimationFrame(advance);
  }
  function disposeVideo(s){
    if(!s?.video)return;
    releaseVideo(s.video);URL.revokeObjectURL(s.url);s.video=null;s.url=null;
  }
  function dropPending(){
    const p=pendingVideo;if(!p)return;
    pendingVideo=null;p.ctl.abort();releaseVideo(p.v);URL.revokeObjectURL(p.url);
    el('unlock').hidden=true;
  }
  async function importVideo(file){
    if(!file)return;
    stop();clearResult();dropPending();el('importStatus').textContent='';
    if(!file.size||file.size>maxSource){
      el('importStatus').textContent=file.size?'This video exceeds 1 GB.':'The selected copy is empty. Save the video to Files and select that copy.';return;
    }
    const ctl=new AbortController();loading=ctl;
    // Keep the source player inside the active dialog, not behind its modal overlay.
    const v=attachVideo(dialog.querySelector('.animScreen'));v.muted=true;v.defaultMuted=true;
    v.setAttribute('playsinline','');v.setAttribute('webkit-playsinline','');
    const url=URL.createObjectURL(file), pending={v,url,ctl};pendingVideo=pending;
    const detail=(file.name.split('.').pop()||'video').toUpperCase()+' · '+(file.size/1e6).toFixed(1)+' MB';
    try{
      el('unlock').hidden=false;
      el('importStatus').textContent='Opening '+detail+'… If it stalls, tap “Tap to open video”.';
      v.preload='auto';v.src=url;v.load();
      // Call play from the picker callback when the browser still gives us activation.
      v.play()?.catch(()=>{});
      await untilVideo(v,()=>v.readyState>=2&&v.videoWidth>0&&Number.isFinite(v.duration),
        ctl.signal,45000,'No frame opened. Try the sample video below the preview; if it works, save your clip to Files and pick it there.');
      if(pendingVideo!==pending||!dialog.open)return;
      v.pause();pendingVideo=null;el('unlock').hidden=true;
      if(v.duration<=.1)throw Error('Choose a playable clip longer than a tenth of a second.');
      disposeVideo(state);Object.assign(state,{video:v,url,name:file.name,segments:[{inAt:0,outAt:Math.min(maxClip,v.duration)}],selected:0,undo:[],overlay:!getScene().layers.some(l=>!l.hidden&&!l.text&&!l.shape)});t=0;
      for(const event of ['loadeddata','seeked','pause'])v.addEventListener(event,()=>{if(dialog.open&&!job&&state.video===v)frame();});
      refresh();scrub();el('importStatus').textContent='Clip ready · '+detail;
      if(v.duration>maxClip)note('The first 60 seconds are selected. Change In to jump to a later part.');
    }catch(e){
      if(pendingVideo===pending){dropPending();}
      else if(state.video!==v&&v.isConnected){releaseVideo(v);URL.revokeObjectURL(url);}
      if(e.name!=='AbortError'){
        el('importStatus').textContent=e.message+' ['+detail+' / Import 4]';
        note('Video did not open. See Source for details.',true);
      }
    }finally{if(loading===ctl)loading=null;}
  }
  function trim(key){
    stop();
    const v=state.video;if(!v)return;
    const index=state.selected,seg=state.segments[index],remaining=maxClip-(seconds()-length(seg));
    const left=state.segments[index-1]?.outAt??0,right=state.segments[index+1]?.inAt??v.duration;
    const entered=Number(el(key).value);if(!Number.isFinite(entered)){refresh();return;}
    const next={...seg};
    if(key==='start'){
      // An uncut clip can jump to any source time while retaining its maximum length.
      if(state.segments.length===1&&entered>=seg.outAt){
        next.inAt=clamp(entered,0,v.duration-minPart);
        next.outAt=Math.min(v.duration,next.inAt+Math.min(remaining,length(seg)));
      }else next.inAt=clamp(entered,Math.max(left,seg.outAt-remaining),seg.outAt-minPart);
    }else next.outAt=clamp(entered,seg.inAt+minPart,Math.min(right,seg.inAt+remaining));
    if(next.inAt===seg.inAt&&next.outAt===seg.outAt){refresh();return;}
    checkpointCut();state.segments[index]=next;
    t=offset(index)+(key==='end'?Math.max(0,length(next)-.012):0);
    commitCut('Segment trimmed.');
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
        if(v)await seek(v,segmentAt(timeFor(u)).source,signal);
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
    const v=state.video?attachVideo():null;
    const Audio=window.AudioContext||window.webkitAudioContext;
    let ac,source,dest,gate,stream,rec,tick=0,timer=0;let onAbort;
    try{
      // Resume Web Audio before the first awaited media operation (iPhone user gesture).
      if(v){if(!Audio)throw Error('This browser cannot preserve video audio. Try GIF or open in Safari.');ac=new Audio();const resuming=ac.resume();resuming.catch(()=>{});v.volume=1;source=ac.createMediaElementSource(v);dest=ac.createMediaStreamDestination();gate=ac.createGain();source.connect(gate);gate.connect(dest);await Promise.all([loadVideo(v,state.url,signal),resuming]);}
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
      async function recordPart(seg,base){
        const span=seg?length(seg):d;
        if(v){
          if(base===0&&v.readyState<2){
            gate.gain.value=0;v.preload='auto';
            const prime=v.play();prime?.catch(()=>{});
            try{await untilVideo(v,()=>v.readyState>=2,signal,25000,'The first frame could not be decoded. Try a locally saved H.264 MP4.');}
            finally{v.pause();}
          }
          await seek(v,seg.inAt,signal);
          paint(cv,g,base,v,true);
        }
        if(signal.aborted)throw abort();
        if(rec.state==='inactive')rec.start();
        else if(rec.state==='paused')rec.resume();
        if(v){gate.gain.value=1;await v.play();}
        const started=performance.now();
        try{
          await new Promise((resolve,reject)=>{
            onAbort=()=>reject(abort());
            signal.addEventListener('abort',onAbort,{once:true});if(signal.aborted){onAbort();return;}
            const animate=now=>{
              try{
                const at=v?Math.max(0,v.currentTime-seg.inAt):(now-started)/1000;
                const used=base+Math.min(span,at);
                if(at<span&&!v?.ended)paint(cv,g,used,v,true);
                el('progress').value=Math.min(1,used/d);
                if(at>=span||v?.ended)resolve();else tick=requestAnimationFrame(animate);
              }catch(e){reject(e);}
            };
            tick=requestAnimationFrame(animate);timer=setTimeout(()=>reject(Error('Video recording timed out. Keep Composer visible during export.')),span*1000+15000);
          });
        }finally{clearTimeout(timer);cancelAnimationFrame(tick);signal.removeEventListener('abort',onAbort);}
        if(v){gate.gain.value=0;v.pause();}
      }
      if(v){
        let base=0;
        for(const [i,seg] of state.segments.entries()){
          if(i>0)rec.pause();
          await recordPart(seg,base);base+=length(seg);
        }
      }else await recordPart(null,0);
      rec.stop();
      let waitStop;
      const b=await Promise.race([stopped,new Promise((_,reject)=>{
        waitStop=setTimeout(()=>reject(Error('Could not finish this MP4. Keep the app visible and try a smaller export.')),20000);
      })]).finally(()=>clearTimeout(waitStop));
      const sig=await b.slice(4,8).text();
      if(b.size<200||sig!=='ftyp')throw Error('This browser did not produce an MP4. Try GIF instead.');
      return b;
    } finally{
      signal.removeEventListener('abort',onAbort);clearTimeout(timer);cancelAnimationFrame(tick);
      if(rec?.state!=='inactive'&&rec)try{rec.stop();}catch{}
      stream?.getTracks().forEach(tr=>tr.stop());dest?.stream.getTracks().forEach(tr=>tr.stop());
      if(v)releaseVideo(v);if(ac)ac.close().catch(()=>{});
    }
  }
  async function produce(format){
    if(job||loading)return;
    if(format==='gif'&&duration()>maxGif+.001){
      note('The GIF would be '+stampTime(duration())+'. Trim it to 20 seconds or use MP4 for the longer cut.',true);return;
    }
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
  el('unlock').onclick=()=>{if(pendingVideo){pendingVideo.v.play()?.catch(()=>{el('importStatus').textContent='Playback was blocked. Try the sample, or select a locally saved copy from Files.';});}};
  el('demo').onclick=async()=>{try{
    el('importStatus').textContent='Opening sample…';
    const b=await (await fetch('./animate-sample.mp4')).blob();
    if(dialog.open)await importVideo(new File([b],'Composer sample.mp4',{type:'video/mp4'}));
  }catch{el('importStatus').textContent='Sample unavailable. Reconnect and try again.';}};
  el('video').onclick=()=>el('file').click();el('file').onchange=()=>{const file=el('file').files[0];el('file').value='';importVideo(file);};
  el('remove').onclick=()=>{stop();loading?.abort();dropPending();el('importStatus').textContent='';disposeVideo(state);t=0;clearResult();refresh();};
  el('overlay').onchange=()=>{stop();state.overlay=el('overlay').checked;clearResult();refresh();scrub();};
  el('split').onclick=splitCut;el('delete').onclick=deleteCut;el('undo').onclick=undoCut;
  el('start').onchange=()=>trim('start');el('end').onchange=()=>trim('end');
  el('loop').onchange=()=>{stop();state.loop=el('loop').value;t=0;clearResult();refresh();scrub();};
  el('duration').onchange=()=>{stop();state.seconds=Number(el('duration').value);t=0;clearResult();refresh();};
  for(const k of ['size','fps'])el(k).onchange=clearResult;
  el('gif').onclick=()=>produce('gif');el('mp4').onclick=()=>produce('mp4');el('cancel').onclick=()=>job?.abort();
  el('save').onclick=()=>{if(output)download(output,output.name);};
  el('share').onclick=async()=>{if(!output)return;try{await navigator.share({files:[output]});}catch(e){if(e.name!=='AbortError')note('Sharing failed. Use Save file instead.',true);}};
  function close(restore=true){if(job){note('Cancel export before closing.',true);return false;}stop();loading?.abort();dropPending();dialog.close();if(restore)previousFocus?.focus();return true;}
  el('close').onclick=()=>close();el('addText').onclick=()=>{if(close(false)){if(state.video)state.overlay=true;addText();}};
  el('stickers').onclick=()=>{if(close(false)){if(state.video)state.overlay=true;openStickers();}};dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
  return {open(){
    const id=getScene().id;
    if(id!==key){disposeVideo(state);key=id;}
    if(!states.has(id)){if(states.size>=12)states.delete(states.keys().next().value);states.set(id,{fx:new Map(),seconds:3,loop:'repeat',video:null});}
    state=states.get(id);t=0;clearResult();el('importStatus').textContent='';previousFocus=document.activeElement;dialog.showModal();rows();refresh();scrub();
  }};
}
