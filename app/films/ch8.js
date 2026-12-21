// Self-contained animated lessons. All geometry is evaluated at an absolute
// time in seconds, so scrubbing and replaying never depend on a previous frame.
import { sectionsFor } from './ch8-sections.js';
export const lessons = {};
const TAU=2*Math.PI, O=[500,271], B='#f6f7f9', W='#223449', L='#66798e', D='#aebcc9',
 A='#2473ad', Y='#c26521', G='#258069', R='#c14058', V='#7957ac', palette=[A,Y,G,V,R];
const clamp=x=>Math.max(0,Math.min(1,x));
function ease(x){x=clamp(x);return x*x*(3-2*x);}
const blend=(a,b,t)=>a.map((n,i)=>n+(b[i]-n)*t);
const orbit=([x,y],r,a)=>[x+r*Math.cos(a),y+r*Math.sin(a)];
const ring=(n,r=160,o=O,start=-Math.PI/2)=>Array.from({length:n},(_,i)=>orbit(o,r,start+TAU*i/n));
const closed=p=>[...p,p[0]];
function curve(p,q,h,k=h){
 return Array.from({length:65},(_,i)=>{
   const t=i/64;
   return blend(blend(blend(p,h,t),blend(h,k,t),t),blend(blend(h,k,t),blend(k,q,t),t),t);
 });
}
const at=(pts,u)=>{
 const f=clamp(u)*(pts.length-1),i=Math.min(pts.length-2,Math.floor(f));
 return blend(pts[i],pts[i+1],f-i);
};
function lesson(id,title,script,draw) {
 const cues=script.trim().split('\n').map(s=>s.trim().replace('|','\n'));
 lessons[id]={id,title,cues,draw,sections:sectionsFor(id),duration:cues.length*4};
}
export function renderFilm(ctx,id,time,embedded=false){
 const {sections,cues,draw,duration}=lessons[id];
 const t=Math.min(duration-.0001,Math.max(0,time)),i=Math.floor(t/4),s=t/4-i;
 const alpha=(x,f)=>{ctx.save();ctx.globalAlpha*=clamp(x);f();ctx.restore();};
 function label([x,y],txt,c=W,size=34,style='sans',align='center'){
   ctx.font=(style==='math'?'italic 600 '+size+'px Georgia,serif':'500 '+size+'px Pretendard,"Noto Sans KR","Malgun Gothic","Apple SD Gothic Neo",sans-serif');
   ctx.fillStyle=c;ctx.textAlign=align;ctx.textBaseline='middle';
   ctx.fillText(txt,x,y,950);
 }
 function disk([x,y],r,c,stroke=0){
   if(r<=0)return;
   ctx.beginPath();ctx.arc(x,y,r,0,TAU);
   if(stroke){ctx.lineWidth=stroke;ctx.strokeStyle=c;ctx.stroke();}
   else {ctx.fillStyle=c;ctx.fill();}
 }
 function point(p,c=W,name='',r=12){
   disk(p,r+3,B);disk(p,r,c);
   if(name!=='')label(p,name,B,r*1.36,/^[a-z]$/.test(name)?'math':'sans');
 }
 function path(pts,c=L,w=5,u=1,dash=false){
   if(u<=0)return;
   const f=clamp(u)*(pts.length-1);
   ctx.beginPath();ctx.moveTo(...pts[0]);
   for(let j=1;j<=f;j++)ctx.lineTo(...pts[j]);
   if(u<1)ctx.lineTo(...at(pts,u));
   ctx.strokeStyle=c;ctx.lineWidth=w;
   if(dash)ctx.setLineDash([12,12]);
   ctx.stroke();ctx.setLineDash([]);
 }
 const edge=(p,q,...args)=>path([p,q],...args);
 function fill(pts,c=A,a=.14){
   alpha(a,()=>{ctx.beginPath();pts.forEach(p=>ctx.lineTo(...p));ctx.closePath();ctx.fillStyle=c;ctx.fill();});
 }
 function trace(pts,u,c=A,w=7){
   path(pts,c,w,u);
   if(u>0&&u<1){disk(at(pts,u),20,c+'35');disk(at(pts,u),9,W);}
 }
 function halo(p,u,c=Y){
   if(u>0&&u<1)alpha(Math.sin(Math.PI*u),()=>disk(p,25+22*u,c,4));
 }
 const step=(a,b=a+2.4)=>ease((t-a)/(b-a));
 const show=(a,b)=>step(a,a+.45)*(1-step(b-.45,b));
 function nodes(pts,c=W,r=12){pts.forEach(p=>point(p,c,'',r));}
 const math=(p,str,c=W,size=38)=>label(p,str,c,size,'math');
 function cross(p,k=1){
   const [x,y]=p;
   alpha(k,()=>{disk(p,22,B);disk(p,22,R,3);for(const m of [-1,1])edge([x-9,y-m*9],[x+9,y+m*9],R,5);});
 }
 ctx.save();ctx.scale(ctx.canvas.width/1000,ctx.canvas.height/620);
 ctx.lineJoin=ctx.lineCap='round';
 ctx.fillStyle=B;ctx.fillRect(0,0,1000,620);
 const heading=sections.findLast(section=>t>=section.start).heading;
 label([31,40],heading,A,embedded && ctx.canvas.clientWidth>530 ? 28 : 35,'sans','left');
 ctx.save();
 ctx.translate(50,42);
 ctx.scale(.9,.9);
 draw({ctx,t,i,s,step,show,label,math,disk,point,nodes,path,trace,edge,fill,alpha,halo,cross});
 ctx.restore();
 const lines=cues[i].split('\n');
 lines.forEach((l,j)=>{
   const y=545+(j-(lines.length-1)/2)*50;
   label([500,y],l,W,embedded && ctx.canvas.clientWidth>530 ? 30 : 39);
 });
 ctx.restore();
 return cues[i];
}

