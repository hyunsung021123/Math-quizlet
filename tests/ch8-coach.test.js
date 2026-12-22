import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {courses,choose,restore,contextOf} from '../app/coach/player.js';
import {inspectRoute} from '../app/coach/dual.js';
import {frame} from '../app/coach/board.js';
import {hints} from '../app/coach/hints.js';
import {buildTutorMessages} from '../shared/tutor-context.js';

const unit=JSON.parse(readFileSync(new URL('../content/kim-gt/ch8.json',import.meta.url)));
const flat=unit.parts.flatMap(part=>part.pages.map(page=>({page,part})));
const entityOf=id=>unit.entities.find(e=>e.id===id);

test('each coach has a source page and each stop has a hint and feedback for every choice',()=>{
  assert.deepEqual(courses.map(c=>c.id),['dual','euler','tree-decomp']);
  for(const c of courses){
    assert.ok(flat.some(f=>f.page.id==='p-ch8-'+c.id));
    for(const [i,s] of c.steps.entries()){
      assert.ok(s.title && s.text && s.why);
      if(!s.question)continue;
      assert.ok(hints[c.id][i]);
      assert.ok(s.correct===null || s.choices[s.correct]);
      assert.equal(s.choices.length,s.feedback.length);
      assert.ok(s.feedback.every(Boolean));
      if(!s.spots)continue;
      assert.equal(s.spots.length,s.choices.length);
      for(const [j,p] of s.spots.entries())if(p){
        const [x,y,r]=p;
        assert.ok(x>=r && x<=720-r && y>=r && y<=432-r);
        for(const q of s.spots.slice(j+1))if(q)assert.ok(Math.hypot(q[0]-x,q[1]-y)>=q[2]+r);
      }
    }
  }
});

test('geometry for every answer is finite and recoverable after seeking',()=>{
  const draw=(course,i,t,v,answers)=>{
    const calls=[];
    const ctx=new Proxy({canvas:{width:1440,height:864},globalAlpha:1},{
      get:(obj,k)=>obj[k]??((...args)=>{
        for(const n of args)if(typeof n==='number')assert.ok(Number.isFinite(n),course.id+' '+i+' '+k);
        calls.push([k,...args]);
      })
    });
    frame(ctx,course,i,t,v,answers);
    assert.ok(calls.some(([name])=>name==='lineTo'||name==='arc'||name==='roundRect'));
    return calls;
  };
  for(const c of courses){
    const answers={};
    for(const [i,s] of c.steps.entries()){
      for(const v of [null,...(s.choices||[]).keys()]){
        answers[i]=v;
        const end=draw(c,i,1,v,answers);
        for(const t of [0,.25,.5,.75])draw(c,i,t,v,answers);
        assert.deepEqual(draw(c,i,1,v,answers),end);
      }
    }
  }
});

test('the spur exercise checks endpoints, incidence, count, and contacts with a vertex',()=>{
  const u=[280,219],v=[566,218],good=[u,[200,260],[212,303],[277,309],u];
  assert.equal(inspectRoute(good),null);
  assert.equal(inspectRoute(good.toReversed()),null);
  assert.match(inspectRoute([u,v]),/테두리/);
  assert.match(inspectRoute([u,[220,275],u]),/가로질러/);
  assert.match(inspectRoute([u,[197,267],[205,311],[180,282],u]),/2번/);
  assert.match(inspectRoute([u,[244,278],u]),/꼭짓점/);
  assert.match(inspectRoute([u,[20,30]]),/양 끝/);
});

test('changing an earlier choice invalidates later results and context excludes future work',()=>{
  const state={index:5,answers:{0:1,2:2,5:1},done:true};
  choose(state,2,2);assert.equal(state.answers[5],1);
  choose(state,2,1);assert.deepEqual(state.answers,{0:1,2:1});assert.equal(state.done,false);
  const course=courses[0];
  const sel=contextOf(course,2,{...state.answers,5:1});
  assert.ok(!sel.includes(course.steps[5].question));
  const messages=buildTutorMessages({unit,flat,index:flat.findIndex(x=>x.page.id==='p-ch8-dual'),entityOf,
    selection:{text:sel},intent:'why'}).messages;
  assert.match(JSON.stringify(messages),/방금 고른 답 — 오른쪽 변/);
});

test('a corrupt local record never blocks a lesson or selects an invalid answer',()=>{
  const c=courses[0];
  assert.deepEqual(restore(c,{getItem:()=>'{'}),{index:0,answers:{},done:false});
  assert.deepEqual(restore(c,{getItem:()=>JSON.stringify({index:99,answers:{0:1,1:99,2:-1}})}),{index:0,answers:{0:1},done:false});
});
