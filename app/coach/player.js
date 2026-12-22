import {hints} from './hints.js';
import dual from './dual.js';
import euler from './euler.js';
import tree from './tree.js';
import {frame,board} from './board.js';

export const courses = [dual,euler,tree];
export const courseFor = id => courses.find(c => c.id === id);
const icons = {
  again:'M4 10a8 8 0 1 1 1.5 7 M4 4v6h6',
  start:'M7 4l12 8-12 8z', pause:'M8 5v14 M16 5v14',
  ask:'M21 11a8 8 0 0 1-8 8H8l-5 3 1.4-6A9 9 0 1 1 21 11Z M8 10h8 M8 14h5',
  copy:'M9 8H20V21H9Z M15 5V3H4V16H6',
  down:'M6 9l6 6 6-6', close:'M6 6l12 12 M6 18 18 6',
  book:'M12 6C8 3 4 4 2 5v14c3-1 6-1 10 1 4-2 7-2 10-1V5c-2-1-6-2-10 1v14',
  list:'M9 6h12 M9 12h12 M9 18h12 M3 6h1 M3 12h1 M3 18h1'
};
const icon=k=>'<svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[k]+'"/></svg>';
const pad=n=>String(n).padStart(2,'0');
function positionKey(course){return 'mq:ch8:coach:v1:'+course.id;}
export function restore(course,storage){
  const result={index:0,answers:{},done:false};
  try{
    const data=JSON.parse(storage.getItem(positionKey(course)));
    if(!data)return result;
    if(Number.isInteger(data.index)&&course.steps[data.index])result.index=data.index;
    course.steps.forEach((s,i)=>{
      const v=data.answers?.[i];
      if(Number.isInteger(v)&&s.choices?.[v])result.answers[i]=v;
    });
    result.done=data.done===true;
  }catch{}
  return result;
}
export function contextOf(course,index,answers,more=false){
  const s=course.steps[index];
  const rows=['그래프 이론 §'+course.section+' · '+course.title, '현재 장면 '+(index+1)+'/'+course.steps.length+' · '+s.title,s.text];
  for(const [k,step] of course.steps.entries()){
    if(k>index)break;
    const v=answers[k];
    if(!step.question)continue;
    if(k===index)rows.push(step.question,step.choices.join(' / '));
    if(v!=null)rows.push((k===index?'방금 고른 답':'앞서 선택한 내용 · '+step.title)+' — '+step.choices[v],step.feedback[v]);
  }
  if(more)rows.push(s.why);
  return rows.join('\n');
}