// The reduction and the constructive induction each have their own goal.
lesson('kuratowski-proof','가장 작은 반례는 왜 3-연결일까?',`
K₅와 K₃,₃의 세분이 없는데도 그릴 수 없는|가장 작은 반례 G가 있다고 하자.
나중에 한 점을 둘로 나누려면|이웃을 한 바퀴 따라갈 수 있어야 한다.
3-연결이면 그 순서를 알 수 있다.|먼저 한 점에서 갈라지는 경우를 없애자.
v에서 나눈 두 조각은 더 작다.|그러니 둘 다 평면에 그릴 수 있다.
v만 맞춰 붙이면 G도 그려진다.|따라서 G에는 절단점이 없다.
이번엔 x와 y를 지워서 두 조각이 남았다.|위 조각이 x에만 붙어 있다면?
x 하나만 지워도 떨어진다. 그럴 수 없으니|위 조각도 아래 조각도 양쪽에 닿는다.
이제 아래쪽 길을 점선 하나로 바꿔 보자.|나중에 붙일 두 점을 같은 면에 두기 위해서다.
모두 이렇게 그려지면 G도 그려진다.|따라서 적어도 한쪽은 그릴 수 없다.
모서리 셋 대신 하나만 넣었으니 더 작다.|더 작은 비평면 그래프에는 금지된 세분이 있다.
세분이 점선을 썼다면 아까 그 길로 바꾸자.|세분의 다른 부분과 중간에서 만날 일이 없다.
결국 G 안에도 금지된 세분이 생긴다.|두 점에서도 갈라질 수 없으니 G는 3-연결이다.`,
({t,i,step,point,edge,path,nodes,fill,trace,label,alpha,disk})=>{
 if(i<2){
   const p=ring(5,175),v=blend([587,284],O,step(1,3.9));
   path(closed(p));
   p.forEach((q,j)=>edge(j===1||j===2?v:O,q,j===1||j===2?Y:A,6));
   edge(O,v,W,8);nodes(p);
   if(t<3){point(O,A,'x',23);point(v,Y,'y',23);}else point(O,W,'z',26);
   trace(closed(p),step(4,7.6),G);nodes(p);
   return;
 }
 if(i<5){
   const gap=124*(step(10,13)-step(16,18.6));
   for(const sign of [-1,1]){
     const v=[500+sign*gap,271],c=sign<0?A:Y;
     const q=[v,[v[0]+sign*180,114],[v[0]+sign*286,271],[v[0]+sign*180,420]];
     fill(q,c);path(closed(q),c);edge(v,q[2],c);nodes(q.slice(1),c);point(v,W,'v',25);
   }
   return;
 }
 const x=[220,268],y=[780,268],a=[382,122],b=[618,122];
 const bottom=[x,[372,414],[628,414],y];
 const cut=step(23,24.4)-step(25.6,26.4);
 const detour=step(29,31.6)-step(40,43.2);
 path([a,b],A);edge(a,x,A,6,1-cut);edge(b,y,A,6,step(26.4,27.7));
 alpha(1-detour*.85,()=>{path(bottom.slice(1),L,5);edge(x,bottom[1],L,5,1-cut);nodes(bottom.slice(1,-1),L);});nodes([a,b],A);
 alpha(1-cut,()=>point(x,W,'x',26));point(y,W,'y',26);
 if(cut>0)alpha(cut,()=>label(x,'×',R,55));
 if(i>=7){
   alpha(1-.8*detour,()=>path(bottom,Y,7));
   edge(x,y,W,6,detour,true);
   if(i===7)trace(bottom,step(28,29.8),Y,7);
   if(i===8){fill([x,a,b,y],A,.12);fill(bottom,Y,.11);path(bottom,Y,6,step(32,34.5));}
   if(i===9)label([500,335],'3 → 1',W,40);
   if(i>=10)trace(bottom,step(40,43.4),G,9);
   point(x,W,'x',26);point(y,W,'y',26);
   if(i===11)label(O,'3-연결',W,39);
 }
})
lesson('kuratowski-restore','축약한 점을 어떻게 다시 나눌까?',`
가장 작은 반례는 3-연결이었다.|이제 그런 그래프도 그릴 수 있음을 보이면 된다.
줄여도 3-연결인 모서리 xy를 골라|한 점 z로 합친다.
축약한 뒤 금지된 세분이 새로 생길 수 있을까?|가장 까다로운 경우는 z에 네 길이 모일 때다.
K₅의 네 길이 x와 y로 둘씩 갈라졌다.|양옆의 두 길을 빼고 xy를 남기면?
세 점씩 두 무리로 나뉘어 K₃,₃의 세분이 된다.|원래 그래프에도 금지된 세분이 있었던 셈이다.
이제 귀납 가정으로 작은 그래프를 그렸다.|z를 지우고 그 자리를 보자.
3-연결이었으니 한 점을 지워도 2-연결이다.|그래서 경계는 사이클 하나다.
x를 가운데 두고 파란 점들을 잇는다.|y의 이웃은 한 구역에 다 들어가야 한다.
만약 두 색이 번갈아 나온다면?|경계의 네 길과 다섯 선이 K₃,₃의 세분을 이룬다.
공통 이웃이 셋이라면 경계가 셋을 서로 잇는다.|x와 y까지 더하면 K₅의 세분이다.
둘 다 불가능하다. 따라서 y를 놓을 구역이 있다.|그쪽으로 y를 조금만 옮긴다.
교차 없이 xy를 되살렸다.|가장 작은 반례마저 그려지므로 반례는 없다.`,
({t,i,step,point,edge,path,nodes,fill,trace,label,alpha,disk})=>{
 if(i>=2&&i<5){
   const k=step(12,13.8),u=step(15.3,17.6);
   const p=[[242,122],[242,422],[758,122],[758,422],[500-108*k,198],[500+108*k,198]];
   const a=[0,1,5],b=[2,3,4];
   const pts=p.map((q,j)=>{
     const v=blend(q,[a.includes(j)?286:714,122+150*Math.max(a.indexOf(j),b.indexOf(j))],u);
     if(j===4)v[1]-=96*Math.sin(Math.PI*u);
     return v;
   });
   for(const l of a)for(const r of b)edge(pts[l],pts[r],l===5||r===4?Y:L,5);
   alpha(1-step(14,15.5),()=>{edge(pts[0],pts[1],R);edge(pts[2],pts[3],R);});
   if(t>=17)for(let j=0;j<3;j++)for(const r of b)edge(pts[a[j]],pts[r],G,6,step(17+j*.8,17.9+j*.8));
   pts.forEach((q,j)=>point(q,t<15?(j<4?W:Y):(a.includes(j)?A:Y),['a','b','c','d','x','y'][j],24));
   if(k<.12)point(pts[4],Y,'z',26);
   return;
 }
 const p=ring(5,183),x=[0,3,4],y=[1,2],v=blend(O,[573,286],1-step(4,6.8)+step(40.5,43.5));
 path(closed(p),L);
 if(i===8||i===9){
   const common=i===9,q=common?x:[1,4],r=[562,286];
   const blue=common?x:[0,3];
   blue.forEach(j=>edge(O,p[j],A,6));
   q.forEach((j,h)=>edge(r,p[j],Y,6,step(i*4+h*.4,i*4+1.2+h*.4)));
   edge(O,r,W,6);point(O,A,'x',22);point(r,Y,'y',22);
   nodes(p);blue.forEach(j=>point(p[j],A,'',16));q.forEach(j=>disk(p[j],common?23:16,Y,common?5:0));
   label([816,264],common?'K₅':'K₃,₃',W,50);return;
 }
 if(i===7||i>=10)fill([O,...p.slice(0,4)],Y,.19);
 const merged=t>=6.5&&t<28,show=1-step(21,23.7)+step(28,29);
 alpha(show,()=>{
   x.forEach(j=>edge(O,p[j],merged?L:A,6));
   if(i!==7)y.forEach(j=>edge(v,p[j],merged?L:Y,6));
   if(merged)point(O,W,'z',26);
   else {if(i!==7){edge(O,v,W,8);point(v,Y,'y',23);}point(O,A,'x',23);}
 });
 if(i>=6)trace(closed(p),step(24,27.7),G);
 nodes(p,L);
 if(!merged||i===6){x.forEach(j=>point(p[j],A,'',16));y.forEach(j=>point(p[j],Y,'',16));}
})

