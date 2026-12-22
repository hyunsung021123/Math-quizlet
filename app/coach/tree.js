// The two histories differ only at vertex 1. Their restrictions to B are
// identical until B contains 1. Keep the column for each vertex fixed.
const cycle = [[0,-142],[135,-44],[83,115],[-83,115],[-135,-44]];
const pent = (x, y, scale) => cycle.map(([dx,dy]) => [x+scale*dx,y+scale*dy]);
const small = pent(157,209,.79);
const rowY = [103,205,307];
const cell = (row,v) => [393+62*(v-1),rowY[row]];
// A filled dot means chosen, a blank dot means not chosen. A missing
// cell (no circle) is a vertex outside this bag, not a negative decision.
function token(d,p,n,on=false,color=d.C.teal,r=21) {
  const {C,dot,ring}=d;
  dot(p,on?color:C.white,r,n,on?C.white:C.ink,r+4);
  ring(p,r,on?color:C.muted,2);
  if(on)ring(p,r+5,color,2);
}
function graph(d,pts,picked,trace=()=>{},r=22) {
  d.path([...pts,pts[0]],d.C.light,6);
  trace();
  pts.forEach((p,k)=>token(d,p,k+1,picked.includes(k+1),d.C.teal,r));
}
function rows(d,scene,t){
  const {C,box,line,dot,ring,label,path,fade,ease}=d;
  const broken=scene==='gap'||scene==='failure';
  const coverage=scene==='cover'||scene==='gap';
  const first=scene!=='without';
  const bags=[[1,2,3],broken?[3,4]:[1,3,4],[1,4,5]];
  const colors=[C.blue,C.violet,C.gold];
  const selected=[first?[1,3]:[3],first&&!broken?[1,3]:[3],first&&!broken?[1]:[5]];
  const picked=coverage?[]:[...selected[0],...selected[2]];
  graph(d,small,picked,()=>{
    if(coverage){
      [[0,1,2],[2,3],[3,4,0]].forEach((ids,j)=>path(ids.map(k=>small[k]),colors[j],7,ease(3*t-j)));
    }else line(small[0],small[4],broken?C.red:C.gold,8,ease(2*t));
  });
  if(!broken&&!coverage&&first)fade(ease(3*t-2),()=>ring(small[4],29,C.gold,4,true));
  label([157,36],'오각형 C₅',C.muted,25);
  label([508,36],coverage?'각 bag에서 검사하는 변':'채운 점은 선택, 빈 점은 제외',C.muted,23);
  for(let j=0;j<3;j++){
    box(354,rowY[j]-36,332,72,C.white,coverage?colors[j]:C.light,16,2.5);
    if(j)line([320,rowY[j-1]+21],[320,rowY[j]-21],C.muted,3);
    dot([320,rowY[j]],coverage?colors[j]:C.ink,21,'ABC'[j],C.white,23);
    if(coverage){
      const sets=[[[1,2],[2,3]],[[3,4]],[[4,5],[5,1]]];
      for(const [u,v] of sets[j]){
        const a=cell(j,u),b=cell(j,v);
        if(u===5)path([a,[a[0],340],[b[0],340],b],colors[j],4,ease(3*t-j));
        else line(a,b,colors[j],5,ease(3*t-j));
      }
    }
  }
  for(const [j,v] of [[0,3],[1,4]]){
    line(cell(j,v),cell(j+1,v),v===3&&!coverage?C.teal:C.muted,4);
  }
  const color=broken?C.red:coverage?C.blue:C.teal;
  const f=ease(1.4*t);
  line(cell(0,1),cell(2,1),color,broken?4:6,f,broken);
  bags.forEach((bag,j)=>{
    for(const v of bag){
      const p=cell(j,v);
      token(d,p,v,!coverage&&selected[j].includes(v));
      if(v===1)fade(ease(f*3-j),()=>ring(p,27,color,3));
    }
  });
  if(broken)dot(cell(1,1),C.rose,21,'–',C.red,26);
  const note=coverage?'다섯 변을 모두 검사':broken?'1과 5가 이웃':first?'5는 고를 수 없다':'5를 고를 수 있다';
  const caption=broken?coverage?'가운데 bag에 1이 없다':'A에서 1 선택, C에서 1 제외':coverage?'1은 A, B, C에 모두 속한다':first?'1을 세 곳에서 모두 선택':'1을 세 곳에서 모두 제외';
  label([157,385],note,coverage?C.ink:color,23);
  label([504,385],caption,color,23);
}

