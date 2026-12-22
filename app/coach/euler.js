// The learner chooses a side of the triangle. All later operations use that
// very lens, rotated by a third turn per choice. No hidden animation state.
const centre = [209, 202];
const turn = 2 * Math.PI / 3;
function local(k, x, y) {
  const c = Math.cos(k * turn), s = Math.sin(k * turn);
  return [centre[0] + c*x + s*y, centre[1] - s*x + c*y];
}
const vertex = j => local(j, 0, -149);
const side = j => local(j, 0, 74.5);

const steps = [
  {
    title:'마지막 한 변이 막힌다',
    text:'다섯 점의 모든 쌍을 이은 그래프가 K₅다. 아홉 변까지 그렸는데 4와 5 사이에 삼각형 123이 가로놓여 있다. 점을 옮겨 그려도 막힌다는 근거가 필요하다.',
    why:'지금은 4가 삼각형 안에, 5가 밖에 있다. 선을 구부려도 삼각형을 건너야 한다. 그렇다고 이 한 장면만으로는 다섯 점을 달리 배치할 가능성까지 배제할 수 없다. 그래서 점의 위치와 무관한 수를 찾는다.'
  },
  {
    title:'그리기 전에 면을 셀 수 있을까?',
    text:'교차 없이 그렸을 때 점의 수 n과 변의 수 m만으로 면의 수 f까지 결정된다면, 그림을 일일이 그릴 필요가 없다. 셋 사이의 관계를 찾기 위해 삼각형부터 줄인다.',
    why:'여기서 면은 그림의 점과 선을 뺀 평면의 각 연결 성분이다. 삼각형 밖으로 끝없이 뻗은 영역도 한 면이므로 f = 2다. 우선 그래프가 연결되어 있다고 가정한다.'
  },
  {
    title:'정의 8.12 · 한 변을 한 점으로',
    text:'양 끝이 다른 변 하나를 지우고 두 끝을 한 점으로 합치는 연산을 축약이라 한다. 다른 변은 모두 남긴다.',
    question:'어느 변을 축약할까? 점선 원을 누르면 양 끝이 합쳐진다.',
    choices:['2와 3', '3과 1', '1과 2'], correct:null,
    spots:[0,1,2].map(j => [...side(j),40]),
    feedback:['2와 3을 합쳤다. 1에서 나간 두 변 사이에 안쪽 면이 그대로 남는다.', '3과 1을 합쳤다. 2에서 나간 두 변이 같은 점에 닿아도 안쪽 면은 남는다.', '1과 2를 합쳤다. 3에서 나간 두 변이 같은 점에 닿아도 안쪽 면은 남는다.'],
    why:'점 하나와 변 하나가 줄고 면의 수는 그대로다. 변을 따라 두 끝을 붙일 때 경계가 짧아질 뿐, 선에 구멍을 내어 두 면을 잇는 일은 없기 때문이다.'
  },
  {
    title:'같은 두 점을 두 번 잇는 까닭',
    text:'같은 두 점을 잇는 서로 다른 변을 parallel edge라 한다. 두 점이 이어져 있다는 사실만 적는다면 한 변으로도 충분하다.',
    question:'축약 전의 안쪽 면까지 보존하려면 어떻게 해야 할까?',
    choices:['한 변만 남긴다', '둘 다 남긴다'], correct:1,
    feedback:['한 변을 지운 틈으로 안팎을 오갈 수 있다. 점들은 이어져 있지만 면 하나를 잃었다.', '두 변이 함께 닫힌 경계를 이룬다. 그래서 축약할 때 생긴 parallel edge를 그대로 둔다.'],
    why:'평면 그림을 줄일 때는 같은 두 점을 여러 번 잇는 변과 한 점에서 출발해 그 점으로 돌아오는 변도 허용한다. 이런 그래프를 여기서는 multigraph라 한다.'
  },
  {
    title:'남은 두 변 중 하나만 축약한다',
    text:'두 변을 모두 남긴 그림으로 돌아간다. 주황색 변을 축약하면 한 점에서 출발해 그 점으로 돌아오는 변, 즉 loop가 남는다. 이번에도 n과 m이 함께 줄어 n − m은 그대로다.',
    why:'서로 다른 두 점을 합친 덕분에 n이 정확히 1 줄었다. 이제 loop만 남았으므로 같은 방식으로 두 점을 합칠 수 없다.'
  },
  {
    title:'loop를 지우면 무슨 수가 바뀔까?',
    text:'loop를 지우면 안팎의 두 면이 한 면이 된다. 점은 그대로이고 변만 하나 줄어서, 지금까지 일정했던 n − m이 1만큼 커진다.',
    why:'loop는 단순 닫힌 곡선이다. Jordan curve theorem에 의해 양쪽은 서로 다른 면이고, loop를 지우면 그 두 면만 합쳐진다. 그래서 m과 f가 함께 1씩 줄어든다.'
  },
  {
    title:'두 연산에서 모두 값이 같은 식',
    text:'축약하면 점과 변이 하나씩 줄고, loop를 지우면 변과 면이 하나씩 줄었다. 네 장면의 수를 나란히 놓았다.',
    question:'어떤 식을 쓰면 네 장면의 값이 모두 같을까?',
    choices:['n − m', 'n − m + f', 'm + f'], correct:1,
    feedback:['마지막 두 줄에서 0이 1로 바뀐다. 그때 면의 수는 반대로 하나 줄었다.', '축약 때는 n과 −m의 변화가, loop를 지울 때는 −m과 f의 변화가 상쇄된다.', '첫 축약에서 f는 그대로인데 m만 1 줄어 5가 4로 바뀐다.'],
    why:'마지막에 한 점만 남으면 점 하나, 변 0개, 면 하나다. 그때의 1 − 0 + 1이 바로 처음 그림의 값이다.'
  },
  {
    title:'정리 8.13 · Euler’s formula', ms:3000,
    text:'교차 없이 그린 연결 그래프에 점이 둘 이상이면 서로 다른 점을 잇는 변이 있다. 그런 변을 계속 축약하고 남은 loop를 모두 지우면 한 점이 남는다. 따라서 처음에도 n − m + f = 2다.',
    why:'어떤 connected plane multigraph에서도 축약은 연결성을 보존한다. 한 점이 남을 때까지 n − 1번 축약하고, 남은 loop를 하나씩 지울 수 있다. 두 연산에서 모두 n − m + f가 변하지 않으므로 삼각형에서 관찰한 등식이 일반적으로 성립한다.'
  },
  {
    title:'따름정리 8.14 · 연결이 끊겨 있다면', ms:3000,
    text:'서로 떨어진 두 삼각형의 바깥 면은 하나다. 각 성분을 한 점으로 줄이고 남은 loop를 지우면 점 두 개와 면 하나가 남는다. 성분이 c개라면 같은 이유로 n − m + f = c + 1이다.',
    why:'성분별로 축약한 뒤 남은 loop를 모두 지우면 고립된 점 c개가 남는다. 평면에서 유한 개의 점을 뺀 영역은 연결되어 있으므로 면은 하나다. 한 성분이 다른 성분 안에 그려져 있어도 이 논증은 같다.'
  },
  {
    title:'다시 K₅로 · 필요한 일곱 번째 면',
    text:'처음의 아홉 변은 면 여섯 개를 만든다. 만약 K₅를 어떻게든 교차 없이 그렸다면, 점 다섯 개와 변 열 개로 면 일곱 개를 만들어야 한다.',
    why:'서로 다른 두 점을 고르는 방법이 5 × 4 ÷ 2 = 10가지다. K₅는 연결되어 있으므로 f = 2 − n + m = 2 − 5 + 10 = 7이다. 아직 일곱 면을 실제로 그릴 수 있다고 결론 내릴 수는 없다.'
  },
  {
    title:'명제 8.8 · 한 변에는 두 쪽이 있다',
    text:'면의 경계를 따라 변을 지나는 횟수가 그 면의 길이다. 삼각형 안쪽의 가지에서는 갔다가 돌아오므로 두 번 센다. 모든 면의 길이를 더하면 변마다 양쪽을 한 번씩 세어 2m이다.',
    why:'안쪽 면은 삼각형의 세 변과 가지의 양쪽을 지나 길이가 5다. 바깥 면은 길이가 3이다. 합은 8로, 네 변을 두 번씩 센 값과 같다. 가지처럼 양쪽 면이 같아도 두 번 센다는 점이 중요하다.',
    ms:3000
  },
  {
    title:'한 면에 적어도 세 번',
    text:'loop와 parallel edge가 없는 그래프를 simple graph라 한다. 연결된 simple plane graph에 점이 셋 이상이면 어느 면의 경계도 한두 번만 걸어서는 끝나지 않는다.',
    why:'길이 1에는 loop가 필요하다. 길이 2에서 서로 다른 변을 지나면 parallel edge다. 같은 변을 왕복하고 바로 끝났다면 양 끝에서 그 변 외에 이어서 돌 변이 없으므로 두 점 모두 degree가 1이다. 연결되어 있다면 그래프 전체가 그 한 변뿐이다.'
  },
  {
    title:'정리 8.17 · 한 번이 모자란다',
    text:'K₅에서 변 열 개의 양쪽을 세면 스무 번이다. 일곱 면에는 적어도 스물한 번이 필요하니 교차를 피할 수 없다. 일반적으로 3f ≤ 2m에 f = 2 − n + m을 넣으면 m ≤ 3n − 6이다.',
    why:'일반적으로 점이 셋 이상인 connected simple plane graph에서는 3f ≤ 2m이다. f = 2 − n + m을 넣으면 6 − 3n + 3m ≤ 2m, 즉 m ≤ 3n − 6이다. 연결되지 않았다면 같은 면에 닿은 서로 다른 성분을 변으로 이어도 교차가 생기지 않는다. 변을 더한 뒤에도 상한이 성립하므로 원래도 성립한다.',
    ms:2700
  },
  {
    title:'삼각형이 없으면 더 강해진다',
    text:'K₃,₃은 두 편에 세 점씩 두고 서로 다른 편의 점을 모두 이은 그래프다. 점이 여섯, 변이 아홉이므로 교차가 없다면 면은 다섯이다. 두 편을 오가는 고리에는 삼각형이 없다.',
    question:'한 면의 최소 길이에 면의 수 5를 곱하면 얼마일까?',
    choices:['15', '18', '20'], correct:2,
    feedback:['15는 길이 3을 허용한 계산이다. 세 번 건너면 반대편이라 출발점으로 돌아오지 못한다.', '18은 아홉 변의 양쪽을 한 번씩 센 값이다. 한 면을 도는 데 적어도 네 번이 필요하므로 두 번이 모자란다.', '한 면에 네 번씩, 모두 스무 번이 필요하다. 변 아홉 개로는 열여덟 번뿐이므로 교차를 피할 수 없다.'],
    why:'삼각형이 없는 simple graph에서 길이 3인 면은 불가능하다. 따라서 n ≥ 3인 연결된 평면 그림에서는 4f ≤ 2m이고, 4(2 − n + m) ≤ 2m에서 m ≤ 2n − 4를 얻는다. 서로 다른 성분을 잇는 변은 삼각형을 만들지 않으므로 이 상한도 연결되지 않은 경우에 성립한다.'
  }
];