// Embeddings, cuts and counting.
lesson('planar','한 번 교차하면 비평면일까?',`
네 점을 둘씩 모두 이으면 선 두 개가 만난다.
교차하는 선 하나만 잠깐 걷어 보자.|이 선은 꼭 사각형 안을 지나야 할까?
양 끝은 그대로 두고|바깥쪽으로 돌아가면 된다.
이제 여섯 모서리가 하나도 교차하지 않는다.|처음에 본 교차는 그림을 바꾸면 사라진다.`,
({step,edge,trace,point,path,cross,alpha})=>{
 const p=[[324,150],[676,150],[676,385],[324,385]];
 path(closed(p));edge(p[0],p[2],A,7);
 trace([p[1],p[3]],1-step(4,6.8),Y,8);
 cross([500,267.5],step(.5,2)-step(4,5.6));
 const q=curve(p[1],p[3],[973,168],[813,579]);
 trace(q,step(8,12.8),Y,8);p.forEach((v,j)=>point(v,W,'abcd'[j],22));
})
lesson('k5-k33','세 현을 두 쪽에 나눌 수 있을까?',`
K₃,₃에서 여섯 점을 한 번씩 지나는|사이클을 따라가 보자.
남은 세 선의 끝점은 서로 엇갈린다.|첫 선을 안에 그리면 두 번째는 밖으로 간다.
마지막 한 선을 안에 그리면|첫 번째 선을 건너야 한다.
밖으로 가도 이미 그린 선이 길을 막는다.|같은 쪽에 놓인 두 현은 반드시 만난다.`,
({t,step,path,trace,edge,point,cross,alpha})=>{
 const p=ring(6,143,O,-Math.PI/2);
 const outside=(j)=>{
   const a=p[j],b=p[j+3],r=209;
   return [a,...Array.from({length:51},(_,i)=>orbit(O,r,-Math.PI/2+Math.PI*(j/3+i/50))),b];
 };
 trace(closed(p),step(0,3),L);
 trace([p[0],p[3]],step(3.8,5.4),A);
 trace(outside(1),step(5.4,8),Y);
 trace([p[2],p[5]],step(8,10.6)-step(11,12),R);
 cross(O,step(9.4,10)-step(11,12));
 const out=[p[2],...Array.from({length:51},(_,i)=>orbit(O,182,Math.PI/6+Math.PI*i/50)),p[5]];
 trace(out,step(12,14.8),R);
 cross(orbit(O,182,5*Math.PI/6),step(13.95,14.6));
 p.forEach((v,j)=>point(v,j%2?W:V,'abcdef'[j],21));
})
lesson('faces','선을 하나 더 그으면 면도 늘까?',`
이 고리에는 안과 밖, 두 면이 있다.
안으로 선을 하나 뻗어 보자.|이 선을 건너지 않고 반대편에 갈 수 있을까?
끝점 뒤로 돌아가면 된다.|아직 안쪽은 한 면이다.
이번엔 그 선을 맞은편까지 이어 보자.|한 바퀴 돌아갈 틈이 사라졌다.
이제 위와 아래를 오가려면 선을 건너야 한다.|안쪽 면이 둘로 늘었다.`,
({step,t,fill,trace,path,nodes,point,label,disk,alpha})=>{
 const p=ring(8,181,O,0),a=p[4],b=p[0];
 const u=step(4,6)*.5+step(12,14)*.5;
 fill(p,A,.13);fill(p.slice(0,5),Y,.28*step(13.5,15));path(closed(p));nodes(p);
 if(u>0){const q=blend(a,b,u);path([a,q],W,7);point(q,W);}
 const route=curve([416,198],[416,344],[644,198],[644,344]);
 alpha(1-step(11,12),()=>trace(route,step(7,10.8),G));
 label([817,270],t<14?'2면':'3면',t<14?A:Y,44);
 if(t>14){label([500,196],'위',A);label([500,350],'아래',Y);}
})
lesson('dual','쌍대 그래프와 면의 길이',`
삼각형의 안과 밖에 점을 하나씩 놓는다.|안쪽 면은 u, 바깥 면은 v로 표시한다.
세 변을 하나씩 건너며 두 점을 잇자.|같은 두 점 사이에 모서리가 세 개 생긴다.
여기서 안쪽으로 짧은 가지를 하나 뻗으면|새로운 면이 생길까?
가지를 건너도 여전히 안쪽 면이다.|그래서 쌍대에서는 제자리로 돌아오는 루프가 된다.
이제 안쪽 면의 경계를 따라가 보자.|삼각형의 세 변을 한 번씩 지난다.
가지에서는 끝까지 갔다가 되돌아온다.|한 모서리를 두 번 지나니 길이는 5다.
바깥 면의 경계에는 가지가 없다.|세 변을 한 번씩 지나니 길이는 3이다.
쌍대에서 다시 세어 보자.|안쪽 점에는 세 선의 끝과 루프의 두 끝이 닿는다.
각 면의 길이가 쌍대 꼭짓점의 차수와 같다.|두 차수를 더하면 5 + 3 = 8이다.
원래 모서리 네 개를 양쪽에서 한 번씩 셌다.|그래서 어느 그림에서나 합은 모서리 수의 두 배다.`,
({t,step,trace,path,edge,point,nodes,alpha,label,fill,disk,halo})=>{
 const p=[[308,123],[525,409],[91,409]],end=[250,332],a=[323,291],b=[653,245];
 const top=curve(a,b,[-65,42],[505,0]),bottom=curve(a,b,[386,532],[655,533]);
 const loop=curve(a,a,[145,251],[238,443]);
 const dual=1-.91*(step(15.5,16.5)-step(27.6,28.6));
 fill(p,A,.055);path(closed(p),L,6);
 const tip=blend(p[2],end,step(8,10.4));
 edge(p[2],tip,W,6);
 alpha(dual,()=>{
   trace([a,b],step(3,4.6),A,6);trace(top,step(4.5,6),A,6);trace(bottom,step(6,7.6),A,6);
   trace(loop,step(12,15),Y,7);
   alpha(step(.2,1.5),()=>point(a,A,'u',21));
   alpha(step(1.5,2.8),()=>point(b,A,'v',21));
 });
 if(t>=16 && t<28){
   const inside=[[121,393],[308,153],[495,393],[121,393]];
   trace(inside,step(16,19.7),A,8);
   trace([[123,389],[250,318],[268,334],[145,396]],step(20,23.6),Y,7);
   trace([[308,94],[555,425],[61,425],[308,94]],step(24,27.8),G,7);
 }
 nodes(p,W);if(t>8)point(tip,W);
 if(t>=16){
   const side=t<28?'안쪽 면':'점 u의 차수';
   label([805,144],side,A,30);
   const k=t<20?Math.floor(3*step(16,19.7)):3;
   label([805,200],t<20?String(k):t<21.6?'3 + 1': '3 + 2 = 5',W,37);
 }
 if(t>=24){
   label([805,275],t<28?'바깥 면':'점 v의 차수',G,30);
   label([805,329],String(Math.floor(3*step(24,27.8))),W,37);
 }
 if(t>=28){
   halo(a,step(28,31.8),Y);halo(b,step(32,34.8),G);
   if(t>=32)label([799,420],t<36?'5 + 3 = 8':'8 = 2 × 4',W,38);
 }
 if(t>=36){
   const e=[...p.map((v,j)=>[v,p[(j+1)%3]]),[p[2],end]];
   e.forEach(([v,w],j)=>{
     const q=blend(v,w,.5),h=Math.atan2(w[1]-v[1],w[0]-v[0]);
     for(const d of [-1,1])disk(orbit(q,15,h+d*Math.PI/2),8*step(36+j*.73,36.6+j*.73),Y);
   });
 }
})
lesson('cycle-bond','끊은 선 하나를 되살려 보자',`
사각형에서 왼쪽 위 점을 떼어 내려고|그 점에 닿는 두 변을 끊었다.
하나만 되살려도 네 점이 전부 이어진다.|더는 줄일 수 없는 절단, 곧 본드다.
이번엔 대각선 맞은편 두 점을 한편으로 묶자.|네 변을 모두 끊어야 한다.
선 하나만 되살려도 여전히 떨어진 점이 있다.|이번 절단은 본드가 아니다.
쌍대의 두 점 사이에는 평행한 선이 네 개다.|둘씩 짝지으면 사이클 두 개로 나뉜다.`,
({t,step,path,edge,point,alpha,trace,label,halo})=>{
 const p=[[136,137],[399,137],[399,400],[136,400]];
 const u=[604,270],v=[881,270],both=t>=8,back=step(4,6)-step(7,8)+step(12,14)-step(15,16);
 const cuts=both?[0,1,2,3]:[0,3];
 p.forEach((a,j)=>{
  const b=p[(j+1)%4],k=cuts.includes(j)?(j===0?1-back:both&&j!==3?step(8,10):1):0;
  edge(a,b,D,4,1,true);edge(a,b,j===0&&back?G:W,6,1-k);
  if(cuts.includes(j)){
    const curveY=[73,469,339,203][j],q=curve(u,v,[648,curveY],[839,curveY]);
    trace(q,step((both?16:0)+cuts.indexOf(j)*.7,(both?16:0)+cuts.indexOf(j)*.7+1.1)*(1-(j===0?back:0)),j===1||j===2?Y:A);
  }
 });
 p.forEach((a,j)=>point(a,!j||both&&j===2?A:W,'abcd'[j],23));
 if(t>12&&t<16)halo(p[2],step(12.5,15.7),R);
 point(u,A,'',14);point(v,A,'',14);label([742,79],'쌍대',L,28);
})
lesson('euler','오일러 공식으로 모서리 수를 어떻게 제한할까?',`
모서리가 너무 많아 그릴 수 없는지 알고 싶다.|먼저 점과 선과 면을 함께 세어 보자.
한 변을 줄이면 점 하나와 선 하나가 사라진다.|안쪽과 바깥쪽은 그대로 남는다.
다시 한 변을 줄이면 점 하나에 루프가 남는다.|여전히 두 면이다.
루프를 지우면 모서리와 면이 하나씩 줄어든다.|마지막 한 점에서도 값은 2다.
연결된 그림에서는 항상 이 값이 2다.|그런데 그리기 전에는 면의 수를 모른다.
다시 삼각형으로 돌아가자.|세 변을 안쪽과 바깥쪽에서 한 번씩 센다.
모서리 하나마다 두 번씩 세니|면의 길이를 더하면 모서리 수의 두 배다.
세 점 이상인 연결 단순 그래프라면|면마다 적어도 세 번은 세어야 한다.
이제 면이 몇 개인지는 몰라도 된다.|그 수의 상한을 오일러 공식에 넣자.
예를 들어 점이 다섯 개라면 모서리는 아홉 개까지다.|K₅에는 열 개가 있으니 평면에 그릴 수 없다.`,
({t,step,path,point,label,trace,edge,fill,alpha,disk,nodes})=>{
 if(t>=16){
   const u=step(16.5,19.6),v=[351,231];
   const p=[[180,402],[522,402],[351,127]].map(q=>blend([351,401],q,u));
   path(closed(p),L,6);nodes(p);
   p.forEach((a,j)=>{
    const b=p[(j+1)%3],m=blend(a,b,.5);
    for(const k of [0,1]){
      const d=step(20+j*.96+3.5*k,21+j*.96+3.5*k);
      disk(blend(m,v,k?-.16:.16),10*d,k?Y:A);
    }
   });
   label([760,157],'n − m + f = 2',W,39);
   if(t>=24)label([760,235],t<28?'Σ ℓ(F) = 2m':'3f ≤ 2m',A,39);
   if(t>=32)label([760,311],'m ≤ 3n − 6',G,41);
   if(t>=36)label([760,395],'10 > 9',R,42);
   return;
 }
 const k=step(4,6.9),l=step(8,10.9),m=step(12,14.7);
 const a=blend([180,402],[351,401],k),b=blend([522,402],[351,401],k),c=blend([351,127],a,l);
 const left=curve(c,a,blend(c,[63,36],k),blend(a,[90,382],k));
 const right=curve(b,c,blend(b,[635,465],l),blend(c,[592,15],l));
 const loop=Array.from({length:65},(_,i)=>orbit([351,254],147,Math.PI/2+i*TAU/64));
 const q=[...right,...left].map((p,j)=>blend(p,at(loop,j/129),l));
 fill(q,A,.14*(1-m));edge(a,b,Y,8);
 if(l<1){path(q.slice(64),k>.8?Y:A,7);path(q.slice(0,65),A,7);}else path(loop,A,7,1-m);
 point(a);point(b);point(c);
 label([770,194],'점 − 선 + 면',L,33);
 label([770,283],['3 − 3 + 2','2 − 2 + 2','1 − 1 + 2','1 − 0 + 1'][+(k===1)+(l===1)+(m===1)],W,46);
 label([770,364],'= 2',G,48);
})