function branches(d,t){
  const {C,line,dot,label,path,ease,fade}=d;
  const p=[[90,193],[251,193],[418,193],[593,86],[593,300],[251,285]];
  const active=[0,1,2,4];
  for(const [a,b] of [[0,1],[1,2],[2,3],[2,4],[1,5]])line(p[a],p[b],C.light,6);
  path(active.map(i=>p[i]),C.teal,9,ease(t));
  p.forEach((point,j)=>{
    const inside=active.includes(j);
    dot(point,inside?C.teal:C.muted,25,'ABCDEF'[j],C.white,25);
    if(inside)fade(ease(t*4-active.indexOf(j)),()=>label([point[0],point[1]-51],'1 선택',C.teal,23));
    else label([point[0],point[1]+50],'1 없음',C.muted,22);
  });
  label([282,42],'1을 담은 bag들을 따라가면',C.ink,26);
  label([360,395],'A에서 E까지 같은 선택이 이어진다',C.teal,24);
}

function width(d,t){
  const {C,box,label,dot,line,fade,ease}=d;
  const bags=[[1,2,3],[1,3,4],[1,4,5]];
  label([183,43],'한 bag에 모두 담기',C.ink,25);
  label([530,43],'세 bag으로 나누기',C.ink,25);
  line([356,36],[356,389],C.light,2);
  box(30,152,306,76,C.white,C.light,16);
  for(let i=0;i<5;i++)token(d,[63+i*60,190],i+1,false,C.blue,20);
  line([398,104],[398,276],C.light,5);
  bags.forEach((set,j)=>{
    const y=104+j*86;
    dot([398,y],C.ink,20,'ABC'[j]);
    box(436,y-34,236,68,C.white,C.light,14);
    set.forEach((v,k)=>token(d,[485+69*k,y],v));
  });
  fade(ease(t*2),()=>label([183,344],'5 − 1 = 4',C.muted,33));
  fade(ease(t*2-.6),()=>label([548,344],'3 − 1 = 2',C.teal,33));
  fade(ease(t*2),()=>label([360,394],'treewidth ≤ 2',C.teal,26));
}

function lowerBound(d,scene,t){
  const {C,box,label,dot,ring,line,fade,ease}=d;
  const u=ease(t);
  if(scene==='leaf'){
    label([420,39],'각 bag의 크기는 2 이하',C.ink,26);
    // A redundant leaf on the left is erased. The right leaf is not
    // redundant. The question mark allows room for at most one other vertex.
    const y=175;
    line([305,y],[535,y],C.light,5);
    line([24,90],[289,146],C.light,4,1,true);
    label([108,69],'다른 bag들',C.muted,22);
    fade(1-u,()=>{
      line([108,y],[305,y],C.light,5);
      box(42,137,125,76,C.white,C.light,15);
      token(d,[104,y],'a');
    });
    box(249,137,161,76,C.white,C.light,15);
    token(d,[294,y],'a');token(d,[364,y],'b');
    box(506,137,171,76,C.white,C.teal,15);
    token(d,[551,y],'x',true);
    ring([631,y],20,C.muted,2,true);
    fade(u,()=>{
      label([589,101],'끝 bag',C.teal,23);
      label([331,246],'x 없음',C.muted,24);
      label([589,246],'x 있음',C.teal,24);
      label([360,327],'x가 바로 옆에 없으면',C.ink,25);
      label([360,366],'더 먼 bag에도 있을 수 없다',C.ink,25);
    });
  }else{
    label([157,42],'오각형',C.ink,25);
    label([506,42],'x가 든 유일한 bag',C.ink,25);
    graph(d,small,[1],()=>d.path([small[4],small[0],small[1]],C.red,7,u));
    label([157,229],'x = 1',C.teal,26);
    box(389,169,158,82,C.white,C.teal,16);
    token(d,[435,210],1,true);
    ring([505,210],21,C.muted,2,true);
    const neighbors=[2,5];
    neighbors.forEach((v,k)=>{
      const z=ease(t*2-k*.9);
      fade(z,()=>token(d,d.mix(small[v-1],[505+k*101,210],z),v,k===1,C.red));
    });
    fade(ease(3*t-2),()=>{
      label([606,150],'자리 부족',C.red,22);
      label([502,309],'세 점이 필요하다',C.red,25);
      label([360,387],'2 ≤ treewidth ≤ 2',C.teal,31);
    });
  }
}

