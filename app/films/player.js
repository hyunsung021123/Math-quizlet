import { lessons, renderFilm } from './ch8.js';
import { md, escapeHtml as esc } from '../render/markup.js';

const seconds = n => Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0');

export function filmHTML(page) {
  if (!page.id?.startsWith('p-ch8-')) return '';
  const id=page.id.slice('p-ch8-'.length);
  if (!id || !Object.hasOwn(lessons,id)) return '';
  const { title, duration, cues, cueStarts, sections } = lessons[id];
  return `<figure class="proof-film" data-film="${esc(id)}" aria-label="${esc(title)}">
    <div class="film-stage">
      <canvas width="1500" height="930" role="img" aria-label="${esc(title)}"></canvas>
      <div class="film-controls">
        <button type="button" data-play aria-label="재생">▶</button>
        <input aria-label="재생 위치" type="range" min="0" max="${duration}" step="0.05" value="0">
        <span data-time>0:00 / ${seconds(duration)}</span>
        <select aria-label="재생 속도"><option value=".75">0.75×</option><option selected value="1">1×</option><option value="1.25">1.25×</option><option value="1.5">1.5×</option><option value="2">2×</option></select>
        <button type="button" data-full aria-label="전체 화면" title="전체 화면">⛶</button>
      </div>
    </div>
    <details class="film-text"><summary title="자막으로 읽기">자막</summary>
      ${cues.map((s,j)=>`<button type="button" data-cue="${cueStarts[j]}"><span>${seconds(cueStarts[j])}</span>${esc(s.replace('\n',' '))}</button>`).join('')}
    </details>
  </figure>
  <div class="film-notes" aria-label="영상의 정의와 논증">
    ${sections.map(({start,heading,body})=>`<section class="film-section">
      <h3><button type="button" data-film-time="${start}" aria-label="${esc(heading)} 영상 ${seconds(start)}부터 재생">
        <span>${esc(heading)}</span><time>${seconds(start)}</time>
      </button></h3>
      <div class="prose">${md(body)}</div>
    </section>`).join('')}
  </div>`;
}

