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
// A line starts a scene. "+6" adds a six-second caption to that scene.
// The drawings use four local units per scene, independent of reading time.
function addScenes(film,script){
 for(const line of script.trim().split('\n')){
   const [,more,length,words]=line.match(/^(\+?)(\d+) (.+)$/);
   if(!more)film.sceneStarts.push(film.duration);
   film.cueStarts.push(film.duration);
   film.cues.push(words.replace('|','\n'));
   film.duration+=Number(length);
 }
 film.sections=sectionsFor(film.id,film.sceneStarts);
}
function lesson(id,title,script,draw) {
 const film=lessons[id]={id,title,cues:[],cueStarts:[],sceneStarts:[],duration:0,draw};
 addScenes(film,script);
}
export function renderFilm(ctx,id,time,embedded=false){
 const {sections,cues,cueStarts,sceneStarts,draw,duration}=lessons[id];
 const elapsed=Math.min(duration-.0001,Math.max(0,time));
 const cue=cueStarts.findLastIndex(start=>elapsed>=start);
 const i=sceneStarts.findLastIndex(start=>elapsed>=start);
 const s=(elapsed-sceneStarts[i])/((sceneStarts[i+1]??duration)-sceneStarts[i]);
 const t=4*(i+s);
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
 const heading=sections.findLast(section=>elapsed>=section.start).heading;
 label([31,40],heading,A,embedded && ctx.canvas.clientWidth>530 ? 28 : 35,'sans','left');
 ctx.save();
 ctx.translate(50,42);
 ctx.scale(.9,.9);
 draw({ctx,t,i,s,step,show,label,math,disk,point,nodes,path,trace,edge,fill,alpha,halo,cross});
 ctx.restore();
 const lines=cues[cue].split('\n');
 lines.forEach((l,j)=>{
   const y=545+(j-(lines.length-1)/2)*50;
   label([500,y],l,W,embedded && ctx.canvas.clientWidth>530 ? 30 : 39);
 });
 ctx.restore();
 return cues[cue];
}