function draw(d,scene,t){
  if(scene==='branches')branches(d,t);
  else if(scene==='width')width(d,t);
  else if(scene==='leaf'||scene==='lower')lowerBound(d,scene,t);
  else rows(d,scene,t);
}
export default {
  id:'tree-decomp',title:'Tree decomposition',section:'8.4',
  definition:'Tree decomposition은 그래프의 꼭짓점 집합들을 트리 모양으로 배치한 것이다. 각 집합을 bag이라 하며, 모든 점과 변을 덮고 같은 점을 담은 bag들이 연결되어야 한다.',
  goal:'오각형에서 서로 이웃하지 않는 점들의 집합(independent set)을 구할 때 이웃한 bag끼리만 비교해도 충분한 이유를 밝히고, 오각형의 treewidth를 계산한다.',
  parts:[
    {name:'분해의 세 조건',heading:'부분별로 확인한 결과를 합치려면',cues:[
      ['cover',10,'오각형을 A, B, C 세 bag으로 덮는다. 모든 점이 적어도 한 bag에 있고, 각 변의 두 끝이 적어도 한 bag에 함께 있으므로 각 변을 검사할 수 있다.'],
      ['with',9,'점 1은 세 bag 모두에 있다. 이웃한 bag에서 공통으로 담은 점의 선택을 맞추면, A에서 1을 고른 결정은 B를 거쳐 C까지 이어진다. C에서는 5를 고를 수 없다.'],
      ['branches',9,'일반적인 트리에서도 같은 점을 담은 bag들이 연결되어 있으면 그 사이의 유일한 경로 전체에서 결정이 일치한다. 이것이 세 번째 조건의 역할이다.']
    ]},
    {name:'연결 조건',heading:'모든 변을 검사해도 놓치는 충돌',cues:[
      ['gap',7,'가운데 B에서 1만 빼도 모든 변을 검사할 수 있다. 특히 1과 5는 여전히 C에 함께 있다.'],
      ['failure',12,'A에서 1과 3, B에서 3, C에서 5를 고른다. A와 B는 3을 고르고 B와 C는 4를 빼므로 이웃끼리 일치한다. 그런데 1은 A에서 고르고 C에서 빼서, 합치면 이웃한 1과 5가 모두 선택된다.'],
      ['with',10,'B에 1을 복원하면 이 불일치가 사라진다. 각 점의 선택이 하나로 정해지고, 이웃한 두 점을 모두 고른 경우는 반드시 그 둘을 함께 담은 bag에서 드러난다.']
    ]},
    {name:'오각형의 treewidth',heading:'한 번에 세 점을 보는 것이 최선이다',cues:[
      ['width',11,'가장 큰 bag의 크기에서 1을 뺀 값이 분해의 width다. 모든 분해에서 가능한 최소 width를 treewidth라 한다. 앞의 세 bag으로 오각형의 treewidth는 2 이하이다.'],
      ['leaf',14,'모든 bag의 크기가 2 이하라고 가정한다. 이웃에 포함되는 끝 bag을 없애도 세 조건은 유지된다. 다섯 점을 덮어야 하므로 적어도 두 bag이 남는다. 이제 끝 bag에는 이웃 bag에 없는 점 x가 있다.'],
      ['lower',10,'연결 조건에 의해 x는 이 bag에만 있다. x에 닿는 두 변을 덮으려면 두 이웃도 이곳에 있어야 한다. 세 자리가 필요하므로 모순이다. 따라서 오각형의 treewidth는 정확히 2다.']
    ]}
  ],
  extra:{title:'첫 bag의 선택이 마지막 bag에 미치는 영향',
    intro:'A에서 3은 고정하고 1의 선택만 바꾼다. 두 경우 모두 B에서 4는 제외된다.',
    variants:[
      ['with','1과 3 선택','C에서도 1을 선택해야 한다. 5는 1과 이웃하므로 제외된다. 전체 선택은 {1, 3}이다.'],
      ['without','3만 선택','C에서 1과 4가 모두 제외되므로 5를 선택할 수 있다. 전체 선택은 {3, 5}다.']
    ]},draw
};
