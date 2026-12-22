import {courses,courseFor,mountCoach,restore} from './player.js';

const menu=document.querySelector('.mc-menu');
const target=document.querySelector('.mc-class');
let ctrl,storage;
try{storage=window.localStorage;}catch{}
const labels=['쌍대 그래프','Euler 공식','Tree decomposition'];
const tabs=courses.map((c,j)=>{
  const a=document.createElement('a');
  a.href='#'+c.id;a.textContent=labels[j];
  a.dataset.done=restore(c,storage).done;
  menu.append(a);return a;
});
function open(){
  ctrl?.destroy();
  const course=courseFor(location.hash.slice(1))||courses[0],i=courses.indexOf(course);
  tabs.forEach((a,j)=>a.setAttribute('aria-current',i===j?'page':'false'));
  ctrl=mountCoach(target,course,{
    storage,onSave:s=>{tabs[i].dataset.done=s.done;},
    finishLabel:courses[i+1]?'다음 강의 · '+labels[i+1]:'',
    finish:courses[i+1]?()=>{location.hash=courses[i+1].id;}:null
  });
  document.title=course.title+' · 그래프 이론 8장';
  window.scrollTo(0,0);
}
window.addEventListener('hashchange',open);
open();