// One clock per page. A user pause survives scrolling past another movie.
export function mountFilms(card, start=0) {
  const roots = [...card.querySelectorAll('[data-film]')];
  if (!roots.length) return null;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let active, raf, prev, manual, gone = false;
  const items = roots.map(root => {
    const id=root.dataset.film, {duration,sections}=lessons[id];
    const jumps=[...root.nextElementSibling.querySelectorAll('[data-film-time]')];
    let current=-1;
    const find=sel=>root.querySelector(sel);
    const stage=find('.film-stage'), canvas=find('canvas'), play=find('[data-play]');
    const seek=find('input'), speed=find('select'), full=find('[data-full]'), clock=find('[data-time]');
    const ctx=canvas.getContext('2d',{alpha:false});
    const m={stage, time:start, duration, paused:motion.matches||id==='dual', ratio:0, speed};
    m.paint=()=>{
      const caption=renderFilm(ctx,id,m.time,!document.fullscreenElement);
      seek.style.setProperty('--played', (100*m.time/duration) + '%');
      const section=sections.findLastIndex(x=>x.start<=m.time);
      if(current!==section){
        current=section;
        jumps.forEach((b,j)=>b.setAttribute('aria-current', j===section?'time':'false'));
        canvas.setAttribute('aria-label', sections[current].heading);
      }
      if(id==='dual' && canvas.getAttribute('aria-label')!==caption)canvas.setAttribute('aria-label',caption);
      seek.value=m.time;
      clock.textContent=seconds(m.time)+' / '+seconds(duration);
      seek.setAttribute('aria-valuetext',clock.textContent);
    };
    m.icon=()=>{
      const done=m.time>=duration, running=active===m;
      play.textContent=done?'↻':running?'Ⅱ':'▶';
      play.title=done?'다시 보기':running?'일시 정지':'재생';
      play.setAttribute('aria-label',play.title);
    };
    function toggle(){
      if(m.time>=duration)m.time=0;
      m.paused=active===m;
      manual=m.paused?null:m;
      measure();
      m.paint();
    }
    canvas.onclick=play.onclick=toggle;
    seek.oninput=()=>{
      m.time=Number(seek.value);
      m.paint(); m.icon(); choose();
    };
    for(const b of [...jumps,...root.querySelectorAll('[data-cue]')])b.onclick=()=>{
      m.time=Number(b.dataset.cue ?? b.dataset.filmTime); m.paused=false; manual=m;
      stage.scrollIntoView({block:'center'}); m.paint(); measure();
    };
    if(!stage.requestFullscreen || !document.fullscreenEnabled)full.hidden=true;
    full.onclick=async()=>{
      try {
        if(document.fullscreenElement)await document.exitFullscreen();
        else await stage.requestFullscreen();
      }catch{full.hidden=true;}
    };
    stage.onfullscreenchange=()=>{
      m.paint();
      full.title=document.fullscreenElement?'전체 화면 종료':'전체 화면';
      full.setAttribute('aria-label',full.title);
    };
    stage.onkeydown=e=>e.stopPropagation();
    m.paint();m.icon();
    return m;
  });
  function tick(now){
    if(!active||gone)return;
    if(!card.isConnected){destroy();return;}
    const m=active;
    // The frame timestamp can precede a click or play event in the same frame.
    const elapsed=Math.max(0,Math.min(.15,(now-prev)/1000));
    m.time=Math.min(m.duration,m.time+elapsed*Number(m.speed.value));
    prev=now;
    m.paint();
    if(m.time>=m.duration){m.paused=true;manual=null;choose();}
    else raf=requestAnimationFrame(tick);
  }
  function choose(){
    if(gone)return;
    if(manual && manual.ratio===0)manual=null;
    let next;
    if(!document.hidden){
      const best=manual || items.filter(m=>m.ratio>=.65).sort((a,b)=>b.ratio-a.ratio)[0];
      if(best&&!best.paused&&best.time<best.duration)next=best;
    }
    if(next===active)return;
    cancelAnimationFrame(raf);active=next;
    items.forEach(m=>m.icon());
    if(active){prev=performance.now();raf=requestAnimationFrame(tick);}
  }
  // The site has a sticky header, a mobile chapter rail and a fixed footer.
  // Do not run a new lesson until its last subtitle line can actually be read.
  let measuring;
  function measure(){
    const fullscreen=document.fullscreenElement;
    const top=(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sticky-h'))||108)
      +(innerWidth<=960?54:0);
    const bottom=document.getElementById('deckNav')?.getBoundingClientRect().top||innerHeight;
    for(const m of items){
      if(fullscreen){m.ratio=fullscreen===m.stage?1:0;continue;}
      const r=m.stage.querySelector('canvas').getBoundingClientRect();
      const covered=top;
      const visible=Math.max(0,Math.min(bottom,r.bottom)-Math.max(covered,r.top));
      m.ratio=!r.height || (r.bottom-0.02*r.height>bottom && manual!==m) ? 0 : visible/(r.height||1);
    }
    choose();
  }
  function schedule(){cancelAnimationFrame(measuring);measuring=requestAnimationFrame(measure);}
  const observer=new ResizeObserver(schedule);
  observer.observe(card);
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule);
  document.addEventListener('fullscreenchange',schedule);
  measure();
  document.addEventListener('visibilitychange',choose);
  function destroy(){
    gone=true;cancelAnimationFrame(raf);observer.disconnect();
    cancelAnimationFrame(measuring);
    window.removeEventListener('scroll',schedule);
    window.removeEventListener('resize',schedule);
    document.removeEventListener('fullscreenchange',schedule);
    document.removeEventListener('visibilitychange',choose);
  }
  return {destroy};
}
