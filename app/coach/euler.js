const centre = [209, 202];
const turn = 2 * Math.PI / 3;
function local(k, x, y) {
  const c = Math.cos(k * turn), s = Math.sin(k * turn);
  return [centre[0] + c*x + s*y, centre[1] - s*x + c*y];
}
const vertex = j => local(j, 0, -149);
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
function reduction(d,i,t,mini=false){
  const {label,line,poly,fade,dot,mix,box,path,ease,C} = d;
  const k=0;
  const P=(x,y)=>local(k,x,y);
  const a=i===2?ease((t-.1)/.8):1;
  const b=i<4?0:i===4?ease((t-.1)/.8):1;

  const erase=i===5 ? ease(t/.8):0;
  const tip=mix(vertex(k),P(-86,0),b);
  function flank(j,s){
    const end=mix(mix(vertex(j),P(0,149),a),P(-86,0),b);
    const control=sign=>mix(mix(mix(vertex(k),vertex(j),sign<0?1/3:2/3),P(s*147,sign*97),a),
      s<0?P(-86,0):P(164,sign*199),b);
    return cubic(tip,control(-1),control(1),end);
  }
  const left=flank(k+1,-1), right=flank(k+2,1);
  fade(1-erase,()=>{
    poly([...left,...right.slice().reverse()],C.mint);
    if(!mini)label(centre,'안',C.teal,28);
  });
  path(left,i===4?C.gold:C.ink,i===4?7:4);
  path(right,C.ink,4,1-erase);
  if(i<=2)line(left.at(-1),right.at(-1),C.gold,7);
  const point=(p,j,u)=>dot(p,C.ink,21,!mini&&u<.69?j%3+1:'');
  point(tip,k,b);
  if(b<1){
    point(left.at(-1),k+1,a);
    point(right.at(-1),k+2,a);
  }
  if(mini)return;
  label([205,388],i===2?'두 끝을 하나로':i===4?(b<1?'주황색 변 축약':'한 점에 남은 loop'):(erase<1?'loop 삭제':'한 점과 한 면'),C.muted,25);

  const state=b===1?[1,1,2]:a===1?[2,2,2]:[3,3,2];
  if(erase===1)state.splice(1,2,0,1);

  const last=i===5?[1,1,2]:i===4?[2,2,2]:[3,3,2];
  box(403,59,287,225,C.white,C.light,18);
  state.forEach((n,j)=>{
    const y=103+j*68;
    label([433,y],['점   n','변   m','면   f'][j],C.muted,26,600,'left');
    if(n!==last[j])label([576,y],last[j]+' →',C.muted,24);
    label([644,y],n,n!==last[j]?C.teal:C.ink,34);
  });
  label([546,345],state[0]+' − '+state[1]+' + '+state[2]+' = 2',C.teal,32);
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
    reduction(d,[2,4,5][part],progress,true);
    ctx.restore();
  }
  const row=part+Number(progress>=(part===2 ? .8 : .9)), n=Math.max(1,3-row)*c;
  label([360,300],n+' − '+(3-row)*c+' + '+(row===3?1:c+1)+' = '+(c+1),C.ink,31);
  box(115,343,490,63,C.mint);
  label([360,374],split?'n − m + f = c + 1':'n − m + f = 2',C.teal,33);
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
function budget(d,t,bipartite,bound){
  const {C,label,path,box,ease,fade,line}=d;
  const m=bipartite?9:10, f=bipartite?5:7, min=bipartite?4:3;
  const rows=min;
  const cell=bipartite?91:83;
  label([360,40],'한 칸에 변의 한쪽을 한 번씩',C.muted,24);
  for(let j=0;j<f;j++){
    const x=360+(j-(f-1)/2)*cell;
    label([x,90],'면 '+(j+1),C.ink,22);
    for(let r=0;r<min;r++){
      const n=j*rows+r, y=114+r*37;
      const missing=n>=2*m;
      box(x-32,y,64,28,C.white,C.light,7);
      const w=ease((t*(rows*f+4)-n)*.45);
      fade(w,()=>{
        box(x-32,y,64,28,missing?C.rose:C.mint,null,7);
        if(missing)label([x,y+13],'×',C.red,24);
        else line([x-17,y+14],[x+17,y+14],C.teal,6);
      });
    }
  }
  const y=bipartite?296:270;
  label([181,y],'필요   '+rows+' × '+f+' = '+rows*f,C.ink,26);
  label([533,y],'길이 합   2 × '+m+' = '+2*m,C.blue,26);
  if(bipartite){
    box(69,337,582,58,C.rose);
    label([360,366],'18 < 20     두 번 모자란다',C.red,27);
  }else{
    fade(ease(4*t-2.2),()=>{
      label([360,327],'20 < 21     한 번 모자란다',C.red,27);
      if(bound)fade(ease(3*bound),()=>label([360,380],'3f ≤ 2m     →     m ≤ 3n − 6',C.teal,30));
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

function draw(d,scene,t){
  if(scene==='blocked'||scene==='count')almostK5(d,t,scene==='count');
  else if(scene==='short')shortBoundaries(d,t);
  else if(scene==='contract')reduction(d,2,t);
  else if(scene==='loop')reduction(d,4,t);
  else if(scene==='erase')reduction(d,5,t);
  else if(scene==='all'||scene==='split')general(d,t,scene==='split');
  else if(scene==='partition')bipartition(d,t);
  else if(scene==='bound')budget(d,1,false,t);
  else budget(d,t,scene==='bipartite');
}
export default {
  id:'euler',section:'8.1',title:'Euler’s formula',
  definition:'교차 없이 평면에 그린 연결 그래프의 꼭짓점 수 n, 변의 수 m, 바깥까지 포함한 면의 수 f 사이에는 n − m + f = 2가 성립한다. 이를 Euler 공식이라 한다.',
  goal:'K₅를 교차 없이 그릴 수 없음을 증명한다. Euler 공식으로 필요한 면의 수를 구하고, 그 면들의 길이 합이 2m을 넘는다는 모순을 이끌어 낸다.',
  parts:[
    {name:'K₅에 필요한 면',heading:'교차가 없다면 면은 일곱 개',cues:[
      ['blocked',9,'K₅는 다섯 점의 모든 쌍을 이은 그래프다. 이 그림에서는 4와 5를 잇는 변이 삼각형 123을 건너야 한다. 다른 배치도 불가능하다는 근거가 필요하다.'],
      ['count',10,'지금은 변이 아홉 개라서 면이 여섯 개다. 만약 열 변을 모두 교차 없이 그렸다면 Euler 공식에 의해 f = 2 − 5 + 10 = 7이다.'],
      ['count',6,'그림을 어떻게 바꾸어도 이 계산이 같은 이유는, 그래프를 한 점으로 줄이는 내내 n − m + f가 보존되기 때문이다.']
    ]},
    {name:'Euler 공식의 증명',heading:'한 점까지 줄여도 변하지 않는 값',cues:[
      ['contract',11,'양 끝이 다른 변을 따라 두 끝을 합치는 연산을 축약이라 한다. 점과 변이 하나씩 줄지만, 변을 따라 끝을 붙여도 양쪽 면을 가르는 경계에 틈이 생기지 않아 면의 수는 유지된다.'],
      ['loop',7,'같은 두 점을 잇는 두 변을 하나로 합치면 안쪽 면이 사라진다. 둘을 모두 남긴 채 하나를 축약하면 다른 하나는 loop가 된다.'],
      ['erase',9,'loop는 평면을 안팎으로 나눈다. 이를 지우면 양쪽의 두 면이 합쳐져 m과 f가 1씩 줄어든다. 두 연산 모두 n − m + f를 보존한다.'],
      ['all',10,'어떤 연결 그래프든 점이 둘 이상이면 축약할 변이 있다. 마지막 한 점에서 loop를 모두 지운 값이 1 − 0 + 1 = 2이므로 처음 값도 2다.']
    ]},
    {name:'길이 합의 모순',heading:'일곱 면에는 적어도 21이 필요하다',cues:[
      ['short',11,'K₅에는 loop도, 같은 두 점을 잇는 중복 변도 없다. 한 변만 왕복해 경계가 끝나려면 양 끝의 차수가 모두 1이어야 한다. 따라서 각 면의 길이는 적어도 3이다.'],
      ['budget',9,'일곱 면의 길이 합은 적어도 3 × 7 = 21이다. 그런데 변 열 개의 양쪽을 세면 합은 정확히 20이다. 이 모순으로 K₅의 비평면성이 증명된다.'],
      ['bound',10,'같은 논증은 점이 셋 이상인 모든 연결된 단순 평면 그래프에 적용된다. 3f ≤ 2m에 f = 2 − n + m을 대입하면 m ≤ 3n − 6을 얻는다.']
    ]}
  ],
  extra:{title:'가정에 따라 달라지는 두 가지 결론',
    intro:'연결성은 Euler 공식의 상수를, 삼각형이 없다는 조건은 면의 길이 하한을 바꾼다.',
    variants:[
      ['split','연결 성분이 c개라면','각 성분을 한 점으로 줄이면 점 c개와 바깥 면 하나가 남는다. 따라서 n − m + f = c + 1이다.'],
      ['partition','K₃,₃의 면 길이','K₃,₃은 각 세 점으로 이루어진 두 집합 사이의 모든 쌍을 잇는다. 세 번 이동하면 반대편에 있으므로 길이가 3인 면도 불가능하다.'],
      ['bipartite','K₃,₃의 비평면성','교차가 없다면 f = 2 − 6 + 9 = 5인데, 4f = 20 > 18 = 2m이다. 일반적으로 삼각형이 없는 연결 단순 평면 그래프에서 n ≥ 3이면 4f ≤ 2m이므로 m ≤ 2n − 4다.']
    ]},draw
};