lesson('outerplanar','네 점이 모두 바깥에 남으려면',`
네 꼭짓점을 전부 바깥 면에 두고|K₄의 여섯 모서리를 그려 보자.
두 대각선 중 하나는 바깥으로 돌려야 한다.
교차는 사라졌다. 그런데 위쪽 점에는|이제 바깥 면이 닿지 않는다.
바깥 경계가 네 점을 모두 지나려면|두 대각선이 안에서 만나야 한다.`,
({step,t,alpha,trace,path,point,fill,cross,halo})=>{
 const p=[[310,270],[500,159],[690,270],[500,420]];
 const q=curve(p[0],p[2],[198,8],[802,8]);
 path(closed(p));path([p[1],p[3]],A);
 const k=step(4,7.4)-step(12,15);
 const v=q.map((x,j)=>blend(blend(p[0],p[2],j/64),x,k));
 path(v,Y,7);fill([...v,p[1]],Y,.19*k);
 trace([...q,p[3],p[0]],step(8,11.4)-step(12,13),G);
 p.forEach((a,j)=>point(a,j===1&&k>.9?Y:W,'abcd'[j],22));
 halo(p[1],step(8.7,11.9));cross(O,1-step(4,4.3)+step(15,15.7));
})
lesson('minors','어떤 점까지 없애도 될까?',`
한 모서리 중간에 점을 더 찍었다.|새 점에서 갈림길이 생겼을까?
아니다. 쭉 따라가면 같은 두 점이 만난다.|이렇게 늘인 그래프가 세분이다.
이번엔 양 끝에서 다른 길도 뻗어 나간다.|두 갈림점을 합쳐 보자.
네 길이 한 점으로 모였다.|점과 선을 지우거나 축약해서 얻는 게 마이너다.`,
({t,step,point,edge,trace,path,nodes,label})=>{
 const k=step(9.5,13),a=[335+165*k,270],b=[665-165*k,270];
 const p=[[153,107],[153,433],[847,107],[847,433]];
 p.forEach((q,j)=>edge(q,j<2?a:b,L,6,step(7.8,9.6)));
 edge(a,b,Y,8);point(a,A,'x',25);point(b,A,'y',25);
 if(t<8)for(const j of [1,2,3])point(blend(a,b,j/4),Y,'',14*(step(j*.7,j*.7+.8)-step(6,7.7)));
 if(t>4&&t<8)trace([a,b],step(4,6),G,6);
 if(t>8)nodes(p,W,13*step(8,9));
 if(k>.98)point([500,270],G,'z',27);
})
lesson('kuratowski','많이 늘여도 남는 여섯 갈림점',`
왼쪽 세 점을 오른쪽 세 점과 모두 이으면|K₃,₃의 아홉 모서리가 생긴다.
모서리마다 중간에 점을 하나씩 넣자.|점은 열다섯, 모서리는 열여덟 개가 됐다.
이제 모서리 수의 상한에 걸리지 않는다.|그렇다고 교차가 사라질까?
갈림길이 없는 점을 지나 계속 따라가 보자.|어느 쌍을 골라도 원래 길이 남아 있다.
교차 없이 그릴 수 있다면 중간 점만 지워서|K₃,₃도 그릴 수 있다. 그럴 수는 없다.`,
({t,step,path,trace,point,nodes,label,disk})=>{
 const p=[0,1,2].map(j=>[193,117+j*146]),q=p.map(([x,y])=>[807,y]);
 for(let j=0;j<9;j++){
   const a=p[Math.floor(j/3)],b=q[j%3],m=blend(a,b,[.44,.23,.77,.28,.64,.2,.8,.26,.54][j]);
   path([a,b],D,5,step(j*.33,j*.33+.8));
   const u=step(4+j*.27,5+j*.27)-step(16+j*.25,17+j*.25);
   if(u>0)point(m,Y,'',12*u);
   if(t>12)trace([a,b],step(12+j*.38,13+j*.38),A,5);
 }
 nodes(p,A,17);nodes(q,Y,17);
 if(t>=7&&t<12)label([500,450],'18 ≤ 3 × 15 − 6',W,32);
})
lesson('triangulate','휘어진 모서리를 모두 선분으로 그리려면',`
이 그림에서 선을 하나씩 펴는 대신|모든 점의 자리를 한꺼번에 정하고 싶다.
그런데 안쪽 점 v는 두 점에만 붙어 있다.|두 이웃의 평균에 놓으면 변 위로 내려앉는다.
그래서 비어 있는 면에 보조 모서리를 긋는다.|이제 모든 면이 삼각형이다.
점이 넷 이상인 삼각분할은 3-연결이다.|이제 Tutte 정리를 쓸 수 있다.
먼저 바깥 세 점을 고정한다.|안쪽 점의 이웃은 이제 셋이다.
세 이웃이 같은 힘으로 당긴다고 하자.|v를 세 점의 평균으로 옮긴다.
세 힘의 합이 0이 되는 자리가 한 곳이다.|그 자리에 v를 놓고 모든 선을 곧게 잇는다.
안쪽 점이 여럿이어도 평균 조건을 함께 풀면|교차 없는 직선 그림이 정해진다.
마지막으로 아까 그은 보조 모서리를 지운다.|점의 위치는 그대로 둔다.
처음의 연결 관계가 그대로 남았다.|원래 그래프를 선분만으로 그린 것이다.`,
({t,step,point,edge,path,trace,disk,alpha,label,math})=>{
 const a=[370,95],b=[100,422],c=[640,422],p=[a,b,c];
 const sag=step(4,6.6)-step(7.5,9.4),pull=step(20,23.5);
 const v=blend(blend([295,301],[370,422],sag),[370,313],pull);
 const u=step(2,4)-step(7.5,9.5)+step(16,18.5);
 const h=step(3,4.5)-step(7.5,9.5)+step(23,26);
 const guide=step(9,11.8)-step(32,35.5);
 for(let j=0;j<3;j++){
  const q=p[j],r=p[(j+1)%3];
  path(curve(q,r,blend([[107,133],[365,478],[652,103]][j],blend(q,r,.5),u)),L,5);
  if(j)path(curve(v,q,blend(j===1?[228,284]:[549,300],blend(v,q,.5),h)),A,6);
 }
 if(guide>0)edge(a,v,Y,6,guide,t<26);
 p.forEach((q,j)=>{
   if(t>=18&&t<26){
    const end=blend(v,q,.52*step(18,20));edge(v,end,palette[j],6);disk(end,7,palette[j]);
   }
   point(q,W,'abc'[j],20);
 });
 point(v,sag>.9?R:A,'v',21);
 if(t<8)math([814,265],'(b + c) / 2',W,35);
 else if(t<16)label([817,265],'3-연결',W,39);
 else if(t<32)math([814,265],'(a + b + c) / 3',W,32);
 else label([813,265],t<35.5?'보조선 삭제':'직선 그림',G,33);
})

