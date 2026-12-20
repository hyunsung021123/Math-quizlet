// Self-contained animated lessons. All geometry is evaluated at an absolute
// time in seconds, so scrubbing and replaying never depend on a previous frame.
export const lessons = {};
const TAU=2*Math.PI, O=[500,271], B='#0e192b', W='#f5f7ff', L='#91a7c5', D='#465b77',
 A='#56d9fa', Y='#ffb461', G='#74e4b0', R='#ff758b', V='#bc9bff', palette=[A,Y,G,V,R];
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
 lessons[id]={id,title,cues,draw,duration:cues.length*4};
}
export function renderFilm(ctx,id,time){
 const {title,cues,draw,duration}=lessons[id];
 const t=Math.min(duration-.0001,Math.max(0,time)),i=Math.floor(t/4),s=t/4-i;
 const alpha=(x,f)=>{ctx.save();ctx.globalAlpha*=clamp(x);f();ctx.restore();};
 function label([x,y],txt,c=W,size=34,style='sans',align='center'){
   ctx.font=(style==='math'?'italic 600 '+size+'px Georgia,serif':'600 '+size+'px "Noto Sans KR","Malgun Gothic","Apple SD Gothic Neo",sans-serif');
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
 label([36,36],title,A,29,'sans','left');
 const count=cues.length;
 for(let j=0;j<count;j++){
   const x=968-(count-j)*19;
   disk([x,35],j===i?6:4,j<=i?A:D);
 }
 draw({ctx,t,i,s,step,show,label,math,disk,point,nodes,path,trace,edge,fill,alpha,halo,cross});
 edge([36,491],[964,491],D,1.5);
 const lines=cues[i].split('\n');
 lines.forEach((l,j)=>{
   const y=555+(j-(lines.length-1)/2)*49;
   label([500,y],l,W,38);
 });
 ctx.restore();
 return cues[i];
}

lesson('kuratowski-proof','축약을 풀 때 무엇이 문제일까?',`
노란 모서리의 양 끝을 한 점으로 모아 보자.
꼭짓점이 하나 줄었다.|이 작은 그래프부터 그릴 수 있다면?
이제 z를 다시 x와 y로 나눠야 한다.|어느 선을 어느 쪽으로 돌려줄까?
파란 선은 x로, 주황 선은 y로 간다.|지금은 양쪽이 깔끔하게 갈린다.
이번에는 아래 두 점의 색을 바꿔 보자.|한 점으로 줄인 그림은 똑같다.
그런데 다시 나누면 두 선이 만난다.|점을 옮기면 해결될까?
파란 길이 왼쪽 위와 오른쪽 아래를 잇는다.|이 길을 따라 안쪽이 두 쪽으로 갈린다.
주황색 두 점은 서로 다른 쪽에 있다.|안을 어떻게 돌아가도 파란 길을 건너야 한다.
그래서 경계를 한 바퀴 따라가 본다.|두 색이 번갈아 나오는지가 관건이다.
이렇게 엇갈리면 K₃,₃의 세분이 생긴다.|증명에선 바로 이 경우를 배제한다.`,
({t,step,alpha,edge,point,trace,path,fill,cross,math,label,disk})=>{
 const p=[[296,116],[704,116],[704,426],[296,426]], alt=t>=17.4;
 const k=1-step(.5,3)+step(11.6,14.5)-step(16,17.4)+step(20,22.6);
 const x=[500-89*k,271],y=[500+89*k,271+47*Math.sin(Math.PI*step(22.6,24.5))];
 const col=j=>(j===0||j===(alt?2:3))?A:Y;
 const u=step(24,26.6),v=step(28,30.7),z=step(32,35.5);
 const split=step(17.5,19);
 const hue=j=>alt&&j>1&&split<.5?L:col(j);
 const a=[p[0],x,p[2]], b=[p[1],y,p[3]];
 const foot=271+155*89/293;
 fill(p,A,.035);path(closed(p),L,5);
 if(alt){fill([...a,p[3]],A,.13*u);fill([...a,p[1]],Y,.13*u);}
 const colorize=1-step(3.5,5)+step(8.4,10.5)-step(16,17.4)+step(17.5,19);
 p.forEach((q,j)=>{
   const h=col(j)===A?x:y;
   edge(h,q,D,6);
   alpha(colorize*(!alt||j<2?1:split)*(col(j)===A?1:1-.85*u+.85*v),()=>edge(h,q,hue(j),7));
 });
 if(alt){trace(a,u,A,10);trace(b,v,Y,9);}
 edge(x,y,t<4?Y:W,9);
 if(k<.16)point(O,W,'z',28);
 else {point(x,A,'x',27);point(y,Y,'y',27);}
 trace(closed(p),z,W,8);
 p.forEach((q,j)=>{
   point(q,L,'',19);alpha(colorize,()=>point(q,hue(j),'',19));
   if(t>=32)alpha(step(32+j*.8,32.6+j*.8),()=>math([q[0]+(q[0]<500?-52:52),q[1]],'abcd'[j],col(j),41));
 });
 if(alt&&t>=22&&t<24.1){
   const d=y[1]-271, a0=(155*178+115*d)/(293*(310-d));
   cross([411+293*a0,271+155*a0],step(22,22.7));
 }
 if(t>=29.7)cross([500,foot],step(29.7,30.3)*(1-step(35.5,36.2)));
 if(t>36){
   alpha(step(36,37),()=>{
     label([134,271],'{ x, b, d }',G,34);
     label([866,271],'{ y, a, c }',V,34);
     [x,p[1],p[3]].forEach(q=>disk(q,34,G,4));
     [y,p[0],p[2]].forEach(q=>disk(q,34,V,4));
   });
 }
})
lesson('one-pin','왜 절단점부터 없앨까?',`
이 그래프가 그릴 수 없는 가장 작은 반례라면|한 점에서 갈라질 수 있을까?
v에서 나눠 보자. 두 조각 모두 더 작다.|그러니 각각 교차 없이 그릴 수 있다.
두 그림에서 v가 바깥으로 오게 한 다음|그 점만 맞춰 보자.
원래 그래프가 그대로 그려졌다.|한 점에서 갈라졌다면 반례일 수 없다.
이 결론을 어디에 쓸까?|이번에는 x와 y에서 갈라진 조각을 보자.
위 조각이 x에만 붙었다면 x를 지우는 순간|혼자 떨어져 버린다. 방금 배제한 경우다.
그러니 y에도 닿는다. 조각 안을 지나|x에서 y까지 실제로 갈 수 있다.`,
({t,step,show,edge,path,point,nodes,fill,trace,alpha,math,halo})=>{
 if(t<16){
  for(const d of [-1,1]){
   const gap=(step(3,6)-step(9,11.6))*107;
   const v=[500+d*gap,270], c=d<0?A:Y;
   const p=[v,[v[0]+d*184,120],[v[0]+d*287,270],[v[0]+d*184,420]];
   fill(p,c);path(closed(p),c);edge(v,p[2],c);
   nodes(p.slice(1),c);point(v,W,'v',26);
  }
  halo(O,step(12,15),G);
 }else{
  const x=[228,270],y=[772,270],a=[415,140],b=[585,140],m=[500,216];
  const lower=[x,[415,406],[585,406],y],cut=show(20,24);
  path(lower.slice(1),L);path(lower.slice(0,2),L,5,1-cut);nodes(lower.slice(1,-1),L);
  path([x,a],A,6,1-cut);path([a,b,m,a],A,6);
  edge(b,y,A,6,step(24,25));
  trace([x,a,b,y],step(25,27.6),G,10);
  nodes([a,b,m],A);alpha(1-cut,()=>point(x,W,'x',27));point(y,W,'y',27);
  alpha(cut,()=>{math([228,270],'×',R,50);math([500,103],'D',A);});
 }
})
lesson('two-pin','모서리 하나를 빌려 쓰는 이유',`
두 조각을 따로 그렸다고 하자.|이제 x와 y 양쪽을 다 맞춰야 한다.
그런데 한 점이 고리 안에, 한 점이 밖에 있다.|다른 조각을 어느 쪽에 붙일까?
처음부터 점선 xy를 넣고 그려 보자.|그릴 수 있다면 두 점은 같은 면에 놓인다.
전부 이렇게 그려지면 G까지 그려진다.|반례라면 적어도 한쪽은 그릴 수 없다.
그쪽만 남기고 나머지를 떼자.|모서리 세 개 대신 하나만 남았다.
그릴 수 없고 더 작으니 금지된 세분이 있다.|그 세분이 점선을 썼다면 어떻게 할까?
떼어 둔 세 모서리를 제자리에 넣는다.|다른 조각을 지나니 겹칠 걱정이 없다.
결국 원래 그래프에도 그 세분이 있다.|두 점에서 갈라져도 반례가 될 수 없다.`,
({t,step,edge,path,point,trace,alpha,fill,nodes,cross,math,label})=>{
 const k=step(7.8,10),d=step(11.7,14)-step(16,19)+step(24,26.8);
 const x=blend([320,238],[246,266],k),y=blend([738,238],[754,266],k);
 const p=[[148,238],[320,88],[492,238],[320,382]].map((q,j)=>blend(q,[[320,172],[500,93],[680,172],[500,214]][j],k));
 const h=1-step(7.6,8.2)+step(9.8,10.4);
 alpha(h,()=>{fill(p,A);path(closed(p),A);edge(x,p[0],A);edge(y,p[2],A);nodes(p,A);});
 if(t<8){trace([x,y],step(4,6),R);cross(p[2],step(5,6));}
 const l=blend([248,406],x,d),r=blend([752,406],y,d);
 const q=[l,[378,443],[622,443],r];
 alpha(1-.7*show(18,25),()=>{path(q,Y,6);nodes(q.slice(1,3),Y);point(l,Y,'x',22);point(r,Y,'y',22);});
 if(t>24)trace(q,step(24.6,27.4),G,9);
 edge(x,y,W,5,step(9.8,11.4)*(1-step(14,15)+step(16,17)-step(25.6,27)),true);
 point(x,W,'x',25);point(y,W,'y',25);
 if(t>19&&t<24)label([500,322],'3 → 1',Y,36);
 if(t>=16)label([866,139],'가정',L,28);
 function show(a,b){return step(a,a+1)-step(b,b+1);}
})

lesson('shrink','축약하면 금지된 세분이 생길까?',`
작은 그래프에 귀납 가정을 쓰려면|축약해도 금지된 세분이 없어야 한다.
가장 까다로운 경우를 보자.|축약한 점 z가 K₅의 네 길을 잇고 있다.
축약을 풀었더니 x와 y가 두 길씩 맡았다.|이제 네 길이 한 점에 모이지 않는다.
왼쪽 두 점을 잇는 길과|오른쪽 두 점을 잇는 길을 지워 보자.
세 점씩 두 무리로 나누면|반대편 세 점과 모두 이어져 있다.
이번에는 K₃,₃의 세분이 남았다.|원래 금지된 세분이 없다는 가정과 모순이다.`,
({t,step,point,edge,path,alpha,disk,math})=>{
 const k=step(8,10.5),u=step(15.5,19.6),p=[[242,122],[242,422],[758,122],[758,422],[500-108*k,198],[500+108*k,198]];
 const a=[0,1,5],b=[2,3,4];
 const pts=p.map((q,j)=>{const v=blend(q,[(a.includes(j)?286:714),122+150*Math.max(a.indexOf(j),b.indexOf(j))],u); if(j===4)v[1]-=96*Math.sin(Math.PI*u); return v;});
 const link=(i,j,c,w=5)=>edge(pts[i],pts[j],c,w);
 for(const l of a)for(const r of b)link(l,r,l===5||r===4?Y:L);
 // Crossing edges in this abstract drawing are not additional vertices.
 alpha(1-step(12,14.8),()=>{link(0,1,R);link(2,3,R);});
 if(t>=19)for(let j=0;j<3;j++)for(const r of b)edge(pts[a[j]],pts[r],G,7,step(19+j*1.3,20+j*1.3));
 pts.forEach((q,j)=>point(q,t<16?(j<4?W:Y):(a.includes(j)?A:Y),['a','b','c','d','x','y'][j],24));
 if(k<.1)point(pts[4],Y,'z',26);
})
lesson('restore','왜 3-연결까지 가야 할까?',`
축약한 점 z를 지우고|이웃들이 있던 자리를 따라가 보자.
3-연결 그래프에서 한 점을 빼도 2-연결이다.|그래서 이 면의 경계는 사이클 하나다.
x를 가운데 놓고 이웃들에게 선을 긋자.|빈자리가 세 구역으로 나뉜다.
y의 이웃이 이 구역 안에 다 모였다면|y를 이쪽으로 조금만 옮기면 된다.
만약 다른 구역에도 이웃이 있다면?|경계에서 두 색이 번갈아 나온다.
경계의 네 길에 가운데 다섯 선을 더하면|K₃,₃의 세분이다. 이 경우는 불가능하다.
공통 이웃이 셋인 경우도 보자.|경계가 세 점을 서로 잇고 둘 다 세 점에 닿는다.
xy까지 있으니 K₅의 세분이다.|두 경우가 다 막혀서 y를 놓을 자리가 남는다.`,
({t,step,alpha,trace,path,edge,fill,point,nodes,disk,math})=>{
 const p=ring(9,190,O,-Math.PI/3),q=[0,3,6],y=[565,271];
 const k=step(12,14),j=t<16?[1,2]:t<24?[1,5]:q;
 path(closed(p),D,5);trace(closed(p),step(3.8,7.6),L);
 alpha(1-step(.9,3),()=>{[0,1,2,3,6].forEach(n=>edge(O,p[n],L));point(O,W,'z',26);});
 alpha(step(7.8,8.5),()=>{
   for(let h=0;h<3;h++){
     const a=h*3;
     fill([O,...[0,1,2,3].map(m=>p[(m+a)%9])],h===0?Y:A,h===0&&t<16?.22:.07);
     trace([O,p[a]],step(8+h*.92,9+h*.92),A,7);
   }
   const r=blend(O,y,k);
   if(t>=12){
     j.forEach((a,m)=>edge(r,p[a],Y,6,step((t<16?12:t<24?16:24)+m*.4,(t<16?13.2:t<24?17.4:25.2)+m*.4)));
     edge(O,r,W,6);point(r,Y,'y',22);
   }
   point(O,A,'x',23);
 });
 nodes(p,L,10);
 if(t>=8)q.forEach(a=>point(p[a],A,'',16));
 if(t>=11)j.forEach(a=>disk(p[a],t<24?15:23,Y,t<24?0:5));
 if(t>=16)trace(closed(p),step(t<24?17:25,t<24?22:30),W,5);
 if(t>=20&&t<24)math([818,270],'K₃,₃',Y,46);
 if(t>=28)math([818,270],'K₅',Y,46);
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
lesson('dual','한 모서리의 두 쪽을 따라가면',`
삼각형의 안과 밖에 점을 하나씩 찍자.
첫 번째 변을 건너며 두 점을 잇는다.
다른 두 변을 건너도 같은 두 점을 잇는다.|쌍대에서는 평행한 모서리가 세 개 생긴다.
이번에는 안에 짧은 가지를 달자.|이 가지 양쪽은 여전히 같은 면이다.
그래서 가지를 건너면 출발한 점으로 온다.|쌍대에서는 루프 하나가 된다.`,
({step,t,path,trace,edge,point,nodes,alpha})=>{
 const p=[[387,108],[578,400],[196,400]],a=[387,288],b=[799,270];
 path(closed(p));nodes(p);
 const top=curve(a,b,[126,-27],[737,21]),bottom=curve(a,b,[398,535],[812,466]);
 trace([a,b],step(4,6.7),A);trace(top,step(7.6,9.6),A);trace(bottom,step(9.6,11.7),A);
 const end=blend(p[2],[330,318],step(12,14.7));edge(p[2],end,W,6);point(end);
 const loop=curve(a,a,[241,261],[307,416]);trace(loop,step(16,19.2),Y,7);
 alpha(step(.2,2.5),()=>{point(a,A,'u',20);point(b,A,'v',20);});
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
lesson('euler','남는 값은 왜 2일까?',`
삼각형 하나부터 세어 보자.|꼭짓점 셋, 모서리 셋, 면 둘이다.
한 변을 줄이면 점 하나와 선 하나가 사라진다.|안쪽과 바깥쪽은 그대로 남는다.
다시 한 변을 줄이면 점 하나에 루프가 남는다.|여전히 두 면이다.
루프를 지우면 모서리와 면이 하나씩 줄어든다.|마지막 한 점에서도 값은 2다.`,
({t,step,path,point,label,trace,edge,fill,alpha})=>{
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

lesson('edge-bound','면을 세지 않고도 알 수 있는 것',`
삼각형마다 세 변에 표시를 남겨 보자.|바깥 면도 잊으면 안 된다.
한 모서리에 양쪽에서 하나씩, 표시가 두 개다.|그래서 둘레를 모두 더하면 2m이다.
면 하나에 적어도 세 표시가 필요하다.|따라서 면은 많아야 2m/3개다.
오일러 공식에 이 값을 넣어 보자.|이제 점과 선의 수만 남는다.
K₅라면 모서리가 많아야 아홉 개다.|실제로는 열 개라서 평면에 그릴 수 없다.`,
({t,step,fill,path,nodes,point,edge,label,math,disk,alpha})=>{
 const r=[[300,109],[510,413],[90,413]],o=[300,311];
 path(closed(r));r.forEach(q=>edge(q,o));
 for(let j=0;j<3;j++){
  const a=r[j],b=r[(j+1)%3];
  fill([a,b,o],palette[j],.11);
  [[a,b],[a,o]].forEach(([p,q],n)=>{
   const m=blend(p,q,.5),theta=Math.atan2(q[1]-p[1],q[0]-p[0]);
   for(const d of [-1,1]){
    const k=step((j*2+n)*.52+(d+1)*1.85,(j*2+n)*.52+(d+1)*1.85+.6);
    disk(orbit(m,17,theta+d*Math.PI/2),k*9,d===1?A:Y);
   }
  });
 }
 nodes([...r,o]);
 label([747,176],t<8?'둘레의 합 = 2m':'3f ≤ 2m',A,40);
 if(t>=8)label([747,266],t<12?'f ≤ 2m / 3':'2 ≤ n − m + 2m / 3',W,36);
 if(t>=13.5)label([747,352],t<16?'m ≤ 3n − 6':'10 > 3 × 5 − 6',Y,40);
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
네 길이 한 점으로 모였다.|이런 축약까지 허용해서 얻는 것이 마이너다.`,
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
lesson('triangulate','면 하나를 둘로 나누면',`
큰 면이 있으면 대각선을 하나 그어 보자.|어떤 대각선을 골라도 될까?
이미 밖으로 이어진 두 점을 또 이으면|같은 모서리가 두 개가 된다.
그럼 다른 대각선은 어떨까?|밖에 있었다면 첫 선과 만났을 것이다.
아직 없는 모서리이니 안에 그을 수 있다.|이렇게 면을 삼각형으로 잘게 나눈다.`,
({t,step,trace,path,point,edge,fill,cross,alpha})=>{
 const p=[[316,279],[500,155],[684,279],[500,401]];
 const q=curve(p[0],p[2],[165,12],[835,12]);
 path(q,Y,6);path(closed(p));fill(p,A,.08);
 trace([p[0],p[2]],step(.5,3)-step(6.5,8),R);
 if(t>=8&&t<12){trace([p[1],[500,64]],step(8,9.8),R);cross([500,79],step(9,10));}
 trace([p[1],p[3]],step(12,14.6),G);
 fill(p.slice(1),G,.17*step(14,15.5));
 p.forEach((q,j)=>point(q,W,'abcd'[j],22));
})
lesson('tutte','이웃의 평균에 점을 놓으면',`
이웃들이 당기는 대로 움직이게 두면|모든 점이 한곳에 모여도 균형이다.
그래서 바깥의 세 점은 움직이지 않게 잡는다.
안쪽 점만 세 이웃의 평균으로 옮겨 보자.|한쪽으로 당기는 힘이 점점 약해진다.
평균에 도착하면 세 힘의 합이 0이다.|이것이 Tutte 그림에서 한 점의 조건이다.`,
({t,step,trace,edge,nodes,point,math,label,alpha,disk})=>{
 const pts=[[361,98],[610,420],[112,420]],m=[361,938/3];
 const u=1-step(.6,3.4)+step(4,7.3),p=pts.map(q=>blend(m,q,u));
 const z=blend(m,[282,371],u*(1-step(8,13)));
 p.forEach((q,j)=>{edge(q,p[(j+1)%3],L);edge(q,z,D,4);});
 if(t>7.4)p.forEach((q,j)=>{
   const end=blend(z,q,.47*step(7.4+j*.45,9+j*.45));
   edge(z,end,palette[j],7);disk(end,8,palette[j]);
 });
 nodes(p,A,17);point(z,Y,'v',21);
 if(t>7.4){label([796,212],'세 이웃의 평균',L,31);math([796,280],'(a + b + c) / 3',W,34);
 p.forEach((q,j)=>math([q[0]+(j===2?-38:38),q[1]],'abc'[j],A,35));}
})
lesson('fary','모서리를 하나씩 펴지 않는 이유',`
휘어진 선들을 모두 곧게 펴고 싶다.|먼저 빈 면 안에 보조 모서리를 넣자.
삼각분할을 마치면 Tutte 정리를 쓸 수 있다.|바깥 세 점을 먼저 고정한다.
안쪽 점의 위치까지 정하고 나면|모든 모서리가 곧은 선분이다.
마지막에 보조 모서리만 지우면 된다.|나머지 선분은 움직일 필요가 없다.`,
({t,step,trace,path,edge,point,alpha,nodes})=>{
 const p=[[500,98],[783,425],[217,425]],k=step(8,11.6),v=blend([403,357],[500,316],k);
 p.forEach((q,j)=>{
  const r=p[(j+1)%3];
  path(curve(q,r,blend([[741,189],[500,482],[235,136]][j],blend(q,r,.5),k)),L,6);
  if(j<2)path(curve(q,v,blend([[540,290],[557,314]][j],blend(q,v,.5),k)),A,6);
  else edge(q,v,Y,6,step(1,4)-step(12,14.8),t<8);
 });
 nodes(p,t>=4?A:W,16);point(v,Y,'',16);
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
lesson('tw-dp','두 경우를 하나만 남겨도 될까?',`
이웃끼리는 함께 고를 수 없다.|위에서는 한 점을, 아래에서는 두 점을 골랐다.
앞으로 새로 고를 점과 만나는 곳은|점 하나뿐이다. 두 경우 다 이 점을 비워 뒀다.
오른쪽에 새 점을 하나 붙여 보자.|위에서 고를 수 있다면 아래에서도 고를 수 있다.
앞으로 할 수 있는 선택은 똑같다.|그러니 이미 두 점을 고른 쪽만 남겨도 된다.`,
({t,step,path,point,edge,label,alpha,trace,halo})=>{
 for(let j=0;j<2;j++){
   const p=Array.from({length:5},(_,k)=>[119+k*144,175+j*190]);
   alpha(j?1:1-.8*step(12,14.5),()=>{
     path(p.slice(0,4),L);trace(p.slice(3),step(8,10),A);
     p.forEach((q,k)=>{
       if(k===4&&t<9.7)return;
       const sel=k===0||j&&k===2||k===4&&t>=10;
       point(q,sel?G:k===3?Y:W,sel?'✓':'',23);
       if(k===3)halo(q,step(4,7.7));
     });
     label([864,p[0][1]],(1+j+(t>=10?1:0))+'개',G,40);
   });
 }
 edge([615,92],[615,437],D,3,1,true);label([754,92],'앞으로 볼 곳',L,28);
})
lesson('tw-example','2를 잊어도 되는 순간',`
먼저 1, 2, 3을 한 가방에 넣는다.|2의 이웃은 이 안에 모두 있다.
그러니 이제 2를 빼도 된다.|2를 골랐다면 그 개수는 표에 남겨 둔다.
4를 넣고 나면 3도 마찬가지다.|하지만 1은 아직 5를 만나지 못했다.
5까지 보니 1과 5는 함께 고를 수 없다.|1과 3을 고르면 두 점을 얻는다.
세 점을 고르면 그 사이에 빈자리가 셋 필요하다.|다섯 자리에는 두 점이 최대다.`,d=>bags(d,true))
lesson('six-colors','마지막에 칠할 점부터 고르자',`
여섯 색 중 하나를 마지막까지 남기려면|이웃이 다섯 이하인 점을 찾으면 된다.
그런 점이 꼭 있을까? 평균 차수가 6보다 작아|모든 점의 차수가 6 이상일 수는 없다.
그 점을 빼고 작은 그래프부터 칠하자.|이웃이 모두 다른 색을 써도 다섯 가지다.
여섯 번째 색이 남았다.|지워 둔 점을 이 색으로 칠하면 된다.`,
({t,step,alpha,edge,point,path,label,halo,disk})=>{
 const o=[319,276],p=ring(5,169,o);
 path(closed(p));const exists=1-step(7.6,9)+step(12,14);
 alpha(exists,()=>{p.forEach(q=>edge(q,o));point(o,t>=12?W:L,'v',25);});
 p.forEach((q,j)=>{const k=step(8.9+j*.42,9.6+j*.42);point(q,L,'',22);alpha(k,()=>point(q,palette[j],j+1,25));});
 if(t>=4&&t<8)label([770,180],'2m / n < 6',Y,40);
 [...palette,W].forEach((c,j)=>{
   const q=[663+j%3*93,262+Math.floor(j/3)*88];
   point(j===5?blend(q,o,step(12.6,15)):q,c,j+1,24);
   if(j<5&&t>9)alpha(step(9+j*.42,9.5+j*.42),()=>edge([q[0]-24,q[1]+25],[q[0]+24,q[1]-25],R,5));
 });
})
lesson('five-colors','다섯 색이 다 쓰였다면',`
한가운데를 칠해야 하는데|이웃이 다섯 색을 전부 썼다.
1과 3이 두 색만의 길로 이어져 있다.|서로 맞바꿔도 두 색이 그대로 남는다.
그 길에 가운데 점을 잇는 두 선을 더하면|닫힌 고리가 된다.
2와 4는 고리의 양쪽에 있다.|두 색만 따라서는 고리를 건널 수 없다.
그러니 2가 있는 쪽에서만 2와 4를 바꾸자.|두 이웃이 4를 쓰고 2가 빈다.
이제 한가운데를 2로 칠할 수 있다.`,
({t,step,trace,edge,path,alpha,point,fill,disk,halo})=>{
 const o=[472,289],p=ring(5,124,o,-Math.PI*.9);
 const q=[p[0],[311,96],[592,87],p[2]];
 const k=step(16,18),z=step(20,22);
 path(closed(p),D);p.forEach(v=>edge(v,o,D));
 path(q,L);trace(q,step(4,7),A);
 trace([p[2],o,p[0]],step(8,11),A);fill([...q,o],A,.15*step(9,11));
 point(q[1],G,3,21);point(q[2],A,1,21);
 p.forEach((v,j)=>{
   point(v,palette[j],j+1,24);
   if(j===1)alpha(k,()=>point(v,V,4,24));
   if(j===1||j===3)halo(v,step(12,15.6),j===1?Y:V);
 });
 point(o,L,'?',24);alpha(z,()=>point(o,Y,2,25));
 if(t>=16)point(blend([830,261],o,z),Y,2,24);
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
 const u=pay?0:step(3.7,6.4)-step(11,13);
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
lesson('girth','왜 하필 열 점을 지울까?',`
방전 계산에서 전하가 모자랄 수 있는 면이다.|경계의 열 점은 모두 차수가 3이다.
열 점을 빼고 나머지를 먼저 칠하자.|각 점에서 바깥 이웃은 딱 하나다.
그래서 세 색 중 적어도 두 색이 남는다.|여기서는 바깥 점이 모두 주황색이다.
남은 두 색을 번갈아 칠하면|열 번째 점도 첫 점과 색이 다르다.
점마다 남은 두 색이 달라도 될까?|짝수 사이클의 목록 색칠이 그 답을 준다.`,d=>tenFace(d,false))
lesson('girth-discharging','전하 1이 모자라는 곳',`
열 변을 가진 면은 전하 4로 시작한다.|바로 옆 삼각형마다 1씩 보내야 한다.
세 곳에 보내고 나니 1이 남았다.
넷째까지는 괜찮다.|다섯째에 보내면 1이 모자란다.
열 점이 모두 차수 3이라면|꼭짓점에서도 전하를 받을 수 없다.
그런데 바로 이 배치는 지웠다가 칠할 수 있다.|그래서 가장 작은 반례에는 없다.
다른 경우에도 음수가 남지 않음을 보이면|전체 합이 −12라는 사실과 모순이다.`,d=>tenFace(d,true))
