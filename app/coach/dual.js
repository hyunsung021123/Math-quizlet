// The plane drawing stays fixed. Each dual path lies in the two incident
// faces except at its one crossing. The return path crosses only the spur.
const A=[280,72], B=[100,340], D=[460,340], tip=[244,278];
const u=[280,219], v=[566,218];
const sides=[[A,B],[A,D],[B,D]];
const targets=[[190,206,55],[370,206,55],[280,340,55]];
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
const steps=[
  {
    title:'삼각형 너머도 같은 면일까?',
    text:'선을 건너거나 꼭짓점에 닿지 않고 서로 오갈 수 있는 영역 하나를 면(face)이라고 한다. 주황색 P에서 출발해 보자.',
    question:'P와 같은 면에 있는 점을 그림에서 눌러 봐.',
    choices:['삼각형 안의 A','왼쪽의 B'],correct:1,spots:[[280,219,58],[85,218,58]],
    feedback:[
      'P에서 A로 가려면 어느 쪽으로 돌아가도 삼각형을 한 번은 건너야 한다. 두 점은 다른 면에 있다.',
      '삼각형 위로 돌아가면 선을 건너지 않고 B에 닿는다. 좌우로 떨어져 보이는 바깥 영역 전체가 한 면이다.'
    ],
    why:'꺾인 길을 따라가도 좋다. 그림의 점과 선을 건드리지 않고 갈 수 있으면 같은 면이다. 삼각형을 한 바퀴 돌아 반대편에 가도 바깥 면은 하나다.',
    ms:1800
  },
  {
    title:'면 하나에 점 하나',
    text:'안쪽 면은 점 u로, 바깥 면은 점 v로 표시한다. 두 면이 변을 몇 개나 공유하든 두 점을 한 번만 잇기로 한다.',
    question:'삼각형을 사각형으로 바꾸면 이 기록도 달라질까?',
    choices:['둘 다 점 두 개와 선 하나','사각형에 점이 하나 더 있다','사각형에 선이 더 많다'],correct:0,
    feedback:[
      '둘 다 안팎 두 면에 점 두 개, 그 사이에 선 하나만 남는다. 어느 변을 건넜는지는 이 그림으로 알 수 없다.',
      '원래 꼭짓점은 늘었지만 면은 안과 밖 둘뿐이다. 새 점은 꼭짓점 수가 아니라 면의 수만큼 찍는다.',
      '지금 규칙은 두 면이 닿는지만 기록한다. 변의 수를 구별하려면 네가 생각한 것처럼 선을 더 그어야 한다.'
    ],
    why:'어느 면으로 갈 수 있는지만 묻는다면 이 기록으로 충분하다. 다만 한 변을 막았을 때 몇 군데로 더 나갈 수 있는지도 알고 싶다면 각 변을 구별해야 한다.'
  },
  {
    title:'건너는 변을 직접 고르기',
    text:'이번에는 원래 변 하나를 고를 때마다 그 변만 한 번 가로질러 u와 v를 잇는다. 같은 두 점을 이어도 어느 변을 건넜는지가 다르다.',
    question:'삼각형에서 건널 변을 눌러 경로를 바꿔 봐.',
    choices:['왼쪽 변','오른쪽 변','아래쪽 변'],correct:null,spots:targets,
    feedback:[
      '왼쪽으로 나가면 꼭짓점을 건드리지 않고 위로 돌아 v에 닿을 수 있다. 위쪽 공간도 바깥 면이다.',
      '오른쪽 변을 통과하면 v로 바로 갈 수 있다. 이 선은 다른 두 변을 건드리지 않는다.',
      '아래쪽 변을 통과한 뒤 바깥 면을 따라 v에 닿는다. 선이 굽어도 어떤 변을 통과했는지는 분명하다.'
    ],
    why:'새 선들은 u와 v를 제외하고 서로 만나지 않도록 그린다. 원래 변을 가로지른 자리에는 새 꼭짓점을 찍지 않는다. 서로 다른 두 그래프를 포개어 그린 것이다.'
  },
  {
    title:'이제 세 경로를 함께 놓으면',
    text:'나머지 두 변에도 같은 작업을 한다. 세 변이 모두 안과 밖을 가르므로, u와 v 사이에는 같은 양 끝을 가진 세 변이 생긴다. 이런 변들을 parallel edges라고 한다.',
    why:'세 선의 모양은 바뀔 수 있다. 중요한 정보는 원래 변 하나에 새 변 하나가 대응하고 그 양 끝이 어느 면에 놓이는가이다.',
    ms:2400
  },
  {
    title:'쌍대 그래프가 남는다',
    text:'각 면에 점을 하나씩 두고, 원래 변마다 그 양쪽 면의 점을 이은 그래프를 쌍대 그래프(dual graph)라고 한다. 원래 변 e에 대응하는 새 변은 e*라고 쓴다.',
    why:'평면에 그린 방식을 먼저 고정해야 어느 면들이 각 변에 닿는지 정해진다. 원래 그래프가 단순해도 이 예처럼 쌍대 그래프에는 여러 변이 같은 두 점을 이을 수 있다.'
  },
  {
    title:'안쪽에 가지 하나를 더 그리면',
    text:'새 변의 끝은 삼각형 안에서 멈춘다. 가지 위쪽에서 아래쪽으로 갈 때 그 끝을 돌아가면 선을 건너지 않아도 된다.',
    question:'이 가지에 대응하는 새 변의 양 끝은 어디일까?',
    choices:['u와 v','u와 u','변이 생기지 않는다'],correct:1,
    feedback:[
      'v에 가려면 삼각형의 테두리도 넘어야 한다. 그러면 가지 하나만 가로지른다는 규칙을 어긴다.',
      '양쪽이 같은 면이므로 u에서 출발해서 u로 돌아온다. 양 끝이 같은 변을 loop라고 한다.',
      '면이 늘지 않았으니 새 점은 필요 없다. 하지만 가지도 변이다. 가지를 가로지른 뒤 같은 점으로 돌아오는 변이 하나 생긴다.'
    ],
    why:'이 가지처럼 지우면 연결 성분 수가 늘어나는 변을 bridge라고 한다. 연결된 plane graph에서 bridge는 한 면에 양쪽으로 닿으므로 쌍대에서 loop에 대응한다.',
    ms:2100
  },
  {
    title:'한 변을 두 번 세는 이유',
    text:'한 면의 경계를 모두 따라갈 때 변을 지나는 총횟수를 그 면의 길이(face length)라 한다. 안쪽 면을 한 바퀴 돌면서 가지의 양쪽을 따라가 봐.',
    question:'안쪽 면의 길이는 얼마일까?',
    choices:['3','4','5'],correct:2,
    feedback:[
      '삼각형의 세 변 외에 안쪽을 향한 가지의 양쪽도 경계에 포함된다.',
      '서로 다른 변은 네 개다. 가지 끝에 도착하면 같은 변을 따라 되돌아와야 하므로 한 번 더 센다.',
      '삼각형의 세 변에 가지를 따라 들어가는 한 번과 나오는 한 번을 더한다. 3 + 2 = 5다.'
    ],
    why:'경계는 꼭 cycle일 필요가 없다. 같은 변을 되짚거나 같은 꼭짓점에 여러 번 들르는 닫힌 보행이 될 수도 있다. 경계가 여러 조각이면 각 조각의 길이를 더한다.',
    ms:3600
  },
  {
    title:'면의 길이를 점에서 읽는 법',
    text:'한 점에 닿는 변의 끝을 센 수가 그 점의 degree다. 파란 세 변은 한 끝씩, u에서 u로 돌아오는 주황색 loop는 두 끝을 보탠다. 그래서 u의 degree도 안쪽 면의 길이와 같은 5다.',
    why:'면 F의 경계를 따라 원래 변 하나를 지날 때마다 F를 나타내는 점에 대응하는 변의 끝이 하나 있다. 가지에서는 두 번 지나고 loop의 두 끝을 센다. 이 대응이 모든 면에서 성립한다.',
    ms:2200
  },
  {
    title:'모든 면의 길이를 더하면',
    text:'같은 번호끼리 연결하면 1, 2, 3번 변은 안과 밖에 한 번씩, 4번 가지는 안에만 두 번 닿는다. 각 변의 양쪽을 한 번씩 세므로 모든 면의 길이를 더하면 언제나 변의 수의 두 배가 된다.',
    why:'면마다 길이를 더하는 대신 변마다 어느 면에 몇 번 기여하는지 세면 된다. 양쪽이 다른 면이면 1씩, 같은 면이면 그 면에 2를 더한다. 어느 경우든 합은 2m이다. 다음 수업에서는 이 합으로 면의 수에 상한을 준다.'
  }
];