function almostK5(d,t,count) {
  const {label,line,path,poly,dot,fade,ease,box,C,mix} = d;
  const [a,b,c,x,y]=[[157,50],[43,363],[242,198],[152,197],[419,363]];
  const faces=[[a,b,x],[b,c,x],[a,c,x],[a,c,y],[b,c,y]];
  if(count) {
    faces.forEach((p,j) => fade(ease(7*t-j), () => {
      poly(p,j%2 ? C.sky:C.mint);
      label(j===3?[282,220]:[0,1].map(i=>p.reduce((v,q)=>v+q[i]/3,0)),j+1,C.teal,23);
    }));
    fade(ease(7*t-5),()=>label([370,92],'바깥 6',C.teal));
  } else poly([a,b,c],C.sand);
  for(const [p,q] of [[a,b],[b,c],[c,a],[y,a],[y,b],[y,c],[x,a],[x,b],[x,c]])line(p,q,C.muted,3);
  if(!count){
    path([a,b,c,a],C.gold,5);
    // The segment xy meets bc once. The encounter is the obstacle.
    const cross=(p,q)=>p[0]*q[1]-p[1]*q[0], diff=(p,q)=>p.map((n,i)=>n-q[i]);
    const u=cross(diff(b,x),diff(c,b))/cross(diff(y,x),diff(c,b));
    const hit=mix(x,y,u), k=ease(t/.78);
    line(x,y,C.red,5,k,true);
    if(k>=u){
      dot(hit,C.paper,15);
      for(const s of [-1,1])line([hit[0]-8,hit[1]+8*s],[hit[0]+8,hit[1]-8*s],C.red,4);
    }
  }
  [a,b,c,x,y].forEach((p,j)=>dot(p,j>=3?C.blue:C.ink,21,j+1));
  line([462,58],[462,374],C.light,2);
  if(count){
    label([578,86],'지금 그림',C.muted);
    label([578,137],'5 − 9 + 6 = 2',C.ink,29);
    label([578,228],'K₅라면',C.blue,28);
    label([578,279],'5 − 10 + f = 2',C.ink,29);
    fade(ease((t-.5)*2),()=>label([578,348],'f = 7',C.teal,43));
  }else{
    label([577,100],'모든 점 쌍',C.muted);
    label([577,165],'9 + 1 = 10',C.ink,33);
    box(481,230,194,96,C.rose);
    label([578,261],'마지막 한 변',C.red,24);
    label([578,298],'4 ┄ 5',C.red,31);
  }
}

