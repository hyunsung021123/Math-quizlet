import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {courses,timeline,restore,contextOf} from '../app/coach/player.js';
import {inspectRoute} from '../app/coach/dual.js';
import {lines,paragraphs,pairs,pendant,faceCounts,drawDualFilm,duration} from '../app/coach/dual-film.js';
import {lessons} from '../app/films/ch8.js';
import {frame} from '../app/coach/board.js';

import {buildTutorMessages} from '../shared/tutor-context.js';

const unit=JSON.parse(readFileSync(new URL('../content/kim-gt/ch8.json',import.meta.url)));
const flat=unit.parts.flatMap(part=>part.pages.map(page=>({page,part})));
const entityOf=id=>unit.entities.find(e=>e.id===id);

test('each lecture starts from a definition and an application, with optional exploration outside its timeline',()=>{
  assert.deepEqual(courses.map(c=>c.id),['dual','euler','tree-decomp']);
  for(const c of courses){
    assert.ok(flat.some(f=>f.page.id==='p-ch8-'+c.id));
    assert.ok(c.definition && c.goal && c.extra.title);
    assert.equal(c.parts.length,3);
    assert.ok(c.parts.every(p=>p.name&&p.heading&&p.cues.length));
    assert.doesNotMatch(JSON.stringify(c.parts),/눌러|골라 봐|맞았어|건너뛰기|choices|question/);
  }
  assert.match(courses[0].definition,/각 면.*변마다.*쌍대 그래프/);
  assert.match(courses[0].goal,/차수.*2m/);
  assert.match(courses[1].goal,/K₅/);
  assert.match(courses[2].goal,/이웃한 bag/);
});

test('one continuous timeline synchronizes text and drawing across every boundary',()=>{
  for(const c of courses){
    const {at,starts,cues,duration}=timeline(c);
    assert.equal(starts[0],0);
    assert.equal(cues.at(-1).end,duration);
    starts.forEach((t,i)=>assert.equal(at(t).part,i));
    for(const [i,cue] of cues.entries()){
      assert.equal(cue.start,cues[i-1]?.end??0);
      assert.ok(cue.end>cue.start);
      assert.equal(at(cue.start).text,cue.text);
      assert.equal(at(cue.end-.01).progress,1);
      if(cue.scene===cues[i-1]?.scene)assert.equal(at(cue.start).progress,1);
    }
    assert.equal(at(duration).progress,1);
  }
});

test('geometry for every scene is finite and recoverable after seeking',()=>{
  const draw=(course,i,t)=>{
    const calls=[];
    const ctx=new Proxy({canvas:{width:1440,height:864},globalAlpha:1},{
      get:(obj,k)=>obj[k]??((...args)=>{
        for(const n of args)if(typeof n==='number')assert.ok(Number.isFinite(n),course.id+' '+i+' '+k);
        calls.push([k,...args]);
      })
    });
    frame(ctx,course,i,t);
    assert.ok(calls.some(([name])=>name==='lineTo'||name==='arc'||name==='roundRect'));
    return calls;
  };
  for(const c of courses){
    const scenes=timeline(c).cues.map(x=>x.scene);
    for(const v of c.extra.variants||[])scenes.push(v[0]);
    for(const scene of new Set(scenes)){
      const end=draw(c,scene,1);
      for(let j=0;j<20;j++)draw(c,scene,j/20);
      assert.deepEqual(draw(c,scene,1),end);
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

test('the film and tutor use the same current caption without future cues',()=>{
  const course=courses[0];
  const sel=contextOf(course,timeline(course).at(8));
  assert.ok(sel.includes('원래 변마다 양쪽 면에 해당하는 두 점을 이은 그래프를'));
  assert.ok(!sel.includes(course.parts[1].cues[0][2]));
  const messages=buildTutorMessages({unit,flat,index:flat.findIndex(x=>x.page.id==='p-ch8-dual'),entityOf,
    selection:{text:sel},intent:'why'}).messages;
  assert.match(JSON.stringify(messages),/원래 변마다 양쪽 면에 해당하는 두 점/);
});

test('progress safely rejects corrupt, stale or out-of-range playback data',()=>{
  const c=courses[0];
  const storage=value=>({getItem:()=>JSON.stringify(value)});
  assert.deepEqual(restore(c,{getItem:()=>'{'}),{time:0,done:false});
  assert.deepEqual(restore(c,storage({index:5,answers:{0:1}})),{time:0,done:false});
  assert.deepEqual(restore(c,storage({time:999,done:true})),{time:0,done:true});
  assert.deepEqual(restore(c,storage({time:16.5})),{time:16.5,done:false});
});

test('dual film and coach share the exact script, frame clock and artwork',()=>{
  const expected=[
    '평면에 교차 없이 그린 그래프 G에서 각 면을 점으로 바꾸고, 원래 변마다 양쪽 면에 해당하는 두 점을 이은 그래프를 쌍대 그래프 G*라고 한다.',
    '면의 길이는 그 면에 놓인 점의 차수와 같다. 평면 다중그래프의 변이 m개면 모든 면의 길이 합은 2m이다. 위쪽 면에 변을 하나 붙여도, 새 꼭짓점 x의 차수가 1이면 면은 늘지 않는다. 경계를 따라가면 x에서 같은 변으로 돌아온다. 이 변 하나가 같은 면의 길이에 2를 보탠다. 변의 양쪽이 같은 면이므로 쌍대 변은 a에서 a로 돌아오는 loop다. 두 끝을 모두 센다. 이 대응을 이용해 변이 m개일 때 모든 면의 길이 합이 2m임을 보인다.'
  ];
  assert.deepEqual(paragraphs,expected);
  assert.equal(lessons.dual.cues.join(' ').replaceAll('\n',' '),expected.join(' '));
  assert.equal(lessons.dual.render,drawDualFilm);
  assert.equal(courses[0].film,drawDualFilm);
  const movie=timeline(courses[0]);
  assert.equal(movie.duration,duration);
  for(const [start,s] of lines){
    const printed=[];
    const ctx=new Proxy({canvas:{width:1600,height:992},globalAlpha:1,fillText:str=>printed.push(str)},
      {get:(obj,key)=>obj[key]??(()=>{})});
    assert.equal(drawDualFilm(ctx,start),s);
    assert.equal(movie.at(start).text,s);
    for(const line of s.split('\n'))assert.ok(printed.includes(line));
  }
});

test('each dual edge crosses its primal edge once, including the loop contributing two ends to a',()=>{
  const side=([x,y],[u,v],[a,b])=>(u-x)*(b-y)-(v-y)*(a-x);
  const crosses=([a,b],[c,d])=>side(a,b,c)*side(a,b,d)<0 && side(c,d,a)*side(c,d,b)<0;
  const segments=p=>p.slice(1).map((q,i)=>[p[i],q]);
  const counts=[0,0,0];
  const all=[...pairs,pendant];
  all.forEach(([,ends,path],i)=>{
    ends.forEach(k=>counts[k]++);
    all.forEach(([edge,,other],j)=>{
      assert.equal(segments(path).filter(s=>crosses(s,edge)).length,Number(i===j));
      if(i<j)assert.ok(!segments(path).some(s=>segments(other).some(r=>crosses(s,r))));
    });
  });
  assert.deepEqual(faceCounts(34),[3,3,4]);
  assert.deepEqual(faceCounts(37),[4,3,4]);
  assert.deepEqual(counts,[5,3,4]);
  assert.deepEqual(faceCounts(duration),counts);
  assert.deepEqual(pendant[2][0],pendant[2].at(-1));
  assert.equal(counts.reduce((a,b)=>a+b),2*all.length);
});
