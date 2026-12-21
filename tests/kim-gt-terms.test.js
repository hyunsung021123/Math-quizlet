import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {lessons} from '../app/films/ch8.js';

const root=new URL('../content/kim-gt/',import.meta.url);
const data=Object.fromEntries(readdirSync(root)
  .filter(name=>/^ch\d+(?:-v1)?\.json$/.test(name))
  .map(name=>[name.slice(0,-5),readFileSync(new URL(name,root),'utf8')]));

test('Kim graph theory uses consistent tree and connectivity terms in all units and films',()=>{
  const sources={...data, ...Object.fromEntries(Object.entries(lessons)
    .map(([id,lesson])=>[id,JSON.stringify(lesson)]))};
  for(const [name,body] of Object.entries(sources)){
    const obsolete=body.match(/나무|트리\s*분해|생성\s*트리|(?:\d+|\$k\$)[ -]?(?:모서리[ -]?)?연결|(?:\d+|\$k\$)\s+connected\b/);
    assert.ok(!obsolete,name+' contains '+obsolete?.[0]);
  }
});

test('Kim graph theory keeps distinct concepts and corresponding terminology',()=>{
  const expected={
    ch2:['oriented graph','directed graph'],
    ch3:['spanning tree','forest'],
    ch6:['2-connected','2-edge-connected','2-connectivity'],
    ch7:['complete graph','perfect graph'],
    ch8:['tree decomposition','treewidth','bag','3-connected','3-connectivity'],
    ch12:['spanning tree','Matrix–Tree theorem']
  };
  for(const [id,terms] of Object.entries(expected))
    for(const term of terms)assert.ok(data[id].includes(term),id+' '+term);
  assert.ok(lessons['tree-decomp'].cues.some(c=>c.includes('tree decomposition')));
  assert.ok(lessons['kuratowski-restore'].cues.some(c=>c.includes('2-connected')));
});