function cubic(a,b,c,e){
  return Array.from({length:49},(_,i)=>{
    const t=i/48, u=1-t;
    return a.map((x,j)=>u*u*u*x+3*u*u*t*b[j]+3*u*t*t*c[j]+t*t*t*e[j]);
  });
}

// Contract one edge of a triangle, then contract one side of the resulting
// bigon. Two cubic arcs keep the interior open even when endpoints coincide.
function reduction(d,i,t,value,answers,mini=false){
  const {label,ring,line,poly,fade,dot,mix,box,path,ease,C} = d;
  const k=i===2 ? value??0 : answers?.[2]??0;
  const P=(x,y)=>local(k,x,y);
  const a=i<2?0:i===2?(value==null?0:ease((t-.1)/.8)):1;
  const b=i<4?0:i===4?ease((t-.1)/.8):1;
  const open=i===3 && value===0 ? ease(t/.8):0;
  const erase=i===5 ? ease(t/.8):0;
  const tip=mix(vertex(k),P(-86,0),b);
  function flank(j,s){
    const end=mix(mix(vertex(j),P(0,149),a),P(-86,0),b);
    const control=sign=>mix(mix(mix(vertex(k),vertex(j),sign<0?1/3:2/3),P(s*147,sign*97),a),
      s<0?P(-86,0):P(164,sign*199),b);
    return cubic(tip,control(-1),control(1),end);
  }
  const left=flank(k+1,-1), right=flank(k+2,1);
  fade((1-open)*(1-erase)*(i===1?ease(t):1),()=>{
    poly([...left,...right.slice().reverse()],C.mint);
    if(!mini)label(centre,'안',C.teal,28);
  });
  path(left,i===4?C.gold:C.ink,i===4?7:4,1-open);
  path(right,C.ink,4,1-erase);
  if(i<=2)line(left.at(-1),right.at(-1),value!=null?C.gold:C.ink,value!=null?7:4);
  if(i===2 && value==null){
    for(let j=0;j<3;j++){
      ring(side(j),30,C.gold,3,true);
      dot(side(j),C.gold,7);
    }
  }
  const point=(p,j,u)=>dot(p,C.ink,21,!mini&&u<.69?j%3+1:'');
  point(tip,k,b);
  if(b<1){
    point(left.at(-1),k+1,a);
    point(right.at(-1),k+2,a);
  }
  if(mini)return;
  if(i===3 && value===1)fade(ease(t),()=>ring(centre,42,C.teal,3,true));
  if(i===3 && value===0)path([centre,P(-155,0)],C.red,5,ease((t-.52)*2.1),true);
  label([205,388],i===1?'바깥도 한 면':i===2?(value==null?'축약할 변을 선택':'두 끝을 하나로'):i===3?(value===0?'안과 밖이 통한다':'parallel edge'):i===4?'한 점에 남은 loop':'한 점과 한 면',open?C.red:C.muted,25);

  const state=b===1?[1,1,2]:a===1?[2,2,2]:[3,3,2];
  if(erase===1)state.splice(1,2,0,1);
  if(open===1)state.splice(1,2,1,1);
  const last=i===5?[1,1,2]:i===4?[2,2,2]:i===3?[2,2,2]:[3,3,2];
  box(403,59,287,225,C.white,C.light,18);
  state.forEach((n,j)=>{
    const y=103+j*68;
    label([433,y],['점   n','변   m','면   f'][j],C.muted,26,600,'left');
    if(n!==last[j])label([576,y],last[j]+' →',C.muted,24);
    label([644,y],n,n!==last[j]?(open?C.red:C.teal):C.ink,34);
  });
  if(i>=2)label([546,345],'n − m = '+(state[0]-state[1]),i===5&&erase===1?C.blue:C.ink,34);
}

