// The two histories differ only at vertex 1. Their restrictions to B are
// identical until B contains 1. Keep the column for each vertex fixed.
const cycle = [[0,-142],[135,-44],[83,115],[-83,115],[-135,-44]];
const pent = (x, y, scale) => cycle.map(([dx,dy]) => [x+scale*dx,y+scale*dy]);
const large = pent(360,206,1);
const small = pent(157,209,.79);
const rowY = [103,205,307];
const cell = (row,v) => [393+62*(v-1),rowY[row]];
const gaps = [1,2,5];
const steps = [
  {
    title:'세 번째 점을 골라 볼까?',
    text:'어느 두 점도 서로 이웃하지 않는 점들의 집합을 independent set이라 한다. 오각형에서 1과 3을 골랐다. 한 점 더 고를 수 있을까?',
    question:'그림에서 추가할 점을 누르거나 아래에서 답을 골라 봐.',
    choices:['2','4','5','더 못 고른다'], correct:3,
    spots:[2,4,5].map(v=>[...large[v-1],40]).concat([null]),
    feedback:[
      '2는 이미 고른 1과 3에 모두 닿아 있다. 변 두 개가 동시에 문제가 된다.',
      '4는 1과 떨어져 있지만 3과는 이웃한다. 변 34를 확인해 봐.',
      '5와 3은 멀리 있지만, 오각형을 닫는 변 51 때문에 5와 1은 이웃이다.',
      '2와 4는 3 옆에 있고 5는 1 옆에 있다. 그런데 그래프를 나눠서 보면 이 마지막 충돌을 놓치기 쉽다.'
    ],
    why:'다르게 골라도 세 점은 불가능하다. 고른 점마다 시계 방향으로 바로 다음 점은 비워야 한다. 이 빈 점들이 서로 다르므로 세 점을 고르려면 총 여섯 점이 필요하다.'
  },
  {
    title:'다섯 변을 나누어 검사하기',
    text:'점이 n개면 후보가 2ⁿ개라서 일일이 검사하기 어렵다. 한 번에 살필 점들의 집합을 bag이라 하자. A에서 두 변, B에서 한 변, C에서 두 변을 검사한다.',
    why:'예컨대 C는 4와 5, 5와 1을 함께 담는다. 그래서 C 안에서 변 45와 51을 검사할 수 있다. A와 C에 1이 중복되는 것은 허용한다.'
  },
  {
    title:'앞의 선택 두 가지를 비교하면',
    text:'이웃한 bag끼리는 공통인 점의 선택만 맞추기로 한다. A와 B에 공통인 점은 3뿐이다. A에서 3을 고르면 B에서도 3을 고르고 4는 뺀다.',
    question:'A의 선택을 번갈아 눌러 봐. B에서는 무엇이 달라질까?',
    choices:['A에서 1과 3 선택','A에서 3만 선택'], correct:null,
    feedback:[
      'B는 3을 고르고 4를 뺀다. A가 1을 골랐다는 정보는 B에 없다.',
      'B는 이번에도 3을 고르고 4를 뺀다. A에서 1에 대한 결정이 바뀌어도 B의 기록은 똑같다.'
    ],
    why:'앞의 선택을 전부 기록해 두면 두 경우를 구별할 수 있다. 하지만 그러면 작은 부분만 보며 계산하려던 장점이 사라진다. 어디까지 기록해야 충분할지가 핵심이다.'
  },
  {
    title:'세 bag의 선택을 비교하면',
    text:'A에서 1과 3을, B에서 3만 고른 경우를 보자. C에서는 5만 고른다. 각 bag 안에는 함께 고른 이웃이 없다.',
    question:'바로 옆 bag과 겹치는 점만 비교하면 어느 쪽에서 불일치가 드러날까?',
    choices:['A와 B','B와 C','둘 다 통과'], correct:2,
    feedback:[
      'A와 B는 3만 비교한다. 양쪽 모두 3을 골랐으니 일치한다.',
      'B와 C는 4만 비교한다. 양쪽 모두 4를 뺐으니 이 검사도 통과한다.',
      'A와 B는 3을 골랐고, B와 C는 4를 뺐다. 이웃한 bag끼리의 검사에서는 문제가 드러나지 않는다.'
    ],
    why:'C 안에는 1과 5가 모두 있다. 그런데 C 자체의 선택은 5 하나다. 1을 고른 곳은 A이고 A와 C는 직접 비교하지 않는다.'
  },
  {
    title:'변 51을 검사했는데도 놓친 이유',
    text:'각 bag에서 고른 점을 합치면 1과 5가 이웃한다. C에서 변 51을 검사할 때는 1을 빼고 계산했다. A에서 고른 1과 C에서 뺀 1은 같은 점이다.',
    why:'모든 변을 검사할 장소가 이미 있다. 빠진 정보는 변의 존재가 아니라 1을 골랐는지 여부다. A와 C 사이의 B에 1이 없어서 두 결정을 비교할 길이 끊겼다.'
  },
  {
    title:'가운데 bag을 직접 고치기',
    text:'A와 C는 그대로 두고 B에 점을 하나 더 담을 수 있다. 1과 5를 함께 고르는 실수를 이웃한 bag끼리 비교해서 잡아내려 한다.',
    question:'B의 빈칸 중 어디에 점을 넣어야 할까? 그림의 점선을 눌러 봐.',
    choices:['1 추가','2 추가','5 추가'], correct:0,
    spots:gaps.map(v=>[...cell(1,v),30]),
    feedback:[
      '1을 넣으면 A에서 고른 1을 B에서도 고른다. 이제 C가 1을 빼면 B와 C 사이에서 바로 들킨다.',
      '2는 A와 B에서 모두 빼면 된다. 1에 대한 결정은 여전히 A에서 C로 전달되지 않는다.',
      'B에서 3과 5를 함께 골라도 두 점은 이웃하지 않는다. C와 5의 선택까지 맞췄지만 여전히 1의 기록은 끊겨 있다.'
    ],
    why:'C에서 1을 아예 지워 버리면 두 기록의 불일치는 사라진다. 대신 1과 5가 함께 있는 bag이 없어져 변 51을 검사할 수 없게 된다.'
  },
  {
    title:'같은 두 경우를 다시 실험하기',
    text:'B에도 1을 넣었다. 이번에는 A에서 1을 골랐는지에 따라 B의 기록이 달라진다. C는 이제 B만 보고도 5를 고를 수 있는지 안다.',
    question:'A의 선택을 바꿔 가며 C에서 5가 어떻게 되는지 확인해 봐.',
    choices:['A에서 1과 3 선택','A에서 3만 선택'], correct:null,
    feedback:[
      '1이 세 bag에서 모두 선택된다. C에서 변 51을 검사하므로 5를 고를 수 없다.',
      '1이 세 bag에서 모두 빠진다. 4도 고르지 않았으니 C에서 5를 골라도 된다. 전체 선택은 3과 5다.'
    ],
    why:'첫 번째 경우 1이 세 칸에서 선택되지만 실제로는 점 하나다. 선택의 크기를 구할 때 1을 세 번 더하지 않도록 해야 한다.'
  },
  {
    title:'2는 왜 첫 bag에만 남겨도 될까?',
    text:'2의 이웃은 1과 3뿐이다. 두 변을 모두 A에서 검사했고 뒤에서는 2를 다시 결정할 일도 없다. 한 bag에만 들어 있는 점은 기록이 끊길 수 없다.',
    why:'5도 이웃 1, 4와 함께 C에만 있으면 충분하다. 모든 점을 끝까지 남기면 일관성은 지킬 수 있지만 한 번에 살펴야 할 점이 너무 많아진다.'
  },
  {
    title:'한 줄에서 트리로',
    text:'bag들을 트리로 잇는다. 같은 점을 담은 두 bag 사이의 유일한 길에서 모든 bag이 그 점을 담으면, 이웃끼리 맞춘 선택이 길 전체에서 일치한다.',
    why:'같은 점 v를 담는 bag들의 모임이 연결된 subtree를 이룬다는 조건이다. 트리의 다른 가지에 v가 없다면 그 가지까지 v를 전달할 필요는 없다.'
  },
  {
    title:'정의 8.39 · Tree decomposition',
    text:'모든 점은 한 bag 이상에 들어가고, 각 변의 양 끝은 한 bag 이상에 함께 들어간다. 같은 점을 담은 bag들은 연결된다. 이 세 조건을 만족하는 트리와 bag의 모임을 tree decomposition이라 한다.',
    why:'각 점의 선택이 어디서나 같으므로 전체 선택이 하나로 정해진다. 이웃한 두 점을 함께 골랐다면 그 둘을 담은 bag에서도 함께 골랐어야 하므로 그곳에서 적발된다. 반대로 전체 independent set을 각 bag에 제한하면 모든 검사를 통과한다.'
  },
  {
    title:'분해의 width와 그래프의 treewidth',
    text:'가장 큰 bag의 크기에서 1을 뺀 값이 그 분해의 width다. 가능한 모든 분해의 width 중 최솟값을 그래프의 treewidth라 한다.',
    question:'오각형에서 width가 2인 분해를 하나 찾았다. 이 사실만으로 얻는 결론은?',
    choices:['2 이상','2 이하','정확히 2'], correct:1,
    feedback:[
      '최솟값은 방금 찾은 값보다 클 수 없다. 오히려 더 작은 분해가 있을 가능성이 남는다.',
      '세 점짜리 bag으로 충분하다는 것을 보였다. 두 점짜리 bag만으로는 왜 안 되는지 아직 보여야 한다.',
      '실제 값은 2지만 지금 본 한 가지 분해만으로는 더 작은 width가 불가능하다는 결론까지는 얻지 못한다.'
    ],
    why:'다섯 점을 한 bag에 넣으면 width가 4인 분해도 생긴다. 그러니 한 분해의 width를 곧바로 그래프의 treewidth라고 할 수 없다.'
  },
  {
    title:'두 점씩만 담을 수 없는 이유',
    text:'모든 bag의 크기가 2 이하라고 가정하자. 이웃 bag에 통째로 포함되는 끝 bag이 있으면 계속 떼어 낸다. 남은 끝 bag에는 이웃 bag에 없는 점 x가 있다.',
    why:'끝 bag은 분해 트리에서 이웃이 하나인 bag이다. 이웃에 포함되면 그 bag을 떼어도 점과 변이 여전히 덮이고 연결 조건도 깨지지 않는다. 이를 반복해도 한 bag만 남을 수는 없다. 다섯 점을 모두 담아야 하기 때문이다.'
  },
  {
    title:'오각형의 treewidth는 정확히 2',
    text:'x는 이 끝 bag에만 있다. 다른 곳에도 있다면 바로 옆 bag에도 있어야 한다. 따라서 x와 두 이웃을 이 한 bag에 모두 담아야 한다. 두 자리로는 부족하다.',
    why:'오각형의 모든 점에는 서로 다른 이웃이 둘 있다. 어느 점을 x로 잡아도 이 모순이 생기므로 treewidth는 2 이상이다. 앞서 만든 세 bag의 분해가 2 이하를 보였으니 정확히 2다.'
  }
];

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
function opener(d,t,value){
  const {C,line,ring,label,fade,ease}=d;
  const option=[2,4,5][value];
  const hit=option===2?[1,3]:option===4?[3]:[1];
  graph(d,large,[1,3],()=>{
    if(option)for(const n of hit)line(large[option-1],large[n-1],C.red,8,ease(t*1.5));
    if(value===3)for(const [i,j] of [[1,2],[3,4],[1,5]])line(large[i-1],large[j-1],C.gold,7,ease(t*1.5));
  },25);
  for(const v of [2,4,5]){
    if(value==null)ring(large[v-1],36-4*ease(t),C.blue,3,true);
    else if(v===option||value===3)fade(ease(t*2),()=>ring(large[v-1],31,C.red,4));
  }
  label([360,195],'1, 3 선택',C.teal,27);
  const msg=value==null?'점선 안의 점을 눌러 보기':option?'이웃과 충돌한다':'세 후보 모두 탈락';
  label([360,391],msg,value==null?C.blue:option?C.red:C.ink,24);
}