// The reduction and the constructive induction each have their own goal.
lesson('kuratowski-proof','가장 작은 반례는 왜 3-connected일까?',`
8 K₅나 K₃,₃의 각 변에 새 점을 원하는 만큼 넣어 얻은|그래프를 여기서는 ‘금지된 subdivision’이라 한다.
+7 이런 부분 그래프가 없으면 교차 없이 그릴 수 있다.|이 주장이 틀렸다고 가정하자.
+7 반례 중 변이 가장 적고 그중 점이 가장 적은|그래프 G를 최소 반례로 택한다.
+6 각 성분을 따로 그릴 수 있다면 G도 그릴 수 있다.|따라서 최소 반례는 연결되어 있다.
+6 뒤에서 edge 하나를 줄여 작은 그래프를 그리고|합친 점을 다시 둘로 나눌 것이다.
7 두 점의 이웃이 둘레에 놓인 순서를 읽으려면|먼저 G가 3-connected임을 보이면 된다.
+8 점이 넷 이상인 연결 그래프에서 한두 점을 지워도|여전히 연결되면 그 그래프를 3-connected라 한다.
6 지웠을 때 연결 성분의 수가 늘어나는 점을|cut vertex라 한다.
+7 그런 점 v를 지운 뒤 각 성분에 v와 그 성분으로 가는|변들을 되붙인 그래프를 v의 lobe라 한다.
7 각 lobe는 G보다 작고 금지된 subdivision도 없다.|G가 가장 작은 반례이므로 각 lobe는 그릴 수 있다.
7 v가 바깥에 오도록 그려서 v끼리만 붙이면 G가 된다.|G는 그릴 수 없다고 했으니 cut vertex는 없다.
7 이번에는 두 점 x와 y를 지워야 갈라진다고 하자.|각 조각에 두 점과 그 조각으로 가는 변들을 되붙인다.
+6 각 조각이 x와 y 모두에 닿는지 살핀다.
9 위 조각이 x에만 닿으면 x 하나만 지워도 떨어진다.|cut vertex가 없으니 각 조각에 x와 y를 잇는 길이 있다.
6 한 조각을 그렸을 때 x와 y가 다른 면에 있으면|나머지 조각을 끼울 자리가 없다.
+7 그래서 임시 edge xy를 넣고 그린다.|이 선을 바깥 면에 두면 두 점이 함께 바깥으로 나온다.
7 모든 lobe를 이렇게 그릴 수 있다면 임시 선을 맞대고|그 선만 지워서 원래 그래프를 그릴 수 있다.
+5 그러므로 임시 선을 넣은 lobe 중 적어도 하나는|평면에 그릴 수 없다.
7 다른 조각의 길을 edge 하나로 바꿨으니 더 작다.|그런데도 그릴 수 없으므로 금지된 subdivision이 있다.
7 그 subdivision이 임시 선을 썼다면 원래 길로 바꾸면 된다.|그 길의 중간 점은 모두 떼어 둔 조각에 있다.
+7 그래서 subdivision의 나머지 부분과 겹치지 않는다.|임시 선을 쓰지 않았다면 subdivision은 이미 G 안에 있다.
7 어느 쪽이든 처음 가정에 어긋난다.|G는 한두 점을 지워도 갈라지지 않는다. 즉 3-connected다.`,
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
   if(i===11)label(O,'3-connected',W,39);
 }
})
lesson('kuratowski-restore','축약한 점을 어떻게 다시 나눌까?',`
7 K₅나 K₃,₃의 subdivision이 없는데도|교차 없이 그릴 수 없는 최소 반례를 가정했다.
+8 이 반례는 3-connected다. 즉 점이 넷 이상이고|한두 점을 지워도 연결되어 있다.
7 작은 그래프에 귀납법을 쓰고 나중에 이웃의 순서를|읽으려면 edge를 줄인 뒤에도 3-connected여야 한다.
+6 변 xy를 지우고 양 끝을 한 점 z로 합치는 일을|xy의 축약이라 한다.
+8 점이 넷이면 K₄이므로 바로 그릴 수 있다.|다섯 이상이면 정리 6.16에 따라 그런 변을 고른다.
8 축약 뒤 K₅나 K₃,₃의 subdivision이 생긴다면|그 안에 합친 점 z가 반드시 들어간다.
+7 보통은 z를 다시 나눠도 xy를 거쳐 길을 이으면 된다.|문제는 K₅의 네 길이 두 개씩 갈릴 때다.
7 x와 y 어느 쪽에도 네 길이 모이지 않는다.|대신 양쪽에서 빨간 선을 하나씩 빼고 xy를 남긴다.
8 다른 편의 점끼리 모두 이어진 두 무리가 남는다.|원래 그래프에 K₃,₃의 subdivision이 있는 셈이다.
+7 이 역시 가정에 어긋난다. 따라서 축약한 그래프에도|금지된 subdivision이 없고 귀납법으로 그림을 얻는다.
7 이 그림에서 z를 다시 x와 y로 나눠야 한다.|두 점의 이웃을 이을 자리를 찾기 위해 z를 지운다.
7 점이 셋 이상이고 어느 한 점을 지워도 연결된 채로|남는 그래프를 2-connected라 한다.
+7 3-connected인 그림에서 z를 지우면 2-connected다.|따라서 빈자리의 경계가 한 cycle이 된다.
+6 바로 이 때문에 3-connectivity가 필요했다.|이웃을 경계의 순서대로 한 바퀴 읽을 수 있다.
9 x에서 파란 이웃을 이으면 빈자리가 여러 구역으로 갈린다.|y에서 선을 건너지 않고 닿을 수 있는 곳은 한 구역뿐이다.
8 이웃이 번갈아 나오면 경계의 네 구간과 안쪽 다섯 선이|K₃,₃의 subdivision을 이룬다. 이는 가정에 어긋난다.
8 공통 이웃이 셋이면 그 셋은 경계를 따라 서로 이어진다.|x와 y도 셋에 모두 닿으므로 K₅의 subdivision이 생긴다.
8 두 경우를 빼면 y의 이웃은 한 구역의 경계에 모인다.|그 구역 안에서 x 가까이에 y를 놓고 선을 잇는다.
8 교차 없이 xy까지 복원했으므로 반례 G도 그릴 수 있다.|이는 모순이다. 따라서 처음부터 반례는 없다.`,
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
lesson('planar','한 번 교차하면 nonplanar일까?',`
6 네 점을 두 개씩 모두 이으려 한다.|두 선이 공통 끝점에서만 만나도록 그리는 것이 목표다.
+6 그림처럼 두 변의 내부가 만나는 것을 교차라 한다.|공통 끝점에서 만나는 것은 교차로 세지 않는다.
6 두 대각선이 교차하므로 그중 하나를 잠시 지운다.
+6 그래프를 평면에 교차 없이 그린 그림을|평면 embedding이라 한다.
7 대각선 하나를 바깥으로 돌려도 양 끝은 그대로다.|따라서 같은 그래프를 그린 셈이다.
7 이처럼 평면에 교차 없이 그릴 수 있는 그래프를|planar graph라 한다.
+6 평면 embedding 하나를 고정한 그래프를|plane graph라 한다.`,
({step,edge,trace,point,path,cross,alpha})=>{
 const p=[[324,150],[676,150],[676,385],[324,385]];
 path(closed(p));edge(p[0],p[2],A,7);
 trace([p[1],p[3]],1-step(4,6.8),Y,8);
 cross([500,267.5],step(.5,2)-step(4,5.6));
 const q=curve(p[1],p[3],[973,168],[813,579]);
 trace(q,step(8,12.8),Y,8);p.forEach((v,j)=>point(v,W,'abcd'[j],22));
})
lesson('k5-k33','세 현을 두 쪽에 나눌 수 있을까?',`
7 K₃,₃은 세 점씩 두 편으로 나누고 서로 다른 편의|모든 점 쌍을 이은 그래프다.
+7 이처럼 모든 점을 한 번씩 지나 출발점으로 돌아오는|고리를 Hamiltonian cycle이라 한다.
+6 교차 없이 그렸다고 가정하면 이 고리에는|안과 밖이 생긴다.
7 cycle 위에서 서로 이웃하지 않는 두 점을|직접 잇는 변을 현이라 한다.
+7 남은 세 현 중 어느 둘을 택해도 고리를 따라가면|두 쌍의 끝점이 번갈아 나온다.
7 한 선을 안에 그리면 다른 선의 양 끝이 갈라진다.|그 선을 건너지 않으려면 밖으로 돌아야 한다.
7 남은 한 선은 안으로 가도 밖으로 가도 막힌다.|따라서 K₃,₃은 평면에 교차 없이 그릴 수 없다.`,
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
7 평면에서 그래프의 점과 선을 뺀 뒤 남는|각각의 연결된 영역을 면(face)이라 한다.
6 바깥까지 끝없이 뻗은 영역을 바깥 면이라 한다.|그림에는 안쪽과 바깥쪽에 면이 하나씩 있다.
7 안쪽으로 뻗은 선의 끝을 돌아가면|위에서 아래로 갈 수 있다. 안쪽은 여전히 한 면이다.
7 선을 맞은편까지 이으면 테두리 일부와 고리를 이룬다.
+6 출발점으로 돌아올 때까지 같은 점을 두 번 지나지 않는|고리를 단순 닫힌 곡선이라 한다.
7 단순 닫힌 곡선이 평면을 안과 밖으로 나눈다는 것이|Jordan curve theorem이다.
+6 두 쪽을 오가려면 경계를 지나야 한다.|따라서 안쪽 면이 둘로 나뉜다.`,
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
lesson('dual','dual graph와 face length',`
6 어느 면들이 변을 사이에 두고 만나는지 나타내려고|각 면에 점을 하나씩 둔다.
+6 삼각형의 안쪽 면을 나타내는 점이 u이고|바깥 면을 나타내는 점이 v다.
8 원래 변마다 양쪽 면의 점을 한 번씩 이은 그래프를|쌍대 그래프(dual graph)라고 한다.
+7 원래 변 하나만 한 번 가로지르는 새 변이 dual edge다.|삼각형의 세 변에 대응해 u와 v 사이에 세 변이 생긴다.
6 안쪽으로 짧은 가지를 뻗어도 끝을 돌아갈 수 있다.|가지 양쪽은 같은 면이다.
7 양 끝이 같은 점인 변을 loop라 한다.|가지에 대응하는 dual edge는 u에서 u로 가는 loop다.
7 한 면의 경계를 모두 돌 때 변을 지나는 총횟수를|그 면의 길이(face length)라 한다.
+6 안쪽 경계를 따라가면 삼각형의 세 변을 한 번씩 지난다.
8 가지에서는 한쪽을 따라갔다가 반대쪽으로 돌아온다.|한 edge를 두 번 지나므로 안쪽 face length는 5다.
6 바깥 면에서는 삼각형의 세 변만 지난다.|따라서 바깥 face length는 3이다.
6 한 점에 닿는 변의 끝을 모두 센 수가 그 점의 degree다.
+7 u에는 세 변의 끝이 하나씩, loop의 끝이 두 개 닿는다.|따라서 u의 degree도 5다.
8 경계에서 한 번 지날 때마다 dual edge의 끝을 센다.|그래서 면의 길이는 dual vertex의 degree와 같다.
8 edge 양쪽이 같은 면이어도 각각 한 번씩 센다.|그래서 모든 face length를 더하면 edge 수의 두 배다.`,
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
   const side=t<28?'안쪽 면':'점 u의 degree';
   label([805,144],side,A,30);
   const k=t<20?Math.floor(3*step(16,19.7)):3;
   label([805,200],t<20?String(k):t<21.6?'3 + 1': '3 + 2 = 5',W,37);
 }
 if(t>=24){
   label([805,275],t<28?'바깥 면':'점 v의 degree',G,30);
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
7 점들을 두 편으로 나눴을 때 서로 다른 편을 잇는|모든 변의 집합을 edge cut이라 한다.
+6 연결된 그래프에서 꼭 필요한 변만 잘랐는지는|하나씩 되살려 보면 알 수 있다.
7 사각형의 한 vertex에 닿는 두 변을 끊었다.|어느 변이든 하나만 되살리면 다시 연결된다.
+6 이처럼 하나라도 덜 자르면 그래프가 이어지는|edge cut을 bond라고 한다.
8 맞은편 두 점을 한편으로 묶으면 네 변을 다 잘라야|두 편이 갈라진다. 그런데 각 편 안에서도 점들이 떨어진다.
7 네 점이 따로 남으므로 한 변을 되살려도|전부 이어지지 않는다. 이 절단은 bond가 아니다.
7 면마다 점을 놓고 원래 변마다 양쪽 면의 점을 이은 것이|오른쪽의 쌍대 그래프(dual graph)다.
+6 같은 두 점을 잇는 서로 다른 변을 parallel edge라 한다.
+7 여기서는 네 변을 둘씩 짝지으면 cycle 두 개가 된다.|두 cycle은 같은 두 점을 지난다.
+7 한 면의 둘레를 한 바퀴 돌면 출발한 편으로 돌아온다.|따라서 두 편 사이를 건너는 횟수는 짝수다.
+7 자른 변의 dual만 남기면 각 점의 degree가 짝수다.|따라서 이 edge들은 cycle들로 나뉜다.`,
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
 point(u,A,'',14);point(v,A,'',14);label([742,79],'dual',L,28);
})
lesson('euler','Euler’s formula로 edge 수를 어떻게 제한할까?',`
7 평면에 교차 없이 그릴 수 있는 변의 수를 구하려고|점의 수를 n, 변의 수를 m, 면의 수를 f로 쓴다.
7 양 끝이 다른 변을 지우고 두 끝을 한 점으로 합치는|연산을 축약이라 한다.
+6 이때 n과 m이 하나씩 줄고 두 면은 그대로 남는다.
7 한 번 더 줄이면 점 하나와 양 끝이 그 점인 변,|즉 loop가 하나 남는다. n − m은 그대로다.
6 loop를 지우면 변과 면이 하나씩 사라진다.|이번에도 n − m + f는 변하지 않는다.
7 연결된 그림은 이렇게 점 하나와 면 하나만 남길 수 있다.|따라서 처음에도 n − m + f의 값은 2였다.
+7 연결된 plane graph에서 성립하는 이 등식|n − m + f = 2를 Euler’s formula라 한다.
7 그리기 전에는 면의 수 f를 모른다.|대신 각 면의 길이를 더하면 edge마다 두 번씩 센다.
7 따라서 모든 면의 길이를 더한 값은 2m이다.|이 합으로 면이 몇 개까지 가능한지 알 수 있다.
7 점이 셋 이상인 connected simple plane graph에서는|면마다 길이가 적어도 3이므로 3f ≤ 2m이다.
7 Euler’s formula에서 f = 2 − n + m이다.|이 값을 넣으면 3(2 − n + m) ≤ 2m이다.
+6 양변에서 2m을 빼고 정리하면 m ≤ 3n − 6이다.
8 점을 다섯 개 놓으면 edge는 아홉 개까지 가능하다.|K₅에는 열 개가 있으므로 교차를 피할 수 없다.`,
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
8 교차 없이 그렸을 때 모든 점을 바깥 면의 경계에|놓을 수 있는 그래프를 outerplanar graph라 한다.
7 네 점을 두 개씩 모두 이은 그래프가 K₄다.|대각선 하나를 밖으로 돌리면 교차가 사라진다.
7 그 대신 한 점이 새 경계 안에 갇힌다.|그 점에는 바깥에서 선을 건너지 않고 갈 수 없다.
7 점이 셋 이상이고 한 점을 지워도 연결된 채로 남으면|2-connected라 한다. K₄가 그렇다.
+8 이때 바깥 경계는 cycle이다. 네 점이 모두 그 위에|있으려면 두 대각선이 안쪽에서 만나게 된다.`,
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
7 복잡한 그래프 속에서 이미 아는 그래프를 찾아내면|그 그래프가 왜 planar하지 않은지 밝힐 수 있다.
8 각 변에 새 점을 원하는 만큼 넣어 얻은 그래프를|원래 그래프의 subdivision이라 한다.
+6 새 점에서는 길이 갈라지지 않으므로|선을 따라가면 원래 변의 양 끝을 알 수 있다.
7 변 하나를 지우고 그 양 끝을 한 점으로 합치는 것을|그 변의 축약이라 한다.
+6 그림처럼 길이 갈라지는 두 점도 하나로 합칠 수 있다.
6 점이나 edge를 지우거나 edge를 축약해서|얻을 수 있는 그래프를 minor라고 한다.
+7 subdivision에서 각 길을 줄이면 원래 그래프를 얻는다.|따라서 subdivision을 찾으면 minor도 찾은 셈이다.`,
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
8 edge 수가 상한을 넘지 않아도 교차가 불가피한|그래프가 있다. K₃,₃의 아홉 변을 길게 늘인 예가 그렇다.
7 변마다 새 점을 원하는 만큼 넣어 얻은 그래프를|subdivision이라 한다.
+6 여기서는 각 변에 한 점씩 넣어 점이 열다섯 개,|변이 열여덟 개가 됐다.
7 변의 수는 상한인 39보다 작다.|그런데도 원래 여섯 점을 잇는 길은 모두 남아 있다.
+8 K₅나 K₃,₃의 subdivision인 부분 그래프를|Kuratowski subgraph라 한다.
6 새 점에서는 길이 갈라지지 않는다.|두 선을 그대로 이어 한 선으로 읽을 수 있다.
8 교차가 없는 그림이 있다면 그 그림에서 새 점만 지워|K₃,₃도 교차 없이 그릴 수 있다. 이는 불가능하다.
+8 Kuratowski 정리는 그 역까지 말한다. planar하지 않으면|반드시 K₅나 K₃,₃의 subdivision이 들어 있다.`,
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
lesson('triangulate','휘어진 edge를 모두 선분으로 그리려면',`
7 곡선으로 그린 simple plane graph의 edge를|모두 선분으로 바꾸려면 vertex의 자리를 다시 정해야 한다.
7 안쪽 점 v를 두 이웃의 평균 위치에 두면|v가 두 이웃을 잇는 선분 위에 놓여 버린다.
6 위쪽 점에서 v로 보조선을 그으면 v의 이웃이 셋이 된다.
+7 바깥 면까지 모든 면이 삼각형인|simple plane graph를 triangulation이라 한다.
8 점이 넷 이상인 simple triangulation은 3-connected다.|이 성질 덕분에 Tutte 정리로 점의 자리를 정할 수 있다.
6 모든 면의 경계가 볼록다각형인 직선 그림을|convex embedding이라 한다.
+6 바깥 세 점을 삼각형의 꼭짓점에 고정하고|안쪽 점 v의 위치를 구한다.
7 세 이웃이 v를 거리만큼씩 자기 쪽으로 당기면|세 힘이 균형을 이루는 자리가 세 점의 평균이다.
7 세 점이 한 직선 위에 없으므로 그 평균은|삼각형 안에 있다. 이제 v가 변 위에 놓이지 않는다.
7 안쪽 점이 여럿이면 평균 조건을 동시에 푼다.|이때도 선분이 교차하지 않는다는 게 Tutte 정리다.
7 보조 edge는 점들의 자리를 정하려고 넣었다.|자리가 정해졌으므로 이 edge는 지워도 된다.
6 보조선을 지워도 교차는 생기지 않는다.|원래 그래프의 모든 변이 선분으로 남는다.
+7 모든 simple planar graph를 교차 없이 선분만으로|그릴 수 있다는 것이 Fáry 정리다.`,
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
 else if(t<16)label([817,265],'3-connected',W,39);
 else if(t<32)math([814,265],'(a + b + c) / 3',W,32);
 else label([813,265],t<35.5?'보조선 삭제':'직선 그림',G,33);
})

// A running example for tree decompositions.
// The same pentagon and the same choice convention carry into the DP table.
const cyclePoints=ring(5,168,[245,258]);
function pentagon(d,chosen,{last=true,alert=false,focus=[],visible=5}={}){
 const {edge,point,trace,step,i,disk,label}=d;
 const p=cyclePoints;
 const active=chosen;
 for(let k=0;k<5;k++){
   if(!last&&k===4)continue;
   const v=p[k],w=p[(k+1)%5];
   edge(v,w,k<visible-1||(k===4&&visible===5)?L:D,5);
   if(focus.includes(k+1))trace([v,w],step(i*4,i*4+1.8),alert?R:A,8);
 }
 p.forEach((v,k)=>{
   const on=active.includes(k+1);
   point(v,on?G:k<visible?W:D,k+1,27);
   if(on)disk(v,35,G,3);
 });
 disk([158,474],13,G);disk([158,474],19,G,2);label([265,475],'고른 점',W,32);
}
lesson('tree-decomp','Tree decomposition에서 bag이 겹치는 이유',`
6 앞 절에서는 그래프를 교차 없이 그렸다.|이번에는 그래프에서 점을 고르는 문제를 다룬다.
6 서로 이웃한 두 점을 하나도 포함하지 않는 점들의 집합을|independent set이라 한다.
+6 그중 점이 가장 많은 집합을|maximum independent set이라 한다.
+5 오각형에서는 우선 1과 3을 함께 고를 수 있다.
6 점이 n개면 부분집합은 2ⁿ개다.|그래프가 커지면 일일이 검사하기 어렵다.
6 그래프를 작은 부분으로 나눠 각각 계산하면|한 번에 비교할 경우의 수를 줄일 수 있다.
6 다만 따로 구한 답을 합쳤을 때도|이웃한 두 점을 함께 골라서는 안 된다.
6 오각형에서 1과 5를 잇는 변을 잠시 가리면|1, 3, 5를 모두 고를 수 있다.
6 가렸던 변을 다시 그리면 1과 5가 이웃한다.|이 변을 확인하려면 두 점을 함께 봐야 한다.
6 한 번에 살펴볼 점들의 집합을 bag이라 한다.|첫 bag에서는 1과 3을 고른다.
+7 계산을 작게 유지하려고 앞에서 한 선택을 모두 적지 않고|두 bag에 공통인 점을 골랐는지만 알려 준다.
6 가운데 bag에서는 3과 4를 살핀다.|이미 3을 골랐으므로 4는 고를 수 없다.
6 마지막 bag에는 1, 4, 5가 있다.|앞에서 4를 고르지 않았다는 기록만 넘어온다.
7 여기서 1을 고르지 않았다고 보고 5를 고르면|마지막 bag 안에서는 아무 문제가 없다.
6 그런데 첫 bag에서는 1을 골랐다.|세 bag의 선택을 합치면 1과 5가 충돌한다.
7 마지막에 1을 다시 적어도 처음에 1을 골랐는지는|알 수 없다. 가운데 bag에 그 기록이 빠져 있다.
6 그래서 가운데 bag에도 1을 넣는다.|이제 이웃한 bag끼리 1의 선택을 비교할 수 있다.
6 처음에 1을 골랐으므로 가운데서도 1을 고른다.|마지막 bag에서도 1을 고르면 5는 고를 수 없다.
6 반대로 2는 첫 bag에서만 살펴도 된다.|2의 이웃인 1과 3이 모두 그 bag에 있다.
6 지금은 bag 셋이 한 줄로 이어져 있다.|갈래가 여럿이면 bag들을 트리 모양으로 이을 수 있다.
+6 트리에서는 두 bag 사이의 길이 하나뿐이다.|어느 bag을 거쳐 결정을 전해야 하는지가 정해진다.
7 한 점이 두 bag에 나오면 그 사이의 path에 있는|모든 bag에 그 점을 넣는다.
6 그러면 이웃한 bag끼리만 선택을 맞춰도|멀리 떨어진 두 bag에서 같은 결정을 내린다.
7 모든 점이 적어도 한 bag에 들어가야 하고|각 변의 양 끝을 함께 담는 bag이 있어야 한다.
+7 이 두 조건과 같은 점을 담은 bag들이 이어지는 조건을|만족하는 bag들의 트리를 tree decomposition이라 한다.
7 한 bag에 점이 셋이면 선택은 많아야 여덟 가지다.|bag이 작을수록 비교할 경우의 수가 줄어든다.
7 가장 큰 bag의 크기에서 1을 뺀 수를 분해의 width라 한다.|이 분해의 width는 3 − 1 = 2다.
+7 가능한 모든 tree decomposition의 width 중|가장 작은 값을 그래프의 treewidth라 한다.`,
d=>{
 const {i,step,alpha,point,label,edge,trace,disk,math}=d;
 const p=cyclePoints;
 if(i<7){
   const picked=i===0||i===2||i===3?[]:i<=4?[1,3]:[1,3,5];
   pentagon(d,picked,{last:i!==5,alert:i>=6,focus:i===6?[5]:i===1?[1,2,3,5]:[]});
   if(i===0||i===1){
     label([723,178],i?'서로 이웃하지 않는 점':'평면에 그린 오각형',W,34);
     if(i)label([723,292],'1, 3',G,53);
     else {trace(closed(p),step(0,3.8),A,7);p.forEach((v,k)=>point(v,W,k+1,27));}
   }else if(i===2){
     label([730,129],'부분집합의 수',W,33);
     for(let k=0;k<3;k++)alpha(step(8+k*.8,8.8+k*.8),()=>{
       label([730,218+83*k],['5개     32가지','10개     1,024가지','20개     1,048,576가지'][k],k===2?Y:W,32);
     });
   }else if(i<5){
     const groups=[[1,2,3],[3,4],[1,4,5]];
     groups.forEach((a,j)=>{
       const y=132+j*129;
       alpha(step(12+.8*j,13+.8*j),()=>{
         for(const k of a)point([720+76*(k-3),y],picked.includes(k)?G:W,k,26);
       });
     });
   }else{
     label([727,145],i===5?'길':'오각형',W,36);
     label([727,257],'1, 3, 5',i===5?G:R,58);
     label([727,370],i===5?'세 점을 고를 수 있다':'1과 5가 이웃한다',i===5?G:R,34);
   }
   return;
 }
 if(i===16){
   const a=[725,125],b=[725,262],c=[725,408],e=[912,262],h=[539,262];
   edge(a,b,L,6);edge(b,c,L,6);
   const grow=step(64,65.7);
   for(const q of [e,h]){edge(b,q,D,6,grow);alpha(grow,()=>point(q,L,'',22));}
   trace([a,b,e],step(66,67.8),G,8);
   [a,b,c].forEach((v,j)=>point(v,A,'ABC'[j],25));
   label([732,472],'두 node를 잇는 path는 하나다',W,29);
   return;
 }
 const fixed=i>=13, conflict=i===11||i===12;
 const groups=[[1,2,3],fixed?[1,3,4]:[3,4],[1,4,5]];
 const picks=[[1,3],i>=14?[1,3]:[3],i>=14?[1]:i>=10&&i<=12?[5]:[]];
 const focus=i===7||i===15?[1,2]:i===8?[3]:i===9?[4,5]:conflict||i===14?[5]:[];
 pentagon(d,i>=16?[]:conflict?[1,3,5]:[1,3],{alert:conflict,focus});
 const pos=(j,n)=>[576+(n-1)*86,141+115*j];
 const head=['첫 bag','가운데 bag','마지막 bag'];
 const end=i===7?0:i===8?1:2;
 const link=i===13?step(52,55):1;
 const msg=i<10?head[end]:i===10?'마지막 bag에서는 가능':conflict?'1에 대한 기록이 다르다':i===13?'1의 기록을 이어 준다':i===14?'1을 골랐으므로 5는 제외':i===15?'2의 이웃은 1과 3':i<=18?'1을 포함한 bag들':i===19?'각 변을 확인한 bag':i===20?'2³ = 8':'width   3 − 1 = 2';
 label([748,61],msg,conflict?R:A,31);
 for(let j=0;j<2;j++)edge([493,141+115*j],[493,256+115*j],D,5);
 if(fixed)trace([pos(0,1),pos(1,1),pos(2,1)],link,G,6);
 if(i===8||i===9)trace([pos(end-1,end+2),pos(end,end+2)],step(i*4,i*4+2),A);
 if(i===19){
   [[1,2],[3,4],[4,5]].forEach(([a,b],j)=>trace([pos(j,a),pos(j,b)],step(76+j*.5,77+j*.5),A));
   edge(pos(0,2),pos(0,3),A);d.path([pos(2,1),[576,425],[918,425],pos(2,5)],A,5);
 }
 groups.forEach((a,j)=>{
   alpha(j>end?.16:1,()=>{
     point([493,141+115*j],j===end&&i<10?A:L,'ABC'[j],19);
     for(const n of a){
       const chosen=i<16&&picks[j].includes(n);
       const v=pos(j,n);
       point(v,chosen?G:n===1&&i>=16?A:W,n,25);
       if(chosen)disk(v,32,G,3);
       if(n===1&&conflict)disk(v,37,R,4);
     }
   });
 });
 if(i>=9&&i<13){
   const v=pos(1,1);disk(v,27,R,3);label(v,'?',R,34);
 }
 if(i>=9&&i<=12)label([723,471],i===9?'4를 고르지 않았다':i===10?'1 대신 5를 선택':'첫 bag의 1과 마지막 bag의 5',conflict?R:L,29);
 if(i>=13&&i<16)label([736,471],i===15?'2의 기록은 필요 없다':'1의 선택을 비교한다',G,31);
 if(i>=16&&i<=19)label([747,471],'A  —  B  —  C',W,32);
 if(i>=20)label([725,471],'가장 큰 bag에 세 점',W,31);
})
lesson('tw-dp','오각형에서 maximum independent set 구하기',`
7 서로 이웃하지 않는 점을 최대한 많이 고른 집합을|maximum independent set이라 한다.
+6 오각형에서 1과 3을 고를 수 있다.|세 점도 고를 수 있는지는 아직 모른다.
6 한 번에 살피는 점들의 집합을 bag이라 한다.|첫 bag에는 1, 2, 3이 있다.
+6 남은 점에 미치는 영향이 같은 선택들을 한데 묶는다.
6 첫 bag에서 1과 3을 모두 고르지 않은 경우는|두 가지다. 2만 고르거나 아무것도 고르지 않는다.
6 두 경우 모두 4와 5 중 어느 쪽이든 고를 수 있다.|2는 4와도 5와도 이웃하지 않기 때문이다.
6 앞으로 똑같이 고른다면 2를 고른 쪽이|언제나 한 점 더 많다. 이쪽만 남겨도 된다.
7 현재 bag에서 어떤 점들을 골랐는지를 상태라 한다.|표의 왼쪽에는 1과 3 중에서 고른 점을 적는다.
+7 오른쪽에는 그 상태에 이르기까지 고른 점의|최대 개수를 적는다. bag에서 빠진 점도 센다.
6 첫 줄의 ∅는 1과 3을 둘 다 뺐다는 뜻이다.|2를 골랐으므로 오른쪽에는 1을 적는다.
6 나머지 세 줄도 같은 방법으로 채운다.|1과 3을 모두 골랐다면 이미 두 점을 골랐다.
6 다음으로 4를 고르려면 3을 고르지 않아야 한다.|4의 선택을 정하면 3의 이웃을 다 살핀 셈이다.
6 새 표에는 1과 4 중에서 고른 점을 적는다.|4만 고른 줄에는 2와 4를 센 값인 2가 들어간다.
+6 1만 고른 줄에서는 앞에서 3도 고를 수 있었다.|1과 4를 모두 고른 줄에서도 합계는 2다.
6 이제 5만 남았다. 5의 이웃은 1과 4다.|둘 다 고르지 않은 첫 줄에서만 5를 더할 수 있다.
6 첫 줄에서는 2와 5를 골라 두 점이 된다.|다른 세 줄에서는 이미 두 점을 골랐다.
6 어느 경우에도 세 점을 고를 수 없다.|오각형의 maximum independent set 크기는 2다.
7 이런 계산이 가능한 이유는 bag에서 빠진 점과|앞으로 처음 나올 점이 이웃할 수 없기 때문이다.
7 두 점이 이웃이라면 한 bag에 함께 나와야 한다.|그러려면 빠진 점이 중간에 끊겼다가 다시 나와야 한다.
7 따라서 bag에서 같은 점들을 고른 경우에는|지금까지 고른 개수가 가장 큰 것만 남겨도 된다.
+7 이렇게 작은 문제의 답을 표에 저장하고 다음 계산에|이용하는 방법을 동적 계획법이라 한다.`,
d=>{
 const {i,step,label,point,edge,trace,alpha,disk}=d;
 const pick=i===0?[1,3]:i===1||i===5||i===8||i>=13?[]:i===7?[1,3]:i===9?(d.s<.5?[2,4]:d.s<.8?[1,3]:[1,4]):i>=11?[2,5]:[2];
 pentagon(d,pick,{focus:i===3||i===13?[1,2]:i===8?[3]:i===10||i===11?[4,5]:[],visible:i>=2&&i<8?3:i===8||i===9?4:5});
 if(i<2){
   label([724,137],i?'첫 bag':'지금까지 찾은 답',W,34);
   [1,2,3].forEach((n,j)=>point([620+j*104,254],pick.includes(n)?G:W,n,29));
   label([724,373],i?'1, 2, 3의 선택을 비교한다':'1과 3을 고르면 두 점',A,32);
   return;
 }
 if(i<5){
   label([720,103],'1과 3을 모두 뺀 경우',W,33);
   for(let j=0;j<2;j++){
     const y=204+j*154;
     alpha(j===1?1-.8*step(16,18):1,()=>{
       label([706,y],j?'아무것도 고르지 않음':'2만 고름',j?L:G,32);
       label([934,y],j?'0':'1',j?L:G,42);
       if(i===3)label([731,y+61],'4 또는 5를 추가할 수 있다',A,29);
     });
   }
   if(i===4)label([727,464],'최댓값은 1',G,35);
   return;
 }
 if(i>=13){
   const rows=[[1,2,3],[1,3,4],[1,4,5]];
   rows.forEach((a,j)=>a.forEach(n=>point([562+87*(n-1),132+j*115],n===2?Y:n>=4?A:L,n,25)));
   if(i===14){trace([[649,165],[649,329]],step(56,58.7),R,5);d.cross([649,248],step(57.6,59));}
   label([726,466],i===15?'같은 선택끼리 최댓값을 비교한다':'2와 4, 2와 5는 서로 이웃할 수 없다',W,28);
   return;
 }
 const next=i>=9;
 const rows=next?['∅','1','4','1, 4']:['∅','1','3','1, 3'];
 const totals=next?[1,2,2,2]:[1,1,1,2];
 label([583,88],next?'1, 4 중 선택':'1, 3 중 선택',W,30);
 label([787,88],'총개수',W,30);
 if(i>=10)label([923,88],'5 추가',W,30);
 edge([467,127],[990,127],D,3);
 rows.forEach((name,j)=>{
   const y=178+76*j;
   const on=i===6&&j===0||i===7&&j===3||i===8&&j<=1||i===9&&j===(d.s<.5?2:d.s<.8?1:3)||i>=10&&j===0;
   alpha(j===0?1:step(28+j*.54,28.7+j*.54),()=>{
     label([583,y],name,on?G:W,37);
     label([787,y],totals[j],on?G:W,38);
     if(i>=10)label([923,y],j===0?i===10?'+1':'→ 2':'×',j===0?G:L,35);
   });
 });
 label([718,473],['고른 점은 bag 밖까지 센다','2만 골랐으므로 1','1과 3을 고르면 2','위 두 줄에서만 4를 추가',d.s<.5?'2와 4를 고르면 2':d.s<.8?'1과 3을 고르면 2':'1과 4를 고르면 2','첫 줄에서만 5를 추가','1 + 1 = 2','최댓값   2'][i-5],A,30);
})

lesson('six-colors','여섯 색에서 다섯 색으로',`
7 이웃한 점끼리 서로 다른 색을 쓰도록 점을 칠하는 것을|올바른 vertex coloring이라 한다.
+6 이웃이 적은 점을 맨 마지막에 칠하면 색을 고르기 쉽다.
+6 모든 점의 degree를 더해 점의 수로 나눈 값이|average degree다.
+7 simple plane graph에서는 이 값이 6보다 작다.|따라서 이웃이 다섯 이하인 점 v를 골라 지울 수 있다.
7 작은 그래프를 먼저 칠한다. v의 이웃이 다섯이면|모두 다른 색을 써도 다섯 가지뿐이다.
7 여섯 색이면 남은 색을 v에 쓰면 된다.|다섯 색일 때는 다섯 이웃의 색이 모두 다르면 막힌다.
7 두 색을 정하고 그 색을 쓴 점들만 남겼을 때|각 연결 성분을 Kempe chain이라 한다.
+7 한 성분 안에서 1과 3을 맞바꿔도 충돌하지 않는다.|그 밖의 이웃은 1도 3도 쓰지 않기 때문이다.
+7 1과 3을 쓴 두 이웃이 다른 성분에 있으면 한쪽만 바꿔|1을 비울 수 있다. 여기서는 두 이웃이 이어져 있다.
8 이대로 바꾸면 1과 3이 자리만 바꾼다.|대신 두 이웃을 잇는 길을 이용하면 다른 색을 비울 수 있다.
9 이 길에 v로 가는 두 선을 더하면 고리가 생긴다.|이웃이 1, 2, 3, 4, 5 순서이므로 2와 4는 양쪽에 갈린다.
8 2와 4만 따라가는 길은 이 고리를 건널 수 없다.|선끼리 교차할 수 없고 고리 위에는 2와 4가 없기 때문이다.
7 따라서 2가 있는 쪽에서만 2와 4를 맞바꿀 수 있다.|그러면 두 이웃이 4를 쓰고 2가 빈다.
8 빈 색 2를 v에 쓰면 다섯 색으로 칠할 수 있다.|작은 그래프의 색칠을 언제나 한 점 더 연장한 셈이다.`,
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
7 다섯 색을 네 색으로 줄이려던 Kempe는|두 번의 색 교환으로 이웃의 색을 비우려 했다.
+7 두 색을 쓴 점들만 남겼을 때 생기는 한 연결 성분을|Kempe chain이라 한다.
+7 한 Kempe chain 전체에서 두 색을 맞바꾸는 것이|Kempe 교환이다.
+6 첫 교환 뒤에도 두 번째로 바꿀 점들이 그대로인지 살핀다.
5 왼쪽에서 2와 4를 맞바꾸면 가운데 왼쪽 점이|4에서 2로 바뀐다.
5 이제 오른쪽에서 2와 3만 따라가면|방금 2가 된 왼쪽 점까지 이어진다.
6 그런데 처음 계획대로 오른쪽 두 점만 맞바꾸면|가운데 edge 양 끝이 모두 2가 된다.
7 두 번째로 바꿔야 할 점들이 달라졌다.|그래서 이 논증으로는 네 색이면 충분하다고 할 수 없다.`,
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
7 점마다 주어진 목록에서 색을 하나씩 골라 이웃끼리|다르게 칠하는 것을 list coloring이라 한다.
+7 각 점에 어떤 다섯 색을 줘도 이렇게 칠할 수 있으면|그 그래프를 5-choosable이라 한다.
+7 바깥 경계가 cycle이고 안쪽 면이 모두 삼각형인|평면 그림을 weak triangulation이라 한다.
+7 경계에서 이웃하지 않는 두 점을 잇는 변을 현이라 한다.|그림처럼 현을 따라 나누면 두 조각이 생긴다.
8 왼쪽을 먼저 칠하면 대각선 양 끝의 색이 정해진다.|오른쪽을 마음대로 칠하면 이 두 색이 달라질 수 있다.
6 따라서 오른쪽에서는 이미 정한 두 색을 그대로 두고|나머지 점을 칠할 수 있어야 한다.
7 그래서 바깥 변 양 끝에 서로 다른 허용색을 미리 정해도|색칠을 완성할 수 있다는 더 강한 명제를 쓴다.
+7 이때 다른 바깥 점에는 세 색 이상, 안쪽 점에는|다섯 색 이상이 있으면 충분하다.
7 이 명제를 오른쪽에 적용하면 양 끝의 색이 일치한다.|그래서 두 조각의 색칠을 합칠 수 있다.`,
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
lesson('tait','세 edge에 서로 다른 색이 생기는 이유',`
6 모든 점의 degree가 3인 그래프를 3-regular라 한다.|지우면 성분 수가 늘어나는 변을 bridge라 한다.
+7 bridge가 없는 3-regular plane graph에서|면의 네 색으로 변의 세 색을 정하려 한다.
+6 변을 공유하는 면끼리 색이 다르도록 칠하는 것이|올바른 face coloring이다.
7 면의 색을 00, 01, 10, 11로 나타낸다.|각 자리에서 두 값이 다르면 1, 같으면 0을 쓴다.
+6 이렇게 구한 두 면 색의 차이를 그 사이의 변에 적는다.|예를 들어 01과 10 사이에는 11을 쓴다.
7 이웃한 면의 번호가 다르므로 00은 나올 수 없다.|가능한 edge 색은 01, 10, 11이다.
8 한 면에서 나머지 두 면으로 가는 색의 차이가 같으면|그 두 면의 색도 같다. 세 면이 서로 이웃하므로 불가능하다.
+7 한 점에 닿는 변끼리 서로 다른 색을 쓰는 이런 색칠을|올바른 edge coloring이라 한다.`,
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
7 모든 면이 삼각형인 simple plane graph를|plane triangulation이라 한다.
+6 이런 그래프에 특정 배치가 반드시 나타남을|모든 그림을 그리지 않고 증명하려 한다.
+8 각 점에 degree에서 6을 뺀 값을 적고 전하라 부른다.|Euler’s formula에 따라 이 수의 합은 언제나 −12다.
8 그림의 가운데 점에는 2가 남고 양옆에는 1씩 모자란다.|가운데서 양옆으로 1씩 옮기면 세 점 모두 0이 된다.
6 한 점에서 뺀 만큼 다른 점에 더했으므로|그래프 전체의 합은 여전히 −12다.
+7 이처럼 총합은 그대로 두고 규칙에 따라 전하를 옮겨|배치의 존재를 증명하는 방법을 discharging이라 한다.
7 찾는 배치가 없다고 가정할 때 모든 점의 전하를|0 이상으로 만들 수 있는 규칙을 찾았다고 하자.
7 그러면 전체 합도 0 이상이어야 하므로 −12와 모순이다.|따라서 그 배치를 피할 수 없다.
+6 이처럼 모든 plane triangulation에 나타나는 배치를|피할 수 없는 배치라 한다.`,
({t,step,edge,math,label,point,disk,alpha})=>{
 const p=[[241,252],[500,252],[759,252]];
 edge(p[0],p[2],L,6);
 const a=step(4,5.6),b=step(6,7.6),v=[a===1?0:-1,2-(a>0)-(b>0),b===1?0:-1];
 p.forEach((q,j)=>{
   point(q,v[j]<0?R:v[j]>0?A:G,String(v[j]),38);
   label([q[0],153],'degree '+[5,8,5][j],L,31);
 });
 for(const [j,k] of [[0,a],[2,b]])if(k>0&&k<1)point(blend(p[1],p[j],k),Y,'1',21);
 label([500,395],t<12?'전체 합   −12':'모두 0 이상이면   합 ≥ 0',t<12?W:Y,42);
})
lesson('vizing-lemma','어디서 한 색이 더 남을까?',`
6 한 점에 닿는 변끼리 서로 다른 색으로 칠하는 것을|올바른 edge coloring이라 한다.
+6 점들의 degree 중 최댓값을 maximum degree라 한다.|여기서는 그 값이 5다.
+7 xy를 빼면 다섯 색으로 변을 칠할 수 있지만|xy까지 넣으면 어떻게 해도 다섯 색으로는 부족하다고 하자.
+6 여기서는 y의 degree가 3이다. 이 사실만으로도|x의 이웃 중 몇 점의 degree가 5인지 가늠할 수 있다.
6 한 점에 닿는 어느 변에도 쓰이지 않은 색을|그 점에서 남는 색이라 한다.
+6 y에 닿는 세 변 중 두 개에 1과 2를 썼으므로|y에서는 3, 4, 5가 남는다.
8 이 중 하나라도 x에서 쓰이지 않았다면 xy에 쓸 수 있다.|그러므로 세 색 모두 x에서 이미 쓰였다.
9 x에서 색 3을 쓴 선의 색을 xy로 옮길 수 있다.|이제 그 선의 반대쪽 끝에서 남는 색도 따져야 한다.
+7 y부터 시작해 x의 이웃을 하나씩 덧붙인다.|새 변의 색은 앞선 이웃 중 한 곳에서 남아야 한다.
+7 이 규칙으로 나열한 x의 서로 다른 이웃들을|multifan이라 한다. 가능한 한 길게 나열한다.
8 multifan의 서로 다른 이웃에서 남는 색은 겹치지 않는다.|겹치면 두 색을 바꾸고 빈자리를 채울 수 있기 때문이다.
+8 더 늘릴 수 없으므로 남는 색마다 x에서 multifan 안으로|가는 변이 하나씩 필요하다. y에서만 세 개가 필요하다.
+8 나머지 이웃 중 degree가 5보다 작은 점도 한 자리씩 쓴다.|따라서 적어도 세 이웃은 degree가 5여야 한다.`,
({t,step,trace,edge,point,alpha,disk,label,halo})=>{
 const x=[358,265],y=[680,265],p=[[170,113],[125,265],[170,417]];
 edge(x,y,L,5,1,true);
 const move=step(12.5,13.6)-step(15,15.9);
 if(move>0)trace([p[0],x,y],.5+.5*move,G,8);
 for(const [j,q]of [[0,[833,124]],[1,[833,406]]]){edge(y,q,palette[j],8);point(q);}
 p.forEach((q,j)=>{
   edge(x,q,D,5);trace([x,q],step(9.2+j*.6,10.4+j*.6),palette[j+2]);
   if(j===0&&move>0)edge(q,x,D,9,move);
   if(t>=18)point(q,W,5,22);
   if(t<18)point(q,L,'',14);halo(q,step(16+j*.44,18+j*.44),palette[j+2]);
 });
 point(x,W,'x',26);point(y,W,'y',26);
 for(let j=0;j<3;j++){
   const a=[615+j*64,147],b=[394+j*44,147];
   alpha(step(4+j*.43,5+j*.43),()=>point(blend(a,b,step(8,11)),palette[j+2],j+3,19));
 }
 if(t>=4)label([524,402],t>=18?'degree 5인 이웃 ≥ 3':'5 − (3 − 1) = 3',Y,38);
})
lesson('vizing-planar','한 점이 두 번 줘야 한다면?',`
7 한 점에 닿는 변끼리 다른 색을 써야 한다.|점들의 degree 중 최댓값을 Δ라 한다.
+7 Δ가 8 이상인 simple plane graph 중 Δ가지 색으로|변을 칠할 수 없는 가장 작은 반례를 가정한다.
+6 각 점의 degree에서 6을 뺀 값을 그 점의 초기 전하라 한다.
+7 Δ가 8인 경우를 살핀다. 가운데 점의 degree는 7이므로|나눠 줄 수 있는 전하는 7 − 6 = 1이다.
6 degree가 3인 이웃은 전하가 3 모자란다.|세 이웃에게서 1씩 받으면 정확히 0이 된다.
7 degree가 3인 이웃이 둘이면 2를 줘야 해서 모자란다.|이 경우를 Vizing의 adjacency lemma가 막는다.
7 이 보조정리에 따르면 degree가 d인 이웃이 있으면|다른 이웃 중 적어도 Δ − d + 1개의 degree가 Δ다.
+7 여기서 Δ = 8이고 d = 3이므로 나머지 이웃 중|적어도 8 − 3 + 1 = 6개의 degree가 8이다.
7 그 여섯 점은 전하를 받을 필요가 없다.|따라서 이 점은 1만 주면 되고 전하는 0이 된다.`,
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
7 이웃한 점끼리 다른 색을 쓰도록 칠할 때 필요한|최소 색 수를 chromatic number라 한다.
+7 오각형에 두 색을 번갈아 칠하면 마지막 점과|첫 점의 색이 같아진다.
7 세 색이면 충분하므로 chromatic number는 3이다.|그런데 삼각형은 오각형의 부분 그래프가 아니다.
7 점이나 변을 지우거나 변을 축약해 얻을 수 있는|그래프를 원래 그래프의 minor라 한다.
+6 오각형의 두 변을 축약하면 삼각형이 된다.|따라서 삼각형은 오각형의 minor다.
6 t개의 점을 두 개씩 모두 이은 그래프를 Kₜ라 쓴다.
+7 chromatic number가 t인 모든 그래프가 Kₜ를|minor로 갖는다는 것이 Hadwiger 추측이다.
6 오각형에서는 이 추측을 직접 확인했다.|임의의 t에 대한 주장은 아직 풀리지 않았다.`,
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
6 K₃,₃은 교차를 피할 수 없다.|한 교차점에서는 두 변만 만나도록 그린다.
+7 그래프를 평면에 그릴 때 가능한 교차점 수의 최솟값을|crossing number라 한다.
6 세 선 가운데 하나를 바깥으로 돌리면|안쪽의 두 선 사이에 교차가 한 번 남는다.
8 이 그림은 crossing number가 1 이하임을 보여 준다.|최솟값임을 보이려면 0이 불가능하다는 근거도 필요하다.
8 앞에서 K₃,₃이 planar하지 않음을 증명했다.|따라서 한 번은 꼭 필요하고 실제로 한 번이면 충분하다.`,
({t,step,trace,path,point,edge,label,cross,nodes})=>{
 const o=[356,271],p=ring(6,152,o);p[0][0]-=69;
 path(closed(p));edge(p[1],p[4],A,6);edge(p[2],p[5],Y,6);
 const route=[p[0],...Array.from({length:65},(_,i)=>orbit(o,205,-Math.PI/2-.36+(Math.PI+.36)*i/64)),p[3]];
 const q=route.map((v,j)=>blend(blend(p[0],p[3],j/(route.length-1)),v,step(4,7.6)));
 path(q,V,6);nodes(p);
 if(t>=8)cross(o);
 label([762,254],t<8?'K₃,₃':t<12?'crossing number ≤ 1':'1 ≤ crossing number ≤ 1',t<12?W:G,38);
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
  if(t>=12)label([758,355],t<16?'열 점 모두 degree 3':'앞에서 제외한 배치',Y,32);
 }else{
  if(t>=6&&t<13)p.forEach((v,j)=>{
    const k=step(7+j*.28,7.7+j*.28);
    alpha(k,()=>{disk([v[0]-11,v[1]],8,A);disk([v[0]+11,v[1]],8,G);});
  });
  if(t>=12)p.forEach((v,j)=>alpha(step(12+j*.55,12.6+j*.55),()=>point(v,j%2?G:A,'',15)));
  label([754,170],t<4?'degree 3':'바깥 이웃 한 점',L,31);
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
8 simple plane graph에 길이가 4부터 9까지인 cycle이|하나도 없으면 세 색으로 칠할 수 있음을 보인다.
+7 전체 합을 바꾸지 않고 점과 면 사이에서 전하를 옮겨|모순을 이끌어 내는 방법을 discharging이라 한다.
7 세 색으로 칠할 수 없는 가장 작은 반례를 가정한다.|각 점에는 degree의 두 배에서 6을 뺀 값을 준다.
+7 각 면에는 경계의 길이에서 6을 뺀 값을 준다.|이 값들이 초기 전하이고, 모두 더하면 −12다.
8 삼각형은 전하가 3 모자란다. 세 변 너머의 면에서|1씩 받으면 0이 되지만 이번에는 주는 쪽을 살펴야 한다.
7 경계의 길이가 10인 면을 10-면이라 한다.|처음 전하는 10 − 6 = 4다.
+6 이 면과 변을 공유하는 삼각형마다 1씩 나눠 준다.
7 삼각형이 한 변씩 건너 다섯 개 붙어 있으면|4를 가지고 5를 줘야 하므로 1이 모자란다.
7 경계에 degree가 4 이상인 점이 있으면 1을 받을 수 있다.|문제는 열 점의 degree가 전부 3인 경우다.
8 이 경우에는 경계의 열 점을 모두 지운다.|더 작은 그래프이므로 남은 점들을 세 색으로 칠할 수 있다.
8 각 점은 두 이웃이 경계에 있어 바깥 이웃이 하나뿐이다.|그 색만 피하면 쓸 수 있는 색이 두 가지 남는다.
+7 점마다 남은 색의 목록에서 하나씩 골라 이웃끼리|다르게 칠하는 것을 list coloring이라 한다.
7 모두 같은 두 색이 남았다면 번갈아 칠하면 된다.|열 점은 짝수라 마지막 점과 첫 점의 색도 다르다.
7 목록이 서로 다른 이웃이 있다면 그 둘을 처음과 끝으로 삼아|나머지 아홉 변을 따라 순서대로 칠한다.
7 첫 점에서 끝 점의 목록에 없는 색을 고른다.|그러면 끝에서도 바로 앞 점의 색 하나만 피하면 된다.
6 열 점을 다시 칠할 수 있으므로 이 배치는|가장 작은 반례에 나타날 수 없다.
7 나머지 경우에는 모든 점과 면의 전하가 0 이상이다.|합이 −12라는 사실과 모순이므로 반례는 없다.`,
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
 }else label([759,268],t<48?'열 점 복원':'합 ≥ 0   모순',W,37);
})

// These conclusions extend the running example to the next claim on the page.
function finish(id,script,draw){
 const film=lessons[id],start=4*film.sceneStarts.length,first=film.draw;
 addScenes(film,script);
 film.draw=d=>d.t<start?first(d):draw(d);
}
finish('k5-k33',`
7 다섯 점을 두 개씩 모두 이은 그래프가 K₅다.|다섯 점을 지나는 고리를 그리면 대각선 다섯 개가 남는다.
7 오각형에 대각선 하나를 그으면 사각형이 남는다.|그 안에는 대각선을 하나만 더 그을 수 있다.
+6 바깥쪽도 사정은 같다. 양쪽에 두 개씩 그려도|다섯 번째 대각선은 그릴 곳이 없다.`,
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
9 K₂,₃도 2-connected라서 길이 5인 고리가 필요하다.|두 편을 번갈아 도는 고리는 길이가 짝수라 불가능하다.`,
({step,edge,trace,nodes,label})=>{
 const p=[[178,264],[548,264]],q=[[363,105],[363,264],[363,423]];
 for(const a of p)for(const b of q)edge(a,b,L);
 trace([p[0],q[0],p[1],q[2],p[0]],step(16,19.4),G);
 nodes(p,A,19);nodes(q,Y,19);label([779,263],'4 ≠ 5',W,48);
})
finish('kuratowski',`
6 점이나 변을 지우거나 변의 양 끝을 합쳐서|얻을 수 있는 그래프를 minor라 한다.
+6 여기서는 각 길의 변을 하나씩 축약하면 K₃,₃이 된다.|따라서 K₃,₃은 이 그래프의 minor다.
6 교차가 없는 그림에서는 한 선을 따라 양 끝을 합쳐도|다른 선을 건널 필요가 없다.
+7 따라서 K₅나 K₃,₃을 minor로 갖는 그래프는|평면에 교차 없이 그릴 수 없다.`,
({step,path,point,nodes,label,edge})=>{
 const a=[0,1,2].map(j=>[193,117+j*146]),b=a.map(([x,y])=>[807,y]);
 const u=step(20,24),v=step(24,27);
 for(let j=0;j<9;j++){
  const p=a[Math.floor(j/3)],q=b[j%3];
  edge(p,q,A,5);point(blend(p,q,[.44,.23,.77,.28,.64,.2,.8,.26,.54][j]*(1-u)),Y,'',13*(1-u));
 }
 nodes(a,A,18);nodes(b,Y,18);label([500,451],v>.3?'K₅  /  K₃,₃':'K₃,₃',W,34);
})

finish('tait',`
8 반대로 edge 색을 알면 한 면을 00으로 정한 뒤|선을 건널 때마다 1로 표시된 자리를 뒤집을 수 있다.
5 한 점 주위를 돌면 각 자리가 두 번씩 뒤집혀|원래 색으로 돌아온다.
+8 여러 점을 둘러싸도 안쪽 edge는 두 번씩 세어 사라진다.|따라서 어느 길로 가든 같은 면에는 같은 색이 정해진다.`,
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
8 다른 degree에서도 지출을 따져 보면 최종 전하는 모두|0 이상이다. 반면 planarity로 처음 전하의 합은 음수다.
7 전하를 옮겨도 합은 변하지 않으므로 반례는 없다.|Δ가 8 이상이면 Δ가지 색으로 충분하다.`,
({step,t,label,point,alpha,edge})=>{
 const p=ring(7,142,[299,274],0);
 p.forEach((q,j)=>{edge([299,274],q);point(q,j===0?Y:A,j===0?3:8,23);});
 point([299,274],G,0,25);
 label([733,202],'2m − 6n < 0',W,41);
 alpha(step(20,23),()=>label([733,294],'Σ ≥ 0',R,45));
 if(t>=24)label([733,385],'χ′ = Δ',G,46);
})
finish('five-choosable',`
8 모든 목록에 색이 다섯 개씩 있으면 처음 두 점에|다른 색을 고를 수 있다. 나머지는 이 명제가 보장한다.`,
({point,edge,path,step,disk})=>{
 const p=ring(4,162,O);
 path(closed(p));edge(p[0],p[2]);
 p.forEach((q,j)=>{
   point(q,palette[j],j+1,22);
   palette.forEach((c,k)=>disk([q[0]+(k-2)*31,q[1]+(j===2?-1:1)*49],9*step(20+k*.45,21+k*.45),c));
 });
})

finish('cycle-bond',`
7 dual cycle 하나가 그리는 경계만으로도|원래 그래프의 안쪽 점들과 바깥쪽 점들이 갈라진다.
8 cycle이 여럿이면 하나에 해당하는 변만 잘라도 된다.|bond라면 더 줄일 수 없으므로 cycle이 하나뿐이다.
+7 거꾸로 cycle 하나에서 edge를 일부만 남기면|cycle이 없다. 따라서 더 작은 절단도 없다.`,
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
