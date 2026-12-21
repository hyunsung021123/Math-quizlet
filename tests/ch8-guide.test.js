import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pageHTML } from '../app/render/page.js';
import { renderFrame } from '../app/viz/index.js';

const unit = JSON.parse(readFileSync(new URL('../content/kim-gt/ch8.json', import.meta.url)));
const pages = unit.parts.flatMap(p=>p.pages);
const entities = new Map(unit.entities.map(e=>[e.id,e]));
const read = (page, depth) => pageHTML(page,{depth,entityOf:id=>entities.get(id)});
const proof = pages.find(p=>p.id==='p-ch8-kuratowski-proof');
const visual = id => pages.flatMap(p=>p.blocks).find(b=>b.id===id).viz;

test('chapter 8: each page has a guided question and its visuals render',()=>{
  for (const page of pages) {
    assert.ok(page.blocks.some(b=>b.type==='question' && b.hint && b.answer),page.id);
    const {html,figures}=read(page,'study');
    assert.ok(!html.includes('claim-missing'),page.id);
    for (const viz of figures) {
      for(let i=0;i<(viz.frames?.length || 1);i++) {
        const frame=renderFrame(viz,i);
        const output=frame.svg || frame.html;
        assert.ok(output && !/NaN|Infinity/.test(output),page.id);
      }
    }
  }
});

test('chapter 8: both parts of the Kuratowski proof retain their own steps',()=>{
  const restore=pages.find(p=>p.id==='p-ch8-kuratowski-restore');
  assert.equal(pages.indexOf(restore),pages.indexOf(proof)+1);
  for(const [page,topic] of [[proof,/가장 작은 반례의 3-connectivity/],[restore,/축약과 귀납법/]]){
    const stops=page.blocks.filter(b=>b.waypoint);
    assert.equal(stops.length,2);
    for(const depth of ['skim','study','rigor']){
      const {html}=read(page,depth);
      assert.equal((html.match(/data-film="/g)||[]).length,1);
      assert.match(html,topic);
      for(const b of stops) assert.ok(html.includes('data-block="'+b.id+'"'));
    }
  }
  for(const id of ['restore-preview','test-edge','view-p75-s3','view-p77-s6','view-p77-s7']){
    assert.ok([proof,restore].some(page=>page.blocks.some(b=>b.id===id && b.viz && !b.layer)),id);
  }
});

test('chapter 8: changing the construction, the temporary edge and the cut changes the drawing',()=>{
  const svg=(id,i)=>renderFrame(visual(id),i).svg.replace(/r\d+-/g,'uid-');
  assert.notEqual(svg('restore-preview',0),svg('restore-preview',1));
  assert.notEqual(svg('restore-preview',2),svg('restore-preview',3));
  assert.notEqual(svg('test-edge',0),svg('test-edge',1));
  assert.notEqual(svg('test-edge',3),svg('test-edge',4));
  assert.notEqual(svg('bond-test',1),svg('bond-test',3));
  assert.equal(visual('bond-pair').compare,true);
});
