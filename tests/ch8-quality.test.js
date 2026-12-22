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
