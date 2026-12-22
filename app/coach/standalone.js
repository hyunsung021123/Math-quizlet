import {courses,courseFor,mountCoach,restore} from './player.js';

const menu=document.querySelector('.mc-menu');
const target=document.querySelector('.mc-class');
const finish=document.querySelector('.mc-finish');
let ctrl,storage;
try{storage=window.localStorage;}catch{}
const tabs=courses.map((c,j)=>{
  const a=document.createElement('a');
  a.href='#'+c.id;
  a.textContent=['쌍대 그래프','Euler 공식','Tree decomposition'][j];
  a.dataset.done=restore(c,storage).done;
  menu.append(a);return a;
});
function open(){
  ctrl?.destroy();
  const course=courseFor(location.hash.slice(1))||courses[0], i=courses.indexOf(course);
  finish.hidden=true;
  tabs.forEach((a,j)=>a.setAttribute('aria-current',i===j?'page':'false'));
  ctrl=mountCoach(target,course,{
    storage,
    onSave:s=>{tabs[i].dataset.done=s.done;finish.hidden=true;},
    finishLabel:i===2?'수업 마치기':'다음 수업',
    finish:()=>{
      if(i<2){location.hash=courses[i+1].id;return;}
      finish.hidden=false;
      finish.querySelector('h2').textContent=tabs.every(a=>a.dataset.done==='true')?'세 수업을 마쳤어.':'이번 수업을 마쳤어.';
      finish.scrollIntoView({block:'nearest'});
    }
  });
  document.title=course.title+' · 그래프 이론 8장';
  window.scrollTo(0,0);
}
window.addEventListener('hashchange',open);
open();
