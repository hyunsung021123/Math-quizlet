import {lines,paragraphs,duration,drawDualFilm} from './dual-film.js';

// Optional bridge exercise. The main animation is shared with the reading view.
const A=[280,72], B=[100,340], D=[460,340], tip=[244,278];
const u=[280,219], v=[566,218];
const sides=[[A,B],[A,D],[B,D]];

const cubic=(p,a,b,q)=>Array.from({length:81},(_,i)=>{
  const s=i/80, h=1-s;
  return p.map((x,k)=>h**3*x+3*h*h*s*a[k]+3*h*s*s*b[k]+s**3*q[k]);
});
const loop=cubic(u,[129,273],[285,403],u);
// For the spur, check the mathematical part of a freehand guess: endpoints
// and transverse crossings of the original graph. After a valid route the
// player illustrates a clean representative of that incidence.
const dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
const nearest=p=>[u,v].find(q=>dist(p,q)<=42);
function hits(route,[a,b]){
  const dx=b[0]-a[0],dy=b[1]-a[1],size=dx*dx+dy*dy;
  const side=p=>dx*(p[1]-a[1])-dy*(p[0]-a[0]);
  let prev=route[0],count=0;
  for(const p of route.slice(1)){
    if(Math.abs(side(p))<1e-6)continue;
    if(side(prev)*side(p)<0){
      const t=side(prev)/(side(prev)-side(p));
      const f=((prev[0]-a[0]+t*(p[0]-prev[0]))*dx+(prev[1]-a[1]+t*(p[1]-prev[1]))*dy)/size;
      if(f>0 && f<1)count++;
    }
    prev=p;
  }
  return count;
}
export function inspectRoute(points){
  const start=nearest(points[0]),end=nearest(points.at(-1));
  if(!start||!end)return '경로의 양 끝은 u 또는 v에 놓여야 한다. 시작점과 끝점은 같아도 된다.';
  const route=[start,...points,end];
  for(const q of [A,B,D,tip]){
    for(let i=1;i<route.length;i++){
      const a=route[i-1],b=route[i],x=b[0]-a[0],y=b[1]-a[1];
      const t=Math.max(0,Math.min(1,((q[0]-a[0])*x+(q[1]-a[1])*y)/(x*x+y*y||1)));
      if(dist(q,[a[0]+x*t,a[1]+y*t])<10)
        return '원래 꼭짓점에 닿았다. 쌍대 변은 원래 변의 내부를 가로지른다.';
    }
  }
  if(sides.some(s=>hits(route,s)))return '삼각형의 테두리도 건넜다. 이 경우 서로 다른 두 변을 가로지르게 된다.';
  const n=hits(route,[B,tip]);
  if(!n)return '주황색 변을 한 번 가로질러야 한다. 끝을 돌아가기만 하면 교차가 생기지 않는다.';
  if(n>1)return '주황색 가지를 '+n+'번 건넜다. 한 번 건넌 뒤에는 가지 끝을 돌아서 u에 도달할 수 있다.';
  if(start!==u||end!==u)return '가지 양쪽이 모두 안쪽 면이므로 두 끝은 모두 u다.';
  return null;
}
const sketch={
  check:inspectRoute,
  draw(d){
    d.poly([A,B,D],d.C.mint,d.C.ink,5);
    d.line(B,tip,d.C.gold,8);
    [A,B,D].forEach(p=>d.dot(p));d.dot(tip,d.C.gold);
    d.dot(u,d.C.teal,25,'u');d.dot(v,d.C.gold,25,'v');
    [u,v].forEach(p=>d.ring(p,40,d.C.muted,2,true));
  }
};

function example(d){
  sketch.draw(d);
  d.path(loop,d.C.gold,6);
  d.dot(u,d.C.teal,25,'u');
}
const parts=[
  ['쌍대 그래프의 구성',0,4],['면의 길이와 차수',4,8],['면의 길이 합',8,10]
].map(([heading,from,to])=>({
  name:heading,heading,
  cues:lines.slice(from,to).map(([start,text],i)=>[start,(lines[from+i+1]?.[0]??duration)-start,text])
}));

export default {
  id:'dual',section:'8.1',title:'Dual graph',
  definition:paragraphs[0],goal:paragraphs[1],parts,film:drawDualFilm,
  draw(d,scene,t){
    if(scene==='loop')return example(d);
    const i=lines.findIndex(([start])=>start===scene);
    const end=lines[i+1]?.[0]??duration;
    drawDualFilm(d.ctx,scene+(end-scene)*Math.min(t,.99999));
  },
  extra:{title:'다른 예시 · Bridge에 대응하는 쌍대 변 그리기',sketch,
    intro:'삼각형 안에 가지 하나를 붙여도 안쪽 면은 나뉘지 않는다. 주황색 변만 한 번 가로지르는 쌍대 변을 u 또는 v에서 시작해 한 획으로 그릴 수 있다.',
    result:'두 끝이 모두 u에 놓이고 가지와 한 번 교차한다. 이 조건을 만족하는 loop의 한 예다.'}
};