function compare(d,t,value){
  const {label,box,line,fade,C,ease}=d;
  const col=[109,247,334,421,590], ys=[139,207,275,343];
  ['그림','n','m','f',value==null?'어떤 식?':steps[6].choices[value]].forEach((s,j)=>label([col[j],68],s,C.muted,25));
  line([38,99],[682,99],C.light,2);
  [[3,3,2],[2,2,2],[1,1,2],[1,0,1]].forEach(([n,m,f],j)=>{
    const y=ys[j];
    fade(value==null?ease(t*5-j):1,()=>{
      label([col[0],y],['삼각형','평행한 두 변','loop','한 점'][j],C.ink,24);
      [n,m,f].forEach((v,k)=>label([col[k+1],y],v,C.ink,30));
      if(value==null)label([col[4],y],'?',C.blue,28);
      else fade(ease(t*5-j),()=>{
        const change=(value===0&&j===3)||(value===2&&j>0);
        box(510,y-25,160,50,change?C.rose:C.mint);
        label([590,y],[n-m,n-m+f,m+f][value],change?C.red:C.teal,30);
      });
    });
  });
}

function general(d,t,split){
  const {ctx,C,label,box}=d;
  label([360,48],split?'성분 둘 · 바깥 면 하나':'성분 하나 · 바깥 면 하나',C.muted);
  const positions=split?[212,508]:[360], c=positions.length;
  const part=Math.min(2,Math.floor(t*3)), progress=t*3-part;
  for(const x of positions){
    ctx.save();
    ctx.translate(x,174);
    ctx.scale(.54,.54);
    ctx.translate(-centre[0],-centre[1]);
    reduction(d,[2,4,5][part],progress,0,{2:0},true);
    ctx.restore();
  }
  const row=part+Number(progress>=(part===2 ? .8 : .9)), n=Math.max(1,3-row)*c;
  label([360,300],n+' − '+(3-row)*c+' + '+(row===3?1:c+1)+' = '+(c+1),C.ink,31);
  box(115,343,490,63,C.mint);
  label([360,374],split?'n − m + f = c + 1':'n − m + f = 2',C.teal,33);
}

