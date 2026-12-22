import {mountCoach,restore,timeline} from './player.js';
import {chapter,films,chapterFilm} from './chapter.js';

const menu=document.querySelector('.mc-menu');
const target=document.querySelector('.mc-class');
const picker=document.querySelector('#mc-picker');
let ctrl,storage;
try{storage=window.localStorage;}catch{}
const tabs=new Map();
for(const {name,section,films:group} of chapter){
  const row=document.createElement('section');
  const heading=document.createElement('h3');
  heading.textContent=section+'　'+name;
  row.append(heading);
  const options=document.createElement('optgroup');
  options.label=heading.textContent;
  for(const c of group){
    const link=document.createElement('a');
    link.href='#'+c.id;link.textContent=c.title;
    link.dataset.done=restore(c,storage).done;
    const {duration}=timeline(c);
    const clock=document.createElement('time');
    clock.textContent=Math.floor(duration/60)+':'+String(duration%60).padStart(2,'0');
    link.append(clock);row.append(link);
    link.addEventListener('click',()=>window.scrollTo(0,0));
    tabs.set(c.id,link);
    options.append(new Option(section+'　'+c.title,c.id));
  }
  menu.append(row);picker.append(options);
}
picker.onchange=()=>{location.hash=picker.value;};
function open(){
  ctrl?.destroy();
  const course=chapterFilm(location.hash.slice(1))||chapterFilm('dual');
  const next=films[films.indexOf(course)+1];
  picker.value=course.id;
  tabs.forEach((a,id)=>a.setAttribute('aria-current',id===course.id?'page':'false'));
  ctrl=mountCoach(target,course,{
    storage,onSave:s=>{tabs.get(course.id).dataset.done=s.done;},
    finishLabel:next?'다음 영상 · '+next.title:'',
    finish:next?()=>{location.hash=next.id;}:null
  });
  document.title=course.title+' · 그래프 이론 8장';
  window.scrollTo(0,0);
}
window.addEventListener('hashchange',open);
open();
