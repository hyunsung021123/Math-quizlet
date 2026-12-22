import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chapter,films} from '../app/coach/chapter.js';
import {timeline,contextOf} from '../app/coach/player.js';
import {lessons} from '../app/films/ch8.js';

const unit=JSON.parse(readFileSync(new URL('../content/kim-gt/ch8.json',import.meta.url)));

test('each source page appears once in the same section and order, with the same clock',()=>{
  assert.deepEqual(chapter.map(g=>g.films.map(f=>f.id)),unit.parts.map(g=>g.pages.map(p=>p.id.slice(6))));
  assert.equal(new Set(films.map(c=>c.id)).size,Object.keys(lessons).length);
  for(const c of films){
    const l=lessons[c.id],movie=timeline(c);
    assert.equal(movie.duration,l.duration,c.id);
    assert.deepEqual(movie.starts,l.sections.map(s=>s.start),c.id);
    assert.deepEqual(movie.cues.map(q=>q.start),l.cueStarts,c.id);
    assert.deepEqual(movie.cues.map(q=>q.text),l.cues,c.id);
    assert.ok(c.parts.every(p=>p.cues.length),c.id);
    for(const q of movie.cues){
      const context=contextOf(c,q);
      assert.ok(context.includes(q.text.replace('\n',' ')),c.id);
      assert.equal(context.includes('두 삼각형은 한 변을 공유'),c.id==='dual',c.id);
      assert.doesNotMatch(q.text,/클릭|눌러|정답을|골라 봐|다음 단계로/);
      // Gross regressions only. Reading mathematical notation needs visual review.
      assert.ok(q.text.replace(/\s/g,'').length<=9*(q.end-q.start),c.id+' '+q.text);
    }
  }
});

test('on forward and backward seeks, the active subtitle is actually painted in the movie',()=>{
  for(const c of films){
    const movie=timeline(c);
    const printed=[];
    const ctx=new Proxy({canvas:{width:390,height:242},globalAlpha:1,fillText:s=>printed.push(s)},
      {get:(target,k)=>target[k]??(()=>{})});
    for(const cue of movie.cues.toReversed()){
      for(const time of [cue.end-.001,cue.start]){
        printed.length=0;
        assert.equal(c.film(ctx,time),cue.text,c.id+' '+time);
        for(const line of cue.text.split('\n'))assert.ok(printed.includes(line),c.id+' '+time+' '+line);
      }
    }
  }
});

test('dual example distinguishes appearance of a leaf, both traversals, and two ends at a',()=>{
  const movie=timeline(films.find(c=>c.id==='dual'));
  assert.match(movie.at(30).text,/차수가 1/);
  assert.match(movie.at(36).text,/같은 변으로 돌아온다/);
  assert.match(movie.at(44).text,/두 끝을 모두/);
  const labels=[];
  const ctx=new Proxy({canvas:{width:1000,height:620},globalAlpha:1,fillText:s=>labels.push(s)},
    {get:(target,k)=>target[k]??(()=>{})});
  for(const [t,result,n] of [[37,'3 + 1 = 4',1],[39,'3 + 2 = 5',1],[44.9,'3 + 2 = 5',2]]){
    labels.length=0;
    lessons.dual.render(ctx,t);
    assert.equal(labels.filter(s=>s===result).length,n,t+' seconds');
  }
});

test('every assigned result has an identified statement on the correct page and in the player',()=>{
  const resultKinds=new Set(['theorem','lemma','corollary','proposition','conjecture']);
  const source=new Map(unit.entities.filter(e=>resultKinds.has(e.kind)).map(e=>[e.id,e]));
  const covered=new Set();
  for(const page of unit.parts.flatMap(p=>p.pages)){
    const id=page.id.slice(6),lesson=lessons[id],course=films.find(f=>f.id===id);
    const refs=page.blocks.filter(b=>b.type==='statement'&&source.has(b.ref)).map(b=>b.ref);
    const actual=new Set();
    for(const [index,{ref,heading}] of Object.entries(lesson.statements)){
      assert.ok(source.has(ref),ref);
      assert.doesNotMatch(source.get(ref).statement,/\.replace\(/);
      assert.match(heading,source.get(ref).kind==='conjecture'?/추측/:/8\.\d+/);
      const j=Number(index),time=lesson.cueStarts[j],cue=timeline(course).at(time);
      assert.equal(cue.text,lesson.cues[j]);
      assert.ok(contextOf(course,cue).includes(heading));
      assert.doesNotMatch(cue.text,/^\[|해 보자|살펴보자|알아보자/);
      const painted=[];
      const ctx=new Proxy({canvas:{width:1000,height:620},globalAlpha:1,fillText:s=>painted.push(s)},
        {get:(target,k)=>target[k]??(()=>{})});
      course.film(ctx,time);
      assert.ok(painted.includes(heading),ref+' '+heading);
      for(const line of cue.text.split('\n'))assert.ok(painted.includes(line),ref);
      actual.add(ref);covered.add(ref);
    }
    assert.deepEqual(actual,new Set(refs),id);
    if(lesson.motionStarts){
      assert.equal(lesson.sceneStarts.length,lesson.motionStarts.length,id);
      lesson.motionStarts.forEach((start,i)=>{
        assert.ok(start>=lesson.sceneStarts[i]&&start<(lesson.sceneStarts[i+1]??lesson.duration),id);
      });
    }
  }
  assert.deepEqual(covered,new Set(source.keys()));
});

test('statements appear before their proof, with the qualifications students need',()=>{
  const claim=(id,ref,before)=>{
    const film=lessons[id],parts=Object.entries(film.statements).filter(([,s])=>s.ref===ref);
    const first=Number(parts[0][0]),proof=film.cues.findIndex(c=>c.includes(before));
    assert.ok(first<proof,id+' '+ref);
    return parts.filter(([j])=>Number(j)<proof).map(([j])=>film.cues[j]).join(' ').replaceAll('\n',' ');
  };
  assert.match(claim('euler','thm-8.13','두 끝을 합치는'),/연결된 평면 다중그래프.*n − m \+ f = 2/);
  assert.match(claim('euler','thm-8.17','공식에서 f를 없앤다'),/단순.*n ≥ 3.*3n − 6.*삼각형이 없으면.*2n − 4/);
  assert.match(claim('dual','prop-8.8','새 꼭짓점'),/평면 다중그래프.*m개.*모든 면의 길이 합.*2m/);
  assert.match(claim('kuratowski','thm-8.32','아홉 변'),/필요충분조건.*Kuratowski subgraph.*않는/);
  assert.match(claim('triangulate','thm-8.36','세 힘이'),/3-connected.*순볼록.*가중치.*양수.*합이 1.*유일.*교차가 없고.*볼록/);
  assert.match(claim('kempe-flaw','thm-8.45','켐페는'),/평면 그래프.*네 색 이하.*이웃한 점/);
  assert.match(claim('girth','thm-8.53','최소 반례'),/4부터 9까지.*삼각형이 있어도.*세 색 이하/);
});