// A running example for tree decompositions.
function bags({t,step,edge,point,trace,label,disk,alpha},example){
 const p=ring(5,158,[268,266]),sets=[[1,2,3],[1,3,4],[1,4,5]];
 const all=[[1,2,3],[1,3],[1,3,4],[1,4],[1,4,5]];
 const k=example?Math.min(4,Math.floor(t/3.2)):Math.min(2,Math.floor(t/4));
 const active=(example?all:sets)[k];
 p.forEach((v,j)=>{
   const w=p[(j+1)%5],on=active.includes(j+1)&&active.includes((j+1)%5+1);
   edge(v,w,D);
   if(on)trace([v,w],step(k*(example?3.2:4),k*(example?3.2:4)+1.4),Y);
 });
 p.forEach((v,j)=>{
   const picked=example&&t>12&&[1,3].includes(j+1);
   point(v,picked?G:active.includes(j+1)?A:L,j+1,25);
 });
 if(example){
   label([719,124],'현재 가방',L,30);
   for(let j=1;j<=5;j++){
     const x=719+74*(j-3),on=active.includes(j);
     const up=j===2?step(3.2,4.5):j===3?step(9.6,10.9):0;
     const down=j===4?step(6.4,7.6):j===5?step(12.8,14):1;
     if(on||up>0)alpha(down*(1-up),()=>point([x,228+105*(1-down-up)],A,j,29));
   }
   if(t>=12)label([719,344],'α(C₅) = 2',G,46);
   else if(t>=3.2)label([719,344],t<9.6?'2의 이웃  1, 3':'3의 이웃  2, 4',Y,31);
 }else{
   for(let j=0;j<3;j++){
     const y=130+134*j;
     if(j<2)edge([723,y],[723,y+134],D,6);
     alpha(j<=k?1:.2,()=>{
       sets[j].forEach((m,l)=>point([628+l*95,y],m===1?A:j===k?Y:W,m,27));
     });
   }
   if(t>=12)trace([[576,130],[576,398]],step(12,15),A,7);
 }
}
lesson('tree-decomp','한 점을 몇 번이나 적어야 할까?',`
오각형을 작은 조각으로 나눠 보자.|첫 가방에 1, 2, 3을 넣으면 두 변이 들어간다.
다음에는 3과 4를 함께 넣는다.|그런데 1은 왜 계속 들고 갈까?
마지막 변이 5와 1을 잇기 때문이다.|이제 모든 변의 양 끝이 한 번씩 만났다.
같은 점이 든 가방은 중간에 끊기지 않는다.|그래야 양쪽에서 내린 결정을 맞출 수 있다.`,d=>bags(d,false))
lesson('tw-dp','오각형의 독립집합을 가방으로 계산하기',`
서로 이웃하지 않는 점을 최대한 많이 고르자.|첫 가방에는 1, 2, 3이 있다.
2의 이웃은 1과 3뿐이다.|이제 2를 가방에서 빼도 된다.
그런데 2를 골랐던 사실까지 지워 버리면|지금까지 몇 점을 골랐는지 잃어버린다.
1도 3도 고르지 않은 두 경우를 보자.|2를 골랐든 아니든 가방에서 고른 점은 없다.
앞으로 가능한 선택은 같으니|지금까지 한 점을 고른 쪽만 표에 남긴다.
4를 넣자. 2를 골랐어도 4를 고를 수 있다.|가방에는 4만 표시되지만 고른 점은 두 개다.
이제 3을 빼고 5를 넣는다.|1을 계속 남겨 둔 이유는 5와 이웃하기 때문이다.
2와 4를 골랐다면 5는 고를 수 없다.|다른 선택으로 세 점을 얻을 수 있을까?
세 점을 고르려면 그 사이에 빈 점도 셋 필요하다.|오각형에서는 두 점이 최대다.`,
({t,i,step,path,trace,edge,point,label,disk,alpha,halo})=>{
 const p=ring(5,166,[265,268]),bag=i===0?[1,2,3]:i<5?[1,3]:i===5?[1,3,4]:[1,4,5];
 path(closed(p),L);
 if(i<=1)trace(p.slice(0,3),step(0,3.7),A);
 if(i>=6)trace([p[0],p[4],p[3]],step(24,27.6),Y);
 p.forEach((v,j)=>{
  const chosen=(j===1&&t>=8)||(j===3&&t>=21.8);
  point(v,chosen?G:bag.includes(j+1)?A:L,j+1,23);
 });
 if(t>=26&&t<32)halo(p[4],step(26,30),Y);
 label([726,120],'현재 가방',L,31);
 const centers=[[623,194],[726,194],[829,194]];
 for(const j of [1,2,3,4,5]){
   const k=bag.indexOf(j);
   if(k>=0){
      const pos=bag.length===2?[726+(k-.5)*103,194]:centers[k];
      point(pos,j===4&&t>=21.8?G:A,j,25);
   }
 }
 if(i===1)alpha(1-step(4,6.5),()=>point([726,194+88*step(4,6.5)],L,2,24));
 if(i===2)label([726,340],'선택한 점  { 2 }',G,32);
 if(i===3||i===4){
   alpha(1-.8*step(16,18.4),()=>label([726,302],'아무것도 안 고름   0',L,30));
   label([726,376],'2를 고름   1',G,34);
 }
 if(i>=5)label([726,331],i===8?'α(C₅) = 2':t<21.8?'선택  { 2 }':'선택  { 2, 4 }',G,38);
})
lesson('six-colors','여섯 색에서 다섯 색으로',`
평면그래프의 평균 차수는 6보다 작다.|이웃이 다섯 이하인 점 v를 마지막에 칠하자.
v를 지우고 작은 그래프부터 칠한다.|이웃이 모두 다른 색을 써도 다섯 가지다.
여섯 색이면 남는 색을 v에 칠하면 된다.|그런데 여섯 번째 색을 쓸 수 없다면?
만약 1과 3이 서로 다른 두 색 사슬에 있다면|한쪽만 바꾸면 된다. 같은 사슬이라면?
여기서는 1과 3이 이어져 있다.|바꾸면 양쪽 색이 함께 바뀌어 빈 색이 없다.
대신 이 길과 v를 잇는 두 선을 더해 보자.|고리가 하나 생긴다.
2와 4가 고리 양쪽에 갈라져 있다.|두 색만 따라가서는 고리를 건널 수 없다.
그래서 2가 있는 쪽에서만 2와 4를 바꿀 수 있다.|이웃 둘이 4를 쓰고 2가 빈다.
이제 v를 2로 칠한다.|다섯 색이면 충분하다.`,
({t,step,trace,edge,path,alpha,point,fill,label,halo})=>{
 const o=[430,289],p=ring(5,134,o,-Math.PI*.9);
 const q=[p[0],[254,96],[560,87],p[2]];
 const k=step(28,30),z=step(32,34.5);
 path(closed(p),D);
 const visible=1-step(3.7,5)+step(8,9);
 alpha(visible,()=>p.forEach(v=>edge(v,o,D)));
 path(q,L);
 trace(q,step(14,18),A);
 trace([p[2],o,p[0]],step(20,23.5),A);fill([...q,o],A,.15*step(21,23));
 point(q[1],G,3,21);point(q[2],A,1,21);
 p.forEach((v,j)=>{
   point(v,L,'',20);
   alpha(step(5+j*.42,5.7+j*.42),()=>point(v,palette[j],j+1,24));
   if(j===1)alpha(k,()=>point(v,V,4,24));
   if(j===1||j===3)halo(v,step(24,27.6),j===1?Y:V);
 });
 alpha(visible,()=>point(o,L,'v',24));
 if(t<12)point(blend([803,244],o,step(8,9.8)-step(10.4,11.9)),W,6,24);
 if(t>=12&&t<16)label([804,250],'1 ↔ 3',A,40);
 if(t>=28)point(blend([803,261],o,z),Y,2,24);
})