// Step changes invalidate any later choices made under different premises.
export function choose(state,i,v){
  if(state.answers[i]!==v){
    for(const k of Object.keys(state.answers))if(+k>i)delete state.answers[k];
    state.answers[i]=v;state.done=false;
  }
}
export function mountCoach(host,course,{ask,finish,finishLabel='수업 마치기',storage,onSave}={}){
  if(!storage)try{storage=window.localStorage;}catch{}
  const state=restore(course,storage), steps=course.steps;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const ac=new AbortController();
  const listen=(el,ev,fn)=>el.addEventListener(ev,fn,{signal:ac.signal});
  host.classList.add('mqcoach');
  host.innerHTML=`
    <div class="mc-toolbar">
      <div class="mc-pick">${icon('list')}<select aria-label="장면 선택"></select>${icon('down')}</div>
      <strong class="mc-count"></strong>
    </div>
    <div class="mc-road"></div>
    <div class="mc-body">
      <div class="mc-media">
        <canvas width="1440" height="864" role="img"></canvas>
        <div class="mc-sketch" hidden>
          <button data-do="draw" aria-pressed="false">직접 그리기</button>
          <span role="status"></span>
        </div>
        <div class="mc-tools">
          <button data-do="again">${icon('again')}다시 보기</button>
          <button data-do="auto" aria-pressed="false"></button>
          <label class="mc-speed"><select aria-label="재생 속도"><option value="0.75">0.75×</option><option value="1" selected>1×</option><option value="1.25">1.25×</option><option value="1.5">1.5×</option></select>${icon('down')}</label>
        </div>
      </div>
      <div class="mc-lesson">
        <div class="mc-kicker"></div>
        <h2 tabindex="-1"></h2>
        <p class="mc-text"></p>
        <div class="mc-quiz">
          <p class="mc-q"></p><div class="mc-choices"></div>
          <button data-do="hint" aria-expanded="false">힌트 보기</button>
          <div class="mc-hint" hidden></div>
          <div class="mc-answer" role="status"></div>
        </div>
        <details class="mc-why"><summary>${icon('book')}<span>조금 더 자세히</span>${icon('down')}</summary><p></p></details>
      </div>
    </div>
    <div class="mc-footer">
      <button class="mc-ask" data-do="ask">${ask?icon('ask')+'AI에 질문':icon('copy')+'질문용 맥락 복사'}</button>
      <div class="mc-buttons"><button data-do="prev">이전</button><button data-do="next" class="mc-primary"></button></div>
    </div>
    <div hidden class="mc-fallback"><label>아래 글을 복사해 AI에게 질문하세요.<textarea readonly rows="5"></textarea></label></div>`;
  const $=s=>host.querySelector(s);
  const canvas=$('canvas'), ctx=canvas.getContext('2d',{alpha:false});
  const picker=$('.mc-pick select'), speed=$('.mc-speed select'), heading=$('h2');
  const back=$('[data-do=prev]'), next=$('[data-do=next]'), auto=$('[data-do=auto]');
  const why=$('details'), feedback=$('.mc-answer'), options=$('.mc-choices');
  const hint=$('[data-do=hint]'),clue=$('.mc-hint');
  function hintOpen(show){
    clue.hidden=!show;
    hint.textContent=show?'힌트 접기':'힌트 보기';
    hint.setAttribute('aria-expanded',String(show));
  }
  listen(hint,'click',()=>{play(false);hintOpen(clue.hidden);});
  const save=()=>{
    try{storage?.setItem(positionKey(course),JSON.stringify(state));}catch{}
    onSave?.(state);
  };
  let raf=0, advance=0, copied=0, playing=false, lastT=0;
  const bars=steps.map((s,j)=>{
    picker.add(new Option(pad(j+1)+'   '+s.title,j));
    const b=document.createElement('button');
    b.type='button'; b.title=s.title;b.setAttribute('aria-label',(j+1)+'번째 장면 · '+s.title);
    listen(b,'click',()=>go(j));$('.mc-road').append(b);return b;
  });
  const step=()=>steps[state.index];
  const value=()=>state.answers[state.index]??null;
  const paint=t=>{lastT=t;frame(ctx,course,state.index,t,value(),state.answers);};
  function motion(){
    cancelAnimationFrame(raf);
    if(reduced.matches)return paint(1);
    const start=performance.now(),len=(step().ms||1600)/Number(speed.value);
    function tick(now){
      const t=Math.min(1,Math.max(0,(now-start)/len));
      paint(t);
      if(t<1)raf=requestAnimationFrame(tick);
    }
    tick(start);
  }
  function play(on){
    clearTimeout(advance); playing=on;
    auto.setAttribute('aria-pressed',String(on));
    auto.innerHTML=on?icon('pause')+'자동 멈춤':icon('start')+'자동 진행';
    if(!on)return;
    // Leave a fresh question on screen. A deliberate resume can continue
    // after answering or examining feedback, even after an incorrect guess.
    if(step().question && value()==null)return play(false);
    const wait=Math.max(5700,step().text.length*98+1200,(step().ms||1600)+2800);
    advance=setTimeout(()=>{
      if(state.index===steps.length-1)return play(false);
      go(state.index+1,true);
    },wait/Number(speed.value));
  }
  function showFeedback(){
    const s=step(),v=value();
    feedback.hidden=v==null;
    const waiting=s.question && v==null;
    auto.disabled=!!waiting;
    auto.title=waiting?'답을 고른 뒤 자동 진행할 수 있어요':'다음 질문에서 자동으로 멈춥니다';
    next.classList.toggle('mc-skip',!!waiting);
    next.textContent=waiting?'건너뛰기':state.index===steps.length-1?finishLabel:'다음 장면';
    canvas.classList.toggle('can-pick',!!s.spots && (v==null || course.id==='dual'));
    hint.hidden=!s.question;
    hintOpen(false);
    clue.textContent=hints[course.id]?.[state.index]||'';
    if(v==null){feedback.textContent='';return;}
    const correct=s.correct===v, experiment=s.correct==null;
    feedback.className='mc-answer '+(experiment?'try':correct?'good':'miss');
    const title=document.createElement('b');
    title.textContent=experiment?'관찰':correct?'맞았어':'다시 생각해 봐';
    feedback.replaceChildren(title,' '+s.feedback[v]);
    [...options.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(j===v)));
  }
  const sketch=$('.mc-sketch'), drawBtn=$('[data-do=draw]'), guide=$('.mc-sketch span');
  let drawing=false,stroke=[],pointer=null;
  function leaveSketch(){
    drawing=false;pointer=null;stroke=[];
    drawBtn.setAttribute('aria-pressed','false');drawBtn.textContent='직접 그리기';
    canvas.classList.remove('drawing');
    guide.textContent='가지에 대응하는 변을 손으로 그려 봐.';
    speed.disabled=false;
  }
  function redraw(){
    ctx.save();ctx.setTransform(2,0,0,2,0,0);
    const d=board(ctx);
    ctx.fillStyle=d.C.paper;ctx.fillRect(0,0,720,432);
    ctx.translate(-66,-28);ctx.scale(1.25,1.25);
    step().sketch.draw(d);
    d.path(stroke,d.C.blue,6);
    ctx.restore();
  }
  listen(drawBtn,'click',()=>{
    if(drawing){leaveSketch();showFeedback();motion();return;}
    play(false);cancelAnimationFrame(raf);drawing=true;
    speed.disabled=true;auto.disabled=true;
    drawBtn.textContent='그리기 닫기';drawBtn.setAttribute('aria-pressed','true');
    canvas.classList.add('drawing');
    guide.textContent='u나 v에서 출발해 주황색 가지만 한 번 건너고 u나 v에서 끝내 봐.';
    redraw();
  });
  function coords(e){
    const r=canvas.getBoundingClientRect();
    return [((e.clientX-r.left)*720/r.width+66)/1.25,((e.clientY-r.top)*432/r.height+28)/1.25];
  }
  listen(canvas,'pointerdown',e=>{
    if(!drawing||pointer!=null||e.button!==0)return;
    pointer=e.pointerId;canvas.setPointerCapture(pointer);
    stroke=[coords(e)];redraw();
  });
  listen(canvas,'pointermove',e=>{
    if(pointer===e.pointerId){stroke.push(coords(e));redraw();}
  });
  listen(canvas,'pointercancel',e=>{
    if(pointer===e.pointerId){pointer=null;stroke=[];redraw();}
  });
  listen(canvas,'pointerup',e=>{
    if(pointer!==e.pointerId)return;
    pointer=null;stroke.push(coords(e));redraw();
    const issue=step().sketch.check(stroke);
    if(issue){guide.textContent=issue;return;}
    pick(step().correct);
    guide.textContent='양 끝과 교차 횟수가 맞아. 같은 조건을 만족하는 경로를 다시 그렸어.';
  });
  function pick(v){
    leaveSketch();
    play(false);choose(state,state.index,v);
    resetCopy();showFeedback();save();motion();
  }
  function resetCopy(){
    clearTimeout(copied);$('.mc-fallback').hidden=true;
    if(!ask)$('.mc-ask').innerHTML=icon('copy')+'질문용 맥락 복사';
  }
  function go(index,continuing=false,first=false){
    if(!steps[index])return;
    leaveSketch();state.index=index;
    const s=step();
    sketch.hidden=!s.sketch;resetCopy();
    picker.value=String(index);
    $('.mc-count').textContent=pad(index+1)+' / '+pad(steps.length);
    bars.forEach((bar,j)=>{
      bar.classList.toggle('past',j<index);
      bar.setAttribute('aria-current',j===index?'step':'false');
    });
    $('.mc-kicker').textContent='§'+course.section+'   ·   '+course.title;
    heading.textContent=s.title;
    $('.mc-text').textContent=s.text;
    why.open=false;$('.mc-why p').textContent=s.why;
    $('.mc-quiz').hidden=!s.question;
    $('.mc-q').textContent=s.question||'';
    options.replaceChildren();
    if(s.question)s.choices.forEach((name,j)=>{
      const btn=document.createElement('button');btn.type='button';
      btn.textContent=name;btn.setAttribute('aria-pressed','false');
      btn.onclick=()=>pick(j);options.append(btn);
    });
    showFeedback();
    canvas.setAttribute('aria-label',s.title+' · '+s.text);

    back.disabled=index===0;

    play(continuing && !s.question && index<steps.length-1);
    if(!first)save();
    motion();
    if(!first){
      heading.focus({preventScroll:true});
      if(host.getBoundingClientRect().top < -25)host.scrollIntoView({block:'start'});
    }
  }
  function forward(){
    if(state.index<steps.length-1)return go(state.index+1);
    play(false);state.done=true;save();
    if(finish)finish();else go(0);
  }
  listen(back,'click',()=>go(state.index-1));
  listen(next,'click',forward);
  listen(picker,'change',()=>go(Number(picker.value)));
  listen(canvas,'click',e=>{
    const rect=canvas.getBoundingClientRect(),x=(e.clientX-rect.left)*720/rect.width,y=(e.clientY-rect.top)*432/rect.height;
    if(step().spots && (value()==null || course.id==='dual')){
      const j=step().spots.findIndex(p=>p && Math.hypot(x-p[0],y-p[1])<=p[2]);
      if(j>=0)pick(j);
    }
  });
  listen(auto,'click',()=>{
    if(playing)return play(false);
    if(step().question && value()==null)return;
    if(state.index===steps.length-1)return go(0,true);
    play(true);
  });
  listen(speed,'change',()=>{if(playing)play(true);motion();});
  listen($('[data-do=again]'),'click',()=>{play(false);if(drawing){stroke=[];redraw();}else motion();});
  listen(why,'toggle',()=>{if(why.open)play(false);});
  listen(document,'visibilitychange',()=>{if(document.hidden)play(false);});
  listen(host,'keydown',e=>{
    e.stopPropagation();
    if(e.altKey||e.metaKey||e.ctrlKey||e.target.matches('textarea,select,input'))return;
    if(e.key==='ArrowLeft'){e.preventDefault();go(state.index-1);}
    if(e.key==='ArrowRight'&&state.index<steps.length-1){e.preventDefault();go(state.index+1);}
  });
  listen($('.mc-ask'),'click',async()=>{
    play(false);
    const context=contextOf(course,state.index,state.answers,why.open) + (clue.hidden?'':'\n이미 본 힌트 · '+clue.textContent) + (drawing?'\n그리기 · '+guide.textContent:'');
    if(ask)return ask(context);
    const prompt=context+'\n이 장면에서 가장 헷갈리기 쉬운 부분을 지금 쓰는 그림과 기호로 설명해 줘. 아직 답을 고르지 않았다면 먼저 힌트만 줘.';
    try{
      await navigator.clipboard.writeText(prompt);
      $('.mc-ask').textContent='복사했어요';copied=setTimeout(resetCopy,2200);
    }catch{
      $('.mc-fallback').hidden=false;
      const el=$('textarea');el.value=prompt;el.focus();el.select();
    }
  });
  go(state.index,false,true);
  document.fonts?.ready.then(()=>{if(!ac.signal.aborted&&!drawing)paint(lastT);});
  return {destroy(){ac.abort();clearTimeout(copied);clearTimeout(advance);cancelAnimationFrame(raf);host.replaceChildren();}};
}