function comparison(d,t,value){
  const {C,poly,box,label,dot,path,line,ease,fade}=d;
  for(const [i,x] of [178,542].entries()){
    const r=i?[[x-80,85],[x+46,85],[x+46,217],[x-80,217]]:[[x-15,66],[x-100,217],[x+70,217]];
    box(x-151,27,302,245,C.sand,null,20);
    poly(r,C.mint,C.ink,4);
    r.forEach(p=>dot(p,C.ink,8));
    const p=[x-14,162],q=[x+105,149];
    if(value==null)fade(ease(t*3),()=>dot(p,C.teal,21,'u'));
    if(value==null)fade(ease(t*3-1),()=>dot(q,C.gold,21,'v'));
    if(value!=null){
      const f=ease(t*2);
      line(p,q,C.blue,5,f);
      dot(p,C.teal,21,'u');dot(q,C.gold,21,'v');
      fade(ease(t*2-1),()=>{
        const a=[x-59,342],b=[x+59,342];
        path([a,b],C.blue,5);dot(a,C.teal,21,'u');dot(b,C.gold,21,'v');
        label([x,397],'점 2개 · 변 1개',C.muted,23);
      });
    }else label([x,346],i?'사각형':'삼각형');
  }
}
function draw(d,i,t,value,answers={}){
  const {C,box,dot,ring,label,path,poly,line,ease,mix,fade}=d;
  const first=answers[2]??1;
  const progress=ease(t);
  if(i===1)return comparison(d,t,value);
  if(i===0){
    box(22,15,676,402,C.sand,null,23);
    const left=[85,218];
    const route=cubic(v,[528,-13],[112,-10],left);
    fade(value==null?ease(3*t):1,()=>poly([A,B,D],C.mint));
    path([A,B,D,A],C.ink,5);
    [A,B,D].forEach(p=>dot(p));
    if(value===1)path(route,C.teal,6,progress);
    if(value===0){
      line(v,u,C.red,5,progress,true);
      fade(ease(t*3-2),()=>ring([378,219],20,C.red,5));
    }
    for(const [j,p] of [u,left].entries()){
      if(value==null)ring(p,39+5*Math.sin(Math.PI*t),C.teal,3,true);
      dot(p,value===j?j===1?C.teal:C.red:C.white,29,'AB'[j],value===j?C.white:C.ink,27);
    }
    dot(v,C.gold,28,'P',C.white,27);
    label([552,301],'출발점',C.gold,25);
    return;
  }
  if(i===8){
    box(33,28,654,173,C.mint);box(33,213,654,116,C.sand);
    label([69,74],'안쪽',C.teal,25,700,'left');
    label([69,267],'바깥',C.gold,25,700,'left');
    for(let j=0;j<3;j++){
      const x=200+j*84;
      fade(ease(5*t-j*.55),()=>{
        line([x,92],[x,245],C.ink,5);dot([x,92],C.teal,20,j+1);dot([x,245],C.gold,20,j+1);
      });
    }
    fade(ease(4*t-1.8),()=>{
      path(cubic([464,92],[464,183],[554,183],[554,92]),C.ink,5);
      dot([464,92],C.teal,20,4);dot([554,92],C.teal,20,4);
    });
    fade(ease(4*t-2.5),()=>{label([612,92],'5',C.teal,36);label([612,245],'3',C.gold,36);});
    fade(ease(4*t-3),()=>label([360,379],'5 + 3 = 8 = 2 × 4',C.ink,34));
    return;
  }
  const spur=i===5 && value==null?ease(t*2.3):i>=5?1:0;
  const original=i===4?1-progress:i===7?.14:1;
  fade(original,()=>{
    poly([A,B,D],i===6?C.mint:'#e6f3ee',C.ink,4);
    for(const p of [A,B,D])dot(p);
    if(spur>0){const end=mix(B,tip,spur);line(B,end,C.gold,6);dot(end,C.gold,i===6?6:9);}
  });
  if(i===6){
    const walk=[[280,103],[436,327],[150,327],[254,283],[251,265],[239,262],[134,307],[280,103]];
    const amount=value==null?progress:1;
    path(walk,C.teal,6,amount);
    if(value!=null){
      const f=ease(2*t),g=ease(2*t-1);
      line(walk[2],walk[3],C.gold,7,f);line(walk[5],walk[6],C.gold,7,g);
      fade(f,()=>label([557,178],'들어갈 때  +1',C.gold,24));
      fade(g,()=>label([557,229],'돌아올 때  +1',C.gold,24));
    }else label([563,204],'안쪽 경계',C.teal,26);
    return;
  }
  if(i===2){
    sides.forEach(([a,b],j)=>{
      if(value===j){line(a,b,C.gold,7);return;}
      const p=targets[j].slice(0,2);
      ring(p,28,C.gold,2,true);dot(p,C.white,23,String(j+1),C.gold,23);
    });
    if(value!=null)path(through[value],C.blue,7,progress);
  }else{
    const sequence=[first,...[0,1,2].filter(j=>j!==first)];
    sequence.forEach((j,k)=>{
      const f=i===3 && k>0?ease(2*t-k+1):1;
      if(i===3 && k>0)fade(Math.sin(Math.PI*f),()=>line(...sides[j],C.gold,8));
      path(through[j],i===5?C.light:C.blue,5,f);
    });
  }
  if(i===5 && value==null){
    const around=cubic([204,263],[285,229],[302,313],[227,311]);
    path(around,C.teal,5,ease(2*t-1),true);
    dot(around[0],C.teal,7);
    fade(ease(t*6-5),()=>dot(around.at(-1),C.teal,7));
  }
  if(i===5 && value===0){
    path([u,[206,269],[226,308],[398,300],v],C.red,5,progress,true);
    fade(ease(4*t-3),()=>ring([425,287],19,C.red,4));
  }else if((i===5 && value!=null)||i===7){
    path(loop,C.gold,6,i===5?progress:1);
  }
  if(i===7){
    const rays=[through[0][28],through[1][1],through[2][6],loop[13],loop[69]];
    rays.forEach((p,j)=>{
      const s=61/Math.hypot(p[0]-u[0],p[1]-u[1]);
      fade(ease(6*t-j),()=>dot(mix(u,p,s),j<3?C.blue:C.gold,7));
    });
    label([360,132],'3 + 2 = 5',C.ink,30);
  }
  if(i===4)fade(progress,()=>label([151,371],'쌍대 그래프   G*',C.blue,28));
  dot(u,C.teal,23,'u');dot(v,C.gold,23,'v');
}
export default {id:'dual',title:'Dual graph',subtitle:'쌍대 그래프',section:'8.1',steps,draw};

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
  if(!start||!end)return '파란 경로의 양 끝을 u 또는 v 위에 놓아 봐. 같은 점으로 돌아와도 돼.';
  const route=[start,...points,end];
  for(const q of [A,B,D,tip]){
    for(let i=1;i<route.length;i++){
      const a=route[i-1],b=route[i],x=b[0]-a[0],y=b[1]-a[1];
      const t=Math.max(0,Math.min(1,((q[0]-a[0])*x+(q[1]-a[1])*y)/(x*x+y*y||1)));
      if(dist(q,[a[0]+x*t,a[1]+y*t])<10)
        return '원래 꼭짓점에 닿았어. 꼭짓점에서는 어느 쪽을 지났는지 구별할 수 없으니 변의 중간을 지나 봐.';
    }
  }
  if(sides.some(s=>hits(route,s)))return '삼각형의 테두리도 건넜어. 테두리 세 변은 그대로 두고 주황색 가지만 건너야 해.';
  const n=hits(route,[B,tip]);
  if(!n)return '가지의 끝을 돌아갈 수 있지만, 이번에는 주황색 가지를 실제로 한 번 가로질러야 해.';
  if(n>1)return '주황색 가지를 '+n+'번 건넜어. 한 번 건넌 다음에는 가지 끝을 돌아가 봐.';
  if(start!==u||end!==u)return '가지 양쪽의 면을 다시 확인해 봐.';
  return null;
}
steps[5].sketch={
  check:inspectRoute,
  draw(d){
    d.poly([A,B,D],d.C.mint,d.C.ink,5);
    d.line(B,tip,d.C.gold,8);
    [A,B,D].forEach(p=>d.dot(p));d.dot(tip,d.C.gold);
    d.dot(u,d.C.teal,25,'u');d.dot(v,d.C.gold,25,'v');
    [u,v].forEach(p=>d.ring(p,40,d.C.muted,2,true));
  }
};
