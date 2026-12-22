import {mountCoach} from './player.js';
import {chapterFilm} from './chapter.js';

// The trigger sits outside the annotated card. Its layout and all legacy
// film anchors stay in place, including when the tutor is opened.
export function offerCoach(card,pageId,openTutor){
  const lesson=chapterFilm(pageId.replace(/^p-ch8-/,''));
  if(!lesson?.extra)return null;
  const trigger=document.createElement('button');
  trigger.type='button';trigger.className='mc-open';
  trigger.textContent='영상과 보충 그림 · '+lesson.title;
  trigger.setAttribute('aria-haspopup','dialog');
  card.before(trigger);
  const dialog=document.createElement('dialog');
  dialog.className='mc-dialog';
  dialog.setAttribute('aria-label',lesson.title+' 과외 수업');
  dialog.innerHTML='<div class="mc-top"><strong>그래프 이론 &nbsp; / &nbsp; 8장</strong><button type="button">본문으로 돌아가기</button></div><div class="mc-slot"></div>';
  document.body.append(dialog);
  let ctrl;
  function stop(){ctrl?.destroy();ctrl=null;}
  function close(){stop();dialog.close();}
  dialog.oncancel=stop;
  dialog.querySelector('button').onclick=close;
  dialog.onkeydown=e=>e.stopPropagation();
  trigger.onclick=()=>{
    const play=card.querySelector('[data-play]');
    if(play?.getAttribute('aria-label')==='일시 정지')play.click();
    stop();
    dialog.showModal();
    ctrl=mountCoach(dialog.querySelector('.mc-slot'),lesson,{
      finishLabel:'본문으로',finish:close,
      ask(text){close();openTutor({text,blockId:null});}
    });
    dialog.scrollTop=0;
    if(lesson.film)ctrl.play();
  };
  return {destroy(){stop();dialog.remove();trigger.remove();}};
}
