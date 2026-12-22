// One clock and one verbatim script for the chapter film, coach and MP4.
export const lines=[
  [0, '평면에 교차 없이 그린 그래프 G에서'],
  [3, '각 면을 점으로 바꾸고,'],
  [7, '원래 변마다 양쪽 면에 해당하는\n두 점을 이은 그래프를'],
  [16,'쌍대 그래프 G*라고 한다.'],
  [19,'면의 길이는 그 면에 놓인 점의 차수와 같다.\n평면 다중그래프의 변이 m개면 모든 면의 길이 합은 2m이다.'],
  [29,'위쪽 면에 변을 하나 붙여도,\n새 꼭짓점 x의 차수가 1이면 면은 늘지 않는다.'],
  [34,'경계를 따라가면 x에서 같은 변으로 돌아온다.\n이 변 하나가 같은 면의 길이에 2를 보탠다.'],
  [40,'변의 양쪽이 같은 면이므로 쌍대 변은\na에서 a로 돌아오는 loop다. 두 끝을 모두 센다.'],
  [46,'이 대응을 이용해 변이 m개일 때'],
  [53,'모든 면의 길이 합이 2m임을 보인다.']
];
export const duration=59;
const text=(a,b)=>lines.slice(a,b).map(([,s])=>s.replace('\n',' ')).join(' ');
export const paragraphs=[text(0,4),text(4)];
export const cueAt=time=>Math.max(0,lines.findLastIndex(([start])=>start<=time));
const ink='#193142',sub='#49606c',blue='#285BCE',gold='#C65D11',paper='#FAFCFB';
const tones=['#007B6B','#7448AF','#B95513'],tints=['#C0EBDE','#E6D9FA','#FBE5CA'];
const clamp=x=>Math.min(1,Math.max(0,x));
function ease(x){const s=clamp(x);return s*s*(3-2*s);}
const mix=(p,q,t)=>p.map((x,i)=>x+(q[i]-x)*t);
const arc=(a,b,c,d)=>Array.from({length:81},(_,i)=>{
  const t=i/80,u=1-t;
  return a.map((v,k)=>v*u**3+3*b[k]*u*u*t+3*c[k]*u*t*t+d[k]*t**3);
});
const [l,h,r,b]=[[105,276],[320,132],[535,276],[320,420]];
const [a,z,o]=[[320,214],[320,338],[631,276]];
const vertices=[l,h,r,b],centers=[a,z,o];
const inner=arc(a,[435,177],[534,177],o);
const outer=[...arc(a,[148,219],[122,76],[320,76]),...arc([320,76],[519,76],[624,105],o).slice(1)];
const flip=points=>points.map(([x,y])=>[x,552-y]);
// Each primal edge, its incident faces and the dual path are kept together.
// The intersection splits the path into two half-edges for the counting proof.
export const pairs=[
  [[l,r],[0,1],[a,z]],
  [[h,r],[0,2],inner],
  [[l,h],[0,2],outer],
  [[r,b],[1,2],flip(inner)],
  [[b,l],[1,2],flip(outer)]
];
// The pendant edge enters the top face only after the five-edge example.
// Its dual loop crosses the branch once, without crossing another dual edge.
const tip=[246,246];
const loop=[...arc(a,[278,229],[209,205],[211,245]),...arc([211,245],[213,270],[278,277],a).slice(1)];
export const pendant=[[l,tip],[0,0],loop];
const all=[...pairs,pendant];
export const faceCounts=time=>[3+Number(time>=36.1)+Number(time>=38.4),3,4];
function split([[p,q],,curve]){
  const side=([x,y])=>(x-p[0])*(q[1]-p[1])-(y-p[1])*(q[0]-p[0]);
  const k=curve.findIndex(x=>side(x)*side(curve[0])<=0);
  const u=curve[k-1],v=curve[k],cross=mix(u,v,side(u)/(side(u)-side(v)));
  return [[cross,...curve.slice(0,k).reverse()],[cross,...curve.slice(k)]];
}
const halves=pairs.map(split);
const faces=[[l,h,r],[l,r,b],vertices];
const order=[[2,1,0],[0,3,4],[2,1,3,4]];
const names=['a','b','c'];
export function drawDualFilm(ctx,time){
  const t=Math.max(0,Math.min(duration,time)),cue=cueAt(t);
  const step=(s,e)=>ease((t-s)/(e-s));
  const window=(s,e,w=.24)=>step(s,s+w)*(1-step(e-w,e));
  const fade=(alpha,draw)=>{
    if(alpha<=0)return;
    ctx.save();ctx.globalAlpha*=clamp(alpha);draw();ctx.restore();
  };
  function label(x,y,s,col=ink,size=30,weight=600,align='center',max=956){
    ctx.font=weight+' '+size+'px "Coach KR", Pretendard, "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans CJK JP", sans-serif';
    ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=col;ctx.fillText(s,x,y,max);
  }
  function dot([x,y],radius,col,stroke=0){
    if(radius<=0)return;
    ctx.beginPath();ctx.arc(x,y,radius,0,2*Math.PI);
    if(stroke){ctx.strokeStyle=col;ctx.lineWidth=stroke;ctx.stroke();}
    else{ctx.fillStyle=col;ctx.fill();}
  }
  function path(pts,col,w,f=1,lead=false){
    if(f<=0)return;
    const n=pts.length-1,u=clamp(f)*n,i=Math.min(n-1,Math.floor(u));
    const tip=mix(pts[i],pts[i+1],u-i);
    ctx.beginPath();ctx.moveTo(...pts[0]);
    for(let j=1;j<=i;j++)ctx.lineTo(...pts[j]);
    ctx.lineTo(...tip);ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke();
    if(lead&&f<1){dot(tip,w+7,col+'35');dot(tip,w+1,col);}
  }
  function region(i,color){
    ctx.beginPath();
    if(i===2)ctx.roundRect(39,65,644,422,34);
    ctx.moveTo(...faces[i][0]);faces[i].slice(1).forEach(p=>ctx.lineTo(...p));
    ctx.closePath();ctx.fillStyle=color;ctx.fill('evenodd');
  }
  ctx.save();ctx.setTransform(ctx.canvas.width/1000,0,0,ctx.canvas.height/620,0,0);
  ctx.lineCap=ctx.lineJoin='round';
  ctx.fillStyle=paper;ctx.fillRect(0,0,1000,620);
  label(33,34,t<19?'정의 8.6   ·   쌍대 그래프':t<29?'명제 8.8 · 면의 길이 합':t<46?'정의 8.7   ·   면의 길이':'명제 8.8   ·   면의 길이 합',ink,28,700,'left');
  const key=(x,color,s)=>{path([[x,33],[x+44,33]],color,6);label(x+56,34,s,color,27,700,'left');};
  key(755,ink,'G');fade(step(6.6,7.1),()=>key(875,blue,'G*'));
  const counting=step(18.6,19.55);
  const original=1-step(16,17.2)+step(18.65,19.4);
  const zoom=window(29,46,1.1);
  ctx.save();
  if(zoom){
    ctx.beginPath();ctx.rect(0,62,652,431);ctx.clip();
    ctx.translate(323*zoom,265*zoom);ctx.scale(1+1.04*zoom,1+1.04*zoom);
    ctx.translate(-223*zoom,-221*zoom);
  }
  ctx.translate(133-158*counting,0);
  // Face color collapses to the location of the corresponding dual vertex.
  for(const i of [2,1,0]){
    const start=3+i*1.03,p=centers[i];
    const k=step(start+.26,start+1.19);
    fade(original*(.36+.64*window(start-0.1,start+1.2))*(1-.48*step(6.6,7)),()=>region(i,tints[i]));
    fade(window(start,start+1.26),()=>{
      ctx.beginPath();ctx.arc(...p,24+(i===2?595:249)*(1-k),0,2*Math.PI);ctx.clip();
      region(i,tones[i]+'66');
    });
  }
  const beats=[19.5,22.85,25.35],speed=[1.02,.75,.79];
  const active=i=>window(beats[i]-.12,beats[i]+order[i].length*speed[i]+.12,.18);
  for(let i=0;i<3;i++)fade(active(i)*.82,()=>region(i,tints[i]));
  fade(original,()=>{
    if(t<2.4)pairs.forEach(([base])=>path(base,"#AEBDC3",4));
    pairs.forEach(([base],j)=>path(base,ink,5,.16+.84*step(j===0?1.4:(j-1)*.32,j===0?2.34:(j-1)*.32+.73),true));
    vertices.forEach(p=>dot(p,10,ink));
  });
  if(t>=29){
    fade(.75*zoom,()=>region(0,tints[0]));
    const end=mix(l,tip,step(29.8,31.1));
    path([l,end],ink,5);dot(end,8,ink);
    fade(window(31,39.9,.3),()=>{
      label(tip[0]+17,tip[1]-6,'x',ink,20,700);
      dot(tip,11+step(31.2,32.9)*4,gold,2);
    });
    // Trace inside the same face on opposite sides, around the degree-one tip.
    const forward=[[126,268],[244,239]],back=[[248,253],[141,275]];
    const turn=Array.from({length:41},(_,k)=>[246+7*Math.cos(-1.84+Math.PI*k/40),246+7*Math.sin(-1.84+Math.PI*k/40)]);
    fade(window(34,40.3,.34),()=>{
      path(forward,tones[0],3.5,step(34.45,36.1),true);
      path(turn,tones[0],3.5,step(36.1,36.86),true);
      path(back,tones[0],3.5,step(36.86,38.4),true);
    });
  }
  const glow=[0,0,0];
  const results=[0,0,0];
  const flights=[];
  all.forEach(([base,ids,curve],j)=>{
    if(j===5&&t<40)return;
    const start=j===5?40.1:7+j*1.74,marked=window(start,start+(j===5?4.6:1.74),.3);
    const second=46.1+j*1.04,repeat=window(second,second+1.15,.23);
    const heat=Math.max(marked,repeat);
    ids.forEach(i=>glow[i]=Math.max(glow[i],heat));
    fade(heat,()=>{path(base,gold,10);base.forEach(p=>dot(p,10,ink));});
    const f=step(start+.3,start+(j===5?3.72:1.49));
    fade(t<19||j===5&&t<46?1:.46-.29*zoom,()=>path(curve,blue,6,f,true));
    fade(repeat,()=>path(curve,blue,8));
    if(j!==5)fade(marked*window(start+.75,start+1.68),()=>dot(halves[j][0][0],15,gold,4));
    if(t>=second){
      const cross=j===5?[213,253]:halves[j][0][0];
      const k=step(second+.12,second+.99);
      flights.push(()=>ids.forEach((i,n)=>{
        const goal=[786+100*n,137+j*43];
        const p=mix(cross,goal,k);
        p[1]+=(n?1:-1)*Math.sin(Math.PI*k)*38;
        dot(p,13,paper);dot(p,10,tones[i]);
      }));
    }
  });
  // At every boundary traversal, follow the matching half-edge to its vertex.
  for(let i=0;i<3;i++){
    order[i].forEach((j,k)=>{
      const start=beats[i]+speed[i]*k;
      const f=step(start,start+speed[i]*.83);
      const [base,ids]=pairs[j],arm=halves[j][ids.indexOf(i)];
      if(f>=.72)results[i]++;
      fade(active(i),()=>{
        const side=[faces[i][k],faces[i][(k+1)%faces[i].length]];
        path(side,tones[i],9,f,true);
        path(arm,blue,8,clamp((f-.3)/.7),true);
        if(f>=.72)dot(arm[0],8,tones[i]);
      });
    });
    glow[i]=Math.max(glow[i],active(i));
  }
  fade(window(43.7,46,.32),()=>{
    // Separate the two incidences of the loop at a.
    for(const p of [loop[21],loop[143]]){dot(p,7,paper);dot(p,5,tones[0]);}
  });
  centers.forEach((p,i)=>{
    const k=step(3.36+1.03*i,4.07+1.03*i);
    if(!k)return;
    fade(glow[i],()=>dot(p,37,tones[i],4));
    dot(p,29*k,paper);dot(p,25*k,tones[i]);
    fade(k,()=>label(p[0],p[1]-1,names[i],paper,32,700));
    if(t>=46)fade(step(46,46.6),()=>label(p[0]+(i===2?24:0),p[1]+[-54,54,55][i],String(faceCounts(t)[i]),tones[i],33,700));
  });
  ctx.restore();
  fade(counting,()=>{
    path([[660,96],[660,460]],'#D7E2E5',2);
    fade(window(29,46,.44),()=>{
      const n=faceCounts(t)[0];
      label(830,135,t<40?'deg(x) = 1':'loop',t<40?gold:blue,38,700);
      label(830,219,'위쪽 면의 길이',sub,31);
      label(830,276,n===3?'3':n===4?'3 + 1 = 4':'3 + 2 = 5',tones[0],40,700);
      if(t<40){
        fade(step(34,34.44),()=>label(830,373,t<36.8?'들어갈 때   +1':'돌아올 때   +1',tones[0],29));
      }else{
        label(830,362,'점 a의 차수',sub,31);
        label(830,420,t<43.72?'3 + …':'3 + 2 = 5',blue,40,700);
      }
    });
    fade(1-step(28.7,29.25),()=>{
      label(754,135,'면의 길이',sub,28);label(913,135,'차수',sub,28);
      path([[696,170],[965,170]],'#D7E2E5',2);
      names.forEach((s,i)=>{
        const y=226+i*79;
        dot([710,y],21,tones[i]);label(710,y-1,s,paper,27);
        const n=results[i]?String(results[i]):'–';
        label(778,y,n,tones[i],40,700);
        label(849,y,'=',sub,32);
        label(914,y,n,tones[i],40,700);
      });
      label(827,458,'ℓ(F) = deg(F*)',ink,32,700);
    });
    fade(step(46,46.35),()=>{
      label(833,91,'m = 6',ink,34,700);
      for(let j=0;j<6;j++)fade(step(46.15+1.04*j,47.07+1.04*j),()=>{
        const y=137+j*43;
        path([[786,y],[886,y]],blue,5);
        label(714,y,'e',sub,30);label(731,y+9,String(j+1),sub,21);
      });
      flights.forEach(f=>f());
      fade(step(52.7,53.8),()=>label(826,410,'5 + 3 + 4 = 2 × 6',ink,32,700));
      fade(step(54,55),()=>label(826,463,'∑ ℓ(F) = 2m',tones[0],40,700));
    });
  });
  // Subtitles are pixels in the movie, including in fullscreen and exports.
  ctx.fillStyle='#112C3B';ctx.fillRect(0,499,1000,121);
  const group=cue<2?[0,1]:cue>=8?[8,9]:[cue];
  const rows=group.flatMap(i=>lines[i][1].split('\n').map(s=>[i,s]));
  rows.forEach(([i,s],n)=>label(500,rows.length===1?558:532+n*53,s,
    i!==cue?'#C6D7DC':rows.length===1?'#FFFFFF':'#91F5D9',rows.length===1?43:40,600));
  ctx.restore();
  return lines[cue][1];
}