lesson('kempe-flaw','두 번 연달아 바꿔도 될까?',`
네 점만 확대해 보자. 왼쪽은 2와 4,|오른쪽은 3과 2를 맞바꿀 생각이다.
왼쪽 두 점의 색을 먼저 바꾸자.|가운데 왼쪽 점이 2가 됐다.
이제 2와 3을 따라가면 어디까지 갈까?|오른쪽 두 점에서 멈추지 않는다.
처음 계획대로 오른쪽 둘만 바꿔 버리면|가운데 모서리 양 끝이 같은 색이 된다.
첫 교환으로 두 번째 사슬이 길어졌다.|교환 전의 사슬을 그대로 쓴 게 잘못이다.`,
({t,step,label,point,edge,path,trace,disk,alpha,halo})=>{
 const p=[[164,266],[388,266],[612,266],[836,266]];
 const k=step(4,6.7),u=step(12,14.7);
 path(p,L,7);
 const swap=(j,a,b,m)=>{
   const c=blend(p[j],p[j+1],.5);
   for(const [n,f]of [[a,1],[b,0]])point(orbit(c,112,Math.PI*(f+m)),palette[n-1],n,29);
 };
 trace([p[3],p[2],p[1]],step(8,11.6),Y,9);
 swap(0,2,4,k);swap(2,3,2,u);
 if(t>14.7){edge([421,266],[579,266],R,9);label([500,408],'2 = 2',R,46);}
 if(t<4){label([274,132],'2 ↔ 4',V,39);label([724,132],'3 ↔ 2',G,39);}
})
lesson('five-choosable','왜 두 점을 미리 칠해 둘까?',`
각 점에 쓸 수 있는 색이 따로 있다.|대각선을 따라 두 조각으로 나눠 보자.
왼쪽 조각을 먼저 칠하자.|오른쪽 조각에서 아직 색을 고를 수 있을까?
위와 아래는 이미 색이 정해졌다.|두 그림을 붙이려면 이 색을 그대로 써야 한다.
그래서 처음부터 경계의 두 이웃을|미리 칠해도 된다는 명제를 증명한다.
그러면 그 명제를 오른쪽에 그대로 써서|두 그림을 하나로 붙일 수 있다.`,
({t,step,edge,path,fill,alpha,point,disk})=>{
 const k=step(1,3.7)-step(16,19);
 for(const d of [-1,1]){
   const x=500+d*104*k,p=[[x,121],[x+d*226,268],[x,415]];
   fill(p,d<0?A:Y);path(closed(p),L);edge(p[0],p[2],W,7);
   p.forEach((q,j)=>{
    const start=d<0?4+j*.65:j===1?15.1:8.1+j*.65;
    const u=step(start,start+1.5);
    point(q,L,'',23);alpha(u,()=>point(q,j===0?A:j===2?Y:d<0?V:G,'',24));
   });
   [A,Y,d<0?V:G].forEach((c,j)=>disk([x+d*226+(j-1)*35,335],11,c));
 }
})
lesson('tait','세 모서리에 서로 다른 색이 생기는 이유',`
세 면이 만나는 꼭짓점을 보자.|서로 맞닿은 세 면의 색은 다르다.
네 가지 면 색에 두 자리 번호를 붙인다.|맞닿은 두 번호에서 달라진 자리를 표시하자.
왼쪽 자리만 다르거나, 오른쪽만 다르거나,|두 자리 모두 다르다.
세 모서리에서 이 차이가 한 번씩 나온다.|그래서 세 색으로 모서리를 칠할 수 있다.`,
({t,step,edge,fill,label,point,trace,alpha,disk,path})=>{
 const o=[486,264],p=ring(3,197,o),c=[A,Y,V];
 for(let j=0;j<3;j++){
   const r=Array.from({length:30},(_,h)=>orbit(o,197,-Math.PI/2+TAU*(j+h/29)/3));
   fill([o,...r],c[j],.25);edge(o,p[j],L);
   alpha(step(3.8,5),()=>label(orbit(o,120,-Math.PI/2+TAU*(j+.5)/3),['00','01','10'][j],W,39));
 }
 for(let j=0;j<3;j++){
   const q=orbit(o,246,-Math.PI/2+j*TAU/3);
   trace([o,p[j]],step(7.8+j*1.45,9.4+j*1.45),c[j],9);
   alpha(step(8+j*1.45,9+j*1.45),()=>label(j===0?[558,84]:q,['10','01','11'][j],c[j],36));
 }
 point(o);if(t>=12)label([820,219],'10, 01, 11',W,30);
})

