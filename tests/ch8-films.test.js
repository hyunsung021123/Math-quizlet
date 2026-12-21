import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pageHTML } from '../app/render/page.js';
import { lessons, renderFilm } from '../app/films/ch8.js';
import { chapterEightLinks } from '../app/films/ch8-links.js';
import { readingPlan } from '../app/render/ch8-reading.js';

test('chapter 8 reading order keeps each annotated block and is independent of the saved depth preference',()=>{
  const unit=JSON.parse(readFileSync(new URL('../content/kim-gt/ch8.json',import.meta.url)));
  const entities=new Map(unit.entities.map(e=>[e.id,e]));
  for(const page of unit.parts.flatMap(s=>s.pages)){
    const groups=readingPlan(page);
    assert.ok(groups,page.id);
    const notes=groups.filter(g=>g.title);
    assert.ok(notes.length>0,page.id);
    for(const depth of ['skim','study','rigor']){
      const {html}=pageHTML(page,{depth,entityOf:id=>entities.get(id)});
      const ids=[...html.matchAll(/data-block="([^"]+)"/g)].map(match=>match[1]);
      assert.deepEqual(ids.sort(),page.blocks.map(b=>b.id).sort(),page.id);
      const open=html.match(/class="fold reading-fold"><button[^>]+aria-expanded="true"/g)||[];
      assert.equal(open.length,0,page.id);
      assert.ok(!html.includes('class="takeaway"'));
    }
  }
});

test('each chapter 8 page opens with one narrated animation, independent of the step figures',()=>{
  const unit=JSON.parse(readFileSync(new URL('../content/kim-gt/ch8.json',import.meta.url)));
  const entities=new Map(unit.entities.map(e=>[e.id,e]));
  const seen=[];
  for(const page of unit.parts.flatMap(s=>s.pages)){
    const {html,figures}=pageHTML(page,{depth:'study',entityOf:id=>entities.get(id)});
    const clips=[...html.matchAll(/data-film="([^"]+)"/g)].map(m=>m[1]);
    assert.equal(clips[0],page.id.slice(6));
    assert.equal(clips.length,1);
    const {sections,duration,cueStarts}=lessons[clips[0]];
    const transcript=[...html.matchAll(/data-cue="(\d+)"/g)].map(m=>Number(m[1]));
    assert.deepEqual(transcript,cueStarts,page.id);
    for(const section of sections)assert.ok(cueStarts.includes(section.start),section.heading);
    assert.ok(sections.length>=2 && sections[0].start===0);
    for(const [i,s] of sections.entries()){
      assert.ok(s.start<duration && (!i || s.start>sections[i-1].start));
      assert.ok(html.includes('data-film-time="'+s.start+'"'));
      assert.ok(html.includes(s.heading));
      assert.ok(s.body.length>25);
    }
    assert.ok(html.indexOf('class="film-notes"')<html.indexOf('class="page-blocks"'));
    assert.ok(figures.every(v=>!v.autoplay));
    seen.push(...clips);
  }
  assert.deepEqual(seen.sort(),Object.keys(lessons).sort());
});

test('film frames are reconstructible by time, including mid-motion and the last subtitle',()=>{
  for(const {id,duration,cues,cueStarts} of Object.values(lessons)){
    assert.equal(cueStarts.length,cues.length,id);
    assert.equal(cueStarts[0],0);
    for(const [j,start] of cueStarts.entries()){
      assert.ok(start<(cueStarts[j+1]??duration),id);
      assert.ok(!/[?？]|해 보자[.]/.test(cues[j]),id+' '+cues[j]);
    }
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
      assert.equal(caption,cues[cueStarts.findLastIndex(start=>t>=start)]);
      return JSON.stringify(lines);
    };
    const start=frame(0),shapes=new Set();
    for(let t=0;t<=duration;t+=.25)shapes.add(frame(t));
    assert.equal(frame(0),start);
    assert.ok(shapes.size>cues.length,id);
  }
});

test('links to merged pages point to existing film sections',()=>{
  for(const [old,{id,start}] of Object.entries(chapterEightLinks)){
    assert.ok(!lessons[old.slice(6)],old);
    assert.ok(lessons[id.slice(6)].sections.some(section=>section.start===start),old);
  }
});