function walks(d,t){
  const {label,path,line,poly,dot,box,C,ease,fade}=d;
  const a=[214,46], b=[46,352], c=[382,352], q=[178,237];
  poly([a,b,c],C.sky,C.ink,4);line(b,q,C.ink,5);
  [a,b,c,q].forEach(p=>dot(p,C.ink,9));
  const inside=[[214,87],[117,263],[165,222],[181,217],[194,225],[198,242],[191,252],[99,332],[348,332],[214,87]];
  const outside=[[23,366],[214,21],[405,366],[23,366]];
  path(inside,C.blue,6,ease(t/.63));
  path(outside,C.gold,6,ease((t-.63)/.37));
  label([552,92],'안쪽 면',C.blue,26);
  fade(ease((t-.46)/.15),()=>label([552,141],'3 + 2 = 5',C.blue,33));
  fade(ease((t-.57)/.15),()=>label([552,204],'바깥 면',C.gold,26));
  fade(ease((t-.80)/.2),()=>{
    label([552,253],'3',C.gold,33);
    box(429,305,253,68,C.mint);
    label([555,339],'5 + 3 = 2 × 4',C.teal,29);
  });
}

function shortBoundaries(d,t){
  const {C,dot,label,path,fade,box,ease}=d;
  for(let j=0;j<3;j++){
    const x=132+j*228,a=[x-65,187],b=[x+65,187];
    const above=cubic(a,[x-26,104],[x+26,104],b),below=cubic(a,[x-26,270],[x+26,270],b);
    const loop=cubic([x,234],[x-159,70],[x+159,70],[x,234]);
    const graph=j===0?loop:j===1?[...above,...below.reverse()]:[a,b];
    label([x,60],j===0?'길이 1':'길이 2',C.muted);
    path(graph,C.ink,5);
    const w=ease(3*t-j);
    const walk=j===2?[[x-66,165],[x+66,165],[x+85,187],[x+66,209],[x-66,209],[x-85,187],[x-66,165]]:graph;
    path(walk,C.gold,6,w);
    if(j===0)dot(graph[0],C.ink,11);
    else {dot(a,C.ink,11);dot(b,C.ink,11);}
    label([x,276],['loop','parallel edge','한 변 왕복'][j],C.ink,24);
    fade(w,()=>label([x,318],j===2?'점이 두 개뿐':'단순성 위반',C.red,24));
  }
  box(100,353,520,55,C.mint);
  label([360,381],'각 면의 길이 ≥ 3',C.teal,29);
}

