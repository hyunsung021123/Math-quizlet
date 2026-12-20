import test from 'node:test';
import assert from 'node:assert/strict';
import { mountPlayback, readingTime, tween } from '../app/viz/playback.js';

test('playback interpolates geometry, leaving other parameters alone', () => {
  assert.deepEqual(tween({s:0,other:1},{s:1},0.5),{s:0.5});
  assert.deepEqual(tween({s:2},{s:0},1),{s:0});
  assert.ok(readingTime('짧은 자막') < readingTime('한 줄보다 조금 긴 자막을 읽을 때 충분한 시간이 필요한지 살펴본다.'));
});

test('playback respects visibility, pause, replay, motion preferences and cleanup', t => {
  class Node extends EventTarget {
    style = {};
    classList = {add(){}};
    isConnected = true;
    setAttribute(){}
    before(){}
    after(el){ this.choice = el; }
    prepend(el){ this.play = el; }
    append(el){ this.child = el; }
    add(option){ if(option.selected) this.value = option.value; }
  }
  const root = new Node(), bar = new Node(), caption = new Node(), media = new EventTarget();
  let see, disconnected = false, now = 10, id = 0;
  const queue = new Map();
  const mocks = {
    document: Object.assign(new Node(),{createElement:()=>new Node(),hidden:false}),
    window:{matchMedia:()=>media},
    Option:class {constructor(name,value,def,selected){Object.assign(this,{value,selected});}},
    requestAnimationFrame:cb=>{queue.set(++id,cb);return id;},
    cancelAnimationFrame:key=>queue.delete(key),
    IntersectionObserver:class {
      constructor(cb){see=ratio=>cb([{isIntersecting:ratio>0,intersectionRatio:ratio}]);}
      observe(target){assert.equal(target,caption);}
      disconnect(){disconnected=true;}
    }
  };
  for(const [name,val] of Object.entries(mocks)){
    const old=globalThis[name];
    globalThis[name]=val;
    t.after(()=>{if(old===undefined) delete globalThis[name];else globalThis[name]=old;});
  }
  const frames=[{caption:'처음',params:{s:0}},{caption:'다음',params:{s:1}}];
  const state={frame:0,params:{s:0}};
  function advance(n){
    for(let i=0;i<n;i++){
      now+=100;
      const pending=[...queue.values()];
      queue.clear();
      pending.forEach(cb=>cb(now));
    }
  }
  const go=i=>{state.frame=i;state.params={...frames[i].params};};
  const player=mountPlayback({root,bar,caption,frames,state,go,draw:v=>Object.assign(state.params,v)});
  assert.equal(queue.size,0);
  see(1);advance(44);
  assert.equal(state.frame,1);
  assert.ok(state.params.s>0 && state.params.s<1);
  const mid=state.params.s;
  bar.play.onclick();advance(30);
  assert.equal(state.params.s,mid);
  bar.play.onclick();advance(20);
  assert.equal(state.params.s,1);
  see(0);advance(50);
  assert.equal(queue.size,0);
  see(1);advance(50);
  assert.match(bar.play.textContent,/다시/);
  media.matches=true;media.dispatchEvent(new Event('change'));
  bar.play.onclick();assert.equal(state.frame,0);
  advance(40);assert.equal(state.params.s,1);
  player.manual();
  assert.equal(queue.size,0);
  bar.play.onclick();
  mocks.document.hidden=true;mocks.document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(queue.size,0);
  mocks.document.hidden=false;mocks.document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(queue.size,1);
  player.destroy();
  assert.ok(disconnected && !queue.size);
});