// The two discharging arguments use different charges. The numbers travel
// along the same incidences as the corresponding rule in the notes.
lesson('discharging','전하를 옮겨서 무엇을 알아낼까?',`
차수에서 6을 뺀 값을 적어 보자.|평면 삼각분할에서는 모두 더하면 −12다.
가까운 세 점만 보자.|양수인 점이 양옆에 1씩 나눠 준다.
이 셋의 합은 옮기기 전에도, 뒤에도 0이다.|전체의 합도 여전히 −12다.
어떤 배치가 없으면 전부 0 이상으로|만들 수 있다고 하자. 합이 −12일 수 있을까?
그럴 수 없다. 따라서 그 배치는|어딘가에 반드시 나타난다.`,
({t,step,edge,math,label,point,disk,alpha})=>{
 const p=[[241,252],[500,252],[759,252]];
 edge(p[0],p[2],L,6);
 const a=step(4,5.6),b=step(6,7.6),v=[a===1?0:-1,2-(a>0)-(b>0),b===1?0:-1];
 p.forEach((q,j)=>{
   point(q,v[j]<0?R:v[j]>0?A:G,String(v[j]),38);
   label([q[0],153],'차수 '+[5,8,5][j],L,31);
 });
 for(const [j,k] of [[0,a],[2,b]])if(k>0&&k<1)point(blend(p[1],p[j],k),Y,'1',21);
 label([500,395],t<12?'전체 합   −12':'모두 0 이상이면   합 ≥ 0',t<12?W:Y,42);
})
lesson('vizing-lemma','어디서 한 색이 더 남을까?',`
최대 차수가 5라고 하자.|점 y에 닿는 모서리 셋 중 xy만 비어 있다.
y에서는 두 색을 썼다. 세 색이 남는다.|5에서 3이 아니라 2를 빼야 한다.
한 가지라도 x에서 남는다면|그 색으로 xy를 칠하고 끝낼 수 있다.
칠할 수 없다면 세 색이 모두 x에서 쓰였다.|각 색을 따라 다른 이웃을 찾아간다.
이웃들을 더 따라가며 부채를 만들면|차수가 5인 다른 이웃이 적어도 셋임을 얻는다.`,
({t,step,trace,edge,point,alpha,disk,label,halo})=>{
 const x=[358,265],y=[680,265],p=[[170,113],[125,265],[170,417]];
 edge(x,y,L,5,1,true);
 for(const [j,q]of [[0,[833,124]],[1,[833,406]]]){edge(y,q,palette[j],8);point(q);}
 p.forEach((q,j)=>{
   edge(x,q,D,5);trace([x,q],step(12+j*.85,13.3+j*.85),palette[j+2]);
   point(q,L,'',14);halo(q,step(16+j*.44,18+j*.44),palette[j+2]);
 });
 point(x,W,'x',26);point(y,W,'y',26);
 for(let j=0;j<3;j++){
   const a=[615+j*64,147],b=[394+j*44,147];
   alpha(step(4+j*.43,5+j*.43),()=>point(blend(a,b,step(8,11)),palette[j+2],j+3,19));
 }
 if(t>=4)label([524,402],'5 − (3 − 1) = 3',Y,38);
})
lesson('vizing-planar','한 점이 두 번 줘야 한다면?',`
최대 차수가 8인 가장 작은 반례에서|차수가 7인 점은 전하가 1뿐이다.
차수가 3인 이웃은 전하가 3 모자라서|이웃 셋에게 1씩 받아야 한다.
둘에게 줘야 한다면 1이 모자란다.|이때 인접 보조정리를 쓰자.
나머지 여섯 이웃은 차수가 모두 8이다.|8 − 3 + 1 = 6이기 때문이다.
전하가 필요한 이웃은 한 곳뿐이다.|1을 주고 나면 정확히 0이 남는다.`,
({t,step,point,edge,trace,alpha,label,disk,halo})=>{
 const o=[325,269],p=ring(7,170,o,0),k=step(16,18.4);
 p.forEach((q,j)=>{
   edge(o,q,D);const u=j===0?step(4,5):step(12+j*.35,12.5+j*.35);
   point(q,L,'',15);alpha(u,()=>point(q,j?A:Y,j?8:3,24));
   if(j===1&&t>=8&&t<12)halo(q,step(8,11.8),R);
 });
 point(o,W,7,29);
 label([768,185],'가운데 점의 전하',L,31);
 label([768,266],t<16?'7 − 6 = 1':'1 − 1 = 0',G,45);
 if(t>=12)label([768,365],'8 − 3 + 1 = 6',A,34);
 if(k>0&&k<1)point(blend(o,p[0],k),G,1,21);
})
lesson('hadwiger','세 색이 필요하면 삼각형이 있을까?',`
오각형을 두 색으로 번갈아 칠하면|마지막 점에서 막힌다. 세 번째 색이 필요하다.
그런데 오각형 안에는 삼각형이 없다.|세 색이 필요하다는 흔적은 어디 있을까?
모서리를 두 개 줄여 보자.|이제 세 점이 서로 이어져 있다.
삼각형이 마이너로 숨어 있었다.|더 많은 색이 필요할 때도 그럴까?
t색이 꼭 필요하면 Kₜ 마이너가 있을까?|이것이 Hadwiger 추측이다.`,
({t,step,path,point,label,cross,alpha,edge,halo})=>{
 const p=ring(5,172,O),q=ring(3,183,O);
 const v=p.map((a,j)=>blend(a,q[[0,1,1,2,2][j]],j===0?step(8,11):j<3?step(8,10):step(10,12)));
 path(closed(v));edge(v[1],v[2],Y,7);edge(v[3],v[4],Y,7);
 v.forEach((a,j)=>{
  point(a,L);alpha(step(j*.53,j*.53+.7),()=>point(a,t<8?(j===4&&t>3.5?G:j%2?Y:A):t>=12?W:A,'',20));
 });
 if(t>2.6&&t<3.5)cross(blend(p[0],p[4],.5));
 if(t>=12)label(O,t<16?'K₃':'Kₜ ?',Y,46);
})
lesson('crossing','한 번이면 충분하다는 증명',`
K₃,₃을 그리면서 세 현을 모두 안에 넣었다.|지금 보이는 교차가 전부 필요할까?
한 선을 바깥으로 돌리면|안쪽에는 교차가 하나만 남는다.
이 그림이 알려 주는 것은 한 번이면|충분하다는 사실이다. 0번은 어떨까?
앞에서 K₃,₃은 평면에 그릴 수 없었다.|한 번은 꼭 필요하니 최솟값은 1이다.`,
({t,step,trace,path,point,edge,label,cross,nodes})=>{
 const o=[356,271],p=ring(6,152,o);p[0][0]-=69;
 path(closed(p));edge(p[1],p[4],A,6);edge(p[2],p[5],Y,6);
 const route=[p[0],...Array.from({length:65},(_,i)=>orbit(o,205,-Math.PI/2-.36+(Math.PI+.36)*i/64)),p[3]];
 const q=route.map((v,j)=>blend(blend(p[0],p[3],j/(route.length-1)),v,step(4,7.6)));
 path(q,V,6);nodes(p);
 if(t>=8)cross(o);
 label([762,254],t<8?'K₃,₃':t<12?'교차수 ≤ 1':'1 ≤ 교차수 ≤ 1',t<12?W:G,38);
})
function tenFace({t,step,point,path,trace,edge,disk,label,fill,alpha},pay){
 const o=[327,267],p=ring(10,145,o),q=ring(5,200,o,-Math.PI*.4);
 const u=pay?0:step(4,6.4)-step(11,13);
 fill(p,A,.08*(1-u));
 for(let j=0;j<5;j++){
   const a=p[j*2],b=p[j*2+1],r=q[j];
   path([a,r,b],D,5,1-u);point(r,Y,'',13);
   if(pay)fill([a,r,b],Y,.16);
 }
 alpha(1-u,()=>{path(closed(p),L);p.forEach((v,j)=>point(v,W,'',10));});
 if(pay){
  let sent=0;
  q.forEach((r,j)=>{
    const d=step(4+j*1.41,5.2+j*1.41);
    const end=blend(r,o,.21);
    if(d>0){sent++;point(blend(o,end,d),Y,1,16);}
    if(t>11.7)trace([p[2*j],p[2*j+1]],step(12+j*.5,13+j*.5),Y);
  });
  label(o,String(4-sent),sent===5?R:A,54);
  label([758,185],'10 − 6 = 4',A,41);
  if(t>7)label([758,265],'4 − '+sent+' = '+(4-sent),sent===5?R:W,39);
  if(t>=12)label([758,355],t<16?'열 점 모두 차수 3':'앞에서 제외한 배치',Y,32);
 }else{
  if(t>=6&&t<13)p.forEach((v,j)=>{
    const k=step(7+j*.28,7.7+j*.28);
    alpha(k,()=>{disk([v[0]-11,v[1]],8,A);disk([v[0]+11,v[1]],8,G);});
  });
  if(t>=12)p.forEach((v,j)=>alpha(step(12+j*.55,12.6+j*.55),()=>point(v,j%2?G:A,'',15)));
  label([754,170],t<4?'차수 3':'바깥 이웃 한 점',L,31);
  for(let j=0;j<3;j++)alpha(j===1?1-step(7,9):1,()=>disk([672+j*78,264],23,palette[j]));
  if(t>=9)label([754,359],'적어도 두 색',W,35);
 }
}
// Retain the same decagon while switching between transfer and recovery.
function atTime(d,t){
 const step=(a,b=a+2.4)=>ease((t-a)/(b-a));
 return {...d,t,step};
}
lesson('girth','3색 증명에서 왜 10-면을 따질까?',`
길이 4부터 9까지의 사이클이 없다.|그래도 삼각형은 있을 수 있다.
세 색으로 못 칠하는 가장 작은 반례를 생각하자.|점과 면의 전하를 더하면 −12가 나온다.
삼각형은 전하가 3 모자라다.|세 변 너머의 면에서 1씩 받으면 된다.
열 변을 가진 면에서 시작한 전하는 4다.|이웃 삼각형에 하나씩 주어 보자.
네 곳까지는 괜찮다.|다섯째까지 주면 1이 모자란다.
경계의 점이 모두 차수 3이면|그 점들로부터 돌려받을 수도 없다.
그렇다면 이 열 점을 지워 보자.|작아진 그래프는 세 색으로 칠할 수 있다.
열 점에는 경계 밖 이웃이 하나씩뿐이다.|따라서 세 색 중 적어도 두 색이 남는다.
모두 같은 두 색이 남았다면 번갈아 칠한다.|열 점이니 마지막과 처음도 서로 다르다.
목록이 서로 다른 두 이웃이 있다면?|두 점 사이를 긴 쪽으로 돌아가며 칠할 생각이다.
첫 점에는 끝 점의 목록에 없는 색을 쓴다.|그러면 끝 점은 직전의 색만 피하면 된다.
이렇게 지웠다가 칠할 수 있는 배치는|가장 작은 반례에 나올 수 없다.
나머지 경우를 세어도 전하는 모두 0 이상이다.|합이 −12였으니 반례는 없다.`,
d=>{
 const {t,step,label,edge,trace,path,point,disk,alpha}=d;
 if(t<24){
   tenFace(atTime(d,Math.max(0,t-8)),true);
   if(t<8)label([756,318],t<4?'4, …, 9 제외':'총합  −12',W,34);
   return;
 }
 if(t<36){tenFace(atTime(d,4+(t-24)*1.28),false);return;}
 const p=ring(10,149,[327,267]);
 path(closed(p),L);
 const outside=ring(5,200,[327,267],-Math.PI*.4);
 outside.forEach((q,j)=>{path([p[2*j],q,p[2*j+1]],D);point(q,j===0?G:Y,'',14);});
 p.forEach((q,j)=>{
    const u=step(39.9+j*.61,40.55+j*.61);
    point(q,L);alpha(u,()=>point(q,j===0?Y:j%2?A:G,'',17));
 });
 if(t<44){
   edge(p[9],p[0],R,6);
   label([759,178],'첫 점   { 1, 2 }',W,31);
   label([759,247],'끝 점   { 1, 3 }',W,31);
   if(t>39)label([759,342],'첫 색은 2',Y,34);
 }else label([759,268],t<48?'열 점 복원':'0 ≤ 합 = −12 ?',W,37);
})

