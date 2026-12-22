import dual from './dual.js';
import euler from './euler.js';
import tree from './tree.js';
import {frame,board} from './board.js';

export const courses=[dual,euler,tree];
export const courseFor=id=>courses.find(c=>c.id===id);
const fmt=n=>Math.floor(n/60)+':'+String(Math.floor(n)%60).padStart(2,'0');

// Cues synchronize the diagram with a sentence. Only arguments (parts)
// appear in navigation. No cue can block playback on user input.
export function timeline(course){
  let duration=0;
  const starts=[],cues=[];
  course.parts.forEach(({cues:lines},part)=>{
    starts.push(duration);
    lines.forEach(([scene,seconds,text],line)=>{
      const start=duration;
      duration+=seconds;
      cues.push({scene,start,end:duration,text,part,line});
    });
  });
  const at=time=>{
    const cue=cues.find(c=>time<c.end)??cues.at(-1);
    const fraction=Math.min(1,Math.max(0,(time-cue.start)/(cue.end-cue.start)));
    const hold=course.parts[cue.part].cues[cue.line-1]?.[0]===cue.scene;
    return {...cue,progress:hold?1:Math.min(1,fraction/.78)};
  };
  return {cues,starts,duration,at};
}
const key=c=>'mq:ch8:lecture:'+(c.film?'film-v2:':'v2:')+c.id;
export function restore(c,storage){
  const duration=timeline(c).duration;
  try{
    const {time,done}=JSON.parse(storage.getItem(key(c)));
    return {time:Number.isFinite(time)&&time>=0&&time<duration?time:0,done:done===true};
  }catch{return {time:0,done:false};}
}
export function contextOf(course,cue,extra=''){
  const part=course.parts[cue.part];
  if(course.film)return ['그래프 이론 §'+course.section+' · '+course.title,
    course.statements?.[cue.scene]?.heading??part.heading,'현재 자막 · '+cue.text.replace('\n',' '),
    course.id==='dual'?'위와 아래의 두 삼각형은 한 변을 공유하며 안쪽 두 면의 점은 a, b이고 바깥 면의 점은 c다.'+
      (cue.start>=29?' 위쪽 면 안에 붙인 변의 끝점 x는 차수가 1이다.':''):
      part.cues.slice(Math.max(0,cue.line-2),cue.line).map(row=>row[2]).join(' '),extra].filter(Boolean).join('\n');
  return ['그래프 이론 §'+course.section+' · '+course.title,course.definition,course.goal,
    part.heading,...part.cues.slice(0,cue.line+1).map(([, ,s])=>s),
    extra||'현재 설명 · '+cue.text].join('\n');
}
export function mountCoach(host,course,{ask,finish,finishLabel='본문으로',storage,onSave}={}){
  if(!storage)try{storage=window.localStorage;}catch{}
  const state=restore(course,storage);
  const {starts,duration,at}=timeline(course);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const ac=new AbortController();
  const listen=(el,ev,fn)=>el.addEventListener(ev,fn,{signal:ac.signal});
  host.classList.add('mqcoach');
  host.classList.toggle('mc-film',!!course.film);
  host.innerHTML=`
    <div class="mc-intro">
      <h2></h2><p class="mc-definition"></p><p class="mc-goal"></p>
    </div>
    <nav class="mc-outline" aria-label="강의 목차"></nav>
    <div class="mc-body">
      <div class="mc-media">
        <canvas width="1440" height="864" role="img"></canvas>
        <div class="mc-tools">
          <button type="button" data-do="play"></button>
          <input type="range" aria-label="재생 위치" min="0" step="0.1">
          <span class="mc-clock"></span>
          <select aria-label="재생 속도"><option value="0.75">0.75×</option><option value="1" selected>1×</option><option value="1.25">1.25×</option><option value="1.5">1.5×</option></select>
        </div>
      </div>
      <article class="mc-lesson"><h3></h3><div class="mc-copy"></div></article>
    </div>
    <details class="mc-extra">
      <summary></summary>
      <div class="mc-body">
        <div class="mc-media"><canvas width="1440" height="864" role="img"></canvas></div>
        <div class="mc-lesson"><p></p><div class="mc-variants"></div><p role="status"></p></div>
      </div>
    </details>
    <div class="mc-footer">
      <button type="button" data-do="ask"></button>
      <button type="button" data-do="finish"></button>
    </div>
    <label hidden class="mc-fallback">질문용 맥락<textarea readonly rows="5"></textarea></label>`;
  const $=s=>host.querySelector(s);
  const canvas=$('canvas'),ctx=canvas.getContext('2d',{alpha:false});
  const play=$('[data-do=play]'),speed=$('select'),range=$('input'),clock=$('.mc-clock');
  if(course.film){
    canvas.width=1600;canvas.height=992;
    $('.mc-intro').hidden=true;
    $('.mc-outline').hidden=true;
    $('article').hidden=true;
    canvas.setAttribute('aria-describedby','mc-caption');
    canvas.setAttribute('role','button');canvas.tabIndex=0;
    const caption=document.createElement('span');
    caption.id='mc-caption';caption.className='mc-sr';
    canvas.after(caption);
  }
  const info=$('.mc-copy'),details=$('details'),askBtn=$('[data-do=ask]');
  const askLabel=ask?'AI에 질문':'질문용 맥락 복사';
  const btn=(el,name,fn)=>{
    const b=document.createElement('button');b.type='button';b.textContent=name;
    el.append(b);listen(b,'click',fn);return b;
  };
  $('.mc-intro h2').textContent='§'+course.section+'  '+course.title;
  $('.mc-definition').textContent=course.definition;
  $('.mc-goal').textContent=course.goal;
  askBtn.textContent=askLabel;
  $('[data-do=finish]').hidden=!finish;
  $('[data-do=finish]').textContent=finishLabel;
  range.max=duration;
  let raf=0,playing=false,prev=0,current,copyTimer=0;
  const save=()=>{
    try{storage?.setItem(key(course),JSON.stringify(state));}catch{}
    onSave?.(state);
  };
  const tabs=course.parts.map((p,i)=>btn($('.mc-outline'),p.name,()=>{
    seek(starts[i]);save();
  }));
  function resetCopy(){
    clearTimeout(copyTimer);
    askBtn.textContent=askLabel;$('.mc-fallback').hidden=true;
  }
  function render(){
    const c=at(state.time);
    if(current?.part!==c.part){
      const p=course.parts[c.part];
      tabs.forEach((b,i)=>b.setAttribute('aria-current',i===c.part?'location':'false'));
      $('.mc-lesson h3').textContent=p.heading;
      info.replaceChildren(...p.cues.map(([, ,text])=>{
        const el=document.createElement('p');el.textContent=text;return el;
      }));
    }
    if(current?.start!==c.start){
      resetCopy();
      [...info.children].forEach((el,i)=>el.classList.toggle('mc-current',i===c.line));
      if(course.film)$('#mc-caption').textContent=c.text;
      else canvas.setAttribute('aria-label',c.text);
    }
    if(course.film){
      if(current?.time!==state.time)course.film(ctx,state.time);
      c.time=state.time;
    }else if(reduced.matches||(!playing&&state.time===c.start))c.progress=1;
    if(!course.film&&(current?.start!==c.start||current.progress!==c.progress)){
      frame(ctx,course,c.scene,c.progress);
    }
    current=c;
    range.value=state.time;
    const time=fmt(state.time)+' / '+fmt(duration);
    if(clock.textContent!==time){clock.textContent=time;range.setAttribute('aria-valuetext',time);}
    const label=playing?'일시 정지':state.time===duration?'다시 재생':state.time===0?'강의 재생':'이어 보기';
    if(play.textContent!==label){
      play.textContent=label;play.dataset.playing=playing;
      if(course.film)canvas.setAttribute('aria-label',course.title+' · '+label);
    }
  }
  function seek(time){
    state.time=Math.min(duration,Math.max(0,time));
    if(state.time===duration){state.done=true;playing=false;cancelAnimationFrame(raf);}
    render();
  }
  function pause(){
    cancelAnimationFrame(raf);playing=false;render();save();
  }
  function tick(now){
    const old=state.time;
    seek(old+Math.max(0,now-prev)*Number(speed.value)/1000);
    prev=now;
    if(Math.floor(old/5)!==Math.floor(state.time/5)||!playing)save();
    if(playing)raf=requestAnimationFrame(tick);
  }
  function toggle(){
    if(playing)return pause();
    details.open=false;
    playing=true;prev=performance.now();resetCopy();
    if(state.time>=duration)state.time=0;
    current=null;render();
    const body=$('.mc-body');
    const limit=host.closest('dialog')?.getBoundingClientRect().bottom??innerHeight;
    if(body.getBoundingClientRect().bottom>limit)body.scrollIntoView({block:'start'});
    raf=requestAnimationFrame(tick);
  }
  listen(play,'click',toggle);
  if(course.film){
    const media=$('.mc-media');
    if(media.requestFullscreen && document.fullscreenEnabled){
      const full=btn($('.mc-tools'),'⛶',async()=>{
        try{
          if(document.fullscreenElement)await document.exitFullscreen();
          else await media.requestFullscreen();
        }catch{full.hidden=true;}
      });
      full.className='mc-full';
      full.setAttribute('aria-label','전체 화면');
      listen(media,'fullscreenchange',()=>full.setAttribute('aria-label',document.fullscreenElement?'전체 화면 종료':'전체 화면'));
    }
    listen(canvas,'click',toggle);
    listen(canvas,'keydown',e=>{
      if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle();}
    });
  }
  listen(range,'input',()=>{seek(Number(range.value));save();});
  listen(document,'visibilitychange',()=>{if(document.hidden)pause();});
  listen(window,'pagehide',save);
  listen(host,'keydown',e=>{
    e.stopPropagation();
    if(e.altKey||e.metaKey||e.ctrlKey||e.target.matches('textarea,select,input'))return;
    const dir=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;
    if(dir){e.preventDefault();seek(state.time+5*dir);save();}
  });
  listen($('[data-do=finish]'),'click',()=>{pause();finish?.();});

  const extra=course.extra,aux=$('details canvas'),auxCtx=aux.getContext('2d',{alpha:false});
  const result=$('details [role=status]'),variants=$('.mc-variants');
  let showExtra,extraContext='';
  details.hidden=!extra;
  if(extra){
  $('summary').textContent='보충 · '+extra.title;
  $('details p').textContent=extra.intro;
  aux.setAttribute('aria-label',extra.intro);
  if(extra.sketch){
    let pointer=null,stroke=[];
    aux.classList.add('drawing');
    function redraw(){
      auxCtx.save();auxCtx.setTransform(2,0,0,2,0,0);
      const d=board(auxCtx);
      auxCtx.fillStyle=d.C.paper;auxCtx.fillRect(0,0,720,432);
      auxCtx.translate(-66,-28);auxCtx.scale(1.25,1.25);
      extra.sketch.draw(d);d.path(stroke,d.C.blue,6);
      auxCtx.restore();
    }
    function coords(e){
      const r=aux.getBoundingClientRect();
      return [((e.clientX-r.left)*720/r.width+66)/1.25,((e.clientY-r.top)*432/r.height+28)/1.25];
    }
    showExtra=()=>{pointer=null;stroke=[];extraContext=result.textContent='';resetCopy();redraw();};
    function example(){
      frame(auxCtx,course,'loop',1);
      extraContext=result.textContent=extra.result;resetCopy();
    }
    btn(variants,'지우기',showExtra);btn(variants,'예시 경로',example);
    listen(aux,'pointerdown',e=>{
      if(pointer!=null||e.button!==0)return;
      showExtra();pointer=e.pointerId;aux.setPointerCapture(pointer);
      stroke=[coords(e)];redraw();
    });
    listen(aux,'pointermove',e=>{
      if(pointer===e.pointerId){stroke.push(coords(e));redraw();}
    });
    listen(aux,'pointercancel',e=>{if(pointer===e.pointerId)showExtra();});
    listen(aux,'pointerup',e=>{
      if(pointer!==e.pointerId)return;
      pointer=null;stroke.push(coords(e));redraw();
      const issue=extra.sketch.check(stroke);
      if(issue)extraContext=result.textContent=issue;
      else example();
    });
  }else{
    let selected=0;
    showExtra=()=>{
      const [scene,label,body]=extra.variants[selected];
      frame(auxCtx,course,scene,1);result.textContent=body;extraContext=label+' · '+body;
      aux.setAttribute('aria-label',body);resetCopy();
      [...variants.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(selected===j)));
    };
    extra.variants.forEach(([,name],j)=>btn(variants,name,()=>{selected=j;showExtra();}));
  }
  listen(details,'toggle',()=>{resetCopy();if(details.open){pause();showExtra();}});
  }
  if(course.proof){
    const proof=document.createElement('details');
    proof.className='mc-extra mc-proof';
    course.proof.forEach((text,i)=>{
      const item=document.createElement(i?'p':'summary');
      item.textContent=text;proof.append(item);
    });
    details.after(proof);
    listen(proof,'toggle',()=>{if(proof.open)pause();});
  }
  listen(askBtn,'click',async()=>{
    pause();
    const note=details.open?[extra.title,extra.intro,extraContext].join('\n'):'';
    const context=contextOf(course,current,note);
    if(ask)return ask(context);
    const prompt=context+'\n위 설명에서 결론이 따라오는 이유를 같은 그림과 기호로 설명해 줘.';
    try{
      await navigator.clipboard.writeText(prompt);
      if(ac.signal.aborted)return;
      askBtn.textContent='복사 완료';copyTimer=setTimeout(resetCopy,2200);
    }catch{
      $('.mc-fallback').hidden=false;
      const el=$('textarea');el.value=prompt;el.focus();el.select();
    }
  });
  render();
  document.fonts?.ready.then(()=>{if(!ac.signal.aborted){current=null;render();}});
  return {play(){if(!playing)toggle();},destroy(){save();ac.abort();cancelAnimationFrame(raf);clearTimeout(copyTimer);host.replaceChildren();}};
}