function rows(d,i,t,value,answers){
  const {C,box,line,dot,ring,label,path,mix,fade,ease}=d;
  const part=(a,b)=>ease((t-a)/(b-a));
  const add=i===5?gaps[value]:null;
  const repaired=i>=6 || add===1;
  const first=i===2?value!==1:i===6?(value??answers[2])!==1:i===7?(answers[6]??answers[2])!==1:true;
  const bags=[[1,2,3],repaired?[1,3,4]:add?[3,4,add]:[3,4],[1,4,5]];
  const coverage=i===1||i===9;
  const colors=[C.blue,C.violet,C.gold];
  const selected=[first?[1,3]:[3],repaired&&first?[1,3]:add===5?[3,5]:[3],i===2?[]:i>=6&&first?[1]:[5]];
  const conflict=i===4||i===5;
  const points=i===1?small.map((p,k)=>mix(large[k],p,part(0,.35))):small;
  const picked=coverage||i===3?[]:i===2?selected[0]:[...selected[0],...selected[2]];
  const appear=j=>i===1?part(.3+j*.21,.57+j*.21):1;
  graph(d,points,picked,()=>{
    if(coverage) {
      const checks=[[0,1,2],[2,3],[3,4,0]];
      checks.forEach((ids,j)=>path(ids.map(k=>points[k]),colors[j],7,i===9?part(j*.25,j*.25+.45):appear(j)));
    }else if(conflict||i===6){
      line(points[0],points[4],conflict?C.red:C.gold,8,i===4?part(.25,.85):1);
    }else if(i===7){
      path(points.slice(0,3),C.blue,8,part(0,.8));
    }
  });
  if(i===6&&first)fade(part(.66,1),()=>ring(points[4],29,C.gold,4,true));
  if(i===7)ring(points[1],30,C.blue);
  const note=[
    null,'검사할 다섯 변','채운 점은 선택','각 bag에서만 검사','1과 5가 이웃',
    '1과 5가 이웃',first?'5는 고를 수 없다':'5를 고를 수 있다','2의 이웃은 1과 3',null,'다섯 변을 덮는다'
  ][i];
  fade(appear(0),()=>{
    label([157,36],'오각형',C.muted,24);
    label([157,385],note,conflict?C.red:i===6||i===2?C.teal:C.ink,23);
    label([508,36],coverage?'각 bag이 검사하는 변':i===2?'A와 B에서 고른 점':'채운 점은 선택, 빈 점은 제외',C.muted,22);
  });
  // T runs down the letter column. Equal-numbered cells stack vertically.
  for(let j=0;j<3;j++)fade(appear(j),()=>{
    box(354,rowY[j]-36,332,72,C.white,coverage?colors[j]:C.light,16,2.5);
    if(j)line([320,rowY[j-1]+21],[320,rowY[j]-21],C.muted,3);
    dot([320,rowY[j]],coverage?colors[j]:C.ink,21,'ABC'[j],C.white,23);
    if(coverage){
      const sets=[[[1,2],[2,3]],[[3,4]],[[4,5],[5,1]]];
      for(const [u,v] of sets[j]){
        const a=cell(j,u),b=cell(j,v);
        if(u===5)path([a,[a[0],340],[b[0],340],b],colors[j],4,appear(j));
        else line(a,b,colors[j],5,appear(j));
      }
    }
  });
  if(!coverage||i===9){
    for(const [j,v] of [[0,3],[1,4]]){
      if(i===2&&j===1)continue;
    const focus=i===3&&value!=null&&(value===2||value===j);
      const a=cell(j,v),b=cell(j+1,v);
      const run=i===3&&value==null?part(.32*j,.32*j+.55):i===2||focus?part(.05,.8):1;
      line(a,b,focus?C.blue:v===3&&!coverage?C.teal:C.muted,focus?8:4,run);
      if(focus)fade(part(.35,1),()=>{
        ring(a,28,C.blue,3);ring(b,28,C.blue,3);
      });
    }
  }
  if(i===4 || (i===5&&!repaired)){
    line(cell(0,1),cell(2,1),C.red,4,i===4?part(0,.7):1,true);
  }
  if(add===2||add===5)line(cell(1,add),cell(add===2?0:2,add),C.blue,5,part(0,.7));
  if(repaired){
    const color=i===5||i===6&&first?C.teal:C.blue;
    const run=i===7?1:part(0,.83);
    line(cell(0,1),cell(1,1),color,6,Math.min(1,2*run));
    line(cell(1,1),cell(2,1),i===5?C.red:color,6,Math.max(0,2*run-1));
    if(i===5)fade(part(.5,1),()=>ring(cell(2,1),28,C.red,4));
  }
  bags.forEach((set,j)=>fade(appear(j),()=>{
    for(const v of set){
      const chosen=selected[j].includes(v) && !coverage;
      const p=cell(j,v);
      if(i===2&&j===2) {
        fade(.4,()=>dot(p,C.paper,21,v,C.muted,23));
      }else{
        token(d,p,v,chosen);
        if((i===2||i===6)&&v===1&&value!=null){
          const pulse=Math.sin(Math.PI*part(j*.26,j*.26+.43));
          fade(pulse,()=>ring(p,29,C.blue,3));
        }
        if(i===7&&v===2)ring(p,28,C.blue,4);
        if(i===9&&v===1)ring(p,26,C.blue,3);
        if(i===4&&v===1)fade(part(.45,1),()=>ring(p,29,C.red,4));
        if(i===5&&j===1&&v===add)ring(p,28,C.blue,3);
      }
    }
  }));
  if(i===4){
    dot(cell(1,1),C.rose,21,'?',C.red,26);
  }
  if(i===5)for(const v of gaps)if(add!==v){
    dot(cell(1,v),C.sky,22,v,C.blue,23);
    ring(cell(1,v),value==null?29-5*ease(t):24,C.blue,3,true);
  }
  const caption=[
    null,'A · 12, 23     B · 34     C · 45, 51','B에서 3 선택, 4 제외',
    value===0?'공통인 3은 둘 다 선택':value===1?'공통인 4는 둘 다 제외':value===2?'두 비교 모두 일치':'A와 B, B와 C를 비교',
    '1을 A는 선택, C는 제외',repaired?'B와 C에서 1이 다르다':add?'1의 선택은 여전히 끊긴다':'빈칸 하나를 눌러 보기',
    first?'1을 세 곳에서 모두 선택':'1을 세 곳에서 모두 제외','2는 A에서만 결정한다',null,'같은 번호의 칸은 이어진다'
  ][i];
  fade(appear(2),()=>label([504,385],caption,i===4||i===5&&value!=null?C.red:i===5?C.blue:C.ink,23));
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

function width(d,t,value){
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
  if(value!=null)fade(ease(t*2),()=>label([360,394],'treewidth ≤ 2',C.teal,26));
}

function lowerBound(d,i,t){
  const {C,box,label,dot,ring,line,fade,ease}=d;
  const u=ease(t);
  if(i===11){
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

export default {
  id:'tree-decomp', title:'Tree decomposition', subtitle:'가운데 bag에 왜 1이 필요할까?', section:'8.4',
  steps,
  draw(d,i,t,value,answers={}){
    if(i===0)opener(d,t,value);
    else if(i===8)branches(d,t);
    else if(i===10)width(d,t,value);
    else if(i>=11)lowerBound(d,i,t);
    else rows(d,i,t,value,answers);
  }
};
