// The plane drawing stays fixed. Each dual path lies in the two incident
// faces except at its one crossing. The return path crosses only the spur.
const A=[280,72], B=[100,340], D=[460,340], tip=[244,278];
const u=[280,219], v=[566,218];
const sides=[[A,B],[A,D],[B,D]];

const cubic=(p,a,b,q)=>Array.from({length:81},(_,i)=>{
  const s=i/80, h=1-s;
  return p.map((x,k)=>h**3*x+3*h*h*s*a[k]+3*h*s*s*b[k]+s**3*q[k]);
});
const through=[
  [...cubic(u,[239,231],[126,204],[148,132]), ...cubic([148,132],[204,-16],[540,-12],v).slice(1)],
  [u,v],
  cubic(u,[336,500],[585,410],v)
];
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

function draw(d,scene,t){
  const {C,poly,line,dot,ring,path,label,ease,fade,mix}=d;
  const names=['faces','parallel','dual','bridge','loop','walk','degree','sum'];
  const i=names.indexOf(scene);
  const run=(a=0,b=1)=>ease((t-a)/(b-a));
  const base=i===2?1-run(0,.75):i===6?.14:i===7?.06:1;
  const branch=i===3?run(0,.34):i>3?1:0;
  fade(base,()=>{
    poly([A,B,D],C.mint,C.ink,4);
    for(const p of [A,B,D])dot(p);
    if(branch){const end=mix(B,tip,branch);line(B,end,C.gold,6);dot(end,C.gold,8);}
  });
  if(i===5){
    const walk=[[280,103],[436,327],[150,327],[254,283],[251,265],[239,262],[134,307],[280,103]];
    const s=run(0,.9)*7;
    for(let j=0;j<7;j++)path(walk.slice(j,j+2),j===2||j===5?C.gold:C.teal,6,Math.min(1,s-j));
    label([566,143],'안쪽 면의 길이',C.muted,26);
    fade(run(.34,.47),()=>label([566,199],'가지의 한쪽  +1',C.gold,25));
    fade(run(.56,.69),()=>label([566,239],'반대쪽도  +1',C.gold,25));
    fade(run(.75,.92),()=>label([566,300],'3 + 2 = 5',C.ink,32));
    return;
  }
  if(i===0){
    label([280,164],'안쪽',C.teal,24);
    label([566,164],'바깥',C.gold,24);
  }
  if(i>0)for(const [k,j] of [1,0,2].entries()){
    const f=i===1?run(.3*k,.3*k+.28):1;
    if(i===1)fade(Math.sin(Math.PI*f),()=>line(...sides[j],C.gold,8));
    path(through[j],i===3||i===4?C.light:C.blue,5,f);
  }
  if(i===2)fade(run(.4,.9),()=>label([151,371],'쌍대 그래프   G*',C.blue,28));
  if(i===3){
    const around=cubic([204,263],[285,229],[302,313],[227,311]);
    path(around,C.teal,5,run(.35,.87),true);
    fade(run(.25,.4),()=>dot(around[0],C.teal,7));
    fade(run(.82,.94),()=>dot(around.at(-1),C.teal,7));
  }
  if(i>=4)path(loop,C.gold,6,i===4?run(0,.74):1);
  if(i===4)fade(run(.62,.89),()=>label([569,302],'u → u',C.gold,26));
  if(i===6){
    const rays=[through[0][28],through[1][1],through[2][6],loop[13],loop[69]];
    rays.forEach((p,j)=>{
      const s=59/Math.hypot(p[0]-u[0],p[1]-u[1]);
      fade(ease(6*t-j),()=>dot(mix(u,p,s),j<3?C.blue:C.gold,8));
    });
    fade(run(.63,.95),()=>label([365,133],'deg(u) = 5',C.ink,30));
  }
  if(i===7){
    label([287,143],'5',C.teal,32);
    label([628,163],'3',C.gold,32);
    fade(run(.12,.52),()=>label([171,389],'5 + 3 = 2 × 4',C.ink,32));
  }
  fade(i===0?run(0,.4):1,()=>dot(u,C.teal,23,'u'));
  fade(i===0?run(.28,.68):1,()=>dot(v,C.gold,23,'v'));
}

export default {
  id:'dual',section:'8.1',title:'Dual graph',
  definition:'평면에 교차 없이 그린 그래프 G에서 각 면을 점으로 바꾸고, 원래 변마다 양쪽 면에 해당하는 두 점을 이은 그래프를 쌍대 그래프 G*라고 한다.',
  goal:'면의 길이는 그 면에 놓인 점의 차수와 같다. 이 대응을 이용해 변이 m개일 때 모든 면의 길이 합이 2m임을 보인다.',
  parts:[
    {name:'쌍대 그래프 구성',heading:'두 면 사이에 변이 세 개 생기는 이유',cues:[
      ['faces',6,'삼각형의 안쪽 면에 u를, 바깥쪽 면에 v를 놓는다.'],
      ['parallel',8,'원래 변 하나를 가로지를 때마다 u와 v를 잇는다. 세 변 모두 안과 밖을 가르므로 같은 두 점 사이에 세 변이 생긴다.'],
      ['dual',7,'원래 삼각형을 지우면 G*가 남는다. u와 v를 한 번만 이었다면 삼각형과 사각형의 쌍대를 구별할 수 없었을 것이다.']
    ]},
    {name:'Bridge와 loop',heading:'한 변의 양쪽이 같은 면이라면',cues:[
      ['bridge',9,'삼각형 안에 가지를 하나 붙여도 면은 늘지 않는다. 가지 끝을 돌아가면 선을 건너지 않고도 반대편에 닿기 때문이다.'],
      ['loop',8,'이 가지는 지우면 연결 성분이 늘어나는 변, 즉 bridge다. 양쪽이 모두 안쪽 면이므로 대응하는 쌍대 변은 u에서 u로 돌아오는 loop가 된다.'],
      ['walk',8,'면의 길이는 경계를 따라 변을 지나는 횟수다. 안쪽 경계는 가지를 따라 들어갔다가 되돌아오므로 길이가 3 + 2 = 5다.']
    ]},
    {name:'면의 길이 합',heading:'경계를 세는 일과 차수를 세는 일',cues:[
      ['degree',10,'면 F의 경계에서 변을 한 번 지날 때마다 쌍대점 F*에 변의 끝이 하나 닿는다. u에는 파란 변 세 개와 loop의 두 끝이 닿아 차수가 5다.'],
      ['sum',11,'바깥 면까지 더하면 5 + 3 = 8이다. 일반적으로 쌍대 변은 원래 변과 일대일로 대응하고 양 끝이 차수의 합에 2씩 기여한다.'],
      ['sum',7,'따라서 각 면 F의 길이 ℓ(F)를 더하면 ∑ ℓ(F) = ∑ deg(F*) = 2m이다. 다음 강의에서는 이 등식으로 K₅에 필요한 면을 모두 만들 수 없음을 보인다.']
    ]}
  ],
  extra:{title:'Bridge에 대응하는 쌍대 변 그리기',sketch,
    intro:'주황색 변만 한 번 가로지르는 쌍대 변을 u 또는 v에서 시작해 한 획으로 그릴 수 있다.',
    result:'두 끝이 모두 u에 놓이고 가지와 한 번 교차한다. 이 조건을 만족하는 loop의 한 예다.'},
  draw
};
