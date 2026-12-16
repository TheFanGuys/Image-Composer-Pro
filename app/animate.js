const UI=`
<header class="animHead"><h2 id="animTitle">Animate</h2><button data-k="close" aria-label="Close Animate">Done</button></header>
<div class="animContent">
<figure class="animPreview"><div class="animScreen"><canvas aria-label="Animation preview"></canvas></div>
<div class="animToolbar"><button type="button" data-k="play">Play</button><input data-k="scrub" type="range" min="0" max="3" value="0" step=".01" aria-label="Preview position"><output class="animStamp" data-k="stamp"></output></div></figure>
<div class="animTools">
<section class="animGroup animTimeline" data-k="timeline" hidden>
<div class="animTimeHead"><h3>Video timeline</h3><span data-k="cutLength"></span></div>
<div class="filmShell" data-k="filmShell"><div class="filmViewport" data-k="filmViewport" tabindex="0" aria-label="Video timeline. Swipe or use arrow keys to scrub.">
<div class="filmSpace" data-k="filmSpace"><div class="filmRail" data-k="filmRail">
<div class="filmRuler" data-k="filmRuler" aria-hidden="true"></div>
<div class="animCutTrack" data-k="track" role="group" aria-label="Kept video segments"></div>
</div></div></div><div class="filmHead" aria-hidden="true"></div></div>
<div class="filmMeta"><output data-k="filmTime">00:00.00</output><div class="filmZoom" role="group" aria-label="Timeline zoom"><button data-k="zoomOut" aria-label="Zoom out">−</button><button data-k="zoomIn" aria-label="Zoom in">+</button></div></div>
<div class="animActions"><button data-k="split" data-primary>Split at playhead</button><button data-k="delete">Delete segment</button><button data-k="undo">Undo cut</button></div>
<p class="animSub" data-k="hint">Swipe the filmstrip under the playhead to find your cut.</p>
</section>
<section class="animGroup"><h3>Source</h3><div class="animToolbar"><button data-k="video">Add video</button><button data-k="demo">Try sample video</button><button data-k="remove" hidden>Remove video</button><input data-k="file" type="file" accept="video/*,.mp4,.mov,.m4v,.webm" hidden></div><label class="animOverlay" data-k="overlayLabel" hidden><input type="checkbox" data-k="overlay"> Show canvas layers over video</label><button type="button" data-k="unlock" hidden>Tap to open video</button><p class="animSub" data-k="importStatus" role="status"></p><p class="animSub" data-k="source">Uses the layers on your canvas.</p></section>
<section class="animGroup"><h3 data-k="lengthTitle">Timing</h3><div class="animFields">
<label data-k="durationLabel">Duration<select data-k="duration"><option value="2">2 seconds</option><option value="3" selected>3 seconds</option><option value="4">4 seconds</option><option value="6">6 seconds</option><option value="8">8 seconds</option></select></label>
<label data-k="startLabel" hidden>In (seconds)<input type="number" data-k="start" min="0" value="0" step=".1" inputmode="decimal"></label>
<label data-k="endLabel" hidden>Out (seconds)<input type="number" data-k="end" min=".1" value="3" step=".1" inputmode="decimal"></label>
<label>Loop<select data-k="loop"><option value="repeat">Repeat</option><option value="bounce">Back and forth</option><option value="once">Play once</option></select></label></div></section>
<section class="animGroup animTextStudio"><div class="animTimeHead"><h3>Text animation</h3><button data-k="addText" data-primary>+ Add text</button></div>
<p class="animSub" data-k="textEmpty">Add a title or caption, then bring the words in one at a time.</p>
<div data-k="textStudio" hidden>
<label class="animTextField">Text layer<select data-k="textLayer"></select></label>
<label class="animTextField">Words<textarea data-k="words" rows="2" maxlength="800" placeholder="Type your headline or caption"></textarea></label>
<div class="animEffects" data-k="effects" role="group" aria-label="Text effect"></div>
<p class="animSub" data-k="effectHint"></p>
<div class="animFields" data-k="wordTiming">
<label>Start (seconds)<input data-k="wordStart" type="number" min="0" max="60" step=".05" inputmode="decimal"></label>
<label>Duration (seconds)<input data-k="wordSpan" type="number" min=".15" max="60" step=".05" inputmode="decimal"></label>
</div>
<details data-k="cueBox"><summary>Sync each word to speech</summary><p class="animSub">Swipe the filmstrip or drag the preview slider. Mark each word where you hear it, in order. Unmarked words share the remaining time.</p><div class="animActions"><button data-k="mark">Mark first word</button><button data-k="clearCues">Clear marks</button></div><p class="animSub" data-k="cues" role="status"></p></details>
<button data-k="playText" class="animPlayText">▶ Preview text effect</button>
</div></section>
<section class="animGroup"><h3>Other layer motion</h3><div data-k="layers" class="animLayers"></div><button data-k="stickers">Add stickers</button></section>
<section class="animGroup"><h3>Export</h3><div class="animFields"><label>Size<select data-k="size"><option value="360">360 px, small</option><option value="540" selected>540 px, standard</option><option value="720">720 px, large</option></select></label><label>Frame rate<select data-k="fps"><option value="8">8 fps</option><option value="12" selected>12 fps</option><option value="18">18 fps</option></select></label></div>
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
const wordEffects={
  slam:['Headline slam','Punchy words drop in and settle one by one.'],
  karaoke:['Karaoke highlight','Keep the caption on screen and light up the word being spoken.'],
  roll:['Rolling reveal','Each word rolls up and wipes into place.']
};
function timed(l,e,t,d){
  if(l.text&&wordEffects[e?.kind]){
    const start=clamp(e.start,0,Math.max(0,d-.15)),span=clamp(e.span,.15,Math.max(.15,d-start));
    const at=t-start;
    const cues=(e.cues||[]).filter(c=>c>=0&&c<span);
    const count=(l.text.value.match(/\S+/gu)||[]).length;
    const points=cues.length?Array.from({length:count},(_,i)=>{
      if(i<cues.length)return cues[i];
      const last=cues.at(-1);
      return last+(i-cues.length+1)*(span-last)/(count-cues.length+1);
    }):null;
    return {...l,wordMotion:{kind:e.kind,at,span,cues:points},hidden:at<0&&e.kind!=='karaoke'};
  }
  if(typeof e==='object')e=e.kind;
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
export function createAnimate({getScene,render,paintBackground,download,title,addText,editText,setTextMotion,finishText,openStickers,canShare}){
  const dialog=document.createElement('dialog');dialog.className='animateDialog';dialog.setAttribute('aria-labelledby','animTitle');dialog.innerHTML=UI;document.body.append(dialog);
  const el=k=>dialog.querySelector('[data-k="'+k+'"]'), view=dialog.querySelector('canvas'), ctx=view.getContext('2d');
  const states=new Map();
  let pendingVideo=null, filmZoom=1, thumbJob=null, thumbURL='', thumbCache=new Map(), filmDrag=null, pushedScroll=null, seekTimer;
  const viewport=el('filmViewport');
  const thumbCanvas=document.createElement('canvas');thumbCanvas.width=112;thumbCanvas.height=64;
  const thumbCtx=thumbCanvas.getContext('2d',{alpha:false});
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
    const layers=base.layers.map(l=>timed(l,l.text?l.textMotion:state.fx.get(l.id),at,seconds()));
    render(cv,g,{...base,layers},(g,c)=>{
      g.fillStyle=video?'#101116':'#ffffff';g.fillRect(0,0,c.width,c.height);if(!video)paintBackground(g,c.width,c.height,base.bg);
      if(video?.readyState>=2){
        const f=Math.min(c.width/video.videoWidth,c.height/video.videoHeight),w=video.videoWidth*f,h=video.videoHeight*f;
        g.drawImage(video,(c.width-w)/2,(c.height-h)/2,w,h);
      }
    });
  }
  function clockText(t){return String(Math.floor(t/60)).padStart(2,'0')+':'+(t%60).toFixed(2).padStart(5,'0');}
  function stamp(){
    el('scrub').value=t;el('stamp').value=t.toFixed(1)+' / '+duration().toFixed(1)+'s';
    if(!state.video)return;
    const at=timeFor(t);el('filmTime').value=clockText(at)+' / '+clockText(seconds());
    if(filmDrag)return;
    const x=at*filmScale();
    if(Math.abs(x-viewport.scrollLeft)>1){viewport.scrollLeft=x;pushedScroll=viewport.scrollLeft;}
  }
  function frame(){if(!dialog.open||!state)return;paint(view,ctx,t);stamp();}
  function refresh(){
    const has=!!state.video, d=duration();let [w,h]=dimensions(640);
    if(view.width!==w||view.height!==h){view.width=w;view.height=h;}
    el('durationLabel').hidden=has;el('startLabel').hidden=!has;el('endLabel').hidden=!has;el('remove').hidden=!has;
    el('overlayLabel').hidden=!has||!getScene().layers.length;el('overlay').checked=!!state.overlay;
    el('source').textContent=has?state.name+'. Your original video is not changed.':'Uses the layers on your canvas.';
    el('lengthTitle').textContent=has?'Trim selected segment':'Timing';el('duration').value=state.seconds;el('loop').value=state.loop;
    el('timeline').hidden=!has;el('scrub').hidden=has;el('stamp').hidden=has;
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
    for(const x of dialog.querySelectorAll('.animTextStudio button,.animTextStudio input,.animTextStudio textarea,.animTextStudio select,.animLayers select'))if(x!==el('mark')&&x!==el('clearCues'))x.disabled=!!job;
    cueActions();
    cutActions();
  }
  function cutActions(){
    if(!state?.video)return;
    el('split').disabled=!!job||!canSplit();el('delete').disabled=!!job||state.segments.length<2;el('undo').disabled=!!job||!state.undo.length;
    for(const b of el('track').querySelectorAll('button'))b.disabled=!!job;
    el('zoomOut').disabled=!!job||filmZoom<=.5;el('zoomIn').disabled=!!job||filmZoom>=4;
    viewport.tabIndex=job?-1:0;
    el('filmShell').inert=!!job;
  }
  function filmScale(){return Math.max(25,(viewport.clientWidth||320)/Math.min(seconds(),8))*filmZoom;}
  function stopThumbs(){if(thumbJob){thumbJob.abort();thumbJob=null;}}
  function makeThumbs(){
    stopThumbs();if(!state.video||job||!dialog.open)return;
    if(thumbURL!==state.url){thumbURL=state.url;thumbCache=new Map();}
    const tiles=[...el('track').querySelectorAll('[data-thumb]')];
    for(const tile of tiles){const src=thumbCache.get(tile.dataset.thumb);if(src)tile.src=src;}
    const unseen=tiles.filter(x=>!x.getAttribute('src'));
    if(!unseen.length)return;
    const ctl=new AbortController(),url=state.url;thumbJob=ctl;
    void (async()=>{
      const v=attachVideo(dialog.querySelector('.animScreen'));v.muted=true;v.defaultMuted=true;
      try{
        await loadVideo(v,url,ctl.signal);
        for(const tile of unseen){
          if(ctl.signal.aborted)break;
          // Let Safari decode on demand without disturbing the main preview.
          await seek(v,Number(tile.dataset.thumb),ctl.signal);
          const f=Math.max(112/v.videoWidth,64/v.videoHeight),w=v.videoWidth*f,h=v.videoHeight*f;
          thumbCtx.drawImage(v,(112-w)/2,(64-h)/2,w,h);
          const png=thumbCanvas.toDataURL('image/jpeg',.72);
          if(thumbCache.size>=160)thumbCache.delete(thumbCache.keys().next().value);
          thumbCache.set(tile.dataset.thumb,png);if(tile.isConnected)tile.src=png;
          await new Promise(r=>setTimeout(r,18));
        }
      }catch{}finally{releaseVideo(v);if(thumbJob===ctl)thumbJob=null;}
    })();
  }
  function timeline(){
    const track=el('track'),focused=track.contains(document.activeElement),scale=filmScale(),d=seconds();
    track.replaceChildren();
    el('filmSpace').style.width=(d*scale+viewport.clientWidth)+'px';
    el('filmRail').style.width=(d*scale)+'px';
    const ruler=el('filmRuler');ruler.replaceChildren();
    const step=[.05,.1,.25,.5,1,2,5,10].find(x=>x*scale>=46)||10;
    for(let x=0;x<=d+.001;x+=step){
      const tick=document.createElement('span');tick.style.left=x*scale+'px';tick.textContent=x<60?Number(x.toFixed(2))+'s':clockText(x);ruler.append(tick);
    }
    el('cutLength').textContent=stampTime(d)+' kept';
    const label=(seg,i)=>'Segment '+(i+1)+', source '+stampTime(seg.inAt)+' to '+stampTime(seg.outAt);
    for(const [i,seg] of state.segments.entries()){
      const b=document.createElement('button');b.type='button';b.dataset.segment=i;b.style.width=length(seg)*scale+'px';
      b.setAttribute('aria-label',label(seg,i));b.setAttribute('aria-pressed',i===state.selected);
      const thumbs=document.createElement('span');thumbs.className='filmThumbs';thumbs.setAttribute('aria-hidden','true');
      const count=Math.max(1,Math.min(Math.ceil(length(seg)*scale/64),Math.ceil(30*length(seg)/d)));
      for(let n=0;n<count;n++){
        const im=document.createElement('img');im.alt='';im.draggable=false;
        im.dataset.thumb=(seg.inAt+(n+.5)*length(seg)/count).toFixed(3);thumbs.append(im);
      }
      const sub=document.createElement('span');sub.className='filmClipTime';sub.textContent=stampTime(length(seg));
      b.append(thumbs,sub);
      b.onclick=(ev)=>{
        if(gestureMoved){gestureMoved=false;return;}
        stop();state.selected=i;
        const rect=b.getBoundingClientRect();
        t=offset(i)+(ev.detail?clamp((ev.clientX-rect.left)/scale,0,Math.max(0,length(seg)-.006)):0);
        refresh();scrub();
      };
      track.append(b);
    }
    if(focused)track.children[state.selected]?.focus({preventScroll:true});
    el('hint').textContent='Swipe to scrub, pinch to zoom, tap a clip to select it.';
    makeThumbs();
  }
  let gestureMoved=false,touchStart=null,pinch=null,pinchFrame=0,pinchNext=1;
  function positionFilm(x){
    viewport.scrollLeft=x;pushedScroll=viewport.scrollLeft;
  }
  function paintPinch(){
    pinchFrame=0;if(!pinch)return;
    filmZoom=pinchNext;const scale=filmScale();
    el('filmSpace').style.width=(seconds()*scale+viewport.clientWidth)+'px';
    el('filmRail').style.width=(seconds()*scale)+'px';
    el('filmRuler').style.visibility='hidden';
    [...el('track').children].forEach((b,i)=>b.style.width=(length(state.segments[i])*scale)+'px');
    positionFilm(pinch.at*scale);cutActions();
  }
  const distance=(a,b)=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
  viewport.addEventListener('touchstart',ev=>{
    if(job||!state?.video)return;
    stop();
    if(ev.touches.length===2&&!pinch){
      gestureMoved=true;touchStart=null;
      if(ev.cancelable)ev.preventDefault();
      clearTimeout(seekTimer);
      pinch={base:filmZoom,at:timeFor(t),span:Math.max(12,distance(...ev.touches))};pinchNext=filmZoom;
    }else if(ev.touches.length===1&&!pinch){
      const f=ev.touches[0];touchStart={x:f.clientX,y:f.clientY,scroll:viewport.scrollLeft,axis:''};
    }
  },{passive:false});
  viewport.addEventListener('touchmove',ev=>{
    if(job)return;
    if(pinch){
      if(ev.cancelable)ev.preventDefault();
      if(ev.touches.length===2){
        pinchNext=clamp(pinch.base*distance(...ev.touches)/pinch.span,.5,4);
        if(!pinchFrame)pinchFrame=requestAnimationFrame(paintPinch);
      }
      return;
    }
    if(!touchStart||ev.touches.length!==1)return;
    const f=ev.touches[0],dx=f.clientX-touchStart.x,dy=f.clientY-touchStart.y;
    if(!touchStart.axis&&Math.max(Math.abs(dx),Math.abs(dy))>5)touchStart.axis=Math.abs(dx)>Math.abs(dy)?'x':'y';
    if(touchStart.axis!=='x')return;
    if(ev.cancelable)ev.preventDefault();
    gestureMoved=true;viewport.scrollLeft=touchStart.scroll-dx;
  },{passive:false});
  function endTouch(ev){
    if(pinch&&(ev.touches.length<2||ev.type==='touchcancel')){
      if(pinchFrame){cancelAnimationFrame(pinchFrame);paintPinch();}
      t=pinch.at;pinch=null;touchStart=null;
      el('filmRuler').style.visibility='';
      refresh();positionFilm(t*filmScale());scrub();
    }
    if(!ev.touches.length||ev.type==='touchcancel')touchStart=null;
  }
  viewport.addEventListener('touchend',endTouch);viewport.addEventListener('touchcancel',endTouch);
  viewport.addEventListener('pointerdown',ev=>{
    if(job)return;
    if(!pinch)gestureMoved=false;stop();
    if(ev.pointerType==='mouse'&&ev.button===0){filmDrag={id:ev.pointerId,start:ev.clientX,scroll:viewport.scrollLeft};}
  });
  viewport.addEventListener('pointermove',ev=>{
    if(!filmDrag||filmDrag.id!==ev.pointerId)return;
    if(Math.abs(ev.clientX-filmDrag.start)>4){
      gestureMoved=true;try{viewport.setPointerCapture(ev.pointerId);}catch{}
      viewport.scrollLeft=filmDrag.scroll+filmDrag.start-ev.clientX;
    }
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture','pointerleave'])
    viewport.addEventListener(name,()=>{filmDrag=null;});
  viewport.addEventListener('scroll',()=>{
    if(!state?.video||job||pinch||el('timeline').hidden)return;
    if(pushedScroll!==null&&Math.abs(viewport.scrollLeft-pushedScroll)<1.1){pushedScroll=null;return;}
    pushedScroll=null;gestureMoved=true;
    if(playing)stop();
    t=clamp(viewport.scrollLeft/filmScale(),0,seconds());
    cutActions();el('filmTime').value=clockText(t)+' / '+clockText(seconds());
    clearTimeout(seekTimer);seekTimer=setTimeout(()=>{if(dialog.open&&!playing&&!job)scrub();},45);
  },{passive:true});
  viewport.addEventListener('keydown',ev=>{
    if(job||!state?.video||!['ArrowLeft','ArrowRight','Home','End'].includes(ev.key))return;
    ev.preventDefault();stop();
    t=ev.key==='Home'?0:ev.key==='End'?seconds():clamp(timeFor(t)+(ev.key==='ArrowLeft'?-1:1)*(ev.shiftKey?1:.1),0,seconds());
    scrub();
  });
  function zoom(delta){if(!state.video||job)return;stop();filmZoom=clamp(filmZoom*delta,.5,4);refresh();scrub();}
  el('zoomOut').onclick=()=>zoom(1/2);el('zoomIn').onclick=()=>zoom(2);
  if(typeof ResizeObserver==='function')new ResizeObserver(()=>{
    if(dialog.open&&state?.video&&!job&&!pinch&&viewport.clientWidth){timeline();stamp();cutActions();}
  }).observe(viewport);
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
    const source=getScene().layers.filter(l=>!l.hidden&&!l.text).slice().reverse();
    if(!source.length){const p=document.createElement('p');p.className='animSub';p.textContent='No photo, shape, or sticker layers.';parent.append(p);}
    for(const l of source){
      const label=document.createElement('label');label.className='animLayer';
      const name=document.createElement('span');name.textContent=l.name||'Layer';name.title=name.textContent;
      const select=document.createElement('select');select.setAttribute('aria-label','Motion for '+name.textContent);
      for(const [value,text] of [...opts,...(l.text?[['type','Type on']]:[])])select.add(new Option(text,value));
      select.value=state.fx.get(l.id)||'still';select.onchange=()=>{stop();state.fx.set(l.id,select.value);clearResult();frame();};
      label.append(name,select);parent.append(label);
    }
  }
  const textLayers=()=>getScene().layers.filter(l=>!l.hidden&&l.text).slice().reverse();
  const activeText=()=>textLayers().find(l=>l.id===state.textId);
  const config=l=>l.textMotion||{kind:'still',start:0,span:1.6,cues:[]};
  const wordsOf=l=>l?.text.value.match(/\S+/gu)||[];
  function cueActions(){
    const l=activeText();if(!l)return;
    const p=config(l),words=wordsOf(l),i=p.cues.length;
    el('mark').disabled=!!job||i>=words.length;
    el('clearCues').disabled=!!job||!i;
    el('mark').textContent=i<words.length?'Mark “'+words[i].slice(0,22)+'”':'All words marked';
    el('cues').textContent=i?i+' of '+words.length+' marked · last at '+stampTime(p.start+p.cues.at(-1)):words.length?'No marks yet. Words are evenly timed.':'Enter some words first.';
  }
  function textControls(rebuild=true){
    const all=textLayers(),l=activeText()||all[0];
    el('textEmpty').hidden=!!l;el('textStudio').hidden=!l;if(!l)return;
    state.textId=l.id;
    if(rebuild){
      el('textLayer').replaceChildren(...all.map(x=>new Option(x.name,x.id)));el('textLayer').value=l.id;
      el('words').value=l.text.value;el('words').readOnly=!!l.locked;
    }
    const p=config(l);
    for(const b of el('effects').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.effect===p.kind));
    legacy.value=[...legacy.options].some(o=>o.value===p.kind)?p.kind:'';
    el('effectHint').textContent=wordEffects[p.kind]?.[1]||'Keep the words still in the animation.';
    el('wordTiming').hidden=!wordEffects[p.kind];el('cueBox').hidden=p.kind!=='karaoke';
    el('wordStart').value=p.start;el('wordSpan').value=p.span;
    cueActions();
  }
  function updateText(p){const l=activeText();if(!l)return;stop();setTextMotion(l,p);clearResult();textControls(false);scrub();}
  for(const [kind,[name]] of Object.entries({still:['Still'],...wordEffects})){
    const b=document.createElement('button');b.type='button';b.dataset.effect=kind;b.textContent=name;
    b.onclick=()=>{const l=activeText();if(!l)return;updateText({...config(l),kind});};el('effects').append(b);
  }
  const legacy=document.createElement('select');legacy.setAttribute('aria-label','Classic text effects');
  legacy.add(new Option('Classic effects…',''));for(const [k,n] of [...opts.slice(1),['type','Type on']])legacy.add(new Option(n,k));
  legacy.onchange=()=>{const l=activeText();if(l&&legacy.value)updateText({...config(l),kind:legacy.value});};el('effects').append(legacy);
  el('textLayer').onchange=()=>{state.textId=el('textLayer').value;textControls();};
  el('words').oninput=()=>{const l=activeText();if(!l||l.locked)return;stop();editText(l,el('words').value);el('textLayer').selectedOptions[0].textContent=l.name;clearResult();cueActions();frame();};
  el('words').onblur=finishText;
  el('wordStart').onchange=()=>{const l=activeText();if(l)updateText({...config(l),start:clamp(Number(el('wordStart').value)||0,0,Math.max(0,seconds()-.15)),cues:[]});};
  el('wordSpan').onchange=()=>{const l=activeText();if(l){const p=config(l);updateText({...p,span:clamp(Number(el('wordSpan').value)||.15,.15,Math.max(.15,seconds()-p.start)),cues:[]});}};
  el('mark').onclick=()=>{
    const l=activeText();if(!l)return;const p=config(l),n=p.cues.length;
    const at=timeFor(t);
    if(n&&at<=p.start+p.cues.at(-1)+.01){el('cues').textContent='Move the playhead past the last mark.';return;}
    const start=n?p.start:clamp(at,0,Math.max(0,seconds()-.15)),cue=Math.max(0,at-start);
    const span=clamp(Math.max(p.span,cue+.20),.15,Math.max(.15,seconds()-start));
    if(cue>=span){el('cues').textContent='Move the playhead a little before the end.';return;}
    updateText({...p,start,span,cues:[...p.cues,cue]});
  };
  el('clearCues').onclick=()=>{const l=activeText();if(l)updateText({...config(l),cues:[]});};
  el('playText').onclick=()=>{const l=activeText();if(!l)return;stop();t=clamp(config(l).start,0,Math.max(0,seconds()-.15));scrub();play();};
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
    stopThumbs();releaseVideo(s.video);URL.revokeObjectURL(s.url);s.video=null;s.url=null;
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
    const detail=(file.name.split('.').pop()||'video').toUpperCase()+', '+(file.size/1e6).toFixed(1)+' MB';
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
      refresh();scrub();el('importStatus').textContent='Clip ready: '+detail;
      if(v.duration>maxClip)note('The first 60 seconds are selected. Change In to jump to a later part.');
    }catch(e){
      if(pendingVideo===pending){dropPending();}
      else if(state.video!==v&&v.isConnected){releaseVideo(v);URL.revokeObjectURL(url);}
      if(e.name!=='AbortError'){
        el('importStatus').textContent=e.message+' ('+detail+')';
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
    stop();stopThumbs();clearResult();const ctl=new AbortController();job=ctl;actions();el('progress').hidden=false;el('progress').value=0;note('Making '+format.toUpperCase()+'… Keep this screen open.');
    const cv=document.createElement('canvas'),[w,h]=dimensions(Number(el('size').value)),fps=Number(el('fps').value);
    cv.width=w;cv.height=h;const g=cv.getContext('2d',{alpha:false,willReadFrequently:format==='gif'});
    try{
      const blob=await (format==='gif'?gif(cv,g,fps,ctl.signal):movie(cv,g,fps,ctl.signal));
      if(ctl.signal.aborted)throw abort();
      const name=(title().replace(/[^\p{L}\p{N} _-]/gu,'').trim().slice(0,60)||'Composer')+'.'+format;
      output=new File([blob],name,{type:blob.type});el('result').hidden=false;
      try{el('share').hidden=!canShare(output);}catch{el('share').hidden=true;}
      note(format.toUpperCase()+' ready, '+(blob.size/1048576).toFixed(2)+' MB');el('save').focus({preventScroll:true});
    }catch(e){note(e.name==='AbortError'?'Export canceled.':e.message,e.name!=='AbortError');}
    finally{cv.width=cv.height=2;job=null;el('progress').hidden=true;actions();if(dialog.open){scrub();makeThumbs();}}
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
  el('save').onclick=()=>{if(output)Promise.resolve(download(output)).catch(e=>note(e.message||'The file was not saved.',true));};
  el('share').onclick=async()=>{if(!output)return;try{await navigator.share({files:[output]});}catch(e){if(e.name!=='AbortError')note('Sharing failed. Use Save file instead.',true);}};
  function close(restore=true){if(job){note('Cancel export before closing.',true);return false;}stop();stopThumbs();loading?.abort();dropPending();dialog.close();if(restore)previousFocus?.focus();return true;}
  el('close').onclick=()=>close();el('addText').onclick=()=>{if(job)return;
    try{
      const l=addText(!!state.video,{kind:'slam',start:0,span:1.6,cues:[]});if(!l)return;
      stop();if(state.video)state.overlay=true;state.textId=l.id;
        clearResult();textControls();refresh();el('words').focus({preventScroll:true});el('words').select();
    }catch(e){note(e.message,true);}
  };
  el('stickers').onclick=()=>{if(close(false)){if(state.video)state.overlay=true;openStickers();}};dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
  return {open(){
    const id=getScene().id;
    if(id!==key){disposeVideo(state);key=id;}
    if(!states.has(id)){if(states.size>=12)states.delete(states.keys().next().value);states.set(id,{fx:new Map(),seconds:3,loop:'repeat',video:null});}
    state=states.get(id);t=0;clearResult();el('importStatus').textContent='';previousFocus=document.activeElement;dialog.showModal();rows();textControls();refresh();scrub();
  }};
}