// Each column is one face. Each mark consumes a side of an edge, so the
// uncovered positions are a certificate of impossibility, not a drawing.
function budget(d,t,bipartite,value){
  const {C,label,path,box,ease,fade,line}=d;
  const m=bipartite?9:10, f=bipartite?5:7, min=bipartite?4:3;
  const tooSmall=bipartite&&value===0, rows=tooSmall?3:min;
  const cell=bipartite?91:83;
  label([360,40],'한 칸에 변의 한쪽을 한 번씩',C.muted,24);
  for(let j=0;j<f;j++){
    const x=360+(j-(f-1)/2)*cell;
    label([x,90],'면 '+(j+1),C.ink,22);
    for(let r=0;r<min;r++){
      const n=j*rows+r, y=114+r*37;
      const missing=n>=2*m||r>=rows;
      box(x-32,y,64,28,C.white,C.light,7);
      const w=ease((t*(rows*f+4)-n)*.45);
      fade(w,()=>{
        box(x-32,y,64,28,missing?C.rose:C.mint,null,7);
        if(missing)label([x,y+13],tooSmall?'?':'×',C.red,24);
        else line([x-17,y+14],[x+17,y+14],C.teal,6);
      });
    }
  }
  const y=bipartite?296:270;
  label([181,y],'필요   '+rows+' × '+f+' = '+rows*f,tooSmall?C.red:C.ink,26);
  label([533,y],'공급   2 × '+m+' = '+2*m,C.blue,26);
  if(bipartite){
    box(69,337,582,58,tooSmall?C.sand:C.rose);
    label([360,366],tooSmall?'세 번 걸으면 반대편에 도착한다':'18 < 20     두 번 모자란다',tooSmall?C.gold:C.red,27);
  }else{
    fade(ease(4*t-2.2),()=>{
      label([360,327],'20 < 21     한 번 모자란다',C.red,27);
      label([360,380],'3f ≤ 2m     →     m ≤ 3n − 6',C.teal,30);
    });
  }
}

function bipartition(d,t){
  const {label,line,dot,C,path,ease}=d;
  const p=[0,1,2].map(j=>[80,98+j*120]),q=[0,1,2].map(j=>[340,98+j*120]);
  p.forEach(a=>q.forEach(b=>line(a,b,C.light,4)));
  path([p[0],q[1],p[2],q[2]],C.gold,7,ease(t));
  p.forEach((a,j)=>dot(a,C.blue,21,'ABC'[j]));
  q.forEach((a,j)=>dot(a,C.teal,21,j+1));
  label([210,391],'K₃,₃의 연결 관계',C.muted,24);
  label([540,87],'교차가 없다면',C.ink,27);
  label([540,141],'6 − 9 + f = 2',C.ink,29);
  label([540,202],'f = 5',C.teal,37);
  label([540,285],'세 변을 걸으면',C.gold,25);
  label([540,336],'A → 2 → C → 3',C.gold,29);
}

function draw(d,i,t,value,answers){
  if(i===0 || i===9)almostK5(d,t,i===9);
  else if(i<=5)reduction(d,i,t,value,answers);
  else if(i===6)compare(d,t,value);
  else if(i<=8)general(d,t,i===8);
  else if(i===10)walks(d,t);
  else if(i===11)shortBoundaries(d,t);
  else if(i===13 && value==null)bipartition(d,t);
  else budget(d,t,i===13,value);
}

export default {
  id:'euler',section:'8.1',title:'Euler’s formula',
  subtitle:'K₅의 마지막 한 변을 왜 그릴 수 없을까?',
  steps,draw
};