// These conclusions extend the running example to the next claim on the page.
function finish(id,script,draw){
 const film=lessons[id],start=film.duration,first=film.draw;
 film.cues.push(...script.trim().split('\n').map(s=>s.trim().replace('|','\n')));
 film.duration=4*film.cues.length;
 film.draw=d=>d.t<start?first(d):draw(d);
}
finish('k5-k33',`
K₅도 오각형을 따라가면 현이 다섯 개 남는다.
한쪽에는 서로 엇갈리지 않게 두 개까지만 들어간다.|안과 밖을 합쳐도 하나가 남는다.`,
({t,step,point,path,nodes,trace,label,edge})=>{
 const p=ring(5,147,[352,284]);
 path(closed(p));trace([p[2],p[0],p[3]],step(16,19.8),A);
 for(const [j,m] of [[0,3],[1,4]]){
   const a=-Math.PI/2+TAU*m/5,b=-Math.PI/2+TAU/5+(m===4?TAU:0);
   const q=[p[1],...Array.from({length:51},(_,k)=>orbit([352,284],182+10*j,b+(a-b)*(.025+.95*k/50))),p[m]];
   trace(q,step(19.7+j,20.7+j),Y);
 }
 nodes(p);trace([p[2],p[4]],step(22,23.5),R);
 label([758,266],t<20?'K₅':'2 + 2 < 5',W,44);
})

finish('outerplanar',`
K₂,₃은 다섯 점을 모두 지나는 사이클부터 없다.|양쪽을 번갈아 다니면 길이가 짝수이기 때문이다.`,
({step,edge,trace,nodes,label})=>{
 const p=[[178,264],[548,264]],q=[[363,105],[363,264],[363,423]];
 for(const a of p)for(const b of q)edge(a,b,L);
 trace([p[0],q[0],p[1],q[2],p[0]],step(16,19.4),G);
 nodes(p,A,19);nodes(q,Y,19);label([779,263],'4 ≠ 5',W,48);
})
finish('kuratowski',`
이 아홉 길을 하나씩 줄이면 K₃,₃이 남는다.|이번엔 마이너의 관점에서 본 것이다.
평면에 그린 그래프는 줄여도 평면에 그릴 수 있다.|K₅나 K₃,₃이 남으면 처음부터 불가능했다.`,
({step,path,point,nodes,label,edge})=>{
 const a=[0,1,2].map(j=>[193,117+j*146]),b=a.map(([x,y])=>[807,y]);
 const u=step(20,24),v=step(24,27);
 for(let j=0;j<9;j++){
  const p=a[Math.floor(j/3)],q=b[j%3];
  edge(p,q,A,5);point(blend(p,q,[.44,.23,.77,.28,.64,.2,.8,.26,.54][j]*(1-u)),Y,'',13*(1-u));
 }
 nodes(a,A,18);nodes(b,Y,18);label([500,451],v>.3?'K₅  /  K₃,₃':'K₃,₃',W,34);
})

finish('tree-decomp',`
가장 큰 가방에 점이 셋 들어 있다.|여기서 1을 뺀 2가 이 분해의 너비다.`,
d=>{bags(d,false);d.label([257,266],'3 − 1 = 2',W,39);})

finish('tait',`
거꾸로 한 면을 00으로 정하고 선을 건너 보자.|건널 때마다 모서리 번호를 자리별로 더한다.
세 선을 한 바퀴 돌면 각 자리가 두 번씩 바뀐다.|다시 처음 면의 색으로 돌아왔다.`,
({t,step,edge,fill,label,point,trace})=>{
 const p=ring(3,185),c=[A,Y,V];
 for(let j=0;j<3;j++){
  const r=Array.from({length:30},(_,h)=>orbit(O,185,-Math.PI/2+TAU*(j+h/29)/3));
  fill([O,...r],c[j],.19);edge(O,p[j],c[j],8);
  if(t>=16+j*1.9)label(orbit(O,122,-Math.PI/2+TAU*(j+.5)/3),['00','01','10'][j],W,36);
 }
 trace(Array.from({length:100},(_,i)=>orbit(O,70,-Math.PI/6+TAU*i/99)),step(16,22.4),G);
 point(O);label([831,263],t>=22?'00':'mod 2',W,39);
})
finish('vizing-planar',`
모든 점이 이처럼 0 이상으로 끝난다면|전체 전하가 음수일 수 없다.
따라서 처음의 반례는 없다.|최대 차수만큼의 색이면 충분하다.`,
({step,t,label,point,alpha,edge})=>{
 const p=ring(7,142,[299,274],0);
 p.forEach((q,j)=>{edge([299,274],q);point(q,j===0?Y:A,j===0?3:8,23);});
 point([299,274],G,0,25);
 label([733,202],'2m − 6n < 0',W,41);
 alpha(step(20,23),()=>label([733,294],'Σ ≥ 0',R,45));
 if(t>=24)label([733,385],'χ′ = Δ',G,46);
})
finish('five-choosable',`
이 방법으로 경계의 두 색을 미리 정해도 된다고|보이면, 다섯 색씩 주어진 경우도 풀린다.`,
({point,edge,path,step,disk})=>{
 const p=ring(4,162,O);
 path(closed(p));edge(p[0],p[2]);
 p.forEach((q,j)=>{
   point(q,palette[j],j+1,22);
   palette.forEach((c,k)=>disk([q[0]+(k-2)*31,q[1]+(j===2?-1:1)*49],9*step(20+k*.45,21+k*.45),c));
 });
})

finish('cycle-bond',`
왜 본드일 때만 사이클 하나가 될까?|쌍대의 사이클을 따라 경계를 그어 보자.
경계를 넘는 모서리를 다 끊으면 안팎이 갈린다.|하나만 되살려도 다시 이어진다.`,
({t,step,edge,nodes,trace,point,path,alpha,fill})=>{
 const p=ring(5,89),q=ring(5,196),c=ring(40,142,O,-Math.PI/2+Math.PI/5);
 path(closed(p));path(closed(q));nodes(p,W);nodes(q,W);
 fill(c,A,.07);trace(closed(c),step(20,23.4),A,7);
 for(let j=0;j<5;j++){
   edge(p[j],q[j],D,4,1,true);
   edge(p[j],q[j],j===0&&t>=26?G:Y,6,1-step(23.3,24.8)+(j===0?step(26,27.4):0));
   point(p[j]);point(q[j]);
 }
})
