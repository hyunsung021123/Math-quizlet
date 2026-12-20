import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pageHTML } from '../app/render/page.js';
import { lessons, renderFilm } from '../app/films/ch8.js';
import { readingPlan } from '../app/render/ch8-reading.js';

test('chapter 8 reading order keeps each annotated block and opens all details in rigor',()=>{
  const unit=JSON.parse(readFileSync(new URL('../content/kim-gt/ch8.json',import.meta.url)));
  const entities=new Map(unit.entities.map(e=>[e.id,e]));
  for(const page of unit.parts.flatMap(s=>s.pages)){
    const groups=readingPlan(page);
    assert.ok(groups,page.id);
    const notes=groups.filter(g=>g.title);
    assert.ok(notes.length>0,page.id);
    for(const depth of ['study','rigor']){
      const {html}=pageHTML(page,{depth,entityOf:id=>entities.get(id)});
      const ids=[...html.matchAll(/data-block="([^"]+)"/g)].map(match=>match[1]);
      assert.deepEqual(ids.sort(),page.blocks.map(b=>b.id).sort(),page.id);
      const open=html.match(/class="fold reading-fold"><button[^>]+aria-expanded="true"/g)||[];
      assert.equal(open.length,depth==='study'?0:notes.length,page.id);
      assert.ok(!html.includes('class="takeaway"'));
    }
  }
});

test('each chapter 8 page opens with an original short, independent of the step figures',()=>{
  const unit=JSON.parse(readFileSync(new URL('../content/kim-gt/ch8.json',import.meta.url)));
  const entities=new Map(unit.entities.map(e=>[e.id,e]));
  const seen=[];
  for(const page of unit.parts.flatMap(s=>s.pages)){
    const {html,figures}=pageHTML(page,{depth:'study',entityOf:id=>entities.get(id)});
    const clips=[...html.matchAll(/data-film="([^"]+)"/g)].map(m=>m[1]);
    assert.equal(clips[0],page.id.slice(6));
    assert.equal(clips.length,page.id==='p-ch8-kuratowski-proof'?5:1);
    assert.ok(figures.every(v=>!v.autoplay));
    seen.push(...clips);
  }
  assert.deepEqual(seen.sort(),Object.keys(lessons).sort());
});

test('film frames are reconstructible by time, including mid-motion and the last subtitle',()=>{
  for(const {id,duration,cues} of Object.values(lessons)){
    assert.ok(duration>=10 && duration<=60,id);
    assert.ok(cues.every(c=>c && c.split('\n').length<=2),id);
    const frame=t=>{
      const lines=[];
      const ctx=new Proxy({canvas:{width:1000,height:620},globalAlpha:1},{
        get:(target,k)=>target[k]??((...args)=>{
          for(const x of args)if(typeof x==='number')assert.ok(Number.isFinite(x),id+' '+k+' '+t);
          if(['lineTo','arc','moveTo'].includes(k))lines.push(args);
        })
      });
      const caption=renderFilm(ctx,id,t);
      assert.equal(caption,cues[Math.min(cues.length-1,Math.floor(t/4))]);
      return JSON.stringify(lines);
    };
    const start=frame(0),shapes=new Set();
    for(let t=0;t<=duration;t+=.25)shapes.add(frame(t));
    assert.equal(frame(0),start);
    assert.ok(shapes.size>cues.length,id);
  }
});
