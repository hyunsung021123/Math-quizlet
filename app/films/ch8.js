// Self-contained animated lessons. All geometry is evaluated at an absolute
// time in seconds, so scrubbing and replaying never depend on a previous frame.
import {lines as dualLines,duration as dualDuration,drawDualFilm} from '../coach/dual-film.js';
import { sectionsFor } from './ch8-sections.js';
export const lessons = {};
const TAU=2*Math.PI, O=[500,271], B='#FAFCFB', W='#193142', L='#49606c', D='#aebcc9',
 A='#285BCE', Y='#C65D11', G='#007B6B', R='#c14058', V='#7448AF', palette=[A,Y,G,V,R];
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
// [source-id title] identifies a statement in the actual subtitle track.
// ">" illustrates a claim before the next scene. The proof keeps its own
// four-unit motion clock, and section links include the statement.
function addScenes(film,script){
 let intro=false;
 for(const line of script.trim().split('\n')){
   const [,mode,length,ref,title,words]=line.match(/^([+>]?)(\d+) (?:\[([\w.-]+) ([^\]]+)\] )?(.+)$/);
   if(mode!=='+'&&!intro)film.sceneStarts.push(film.duration);
   intro=mode==='>';
   if(!mode)film.motionStarts.push(film.duration);
   if(intro&&!statementDrawings[ref])throw Error('Missing statement drawing: '+ref);
   if(ref){
     const [kind,n]=ref.split('-');
     const name={thm:'정리',prop:'명제',lem:'보조정리',cor:'따름정리',conj:'추측'}[kind];
     const heading=kind==='conj'?title:name+' '+n+' · '+title;
     film.statements[film.cues.length]={ref,heading};
   }
   film.cueStarts.push(film.duration);
   film.cues.push(words.replace('|','\n'));
   film.duration+=Number(length);
 }
 film.sections=sectionsFor(film.id,film.sceneStarts);
}
function lesson(id,title,script,draw) {
 const film=lessons[id]={id,title,cues:[],cueStarts:[],sceneStarts:[],motionStarts:[],statements:{},duration:0,draw};
 addScenes(film,script);
}
export function renderFilm(ctx,id,time,embedded=false){
 if(lessons[id].render)return lessons[id].render(ctx,time);
 const {sections,cues,cueStarts,sceneStarts,motionStarts,statements,draw,duration}=lessons[id];
 const elapsed=Math.min(duration-.0001,Math.max(0,time));
 const cue=cueStarts.findLastIndex(start=>elapsed>=start);
 const i=sceneStarts.findLastIndex(start=>elapsed>=start);
 const start=motionStarts[i],intro=elapsed<start;
 const s=clamp((elapsed-start)/((sceneStarts[i+1]??duration)-start));
 const statement=statements[cue];
 const t=4*(i+s);
 const alpha=(x,f)=>{ctx.save();ctx.globalAlpha*=clamp(x);f();ctx.restore();};
 function label([x,y],txt,c=W,size=34,style='sans',align='center'){
   ctx.font=(style==='math'?'italic 600 '+size+'px Georgia,serif':'500 '+size+'px "Coach KR",Pretendard,"Noto Sans KR","Malgun Gothic","Apple SD Gothic Neo",sans-serif');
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
 const heading=statement?.heading??sections.findLast(section=>elapsed>=section.start).heading;
 label([31,32],heading,statement?G:W,29,'sans','left');
 const caption=cues[cue];
 const cueProgress=(elapsed-cueStarts[cue])/((cueStarts[cue+1]??duration)-cueStarts[cue]);
 ctx.save();
 ctx.translate(50,46);
 ctx.scale(.9,.89);
 const paint=intro?statementDrawings[statement.ref]:draw;
 paint({ctx,t,i,s,cue,cueProgress,caption,step,show,label,math,disk,point,nodes,path,trace,edge,fill,alpha,halo,cross});
 ctx.restore();
 ctx.fillStyle='#112C3B';ctx.fillRect(0,499,1000,121);
 const lines=caption.split('\n');
 ctx.font='600 39px "Coach KR",Pretendard,"Noto Sans KR","Malgun Gothic","Apple SD Gothic Neo",sans-serif';
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=statement?'#91F5D9':'#FAFCFB';
 lines.forEach((line,j)=>ctx.fillText(line,500,558+(j-(lines.length-1)/2)*51,950));
 ctx.restore();
 return cues[cue];
}

// The claim and its illustration share one cue. No click or extra page is
// required, and seeking to the section starts with the claim.
const statementDrawings={
 'thm-8.10'({cueProgress:s,trace,edge,nodes,label,path,alpha}){
   const p=[[132,140],[395,140],[395,403],[132,403]],a=[604,270],b=[881,270];
   const arcs=[75,200,340,465].map(y=>curve(a,b,[648,y],[839,y]));
   path(closed(p),D);arcs.forEach(q=>path(q,D));
   trace(closed(p),ease(s*2.2),A,7);
   arcs.forEach((q,j)=>trace(q,ease((s-.37-j*.095)*5),G,7));
   nodes(p);nodes([a,b]);
   label([263,67],'G   ·   cycle',A,34);
   alpha(ease((s-.35)*4),()=>label([743,67],'G*   ·   bond',G,34));
 },
 'lem-8.15'({cueProgress:s,path,nodes,trace,label,alpha,fill}){
   const a=[178,264],b=[548,264],p=[[363,105],[363,264],[363,423]];
   p.forEach(q=>path([a,q,b],L));
   for(const [j,[u,v]] of [[0,1],[1,2],[2,0]].entries()){
     const f=[a,p[u],b,p[v],a],k=ease((s-.23*j)*5);
     if(j<2)fill(f,palette[j],.13*k);
     trace(f,k,palette[j],6);
     alpha(k,()=>label([786,163+j*89],j===2?'바깥 면   3, 1':(j?'아래 면   2, 3':'위쪽 면   1, 2'),palette[j],34));
   }
   nodes([a,b],A,19);nodes(p,Y,19);
   p.forEach((q,j)=>label([q[0],q[1]-2],String(j+1),B,25));
 },
 'prop-8.2'({cueProgress:s,edge,path,nodes,label}){
   const p=ring(5,152,[252,216]),a=ring(6,153,[738,216]);a[0][0]-=52;
   path(closed(p),L);path(closed(a),L);
   for(let j=0;j<5;j++)edge(p[j],p[(j+2)%5],A,5,ease((s-.048*j)*5));
   for(let j=0;j<3;j++)edge(a[j],a[j+3],V,5,ease((s-.38-.09*j)*4));
   nodes(p,W,15);nodes(a,W,15);
   label([252,436],'K₅',A,42);label([738,436],'K₃,₃',V,42);
 },
 'cor-8.14'({cueProgress:s,trace,edge,path,nodes,label,alpha}){
   const a=ring(3,100,[154,254]),b=ring(3,100,[450,254]);
   const k=ease((s-.32)/.31);
   for(const p of [a,b]){path(closed(p),L);nodes(p);}
   trace([a[1],b[2]],k,Y,6);
   nodes([a[1],b[2]]);
   label([773,90],'n − m + f = 1 + c',G,38);
   label([773,190],'6 − 6 + 3 = 1 + 2',W,36);
   alpha(k,()=>{label([773,272],'변 하나 추가',Y,30);label([773,357],'6 − 7 + 3 = 1 + 1',A,36);});
   label([300,414],k<1?'c = 2':'c = 1',W,35);
 },
 'thm-8.17'({cueProgress:s,edge,path,nodes,label,alpha}){
   const p=[[82,68],[412,68],[412,394],[82,394]],k=ease((s-.41)/.23);
   path(closed(p),L);edge(p[0],p[2],Y,6,1-k);nodes(p);
   label([744,99],'n ≥ 3',L,34);
   label([744,177],'m ≤ 3n − 6',A,45);
   alpha(k,()=>{label([744,295],'삼각형이 없으면',L,33);label([744,375],'m ≤ 2n − 4',G,45);});
   label([247,458],k<1?'n = 4,  m = 5':'n = 4,  m = 4',W,31);
 },
 'prop-8.19'({cueProgress:s,path,edge,nodes,point,label,trace}){
   const p=ring(3,183,[240,257]),q=[240,257],r=[[581,250],[926,250]],v=[[753,96],[753,250],[753,404]];
   path(closed(p),L);for(const a of p)edge(a,q,L);
   for(const a of r)for(const b of v)edge(a,b,L);
   trace(closed(p),ease(s*2.4),G);
   trace([r[0],v[0],r[1],v[2],r[0]],ease((s-.38)*2.3),G);
   nodes(p);nodes(v);nodes(r);point(q,Y,'',17);point(v[1],Y,'',17);
   label([240,455],'K₄',W,35);label([753,455],'K₂,₃',W,35);
 },
 'thm-8.45'({cueProgress:s,path,edge,label,point,alpha}){
   const o=[300,265],p=ring(3,200,o);
   path(closed(p),L);p.forEach(q=>edge(o,q,L));
   [...p,o].forEach((q,j)=>{
     point(q,L,'',18);
     alpha(ease((s-.15*j)*5),()=>point(q,palette[j],j+1,29));
   });
   label([768,164],'K₄',W,45);
   alpha(ease((s-.4)*3),()=>label([768,275],'χ(K₄) = 4',A,40));
   alpha(ease((s-.64)*4),()=>label([768,372],'모든 평면 그래프에서 χ ≤ 4',G,28));
 },
 'thm-8.52'({cueProgress:s,path,point,label,alpha}){
   const p=ring(5,185,[277,248]);
   path(closed(p),L);
   p.forEach((q,i)=>{
     const j=[0,1,0,1,2][i];point(q,W,'',16);
     alpha(ease((s-.14*i)*6),()=>point(q,palette[j],j+1,26));
   });
   label([737,170],'삼각형이 없는 예',L,33);
   alpha(ease((s-.46)*3),()=>label([737,294],'χ(C₅) = 3',G,43));
 },
 'conj-ch8-hadwiger'({cueProgress:s,edge,point,label,alpha,path}){
   const p=ring(5,147,[225,229]),q=ring(3,159,[766,252]);
   path(closed(p),L);
   p.forEach((v,i)=>{const j=[0,1,0,1,2][i];point(v,palette[j],j+1,24);});
   label([225,436],'χ(C₅) = 3',W,36);
   alpha(ease((s-.27)*4),()=>label([491,234],'⇒',L,54));
   alpha(ease((s-.42)*3),()=>{path(closed(q),G,6);q.forEach(v=>point(v,G,'',17));label([766,436],'K₃ minor',G,37);});
 }
};

// The reduction and the constructive induction each have their own goal.
lesson('kuratowski-proof','Kuratowski 정리의 최소 반례와 3-connectivity',`
8 [lem-8.29 최소 반례의 연결성] K₅와 K₃,₃의 subdivision이 없는 비평면 그래프 중|변 수가 최소이고 그중 점 수도 최소인 G는 3-connected다.
+6 각 성분을 따로 그릴 수 있다면 전체도 그릴 수 있다.|더 작은 반례는 없으므로 G는 연결되어 있다.
7 점이 넷 이상이고 한두 점을 지워도 연결되면|3-connected라 한다. G에는 점이 넷 이상 있다.
7 [lem-8.27 극소 비평면 그래프] 비평면 그래프의 모든 진부분 그래프가 planar이면|그 그래프는 2-connected다. G가 이 조건을 만족한다.
+6 점 v를 지워 연결 성분이 늘어나면|v를 cut vertex라 한다. 그런 v가 있다고 하자.
7 각 성분에 v와 해당 변을 되붙인 조각이 lobe다.|각각 더 작고 금지된 subdivision도 없어 그릴 수 있다.
7 [lem-8.26 바깥 면 선택] 평면 그림의 각 점에서 변의 순환 순서를 유지하면서|어느 면이든 바깥 면으로 정할 수 있다.
+6 v를 바깥에 두고 각 조각을 그려 v에서 붙이면|G를 그린 셈이다. 따라서 cut vertex는 없다.
7 이번에는 두 점 x와 y를 지우면 갈라진다고 가정한다.|각 성분에 x와 y를 되붙여 조각들을 만든다.
7 한 조각이 x에만 닿으면 x가 cut vertex가 된다.|따라서 각 조각에는 x에서 y로 가는 길이 있다.
8 [lem-8.28 두 점에서 나뉜 조각] 비평면 그래프를 가르는 두 점 x, y를 각 조각에 되붙이고|xy까지 넣으면 그중 적어도 한 조각은 비평면이다.
8 모두 그릴 수 있다면 xy를 바깥에 두고 맞붙인다.|임시 변만 지우면 G가 그려져 가정과 모순이다.
7 다른 조각의 길 대신 변 하나만 넣었으니 G보다 작다.|그릴 수 없는 그 조각에는 금지된 subdivision이 있다.
7 임시 변을 쓰지 않았다면 그 subdivision은 이미 G에 있다.|썼다면 임시 변을 떼어 둔 조각의 길로 바꾼다.
7 길의 내부가 겹치지 않아 G에도 금지된 subdivision이|생긴다. 이 모순으로 G는 3-connected다.`,
({t,i,step,point,edge,path,nodes,fill,trace,label,alpha,disk,halo})=>{
 if(i===0){
   const p=ring(5,122,[273,213]),a=[[571,99],[571,207],[571,315]],b=a.map(([x,y])=>[854,y]);
   path(closed(p),L);p.forEach((q,j)=>edge(q,p[(j+2)%5],L));
   for(const x of a)for(const y of b)edge(x,y,L,4);
   for(const [x,y] of [[p[0],p[1]],[a[0],b[0]]])point(blend(x,y,.5),Y,'',12*step(.25,1.75));
   nodes(p,A);nodes(a,A);nodes(b,V);
   label([273,378],'K₅',W,32);label([711,378],'K₃,₃',W,32);
   alpha(step(2.2,3.45),()=>label([500,452],'최소 반례 G  ·  변의 수, 그다음 점의 수',R,31));
   return;
 }
 if(i===1){
   const p=ring(3,183,[343,270]),q=[343,270];
   const h=step(5,5.85),k=step(6.3,7.2);
   alpha(1-h,()=>{p.forEach(v=>edge(q,v));point(q,A,'',17);});
   alpha(1-k,()=>{path([p[2],p[0],p[1]],L);point(p[0],A,'',17);});
   edge(p[1],p[2],G,7);nodes(p.slice(1),G,16);label([758,249],'3-connected',W,38);return;
 }
 if(i<5){
   const gap=124*(step(11,12.7)-step(18.1,19.6)),hide=step(10.3,11.34)-step(12.6,13.7);
   for(const sign of [-1,1]){
     const v=[500+sign*gap,271],c=sign<0?A:Y;
     const q=[v,[v[0]+sign*180,114],[v[0]+sign*286,271],[v[0]+sign*180,420]];
     fill(q.slice(1),c);path(q.slice(1),c);nodes(q.slice(1),c);
     alpha(1-hide,()=>{q.slice(1).forEach(w=>edge(v,w,c));nodes(q.slice(1),c);point(v,W,'v',25);});
     halo(v,step(14,15.9),c);
     if(i===4)trace([v,q[1],q[2],q[3],v],step(16,17.92),G,6);
   }
   return;
 }
 const x=[220,262],y=[780,262],a=[382,105],b=[618,105];
 const bottom=[x,[372,412],[628,412],y];
 const cut=step(20.3,21.45)-step(22.2,23.4);
 const merge=step(32.2,33.5),detour=step(36,37.5)-step(41.2,43.5);
 const temp=step(28,30)-step(33.65,34.95)+step(36,37.6)-step(41.2,43.5);
 const gap=46*(step(28,30)-merge);
 const top=[x,a,b,y].map(([u,v])=>[u,v-gap]),low=bottom.map(([u,v])=>[u,v+gap]);
 const show=1-cut;
 fill(top,A,.14*show);fill(low,Y,.14*show*(1-detour));
 path([top[1],top[2]],A);nodes(top.slice(1,3),A);
 const test=step(24,24.65)-step(25.65,26.35);
 alpha(1-detour,()=>{path(low.slice(1,3),Y);nodes(low.slice(1,3),Y);});
 for(const [j,line] of [top,low].entries()){
   const c=j?Y:A;
   alpha(j?1-detour:1,()=>{
     edge(line[1],line[0],c,6,show*(1-test));edge(line[2],line[3],c,6,show*(j?1:1-test));
     edge(line[0],line[3],W,6,temp,true);nodes(line.slice(1,3),c);
     alpha(show*(1-test),()=>point(line[0],W,'x',23));alpha(show,()=>point(line[3],W,'y',23));
   });
 }
 if(i===6){halo(x,step(24,26.2),R);trace(top,step(26.35,27.9),G);nodes([a,b],A);}
 if(i>=9){
   alpha(detour,()=>{path(bottom,D,4,1,true);nodes(low.slice(1,3),D);});
   trace(bottom,step(41.2,43.5),G,8);
   if(t>=43.5)nodes(low.slice(1,3),G);
   point(x,W,'x',23);point(y,W,'y',23);
   if(i===9)label([500,339],'3 → 1',W,34);
   if(i===10)label([500,339],'1 → 3',W,34);
   if(i===11){label([500,269],'3-connected',W,36);for(const q of bottom.slice(1,3))halo(q,step(44,46),G);}
 }
})
lesson('kuratowski-restore','축약 뒤에 이웃의 순서로 두 점 복원하기',`
7 [lem-8.30 3-connected인 경우] 모든 3-connected 비평면 그래프에는|K₅나 K₃,₃의 subdivision이 부분 그래프로 들어 있다.
+7 대우를 보인다. 두 subdivision이 없는 3-connected|그래프 G를 축약해 그린 뒤 두 점을 다시 나눈다.
7 네 점이면 K₄라서 바로 그릴 수 있다. 다섯 점부터는|축약 뒤에도 3-connected인 변을 골라 z로 합친다.
7 축약 뒤 금지된 subdivision이 생긴다면 z를 지난다.|대개 xy를 이용해 원래 길들을 복원할 수 있다.
+7 예외는 K₅에서 z에 닿는 네 길이 둘씩 갈릴 때다.|그 경우를 갈림점과 그 사이의 길만으로 표시했다.
7 z를 x와 y로 나눈 뒤 빨간 길 ab와 cd를 빼면|xy를 포함한 아홉 길이 남는다.
7 여섯 갈림점이 세 점씩 두 편으로 나뉘어 K₃,₃이 된다.|G에 금지된 subdivision이 생겨 모순이다.
7 따라서 축약한 그래프에도 금지된 subdivision이 없다.|귀납법으로 얻은 그림에서 z를 지운다.
8 z를 지운 그래프는 한 점을 더 지워도 연결되므로|2-connected다. 따라서 빈자리의 경계는 하나의 cycle이다.
7 z 자리에 x를 놓고 파란 이웃을 이으면 구역이 나뉜다.|y의 이웃은 한 구역의 경계에 모여야 한다.
7 두 점의 이웃이 번갈아 나타나면 경계의 네 구간과|안쪽의 다섯 길이 K₃,₃의 subdivision을 이룬다.
7 공통 이웃 셋은 경계를 따라 서로 이어진다.|x, y까지 더하면 K₅의 subdivision이라 불가능하다.
7 이 두 경우를 제외하면 y의 이웃은 한 구간에 모인다.|그 구역에서 x 가까이에 y를 놓고 원래 변을 잇는다.
7 이렇게 G를 교차 없이 그렸으므로 최소 반례는 없다.|결국 planar가 아니면 금지된 subdivision이 있다.`,
({t,i,step,point,edge,path,nodes,fill,trace,label,alpha,disk,halo})=>{
 if(i>=2&&i<5){
   const k=step(12,13.6),u=step(15.8,17.7);
   const p=[[242,112],[242,410],[758,112],[758,410],[500-108*k,192],[500+108*k,192]];
   const a=[0,1,5],b=[2,3,4];
   const pts=p.map((q,j)=>{
     const v=blend(q,[a.includes(j)?286:714,112+149*Math.max(a.indexOf(j),b.indexOf(j))],u);
     if(j===4)v[1]-=96*Math.sin(Math.PI*u);
     return v;
   });
   for(const l of a)for(const r of b)edge(pts[l],pts[r],l===5||r===4?Y:L,5);
   alpha(1-step(14,15.5),()=>{edge(pts[0],pts[1],R);edge(pts[2],pts[3],R);});
   if(t>=17.5)for(let j=0;j<3;j++)for(const r of b)edge(pts[a[j]],pts[r],G,6,step(17.5+j*.73,18.31+j*.73));
   pts.forEach((q,j)=>{if(j<4||k>.19)point(q,t<15?(j<4?W:Y):(a.includes(j)?A:Y),['a','b','c','d','x','y'][j],23);});
   if(k<=.19)point(pts[4],Y,'z',26);
   halo(pts[4],step(8,10),Y);
   if(t>=10&&t<12)for(const j of [0,1,2,3])halo(pts[j],step(10+j*.26,11+j*.26),Y);
   return;
 }
 const p=ring(5,183),x=[0,3,4],y=[1,2],v=blend(O,[578,287],1-step(5,7.4)+step(40.5,42.7));
 path(closed(p),L);
 if(i===8||i===9){
   const common=i===9,q=common?x:[1,4],r=[579,256];
   const blue=common?x:[0,3];
   blue.forEach(j=>edge(O,p[j],A,6));
   q.forEach((j,h)=>edge(r,p[j],Y,6,step(i*4+h*.4,i*4+1.2+h*.4)));
   trace(closed(p),step(i*4+1.7,i*4+3.8),G,6);
   edge(O,r,W,6);point(O,A,'x',22);point(r,Y,'y',22);
   nodes(p);blue.forEach(j=>point(p[j],A,'',16));q.forEach(j=>disk(p[j],common?23:16,Y,common?5:0));
   label([816,264],common?'K₅':'K₃,₃',W,50);return;
 }
 if(i===7||i>=10)fill([O,...p.slice(0,4)],Y,.19);
 const merged=t>=6.57&&t<28,show=1-step(21,23.7)+step(28,29);
 alpha(show,()=>{
   x.forEach(j=>edge(O,p[j],merged?L:A,6));
   if(i!==7)y.forEach(j=>edge(v,p[j],merged?L:Y,6,i>=10?step(42,43.8):1));
   if(merged)point(O,W,'z',26);
   else {if(i!==7){edge(O,v,W,8);if(i<10||t>41.35)point(v,Y,'y',23);}point(O,A,'x',23);}
 });
 if(i===0){trace([O,v],step(.4,3),G,6);point(O,A,'x',23);point(v,Y,'y',23);}
 if(i===6||i>=11)trace(closed(p),step(i*4,i*4+3.7),G);
 nodes(p,L);
 if(!merged||i===6){x.forEach(j=>point(p[j],A,'',16));y.forEach(j=>point(p[j],Y,'',16));}
 if(i===7)for(const j of y)halo(p[j],step(29.5,31.9),Y);
})

// Embeddings, cuts and counting.
lesson('planar','Planar graph와 plane graph',`
7 평면에 교차 없이 그릴 수 있는 그래프를|planar graph라 한다. K₄가 planar임을 보인다.
+6 두 변의 내부가 만나면 교차다.|공통 끝점에서 만나는 것은 교차가 아니다.
6 교차하는 변은 ac와 bd다.|두 끝점 b와 d를 그대로 두고 bd만 다시 그린다.
7 bd를 사각형 밖으로 돌리면 교차가 사라진다.|이런 그림을 평면 embedding이라 한다.
6 여섯 변의 끝점은 처음과 같다.|따라서 K₄는 planar graph다.
+6 평면 embedding 하나를 고정한 그래프를|plane graph라 한다.`,
({step,edge,trace,point,path,cross,halo,fill,t})=>{
 const p=[[275,128],[632,128],[632,347],[275,347]];
 const q=curve(p[1],p[3],[970,178],[660,642]);
 fill([...q,p[2]],Y,.16*step(14,15));
 path(closed(p),L,6);edge(p[0],p[2],A,7);
 trace([p[1],p[3]],1-step(5,7),Y,8);
 cross([453.5,237.5],step(2.1,2.65)-step(4.9,5.6));
 trace(q,step(8,10.55),Y,8);
 if(t>=12&&t<14){trace([...closed(p),p[2]],step(12,13.6),G,5);trace(q,step(13.58,14),G,5);}
 p.forEach((v,j)=>{halo(v,j%2?step(5.8,7.95):step(2.85,4),j%2?Y:G);point(v,W,'abcd'[j],22);});
})
lesson('k5-k33','K₃,₃과 K₅에서 교차를 피할 수 없는 이유',`
>6 [prop-8.2 두 비평면 그래프] K₅와 K₃,₃은 어느 쪽도 평면에|변의 교차 없이 그릴 수 없다.
7 K₃,₃은 세 점씩 두 편으로 나누고 서로 다른 편의|모든 점 쌍을 이은 그래프다. 먼저 K₃,₃을 보자.
7 여섯 점을 한 번씩 지나는 cycle을 따라가면|남은 세 변은 이 cycle의 두 점을 잇는 현이다.
+7 어느 두 현을 골라도 그 끝점이 번갈아 나온다.|같은 쪽에 그리면 두 현은 반드시 만난다.
6 그래서 첫 현을 안쪽에 그렸다면|두 번째 현은 바깥쪽으로 돌아야 한다.
7 셋째 현은 안에서 첫 현, 밖에서 둘째 현과 만난다.|따라서 K₃,₃은 planar가 아니다.`,
({step,path,trace,edge,point,cross,halo,alpha})=>{
 const p=ring(6,140,O);
 const outside=(j,r)=>[p[j],...Array.from({length:61},(_,h)=>orbit(O,r,-Math.PI/2+Math.PI*(j/3+h/60))),p[j+3]];
 path(closed(p),L,5,step(.15,2.55));
 for(let j=0;j<3;j++)edge(p[j],p[j+3],D,5,step(2.4+j*.35,3.2+j*.35)-step(7.4,8),true);
 alpha(1-step(5.8,6),()=>trace(closed(p),step(4,5.75),G));
 for(const j of [0,1])trace([p[j],p[j+3]],step(6+j*.37,6.7+j*.37)-step(7.6,8),j?Y:A);
 cross(O,step(6.78,6.96)-step(7.57,8));
 trace([p[0],p[3]],step(8,9.5),A);
 trace(outside(1,203),step(9.5,11.7),Y);
 trace([p[2],p[5]],step(12,13.2)-step(13.65,14),R);
 cross(O,step(12.6,12.85)-step(13.65,14));
 trace(outside(2,176),step(14,15.62),R);
 cross(orbit(O,176,5*Math.PI/6),step(15,15.32));
 p.forEach((v,j)=>{if(j%3!==2)halo(v,step(6+j*.25,6.7+j*.25),j%3?Y:A);point(v,j%2?W:V,'abcdef'[j],21);});
})
lesson('faces','면과 단순 닫힌 곡선',`
7 평면에서 그래프의 점과 선을 뺀 뒤 남는|각각의 연결된 영역을 면이라 한다.
6 끝없이 뻗은 영역은 바깥 면이다.|따라서 이 그림의 면은 모두 두 개다.
7 왼쪽에서 선을 뻗어도 끝을 돌아가면 위아래가 통한다.|이 선은 면을 나누지 않는다.
7 [thm-8.5 Jordan 곡선 정리] 단순 닫힌 다각 곡선은 평면을 두 영역으로 나눈다.|하나는 유계이고 다른 하나는 유계가 아니다.
6 [thm-8.5 Jordan 곡선 정리] 두 영역의 경계는 모두 그 곡선이다.|새 변과 위쪽 테두리가 바로 그런 곡선을 이룬다.
+5 이제 위아래로 가려면 경계를 지나야 한다.|바깥 면까지 세면 모두 세 면이다.`,
({step,fill,trace,path,nodes,point,label,alpha,halo,t})=>{
 const p=ring(8,174,[360,257],0),a=p[4],b=p[0];
 const u=.5*(step(8,9.25)+step(12,13.45));
 fill(p,A,.16*step(.4,2.4));fill(p.slice(0,5),Y,.33*step(16,17.6));
 path(closed(p),L,6);nodes(p);
 if(u>0){const q=blend(a,b,u);path([a,q],W,7);point(q,W);}
 const route=curve([277,184],[277,330],[495,184],[495,330]);
 alpha(1-step(11.6,12),()=>trace(route,step(9.25,11.47),G));
 if(t>=13.45){trace([a,b,p[7],p[6],p[5],a],step(13.45,15.8),A);nodes(p);}
 alpha(step(4,5.5),()=>{label([748,175],'바깥 면',L,31);label([748,273],t<13.45?'1 + 1 = 2':'1 + 2 = 3',W,40);});
 alpha(step(16.3,17.8),()=>{label([360,182],'위',A,31);label([360,333],'아래',Y,31);});
 if(t>18){trace([[415,194],[415,257]],step(18,19.2),G);halo([415,257],step(19,20),R);}
})
const dualStarts=dualLines.map(([t])=>t);
lessons.dual={
 id:'dual',title:'쌍대 그래프와 면의 길이 합',duration:dualDuration,
 cues:dualLines.map(([,caption])=>caption),cueStarts:dualStarts,sceneStarts:dualStarts,
 sections:sectionsFor('dual',dualStarts),statements:{4:{ref:'prop-8.8',heading:'명제 8.8 · 면의 길이 합'}},render:drawDualFilm
};
lesson('cycle-bond','Bond와 쌍대 그래프의 cycle',`
7 점들을 두 편으로 나눌 때 양쪽을 잇는 변 전체가 절단이다.|어떤 절단이 쌍대에서 한 cycle이 되는지 밝힌다.
7 비어 있지 않은 절단 중 더 작은 비어 있지 않은|절단을 포함하지 않는 것을 bond라 한다.
+6 ab든 ad든 하나만 되살려도 다시 연결된다.|따라서 두 변은 bond를 이룬다.
7 이번에는 a와 c를 한편으로 묶는다.|양쪽을 잇는 네 변을 지우면 네 점이 따로 남는다.
6 한 변을 되살려도 나머지 두 점은 고립되어 있다.|따라서 이 절단은 bond가 아니다.
>8 [thm-8.10 Cycle과 쌍대 bond] 연결된 평면 다중그래프에서 변들이 한 cycle을 이룰|필요충분조건은 대응하는 쌍대 변들이 bond를 이루는 것이다.
7 [thm-8.10 Bond와 쌍대 cycle] 두 그래프를 바꾸면 원래 변들이 bond일 필요충분조건은|쌍대 변들이 한 cycle을 이루는 것이다.
+7 왼쪽 사각형의 안팎 두 면이 오른쪽의 두 점이다.|ab와 ad의 쌍대 변은 두 점을 잇는 cycle이다.
+7 반면 네 변을 자르면 쌍대 변은 두 cycle로 나뉜다.|그 이유를 면의 경계를 따라가며 확인하자.
+7 한 바퀴 돌면 처음 편으로 돌아오므로|어떤 면에서도 양쪽을 건너는 횟수는 짝수다.
+7 따라서 절단에 대응하는 쌍대 변만 남기면|각 차수가 짝수라 변들을 cycle로 나눌 수 있다.`,
({t,step,path,edge,point,alpha,trace,label,halo})=>{
 const p=[[132,140],[395,140],[395,403],[132,403]];
 const u=[604,270],v=[881,270],both=t>=8&&t<16||t>=17.6;
 const back=[step(6,6.55)-step(6.75,7)+step(12,13.4)-step(15,16),0,0,step(7,7.5)-step(7.8,8)];
 const dual=(j)=>{const y=[75,465,340,200][j];return curve(u,v,[648,y],[839,y]);};
 p.forEach((a,j)=>{
   const b=p[(j+1)%4],group=j===0||j===3,cut=group||both,c=group?A:Y;
   const erase=cut?(group?step(3,4):step(9,10.8))-back[j]:0;
   if(t<16){
     edge(a,b,D,4,1,true);
     edge(a,b,back[j]>0?G:cut?c:W,7,1-erase);
   }else{
     const start=[16.12,17.6,17.83,16.86][j],k=step(start,start+.43);
     edge(a,b,L,4);trace([a,b],k,c,7);trace(dual(j),k,c,7);
   }
 });
 alpha(1-step(15.6,16),()=>{
   label([729,208],both?'a, c   |   b, d':'a   |   b, c, d',W,37);
   label([729,310],t<4?'edge cut':t<8?'bond':t<12?'edge cut':'bond 아님',both?Y:A,36);
 });
 if(t>=16){
   if(t>=18.4&&t<19.2)trace(closed(p),step(18.4,19.16),G,9);
   if(t>19.2)for(const j of [0,1])trace([...dual(j),...dual(3-j).reverse()],step(19.2+j*.36,19.56+j*.36),G,5);
   point(u,W,'',15);point(v,W,'',15);
   label([743,70],both?'두 cycle':'한 cycle',W,29);
 }
 p.forEach((a,j)=>{
   point(a,!j||both&&j===2?A:W,'abcd'[j],23);
   if(j>=2)halo(a,step(13.5,15.6),R);
 });
})
lesson('euler','Euler 공식에서 변의 수의 상한까지',`
8 [thm-8.13 Euler 공식으로 변의 수 제한하기] 연결된 평면 다중그래프의 점, 변, 면의 수가|각각 n, m, f이면 n − m + f = 2다.
7 고리가 아닌 변을 지우고 두 끝을 합치는 것이 축약이다.|점과 변이 하나씩 줄어도 면은 그대로다.
7 평행한 두 변 중 하나를 더 축약한다.|남은 변의 양 끝이 한 점에 모여 loop가 된다.
6 loop를 지우면 안팎이 합쳐져 면도 하나 줄어든다.|이번에도 n − m + f는 그대로다.
7 연결되어 있으면 이렇게 한 점까지 줄일 수 있다.|마지막 값이 1 − 0 + 1이므로 처음 값도 2다.
>7 [cor-8.14 연결 성분이 여러 개일 때] 평면 다중그래프의 연결 성분이 c개이면|n − m + f = 1 + c다.
>8 [thm-8.17 평면 그래프의 변 개수] 점이 n개인 단순 평면 그래프에서 n ≥ 3이면|m ≤ 3n − 6이다. 삼각형이 없으면 m ≤ 2n − 4다.
7 먼저 연결된 경우에 Euler 공식에서 f를 없앤다.|한 변의 양쪽은 면의 길이에 각각 한 번씩 들어간다.
6 모든 변은 두 쪽을 가지므로 길이의 합은 2m이다.|같은 면에 두 번 닿아도 두 번 센다.
7 점이 셋 이상인 연결된 단순 평면 그래프에서는|모든 면의 길이가 3 이상이므로 3f ≤ 2m이다.
7 Euler 공식에서 얻은 f = 2 − n + m을 대입하면|3(2 − n + m) ≤ 2m이다. 정리하면 m ≤ 3n − 6이다.
7 따라서 점이 다섯이면 변은 많아야 아홉 개다.|K₅에는 변이 열 개이므로 교차를 피할 수 없다.
7 삼각형이 없으면 모든 면의 길이가 4 이상이다.|4f ≤ 2m에 f = 2 − n + m을 넣으면 m ≤ 2n − 4다.
7 성분이 여럿이면 새 변으로 성분을 하나씩 잇는다.|삼각형은 생기지 않고 변은 늘어나므로 두 상한은 그대로다.`,
({t,step,path,point,label,trace,edge,fill,alpha,disk,nodes})=>{
 const o=[313,250],r=151,arc=u=>orbit(o,r,Math.PI/2+u*TAU);
 const orig=[[142,401],[484,401],[313,99]];
 if(t<20){
   const k=step(4.4,6.85),l=step(8.3,10.8),m=step(12.2,14.6);
   const [a,b,c]=orig,cut=.5*(1-l);
   const side=(start,end,from,to)=>Array.from({length:65},(_,i)=>blend(blend(start,end,i/64),arc(from+(to-from)*i/64),k));
   const left=side(a,c,0,cut),right=side(c,b,cut,1);
   fill([...left,...right],A,.15*(1-m));edge(left[0],right[64],Y,8);
   path(left,t>=8?Y:A,7);path(right,A,7,1-m);
   point(left[0]);point(left[64]);point(right[64]);
   const j=+(k>.965)+(l>.965)+(m===1);
   label([746,151],'n − m + f',W,42);
   label([746,246],['3 − 3 + 2','2 − 2 + 2','1 − 1 + 2','1 − 0 + 1'][j],W,46);
   label([746,340],'= 2',G,46);
   alpha(step(16.25,17.8),()=>label([313,229],'한 점, 한 면',G,33));return;
 }
 if(t>=40){
   const p=[[104,107],[454,107],[454,399],[104,399]];
   if(t<44){
     path(closed(p),L);trace(closed(p),step(40,41.7),A);nodes(p);
     label([728,134],'4f ≤ 2m',W,42);
     alpha(step(41.2,42),()=>label([728,242],'4(2 − n + m) ≤ 2m',A,35));
     alpha(step(42.4,43.32),()=>label([728,350],'m ≤ 2n − 4',G,41));
   }else{
     const q=p.map(([x,y])=>[x*.47+10,y*.73+68]),r=q.map(([x,y])=>[x+298,y]);
     const k=step(44.5,46.3);
     for(const pts of [q,r]){path(closed(pts),L);nodes(pts);}
     trace([q[1],r[0]],k,Y);nodes([q[1],r[0]]);
     label([797,156],'n = 8',W,38);
     label([797,250],k<1?'m = 8':'m = 8 + 1',Y,38);
     alpha(k,()=>label([797,344],'8 ≤ 9 ≤ 12',G,40));
   }
   return;
 }
 if(t>=36){
   const p=ring(5,168,o);
   path(closed(p),A,6);
   for(let j=0;j<5;j++)trace([p[j],p[(j+2)%5]],step(36.4+.5*j,37.25+.5*j),j===4?R:A,6);
   nodes(p);label([740,190],'3 × 5 − 6 = 9',W,39);alpha(step(38.4,39.4),()=>label([740,294],'10 > 9',R,48));return;
 }
 const center=[313,301];
 path(closed(orig),L,6);
 for(const k of [0,1]){
   const boundary=orig.map(q=>blend(center,q,k?1.22:.78));
   trace(closed(boundary),step(20+k*2,21.8+k*2),k?Y:A,5);
   boundary.forEach((a,j)=>disk(blend(a,boundary[(j+1)%3],.5),9*step(20.35+j*.5+k*2,20.65+j*.5+k*2),k?Y:A));
 }
 nodes(orig);
 label([745,127],t<32?'n − m + f = 2':'f = 2 − n + m',W,38);
 alpha(step(24,25.5),()=>label([745,216],t<28?'Σ ℓ(F) = 2m':'3f ≤ 2m',A,40));
 alpha(step(32,33.2),()=>label([745,300],'3(2 − n + m) ≤ 2m',A,36));
 alpha(step(34,35.25),()=>label([745,385],'m ≤ 3n − 6',G,44));
 if(t>=28&&t<32)trace(closed(orig),step(28,31.5),G);
})


lesson('outerplanar','바깥 면의 경계에 모든 점을 놓는 조건',`
7 교차 없이 그리면서 모든 점을 바깥 면의 경계에|놓을 수 있는 그래프를 outerplanar graph라 한다.
>7 [prop-8.19 바깥 면에 모두 놓을 수 없는 두 그래프] K₄와 K₂,₃은 둘 다 평면에 교차 없이 그릴 수 있지만,|모든 점을 바깥 면의 경계에 놓을 수는 없다.
6 네 점을 모두 이은 K₄를 만들려면 ac가 더 필요하다.|바깥으로 돌려 그리면 교차를 피할 수 있다.
6 대신 b가 바깥 경계에서 빠진다.|다른 방법으로 그려도 네 점을 모두 남길 수는 없다.
7 [lem-8.16 면의 경계] 2-connected인 평면 그래프의 각 면의 경계는|하나의 cycle이다. K₄는 이 조건을 만족한다.
+7 그 위에 네 점이 모두 있다면 두 대각선은|모두 안에 그려야 하므로 반드시 만난다.`,
({step,t,alpha,trace,path,point,fill,cross,halo})=>{
 const p=[[310,270],[500,159],[690,270],[500,420]];
 const q=curve(p[0],p[2],[198,8],[802,8]);
 path(closed(p));path([p[1],p[3]],A);
 trace(q,step(4,7.4)-step(12,13.5),Y,7);fill([...q,p[1]],Y,.19*(step(7.4,8.5)-step(12,12.7)));
 trace(closed(p),step(0,3.8)-step(4,4.6)+step(13.5,14.6),G);
 trace([...q,p[3],p[0]],step(8,11.4)-step(12,12.7),G);
 trace([p[0],p[2]],step(14.5,15.6),Y,7);
 p.forEach((a,j)=>point(a,j===1&&t>7.5&&t<12?Y:W,'abcd'[j],22));
 halo(p[1],step(8.7,11.9));cross([500,270],step(15.1,15.45));
})
lesson('minors','Subdivision과 minor의 차이',`
7 변의 중간에 차수가 2인 새 점을 원하는 만큼 넣어|얻은 그래프를 원래 그래프의 subdivision이라 한다.
7 새 점에서는 길이 갈라지지 않는다.|이 점을 없애는 것과 두 갈림점을 합치는 것의 차이를 본다.
7 점 삭제, 변 삭제, 축약으로 얻은 그래프가 minor다.|축약은 한 변을 없애고 두 끝을 한 점으로 합친다.
+6 방금 넣은 세 점을 x로 차례로 합치면 원래 그래프다.|따라서 원래 그래프는 이 subdivision의 minor다.
7 축약은 갈림점 x와 y도 합칠 수 있다.|그러면 차수가 4인 점 z가 생긴다.
+7 처음에는 차수가 4인 점이 없었다. 따라서 이 별 모양은|minor로는 얻지만 그 subdivision은 찾을 수 없다.`,
({t,step,point,edge,trace,nodes,label,halo,alpha})=>{
 const k=step(12.45,14),a=[335+165*k,265],b=[665-165*k,265];
 const p=[[153,109],[153,421],[847,109],[847,421]];
 p.forEach((q,j)=>edge(q,j<2?a:b,L,6));
 edge(a,b,Y,8);nodes(p);
 alpha(1-step(7.7,8),()=>trace([a,b],step(4.25,7.2),G,7));
 for(const j of [1,2,3]){
   const start=10+(j-1)*.56,h=step(start,start+.56);
   const r=13*step(.7+j*.7,1.5+j*.7)*(1-h);
   const q=blend(a,b,j*(1-h)/4);
   if(r>0)point(q,Y,'',r);
   if(t<10)halo(q,step(8+(j-1)*.55,8.9+(j-1)*.55),A);
 }
 if(k<.95){point(a,A,'x',25);point(b,A,'y',25);}
 else{p.forEach((q,j)=>trace([a,q],step(14+j*.35,14.6+j*.35),G,7));nodes(p);point([500,265],G,'z',27);}
 label([500,94],t<8?'subdivision':t<14?'minor':'deg(z) = 4',W,36);
})
lesson('kuratowski','Kuratowski 정리와 minor 판정법',`
6 K₅나 K₃,₃의 subdivision인 부분 그래프를|Kuratowski subgraph라 한다.
+7 [thm-8.32 Kuratowski 정리] 그래프가 평면에 교차 없이 그려질 필요충분조건은|Kuratowski subgraph를 하나도 포함하지 않는 것이다.
6 K₃,₃의 아홉 변에 새 점을 하나씩 넣는다.|점의 수는 6에서 15로, 변의 수는 9에서 18로 늘어난다.
7 18은 평면 그래프의 상한 3 × 15 − 6보다 작다.|하지만 두 편의 여섯 점을 잇는 길은 모두 남아 있다.
7 새 점은 차수가 2라서 선은 남기고 점만 지울 수 있다.|교차 없이 그려진다면 K₃,₃도 그릴 수 있어야 한다.
7 이는 불가능하다. Kuratowski 정리에 따르면|역으로 planar가 아니면 이런 부분 그래프가 있다.`,
({t,step,path,trace,point,nodes,label,halo,alpha})=>{
 const p=[[180,87],[180,238],[180,393]],q=[[820,93],[820,278],[820,387]];
 for(let j=0;j<9;j++){
   const a=p[Math.floor(j/3)],b=q[j%3],m=blend(a,b,.218);
   path([a,b],L,5,step(j*.33,j*.33+.8));
   alpha(1-step(11.8,12),()=>trace([a,b],step(8+j*.36,9+j*.36),A,5));
   if(t>=16)trace([a,b],step(16+j*.3,17+j*.3),A,6);
   const u=step(4+j*.27,5+j*.27)-step(12+j*.28,13+j*.28);
   if(u>0)point(m,Y,'',11*u);
 }
 nodes(p,A,17);nodes(q,V,17);
 label([500,458],t<7?'K₃,₃':t<8?'n = 15,  m = 18':t<12?'18 ≤ 3 × 15 − 6':t<16?'K₃,₃':'K₅  /  K₃,₃',W,32);
})
lesson('triangulate','Fáry 정리와 Tutte의 직선 그림',`
6 [thm-8.38 Fáry 정리] 모든 단순 평면 그래프는 변을 모두 선분으로 그리면서|교차가 없도록 점들을 배치할 수 있다.
7 v를 두 이웃 b, c의 평균 위치에 놓으면|이미 그려 둔 변 bc 위에 겹친다.
8 [lem-8.34 삼각분할로 확장] 점이 셋 이상인 단순 평면 그림은 새 점 없이 변만 더해|모든 면을 삼각형으로 만들 수 있다. 여기서는 av를 더한다.
7 [lem-8.35 삼각분할의 연결성] 점이 넷 이상인 단순 평면 삼각분할은 3-connected다.|그래서 다음 Tutte 정리를 적용할 수 있다.
7 [thm-8.36 Tutte 정리] 3-connected인 단순 평면 그래프에서|바깥 경계를 순볼록다각형으로 고정한다.
+8 [thm-8.36 Tutte 정리] 각 내부점을 이웃의 가중평균에 놓는다.|가중치는 미리 양수로 정하고 각 점에서 합이 1이 되게 한다.
+7 [thm-8.36 Tutte 정리] 그러면 내부점의 위치가 유일하게 정해진다.|변을 선분으로 이으면 교차가 없고 모든 면의 경계가 볼록하다.
6 각 이웃이 거리만큼 v를 자기 쪽으로 당기면|세 힘이 균형을 이루는 자리는 세 이웃의 평균이다.
6 세 이웃은 한 직선 위에 있지 않다.|따라서 평균은 삼각형 안에 놓인다.
7 안쪽 점이 여럿이면 이웃의 위치도 미지수다.|그래서 모든 내부점의 평균 조건을 동시에 푼다.
6 보조선 av를 지워도 다른 점의 자리는 그대로다.|그러므로 새로 교차가 생기지 않는다.
7 일반적으로도 먼저 모든 면을 삼각형으로 나눠 그린 뒤|추가한 변만 지우면 원래 그래프의 직선 그림을 얻는다.`,
({t,step,point,edge,path,trace,disk,alpha,label,math,fill,halo})=>{
 const a=[347,94],b=[92,418],c=[602,418],p=[a,b,c];
 const sag=step(4,6.6)-step(8,9.3),pull=step(18.73,19.8);
 const v=blend(blend([266,314],[347,418],sag),[347,310],pull);
 const u=step(.7,3.8),guide=step(9.3,11.5)-step(32,35.5);
 if(t>=28&&t<32){
   const orient=step(28.1,28.8)-step(31.5,32),solve=step(28.85,30.7);
   const u=blend(v,[347,(3*94+8*418)/11],orient*solve);
    
   const other=blend([278,359],[347,(94+10*418)/11],solve);
   fill([u,a,b],A,.12);fill([u,c,a],G,.14);fill([u,b,c],Y,.12);path(closed(p),L,5);
   path([b,u,c],A,6);edge(a,u,Y,6,1,true);
   for(const q of [u,b,c])edge(other,q,V,5,orient);
   p.forEach((q,j)=>point(q,W,'abc'[j],20));point(u,A,'v',19);
   alpha(orient,()=>point(other,V,'w',18));
   alpha(orient,()=>{math([798,212],'v = (a + b + c + w) / 4',A,29);math([798,283],'w = (b + c + v) / 3',V,29);});return;
 }
 if(t>=24&&t<28)p.forEach((q,j)=>fill([v,q,p[(j+1)%3]],palette[j],.13*step(24+j,25+j)));
 for(let j=0;j<3;j++){
   const q=p[j],r=p[(j+1)%3];
   path(curve(q,r,blend([[110,129],[349,478],[607,120]][j],blend(q,r,.5),u)),L,5);
   if(j)path(curve(v,q,blend(j===1?[209,316]:[489,316],blend(v,q,.5),u)),A,6);
 }
 if(guide>0)edge(a,v,Y,6,guide,true);
 p.forEach((q,j)=>{
   if(t>=20&&t<24){const end=blend(v,q,.57*step(20,20.7));edge(v,end,palette[j],7);disk(end,8,palette[j]);}
   if(t>=12&&t<16)halo(q,step(12+j*.83,13.98+j*.83),G);
   if(t>=16&&t<17.28)trace([q,p[(j+1)%3]],step(16+j*.39,16.36+j*.39),G,7);
   halo(q,step(17.3+j*.38,17.97+j*.38),A);
   point(q,W,'abc'[j],20);
 });
 point(v,sag>.9?R:A,'v',21);
 if(t<4)label([798,253],'Fáry',W,40);
 else if(t<8)math([798,253],'(b + c) / 2',W,35);
 else if(t<16)label([798,253],t<12?'triangulation':'3-connected',W,36);
 else if(t<20){
   label([802,149],t<17.28?'바깥 경계 고정':'같은 가중치의 예',L,29);
   alpha(step(17.27,17.72),()=>math([802,249],'v = (a + b + c) / 3',W,33));
   alpha(step(18.74,19.73),()=>label([802,348],'유일한 위치',G,32));
 }else if(t<32)math([798,253],'(a + b + c) / 3',W,32);
 else label([798,253],t<35.5?'보조선 삭제':'직선 그림',G,33);
 if(t>=36){trace(closed(p),step(36,38),G,6);trace([b,v,c],step(38,39.7),G,6);p.forEach((q,j)=>point(q,W,'abc'[j],20));point(v,A,'v',21);}
})

// A running example for tree decompositions.
// The same pentagon and the same choice convention carry into the DP table.
const cyclePoints=ring(5,165,[225,246]);
function pentagon(d,chosen,{visible=5,links=[],tone=A,part=1,rims=[]}={}){
 const {edge,point,disk}=d;
 cyclePoints.forEach((p,j)=>{
   const k=(j+1)%5;
   edge(p,cyclePoints[k],Math.max(j,k)<visible?L:D,Math.max(j,k)<visible?5:3);
   if(links.includes(j+1))edge(p,cyclePoints[k],tone,9,part);
 });
 cyclePoints.forEach((p,j)=>{
   if(rims.includes(j+1))disk(p,32,tone,4);
   point(p,chosen.includes(j+1)?G:j<visible?W:D,j+1,23);
 });
}
lesson('tree-decomp','Tree decomposition과 독립집합',`
7 서로 이웃하지 않는 점들의 집합을 독립집합이라 한다.|오각형에서 부분별로 고른 점들을 합칠 조건을 찾는다.
7 tree decomposition은 각 부분에서 한 선택을|서로 모순 없이 합칠 수 있게 그래프를 나누는 방법이다.
6 한 번에 살펴볼 점들의 집합을 bag이라 한다.|세 bag을 트리의 세 자리에 하나씩 놓는다.
6 모든 점이 적어도 한 bag에 들어가야 한다.|여기서는 2는 A에만, 1은 세 곳에 모두 있다.
6 각 변의 양 끝도 한 bag에서 만나야 한다.|예를 들어 변 3–4는 B에서 확인한다.
6 변 5–1의 두 끝을 함께 담는 곳은 C뿐이다.|C에서 1을 빼면 이 변을 놓친다.
5 그러면 1과 3을 A에서, 5를 C에서 골라도|어느 bag에서도 두 이웃이 함께 보이지 않는다.
5 C에 1을 돌려놓으면 1과 5가 이웃한다는|사실을 확인해 이 선택을 걸러 낼 수 있다.
6 이번에는 가운데 B에서 1을 뺀다.|모든 변은 여전히 어느 한 bag에서 확인된다.
6 A에서는 1과 3, B에서는 3, C에서는 5를 고른다.|각 bag 안에서는 모두 독립집합이다.
5 A와 B가 공유하는 3은 양쪽에서 골랐고,|B와 C가 공유하는 4는 양쪽에서 고르지 않았다.
5 그런데 A에서는 1을 골랐고 C에서는 고르지 않았다.|가운데 B에는 이 차이를 드러낼 1이 없다.
5 세 선택을 합치면 1과 5가 함께 들어간다.|각 부분에서 놓친 충돌이 여기서 드러난다.
6 같은 점이 든 bag들은 트리에서 이어져야 한다.|B에 1을 넣으면 A에서 C까지 1이 이어진다.
6 이제 이웃한 bag끼리만 선택을 맞춰도|A에서 고른 1이 C까지 전해져 5를 막는다.
5 반면 2의 이웃은 1과 3뿐이다.|두 변을 A에서 확인하면 2는 더 필요 없다.
7 점과 변을 모두 담고 같은 점이 든 bag들이 이어지면,|이 트리와 bag들을 tree decomposition이라 한다.
6 분해의 너비는 가장 큰 bag의 크기에서 1을 뺀 값이다.|이 분해의 너비는 3 − 1 = 2다.
6 가능한 분해 중 너비의 최솟값이 treewidth다.|따라서 이 오각형의 treewidth는 2 이하이다.`,
d=>{
 const {i,s,label,point,edge,path,disk,alpha}=d;
 const u=(a=0,b=.72)=>ease((s-a)/(b-a));
 const pos=(j,v)=>[577+(v-1)*78,130+j*110];
 const lostC=i===5?u(.4,.8):i===6?1:i===7?1-u(0,.4):0;
 const lostB=i===8?u(0,.4):i>8&&i<13?1:i===13?1-u(0,.4):0;
 const collision=i===6||i===7||i===12;
 const picked=i<2?[1,3]:collision?[1,3,5]:i===14?[1,3]:[];
 const highlight=[[],[1,2],[],[],[3],[5],[5],[5],[1,2,3,4,5],[],[],[],[5],[],[5],[1,2]][i]||[];
 pentagon(d,picked,{links:highlight,tone:collision?R:A,part:i===5?1-u(.4,.8)*.72:i===14?u(.5,.85):u(),
   rims:i===3?(s<.4?[2]:[1]):i===15?[2]:[]});
 if(i<2){
   if(!i){
     label([718,150],'독립집합',G,36);
     alpha(u(),()=>label([718,240],'{ 1, 3 }',G,52));
     alpha(u(.45,.8),()=>{disk(cyclePoints[4],32,R,4);label([718,356],'5는 1과 이웃한다',R,32);});
   }else{
     label([718,134],'부분 그래프',A,32);
     const row=[[570,256],[718,256],[866,256]];
     path(row,L,5,u());
     row.forEach((p,k)=>alpha(u(k*.18,k*.18+.35),()=>point(p,k===1?W:G,k+1,24)));
     alpha(u(.5,.85),()=>label([718,365],'1과 3은 함께 선택 가능',G,30));
   }
   return;
 }
 const note=['','','A — B — C','점의 포함','3–4는 B에서 확인','5–1을 확인할 곳이 없다','각 bag에서는 독립','C에서 5–1이 충돌','모든 변은 확인 가능','각 bag에서는 독립','공통 부분의 선택이 같다','같은 1에 다른 선택','전체에서는 5–1이 충돌','1이 끊기지 않는다','1을 골랐으므로 5는 제외','2의 두 이웃은 A에 있다','점과 변의 포함 · 연결성','너비 = 3 − 1 = 2','treewidth(C₅) ≤ 2'][i];
 const emphasized=i===3?(s<.4?[2]:[1]):i===15?[1,2,3]:i===4?[3,4]:i===5||i===7?[1,5]:[];
 const via=i===13?u(.38,.85):i===14?u(0,.58):i===16?u(.42,.84):0;
 path([[500,130],[500,350]],D,5,i===2?u():1);
 if(via)path([pos(0,1),pos(1,1),pos(2,1)],i===14?G:A,6,via);
 if(i===10){
   edge(pos(0,3),pos(1,3),G,6,u(0,.4));
   edge(pos(1,4),pos(2,4),A,6,u(.4,.8));
 }
 if(i===11)edge(pos(0,1),pos(2,1),R,4,u(),true);
 [[1,2,3],[1,3,4],[1,4,5]].forEach((row,j)=>{
   const show=i===2?u(j*.23,j*.23+.38):1;
   alpha(show,()=>{
     point([500,130+j*110],A,'ABC'[j],23);
     if(i>=17)alpha(i===17?u(j*.12,j*.12+.36):1,()=>label([954,130+j*110],'3',A,32));
     if((i===4&&j===1)||(i===15&&j===0)||([5,7,14].includes(i)&&j===2)){
       const [a,b]=i===4?[3,4]:i===15?[1,3]:[1,5];
       if(j===2){
         const route=curve(pos(j,1),pos(j,5),[642,428],[824,428]);
         path(route,i===7?R:A,5,i===5?1-lostC:i===14?u(.52,.85):u());
       }else edge(pos(j,a),pos(j,b),A,5,u());
     }
     row.forEach(v=>{
       const p=pos(j,v),hidden=v!==1?0:j===2?lostC:j===1?lostB:0;
       const pick=(i===6||i===7)?[1,3,5].includes(v):i>=9&&i<=13?[[1,3],[3],[5]][j].includes(v):i===14?(v===1&&via>=j/2)||v===3||(v===5&&via<1):false;
       alpha((1-hidden)*(i===9&&pick?u(j*.24,j*.24+.28):1),()=>{
         if(emphasized.includes(v)&&(i===3||j===(i===4?1:i===15?0:2)))disk(p,32,A,4);
         if((i===11&&v===1)||(i===7&&j===2&&v!==4)||(i===14&&v===5&&s>.56))disk(p,32,R,4);
         point(i===2?blend(cyclePoints[v-1],p,show):p,pick?G:W,v,22);
       });
     });
   });
 });
 alpha(u(.3,.7),()=>label([710,451],note,[5,7,11,12].includes(i)?R:A,30));
})

lesson('tw-dp','독립집합의 최대 크기를 표로 계산하기',`
8 [thm-8.41 최대 독립집합의 크기] nice tree decomposition이 주어지면 각 bag에서|선택별 최댓값을 계산해 최대 독립집합의 크기를 구한다.
+6 오각형에서는 이 방법으로 이웃하지 않는 점을|최대 두 개까지 고를 수 있음을 보인다.
6 지금까지 고른 점 중 현재 bag에 남은 집합을 S라 한다.|S가 같으면 선택한 총수가 가장 큰 경우만 남긴다.
6 1, 2, 3을 살핀 뒤 2를 bag에서 뺀다.|2만 골라도, 아무것도 고르지 않아도 S는 공집합이다.
5 2는 앞으로 살필 4나 5와 이웃하지 않는다.|어느 경우든 앞으로 가능한 선택은 같다.
5 따라서 두 경우를 한 줄로 합쳐도 된다.|이미 한 점을 고른 쪽의 값 1을 남긴다.
6 표의 F(S)는 bag 안에서 정확히 S를 골랐을 때|지금까지 고른 점의 최대 개수다.
5 첫 줄에서 S는 공집합이지만 F(S)는 1이다.|bag에서 빠진 2도 총수에 들어간다.
5 1과 3을 모두 고르면 2는 고를 수 없다.|따라서 마지막 줄의 값은 2다.
5 다음 점 4는 3과 이웃한다.|3을 고르지 않은 위 두 줄에서만 4를 더할 수 있다.
6 4를 넣고 3을 빼면 bag에는 1과 4가 남는다.|2만 고른 경우에 4를 더하면 셋째 줄이 된다.
6 1만 남는 둘째 줄에는 1과 3을 고른 경우가 들어간다.|3은 bag에서 빠져도 개수는 2로 남는다.
5 마지막 점 5는 1, 4와 모두 이웃한다.|두 점을 다 뺀 첫 줄만 5를 더할 수 있다.
6 첫 줄은 1에서 2로 늘고 나머지 세 줄은 그대로다.|네 줄의 최댓값이 2이므로 두 점이 최대다.
7 같은 점이 든 bag들은 이어져야 한다. 따라서 2는|이 경로에서 한 번 빠진 뒤에는 다시 나타나지 않는다.
6 모든 변은 두 끝이 함께 든 bag이 필요하다.|따라서 2는 새로 등장하는 4, 5와 이웃할 수 없다.
6 너비가 r이면 한 bag에 점이 최대 r + 1개다.|각 점을 고르거나 빼므로 행 수는 최대 2^(r+1)이다.`,
d=>{
 const {i,s,label,edge,path,point,disk,alpha}=d;
 const u=(a=0,b=.72)=>ease((s-a)/(b-a));
 const rows=i<9?[[2],[1],[3],[1,3]]:[[2],[1,3],[2,4],[1,4]];
 const adding=i===12?u(.07,.52):0;
 const focus=[3,3,0,0,0,0,0,3,0,2,1,0,0][i];
 const chosen=i<2?[1,3]:i<5?[2]:i>=13?[]:i===9&&s<.33?[2]:adding>.5?[2,5]:rows[focus];
 const links=i===3||i===14?[1,2]:i===7?[1,2]:i===8?[3]:i===11?[4,5]:[];
 pentagon(d,chosen,{visible:i<2||i>=11?5:i<8?3:4,links,part:u(),tone:i===11||i===8?R:A,
   rims:i===2||i===6||i===13||i===14?[2]:i===10?[3]:[]});
 const set=vs=>vs.length?'{ '+vs.join(', ')+' }':'∅';
 if(i<2){
   label([710,127],i?'bag = { 1, 3 }':'독립집합',A,33);
   alpha(u(0,.44),()=>label([710,226],i?'S = { 1, 3 }':'{ 1, 3 }',G,44));
   if(!i)[2,4,5].forEach((v,j)=>alpha(u(.22+j*.16,.44+j*.16),()=>disk(cyclePoints[v-1],32,R,4)));
   alpha(u(.4,.84),()=>label([710,339],i?'지금까지 고른 점   2개':'두 점이 최대임을 증명',W,32));
   return;
 }
 if(i<5){
   label([710,80],i===2&&s<.32?'bag = { 1, 2, 3 }':'bag = { 1, 3 }',A,34);
   const col=[508,702,890];
   ['S','고른 점','총수'].forEach((x,k)=>label([col[k],165],x,L,29));
   edge([445,198],[964,198],D,3);
   [[2],[]].forEach((row,j)=>{
     const keep=i===4&&j===1?1-u(0,.5):1;
     alpha(keep,()=>[set(i===2&&s<.32?row:[]),set(row),String(1-j)].forEach((x,k)=>label([col[k],253+j*80],x,k===0?A:W,34)));
   });
   
   if(i===3)[4,5].forEach((v,k)=>alpha(u(.2*k,.2*k+.5),()=>disk(cyclePoints[v-1],32,A,4)));
   if(i===4)alpha(u(.3,.74),()=>label([710,409],'max(1, 0) = 1',G,38));
   return;
 }
 if(i>=13){
   const bags=[[1,2,3],[1,3],[1,3,4],[1,4],[1,4,5]];
   path([[507,73],[507,365]],L,5,u());
   bags.forEach((row,k)=>{
     const y=73+k*73;
     point([507,y],L,'',10);
     row.forEach(v=>{
       const a=v===2?Y:v>3?A:W;
       alpha(i===13&&v!==2?.4:1,()=>point([520+v*73,y],a,v,20));
     });
     if(i===15)alpha(u(k*.08,k*.08+.34),()=>label([938,y],row.length===3?'≤ 8':'≤ 4',A,28));
   });
   alpha(u(.3,.72),()=>label([726,450],['2는 첫 bag에만 있다','2와 4, 5는 만나지 않는다','|bag| ≤ r + 1    →    최대 2^(r+1)행'][i-13],A,29));
   return;
 }
 const bag=i<9?[1,3]:[1,4];
 label([709,52],'bag = '+set(i===9&&s<.33?[1,3]:bag),A,33);
 const col=[508,702,890];
 ['S','고른 점',i===12?'최종 크기':'F(S)'].forEach((x,k)=>label([col[k],119],x,L,28));
 edge([425,152],[977,152],D,3);
 rows.forEach((row,j)=>{
   const y=191+j*67;
   const active=i===5?false:i===8?j<2:i===12?true:i===9&&s<.33?j===0:j===focus;
   const waiting=i===9&&s<.33;
   const actual=waiting?[[2],[1],[3],[1,3]][j]:adding>.5&&j===0?[2,5]:row;
   const shownBag=waiting?[1,3]:bag;
   const vals=[set(actual.filter(v=>shownBag.includes(v))),set(actual),String(actual.length)];
   if(active)alpha(u(0,.5)*.13,()=>edge([452,y],[951,y],G,54));
   if(i===9&&j===2)alpha(Math.sin(Math.PI*u(.16,.52)),()=>d.trace([[425,191],[425,325]],u(.16,.52),G,4));
   vals.forEach((str,k)=>alpha(i===5?u(.13*j,.13*j+.35):1,()=>label([col[k],y],str,active?G:W,32)));
 });
 const text=['bag 안의 선택 · 전체 개수','2를 세어 1개','1과 3을 세어 2개','위 두 줄에만 4를 추가','{ 2 } → { 2, 4 }','3을 빼도 총 2개','첫 줄에만 5를 추가','최댓값    2'][i-5];
 alpha(u(.3,.74),()=>label([700,459],text,A,31));
})

lesson('six-colors','다섯 색 정리와 켐페 사슬',`
7 [thm-8.44 다섯 색 정리] 모든 단순 평면 그래프의 점은 다섯 색 이하로|서로 이웃한 점의 색이 다르도록 칠할 수 있다.
+7 점이 n개이고 n ≥ 3이면 변은 3n − 6개 이하다.|평균 차수가 6보다 작으므로 차수 5 이하인 점 v가 있다.
6 v를 지운 작은 그래프를 먼저 칠한다.|그러면 v의 이웃에 쓰인 색은 많아야 다섯 가지다.
6 여섯 색이면 남는 색을 v에 쓰면 된다.|다섯 색으로는 이웃이 다섯 색을 다 쓴 경우만 문제다.
7 두 색을 쓴 점들만 남겼을 때의 각 연결 성분을|Kempe chain이라 한다. 그림에서는 1과 3만 남긴다.
7 한 사슬 안에서 1과 3을 맞바꿔도 충돌은 없다.|사슬 밖에서 여기에 닿는 점은 두 색을 모두 쓰지 않는다.
+6 따라서 두 이웃이 서로 다른 사슬에 있으면|1을 쓴 이웃 쪽만 바꿔서 v에 쓸 색 1을 비울 수 있다.
7 반대로 1과 3만으로 두 이웃이 이어져 있다면|그 길과 v로 가는 두 변이 고리를 이룬다.
7 2와 4는 고리 안팎에 갈린다. 고리 위에 2와 4가 없고|변은 교차할 수 없으므로 둘은 같은 사슬에 속할 수 없다.
6 따라서 2를 쓴 이웃 쪽에서만 2와 4를 맞바꾼다.|이제 두 이웃이 4를 쓰므로 2가 빈다.
6 빈 색 2로 v를 칠한다. 작은 그래프의 다섯 색칠을|언제나 한 점 더 연장할 수 있으므로 증명이 끝난다.`,
({t,step,trace,edge,path,alpha,point,fill,label,halo,disk})=>{
 const o=[304,282],p=ring(5,143,o,-Math.PI*.9);
 const q=[p[0],[122,67],[486,67],p[2]];
 const separate=t>=12&&t<20,dim=1-.78*(step(12,13.7)-step(16,16.7));
 const spokes=1-step(4,5)+step(8,8.8),swap=step(16.6,17.8),last=step(28,30.4);
 const side=(y,s,c=W,n=34)=>label([751,y],s,c,n);
 const token=(i,k=0)=>point(blend([602+(i-1)*60,265],o,k),i===6?W:palette[i-1],i,22);
 fill([...q,o],A,.13*step(22,23.5));
 alpha(dim,()=>{
  path(closed(p),D);
  alpha(spokes,()=>p.forEach(v=>edge(o,v,D)));
 });
 edge(q[0],q[1]);edge(q[2],q[3]);
 edge(q[1],q[2],L,5,1-step(12,13)+step(20,20.7));
 if(separate){
  trace(q.slice(0,2),step(13.5,14.6),A);
  trace(q.slice(2),step(14.5,15.6),G);
 }
 trace(q,step(20.5,22.1),A);
 trace([p[2],o,p[0]],step(22.1,23.7),A);
 p.forEach((v,j)=>{
  const selected=j===0||j===2;
  alpha(selected?1:dim,()=>{
   point(v,L,'',19);
   alpha(step(5+j*.42,5.65+j*.42),()=>point(v,palette[j],j+1,23));
   if(j===0&&separate)alpha(swap,()=>point(v,G,3,23));
   if(j===1)alpha(last,()=>point(v,V,4,23));
  });
  if(j===1||j===3)halo(v,step(24,27.7),palette[j]);
 });
 for(const j of [1,2]){
  point(q[j],L,'',19);
  alpha(step(5,6.4),()=>point(q[j],j===1?G:A,j===1?3:1,22));
 }
 if(separate)alpha(swap,()=>point(q[1],A,1,22));
 alpha(spokes*dim,()=>point(o,L,'v',23));
 if(t<4){
  halo(o,step(0,2));side(113,'다섯 색 정리',A);
  if(t<2)for(let j=0;j<5;j++)alpha(step(.2*j,.2*j+.6),()=>point([631+j*60,254],palette[j],j+1,22));
  alpha(step(2,2.5),()=>side(209,'m ≤ 3n − 6'));
  alpha(step(2.5,3.2),()=>side(287,'2m/n ≤ 6 − 12/n < 6'));
  alpha(step(3.2,3.9),()=>side(371,'d(v) ≤ 5',G,42));
 }else if(t<12){
  side(155,t<8?'이웃이 쓰는 색':t<10?'여섯 색 중 하나가 남는다':'다섯 색을 모두 쓴 경우',L,29);
  for(let j=0;j<5;j++)alpha(step(5+j*.42,5.65+j*.42),()=>token(j+1));
  if(t>=8&&t<10)token(6,step(8,9.5));
 }else if(separate){
  side(154,'서로 다른 두 사슬',L,30);
  side(251,t<16?'1 — 3     1 — 3':'1 ↔ 3',A,41);
  alpha(step(18,18.7),()=>side(349,'빈 색은 1',G));
  if(t>=18)token(1,step(18.4,19.7));
 }else if(t<28){
  side(148,'1과 3이 이어진 경우',A,31);
  alpha(step(22,23.5),()=>side(238,'길 + 두 변 = 고리'));
  alpha(step(24,25.4),()=>side(339,'안쪽  2      바깥쪽  4',L,31));
 }else{
  side(144,'안쪽 사슬만 교환',L,30);side(227,'2 ↔ 4',V,43);
  alpha(last,()=>side(369,'빈 색은 2',G,32));
  if(t>=32)point(blend([751,297],o,step(32,34.6)),Y,2,23);
 }
})

lesson('kempe-flaw','켐페의 네 색 증명에서 빠진 조건',`
>6 [thm-8.45 네 색 정리] 모든 단순 평면 그래프의 점은 네 색 이하로|서로 이웃한 점의 색이 다르도록 칠할 수 있다.
7 켐페는 두 번의 색 교환으로 이 정리를 증명하려 했다.|첫 교환이 두 번째 교환의 범위를 바꾸는 게 문제다.
+7 두 색만 남겼을 때 한 연결 성분 전체를 바꿔야 한다.|처음에는 오른쪽 두 점만 2와 3으로 이어진다.
6 먼저 왼쪽 사슬에서 2와 4를 맞바꾼다.|왼쪽에서 두 번째 점이 이제 2를 쓴다.
6 오른쪽 끝에서 2와 3을 따라가면|방금 2로 바뀐 점까지 세 점이 한 사슬이다.
6 처음 계획대로 오른쪽 두 점만 바꾸면|가운데 변의 양 끝이 모두 2가 된다.
7 새 사슬 전체를 바꾸면 충돌은 피하지만|처음에 그대로 둘 생각이었던 점까지 3으로 바뀐다.
6 네 색 정리는 참이다. 다만 두 교환을 독립적으로|계획할 수 있다고 가정한 이 논증으로는 증명되지 않는다.`,
({t,step,label,point,edge,path,trace,alpha,disk,halo})=>{
 const p=[[158,245],[386,245],[614,245],[842,245]];
 const k=step(4,6.5),u=step(12,14.5),v=step(16,18.5);
 path(p,L,6);
 trace([p[3],p[2]],step(2,3.6),G,9);
 trace([p[0],p[1]],step(.1,1.2),V,9);
 if(t>=8){
  edge(p[0],p[1],L,10);
  trace([p[3],p[2],p[1]],step(8,11.2),Y,10);
 }
 const clash=step(14.5,15.1)-step(16,16.8);
 alpha(clash,()=>edge(p[1],p[2],R,11));
 const colors=[4,2,3,2];
 p.forEach((q,j)=>{
  point(q,palette[(j<2?[2,4][j]:colors[j])-1],j<2?[2,4][j]:colors[j],31);
  if(j<2)alpha(k,()=>point(q,palette[colors[j]-1],colors[j],31));
  if(j>=2)alpha(u,()=>point(q,j===2?Y:G,j===2?2:3,31));
  if(j===1)alpha(v,()=>point(q,G,3,31));
 });
 function bracket(i,j,y,txt,c){
  const x=p[i][0],z=p[j][0];
  path([[x,y+19],[x,y],[z,y],[z,y+19]],c,4);
  label([(x+z)/2,y-43],txt,c,31);
 }
 if(t<8)bracket(0,1,146,'①   2 ↔ 4',V);
 if(t<12)alpha(step(1,2),()=>bracket(2,3,146,'②   2 ↔ 3',G));
 if(t>=8&&t<12)alpha(step(9.6,11.4),()=>{
  path([[386,322],[386,349],[842,349],[842,322]],Y,4);
  label([614,398],'교환 뒤의 사슬',Y,31);
 });
 if(t>=12&&t<16)bracket(2,3,146,'처음 계획',L);
 alpha(clash,()=>label([500,377],'충돌   2 = 2',R,39));
 if(t>=16){
  bracket(1,3,146,'새 사슬 전체에서  2 ↔ 3',G);
  halo(p[1],step(16.8,19.6),G);
  label([500,373],t<20?'두 번째 점도  2 → 3':'첫 교환 뒤에 사슬을 다시 확인해야 한다',W,30);
 }
})
lesson('five-choosable','점마다 다른 색 목록과 다섯 색 정리',`
7 각 점의 목록에서 한 색씩 골라 이웃끼리 다르게|칠하는 것을 list coloring이라 한다.
+8 [thm-8.47 다섯 색 목록 정리] 단순 평면 그래프의 각 점에 어떤 다섯 색을 주어도|목록 색칠이 가능하다. 이를 5-choosable이라 한다.
+7 바깥은 고리이고 안쪽 면은 모두 삼각형인 경우부터 본다.|경계에서 이웃하지 않는 두 점을 잇는 변이 현이다.
7 현을 따라 둘로 나누고 왼쪽을 먼저 칠한다.|오른쪽도 따로 칠하면 현 양 끝의 색이 맞지 않을 수 있다.
7 그래서 더 강한 명제를 쓴다. 바깥 변 양 끝을 서로 다른|허용색으로 미리 칠해도 나머지를 칠할 수 있다는 것이다.
+6 이때 나머지 바깥 점에는 세 색 이상,|안쪽 점에는 다섯 색 이상만 있으면 충분하다.
6 왼쪽에서 정한 현 양 끝의 색을 오른쪽에 그대로 넘긴다.|오른쪽에서도 이 현은 바깥 변이다.
6 작은 그래프에서 명제가 성립한다고 가정하면|오른쪽을 마저 칠한 뒤 두 색칠을 합칠 수 있다.`,
({t,step,edge,path,fill,alpha,point,disk,label,trace})=>{
 const k=step(4,5.3)-step(17,19.6),colors=[...palette,W];
 for(const d of [-1,1]){
  const x=500+d*116*k,p=[[x,126],[x+d*221,264],[x,402]];
  fill(p,d<0?A:Y,.17*step(2.6,3.5));path(closed(p),L);edge(p[0],p[2],L,5);
  trace([p[0],p[2]],step(3.2,3.95),V,7);
  p.forEach((q,j)=>{
   const c=j===0?A:j===2?Y:d<0?V:G;
   point(q,L,'',22);
   if(t<4){
    const P=[q[0],q[1]+(j===2?48:-48)];
    alpha(1-step(2.6,3.1),()=>{
     const list=colors.filter(h=>h!==(j===0?G:j===2?R:d<0?Y:A));
     list.forEach((h,i)=>disk([P[0]+(i-2)*33,P[1]],11,h));
     const a=j*.28+(d>0&&j===1?.5:0);
     point(blend([P[0]+(list.indexOf(c)-2)*33,P[1]],q,step(a,a+.7)),c,'',12+9*step(a,a+.7));
    });
   }else if(d<0)alpha(step(5.25+j*.29,5.75+j*.29),()=>point(q,c,'',23));
   else if(j===1)alpha(step(16,17),()=>point(q,c,'',23));
   else {
    alpha(step(6.3,7.2)-step(7.8,8.2),()=>point(q,j===0?R:V,'',23));
    if(t>=8&&t<12)point(q,c,'',23);
    if(t>=12)point(blend([500-116*k,q[1]],q,step(12,14.9)),c,'',23);
    alpha(step(7,7.6)-step(7.8,8),()=>label([500,q[1]],'≠',R,42));
   }
  });
 }
 if(t>=8&&t<12){
  // The right-hand triangle with its two prescribed ends.
  alpha(step(9.4,10.2),()=>{
   label([731,451],'안쪽 점',L,25);

   [G,V,R].forEach((h,j)=>disk([892+j*29,264],10,h));
   palette.forEach((h,j)=>disk([858+(j-2)*29,451],10,h));
  });
  label([500,62],'바깥 변 양 끝의 색을 고정',W,29);
 }
 if(t>=12&&t<16)label([500,62],'두 조각이 공유하는 색',L,29);
})
lesson('tait','테이트 정리와 면 색칠의 변환',`
8 [thm-8.48 Tait의 동치] 다리가 없고 모든 점의 차수가 3인 평면 그래프에서는|다음 두 색칠 중 하나가 가능하면 다른 하나도 가능하다.
+8 [thm-8.48 Tait의 동치] 하나는 맞닿은 변을 서로 다르게 세 색으로 칠하는 것이고,|다른 하나는 이웃한 면을 서로 다르게 네 색으로 칠하는 것이다.
+7 한 점에 모인 세 면은 둘씩 변을 공유한다.|따라서 세 면은 모두 다른 색을 쓴다.
7 네 색을 00, 01, 10, 11로 표시한다. 변 양쪽의 면 색을|자리별로 비교해 같으면 0, 다르면 1을 그 변에 쓴다.
+6 예를 들어 01과 10은 두 자리가 다 다르므로|두 면 사이의 변은 11을 받는다.
6 양쪽 면의 색이 다르므로 결과가 00일 수 없다.|변에는 01, 10, 11 세 색만 나타난다.
7 한 면을 기준으로 두 변의 값이 같다면|건너편 두 면의 색도 같다. 두 면이 이웃이므로 모순이다.
+6 따라서 한 점에 닿는 세 변은 모두 다른 색을 받는다.|이것이 올바른 변 색칠이다.`,
({step,edge,fill,label,point,trace,alpha,halo,t})=>{
 const o=[307,255],p=ring(3,197,o),c=[A,Y,V],f=['00','01','10'],e=['10','01','11'];
 const face=ring(3,125,o,-Math.PI/6),side=(y,s,h=W,z=33)=>label([764,y],s,h,z);
 for(let j=0;j<3;j++){
  const r=Array.from({length:35},(_,h)=>orbit(o,197,-Math.PI/2+TAU*(j+h/34)/3));
  fill([o,...r],c[j],.24);
  edge(o,p[j],L);
  alpha(step(4,4.8),()=>label(face[j],f[j],W,37));
  if(t<4)halo(face[j],step(1.8+j*.39,3.1+j*.39),c[j]);
 }
 for(let j=0;j<3;j++){
  const a=[9.3,8,6][j];
  trace([o,p[j]],step(a,a+1.35),c[j],9);
  alpha(step(a+.4,a+1.4),()=>label(j===0?[366,74]:orbit(o,246,-Math.PI/2+j*TAU/3),e[j],c[j],34));
 }
 point(o);
 if(t<4){
  side(172,'면에 네 색',A);side(255,'⇅',L,43);side(337,'변에 세 색',V);
 }else{
  side(102,'면 색의 차이',L,30);
  for(let j=0;j<3;j++){
   const b=[8.8,7.9,5.5][j];
   alpha(step(b,b+.9),()=>side(178+(2-j)*79,f[(j+2)%3]+' ⊕ '+f[j]+' = '+e[j],c[j],35));
  }
  if(t>=12){
   for(const j of [0,2])halo(face[j],step(12.1,14),c[j]);
   halo(o,step(14,15.7),G);
   alpha(step(14,14.8),()=>side(427,'세 변의 색이 모두 다르다',G,27));
  }
 }
})
lesson('discharging','전하의 합으로 찾는 피할 수 없는 배치',`
7 최소 차수가 5 이상인 단순 평면 삼각분할에는|차수 7 이하인 이웃을 가진 차수 5인 점이 반드시 있다.
+7 각 점에 차수에서 6을 뺀 값을 적고 전하라 부른다.|오일러 공식으로 변이 3n − 6개이므로 전하의 합은 −12다.
7 모든 차수 5인 점의 이웃은 차수 8 이상이라고 가정한다.|각 이웃에게서 전하를 1/5씩 받으면 부족한 1이 채워진다.
7 차수 d가 8 이상이면 지출은 많아야 d/5다.|처음 전하 d − 6이 이보다 크므로 음수가 되지 않는다.
+7 차수 6, 7인 점은 줄 필요가 없다. 결국 모든 점의 전하가|0 이상이다. 그러나 주고받아도 전체 합은 여전히 −12다.
7 따라서 차수 5인 점과 차수 7 이하인 이웃이 반드시 있다.|총합을 보존하며 전하를 옮기는 방법이 discharging이다.
7 차수 4 이하인 점이나 방금 찾은 이웃 쌍은 항상 있다.|이런 배치들의 모음을 피할 수 없는 집합이라 한다.`,
({t,step,edge,point,label,alpha,disk,halo})=>{
 const o=[279,250],p=ring(5,164,o),side=(y,s,c=W,z=32)=>label([742,y],s,c,z);
 for(const [i,q] of p.entries()){
  edge(o,q,D,5);
  edge(q,p[(i+1)%5],D,4);
  const a=step(4+i*.56,5.1+i*.56);
  if(a>0&&a<1){
   const m=blend(q,o,a);
   disk(m,21,Y);label(m,'1/5',B,19);
  }
  point(q,L,'',21);
  alpha(step(4,4.7),()=>{disk(q,28,A);label(q,'≥8',B,24);});
  if(t>=8&&t<10)halo(q,step(8,10),A);
 }
 const received=p.filter((q,i)=>t>5.1+i*.56).length;
 disk(o,40,received===5?G:R);label(o,t<2?'5':received===5?'0':received===0?'−1':'−'+(5-received)+'/5',B,27);
 if(t<4){
  side(97,'최소 차수 ≥ 5',L);
  alpha(step(1.9,2.5),()=>side(180,'전하 = 차수 − 6'));
  alpha(step(2.4,3),()=>side(263,'m = 3n − 6'));
  alpha(step(3,3.7),()=>side(346,'2m − 6n = −12',R,37));
 }else if(t<8){
  side(133,'차수 5인 점',L);
  side(240,'−1 + '+received+' × 1/5',W,39);
  alpha(step(7.3,7.9),()=>side(350,'= 0',G,44));
 }else if(t<12){
  side(100,'주는 쪽의 잔액',L);
  side(190,'d ≥ 8',A);
  alpha(step(8.4,9.5),()=>side(267,'d − 6 − d/5 > 0',G,35));
  alpha(step(10,10.6),()=>side(350,'d = 6, 7     지출 0',W,30));
  alpha(step(10.8,11.6),()=>side(426,'전체 합 ≥ 0    모순',R,29));
 }else{
  const q=p[0];
  point(o,W,'5',30);edge(blend(o,q,.2),blend(o,q,.8),G,8,step(12,13));
  disk(q,30,G);label(q,'≤7',B,24);
  side(117,'반드시 나타나는 배치',L,29);
  alpha(step(12,13.8),()=>side(213,'차수 5인 점과 차수 7 이하인 이웃',G,26));
  alpha(step(16,18),()=>{side(291,'또는',L,25);side(366,'차수 4 이하인 점',W,31);});
 }
})
lesson('vizing-lemma','Vizing의 인접 보조정리와 남는 색',`
7 [lem-8.50 Vizing의 인접 보조정리] 최대 차수가 D인 단순 그래프 G의 변을 D색으로|칠할 수 없지만 xy를 지우면 칠할 수 있다고 하자.
+7 [lem-8.50 Vizing의 인접 보조정리] 그러면 x는 y 외에도 차수가 D인 이웃을|적어도 D − d(y) + 1개 가진다.
7 D가 5이고 y의 차수가 3이면, y에 닿는 두 변에|1과 2를 썼을 때 3, 4, 5가 남는다.
7 이 세 색은 모두 x에서 이미 쓰였다.|하나라도 x에서 남았다면 그 색으로 xy를 칠할 수 있다.
7 y부터 시작해 앞선 이웃에서 남는 색의 변을 따라|x의 이웃을 더한다. 이 열을 multifan이라 한다.
+7 끝까지 늘리면 남는 색마다 팬 안에 변이 하나씩 있다.|본문의 색 교환 논증에 따라 이웃별로 남는 색은 다르다.
7 y 외에 팬의 이웃 k개 중 r개는 차수가 5 미만이라 하자.|각각 한 색 이상 남기므로 변 k개에 3 + r색 이상이 필요하다.
7 따라서 나머지 k − r개, 즉 차수 5인 이웃은 적어도 셋이다.|일반적으로 하한은 y에서 남는 D − d(y) + 1색이다.`,
({t,step,trace,edge,point,alpha,disk,label,halo})=>{
 const x=[355,228],y=[666,228],p=[[143,81],[98,228],[143,375]],f=[[854,86],[854,370]];
 edge(x,y,L,5,1,true);
 for(const [j,q]of f.entries()){
  edge(y,q,palette[j],8);point(q);
  point(blend(y,q,.68),palette[j],j+1,19);
 }
 p.forEach((q,j)=>{
  edge(x,q,D,5);trace([x,q],step(8+j*.74,9.1+j*.74),palette[j+2],8);
  point(q,L,'',17);
  halo(q,step(12+j*.35,13.1+j*.35),palette[j+2]);
  alpha(step(20+j*.5,21+j*.5),()=>point(q,G,5,21));
  if(t>=11.8)point(blend(x,q,.52),palette[j+2],j+3,19);
 });
 point(x,W,'x',26);point(y,W,'y',26);
 // For each missing colour a matching spoke belongs to the fan.
 if(t>=14&&t<20){
  const k=step(14,15.5);
  p.forEach((q,j)=>alpha(k,()=>disk(blend(x,q,.52),28,palette[j+2],3)));
 }
 if(t<4){
  label([510,98],'D = 5',L,33);
  alpha(step(2,2.9),()=>label([510,379],'차수 D인 이웃 ≥ D − d(y) + 1',A,31));
 }else{
  for(let j=0;j<3;j++){
   const a=[604+j*62,125],b=blend(x,p[j],.52);
   const u=step(8+j*.74,9.1+j*.74);
   alpha(step(4+j*.55,4.9+j*.55),()=>point(a,palette[j+2],j+3,19));
   if(u>0&&t<11.8)point(blend(a,b,u),palette[j+2],j+3,19);
  }
  if(t<12)label([509,380],t<8?'5 − (3 − 1) = 3':'3, 4, 5 모두 x에서 사용',A,32);
  if(t>=12&&t<16){
   halo(y,step(12,13));
   label([510,378],t<14?'멀티팬의 시작점  y':'남는 색 하나당 서로 다른 변 하나',G,30);
  }
  if(t>=16){
   label([502,366],t<20?'팬의 변 수     k ≥ 3 + r':'차수 5인 이웃     k − r ≥ 3',G,33);
   alpha(step(17,18),()=>label([502,440],t<20?'y에서 3색  +  차수 5 미만인 이웃마다 한 색 이상':'D − d(y) + 1',L,27));
  }
 }
})
lesson('vizing-planar','최대 차수만큼의 색으로 변 칠하기',`
7 [thm-8.51 평면 그래프의 변 색칠] 최대 차수 D가 8 이상인 단순 평면 그래프에서|맞닿은 변을 다르게 칠하는 데 필요한 최소 색 수는 D다.
+7 D색으로 칠할 수 없는 최소 부분 그래프를 가정한다.|각 점에 차수에서 6을 뺀 전하를 준다.
+6 D = 8인 예에서 차수 7인 점 x의 전하는 1이다.|이 점의 지출이 1을 넘지 않는 이유를 살핀다.
7 차수 3인 점 y는 전하가 3 모자라므로|세 이웃에게서 1씩 받는다. 그중 한 이웃이 x다.
7 x에 차수 3인 이웃이 하나 더 있다면 2를 줘야 한다.|xy를 빼면 색칠이 가능하므로 인접 보조정리를 쓸 수 있다.
7 x에는 y 말고도 차수 8인 이웃이 적어도 여섯 있다.|나머지 여섯 자리가 전부 찼으므로 두 번째 지출은 없다.
6 따라서 x는 y에 1만 주고 전하가 0이 된다.|이처럼 보조정리가 전하를 줄 곳의 수를 제한한다.`,
({t,step,point,edge,alpha,label,halo})=>{
 const o=[265,255],p=ring(7,172,o,0),y=p[0],side=(h,s,c=W,z=32)=>label([770,h],s,c,z);
 p.forEach((q,j)=>{
  edge(o,q,D);point(q,L,'',15);
  if(j>0){
   const u=step(12+j*.4,12.66+j*.4);
   alpha(u,()=>point(q,A,8,23));
   if(j===1&&t>=8&&t<12){halo(q,step(8,11.8),R);point(q,R,3,23);}
  }
 });
 for(const [j,h] of [136,374].entries()){
  const q=[552,h],a=step(5+j,6+j);
  alpha(step(4,4.7),()=>{edge(q,y,D);point(q,L,'',16);});
  if(a>0&&a<1)point(blend(q,y,a),G,1,19);
 }
 point(o,W,7,28);
 label([o[0]+18,o[1]-57],'x',W,30,'math');
 alpha(step(4,4.6),()=>{point(y,Y,3,25);label([437,203],'y',W,29,'math');});
 if(t<4){
  side(130,'최대 차수  D ≥ 8',A);
  alpha(step(1.35,2),()=>side(223,'전하 = 차수 − 6',L));
  alpha(step(2.67,3.5),()=>side(328,'x      7 − 6 = 1',G,34));
 }else if(t<8){
  side(142,'차수 3인 이웃  y',Y);
  side(246,'3 − 6 = −3',W,36);
  alpha(step(5,6),()=>side(336,'−3 + '+(t<6?0:t<7?1:2)+' = '+(t<6?'−3':t<7?'−2':'−1'),R,34));
 }else if(t<12){
  side(136,'x의 전하',L);side(236,'1 − 2 = −1',R,37);
  alpha(step(10,11.5),()=>side(338,'xy를 뺀 뒤 보조정리 적용',W,26));
 }else{
  side(128,'차수 8인 이웃',A);side(205,'8 − 3 + 1 = 6',W,36);
  const a=step(16,18.6);
  if(a>0&&a<1)point(blend(o,y,a),G,1,20);
  alpha(a,()=>{side(308,'x     1 − 1 = 0',G);side(383,'y   −1 + 1 = 0',G);});
 }
})
lesson('hadwiger','오각형의 색수와 완전 그래프 minor',`
>8 [conj-ch8-hadwiger Hadwiger 추측] Hadwiger는 비어 있지 않은 그래프의 색수가 t이면|그 그래프가 완전 그래프 Kₜ를 minor로 가진다고 추측했다.
7 이웃한 점을 다르게 칠하는 데 필요한 최소 색 수를|색수 χ(G)라 한다. 오각형은 두 색으로 부족하다.
5 마지막 점에 세 번째 색을 쓰면 된다.|따라서 오각형의 색수는 정확히 3이다.
7 점이나 변의 삭제, 변의 축약으로 얻는 그래프를|minor라 한다. 두 변을 축약하면 삼각형이 된다.
7 완전 그래프 Kᵣ을 minor로 갖는 가장 큰 r을|h(G)라 한다. 삼각형이 생겼으므로 h(C₅) ≥ 3이다.
7 오각형은 삭제와 축약을 거쳐도 최대 차수가 2 이하다.|모든 점의 차수가 3인 K₄는 얻을 수 없다.
6 따라서 오각형에서는 χ(C₅) = h(C₅) = 3이다.|세 색이 필요했고 K₃를 minor로 얻었다.
7 Hadwiger는 모든 비어 있지 않은 그래프 G에서|χ(G) ≤ h(G)가 성립한다고 추측했다.`,
d=>{
 const {i,s,path,point,edge,label,disk,alpha}=d;
 const u=(a=0,b=.75)=>ease((s-a)/(b-a));
 const o=[267,252],p=ring(5,173,o),tri=ring(3,178,o);
 const f=i<2?0:i===2?u(.22,.51):1,g=i<2?0:i===2?u(.53,.82):1;
 const q=p.map((v,j)=>blend(v,tri[[0,1,1,2,2][j]],j<3?f:g));
 path(closed(q),L);
 if(i===2){
   edge(q[1],q[2],Y,9,u(0,.2));
   edge(q[3],q[4],Y,9,u(.32,.51));
 }
 const conflict=i===0?u(.59,.82):i===1?1-u(0,.43):0;
 if(conflict)alpha(conflict,()=>edge(q[4],q[0],R,9));
 q.forEach((v,j)=>{
   point(v,W,'',19);
   if(i<2)alpha(!i?u(j*.13,j*.13+.18):1,()=>point(v,j===4&&i&&s>.25?G:j%2?Y:A,'',23));
 });
 if(conflict)[0,4].forEach(k=>alpha(conflict,()=>disk(q[k],33,R,4)));
 if(i<2){
   label([740,149],'오각형 C₅',L,35);
   [A,Y,G].forEach((c,k)=>alpha(k===2?i===1?u(0,.43):0:i===1?1:u(k*.15,k*.15+.18),()=>disk([679+62*k,237],22,c)));
   alpha(i===0?conflict:u(.3,.75),()=>label([740,337],i?'χ(C₅) = 3':'χ(C₅) > 2',i?G:R,43));
 }else if(i===2){
   label([735,159],'변의 축약',Y,34);
   label([735,258],g===1?'C₅ → C₄ → K₃':f===1?'C₅ → C₄':'C₅',A,42);
   alpha(g,()=>label([735,353],'K₃ minor',G,35));
 }else if(i===4){
   const square=ring(4,113,[736,197],-Math.PI/4);
   path(closed(square),L); edge(square[0],square[2],A,6,u(0,.4));edge(square[1],square[3],A,6,u(.26,.68));
   square.forEach(v=>point(v,W,'',15));
   label([267,423],'최대 차수 2',A,32);
   alpha(u(.38,.8),()=>label([736,423],'K₄의 최대 차수 3',R,32));
 }else{
   alpha(i===3?u(0,.4):1,()=>label(o,'K₃',A,43));
   label([728,168],['완전 그래프 K₃','','오각형에서','Hadwiger 추측'][i-3],L,34);
   alpha(u(.18,.73),()=>label([728,276],i===3?'h(C₅) ≥ 3':i===5?'χ(C₅) = h(C₅) = 3':'χ(G) ≤ h(G)',i===6?A:G,41));
   if(i===6)alpha(u(.52,.86),()=>label([728,372],'색수 t   →   Kₜ minor',L,30));
 }
})
lesson('crossing','K₃,₃의 교차수가 1인 이유',`
7 세 변이 한 점에서 교차하지 않게 평면에 그릴 때|교차점 수의 최솟값을 교차수 cr(G)라 한다.
+7 K₃,₃의 교차수가 1임을 보인다. 이 그림에는 교차점이|세 곳이지만, 그중 두 곳은 없앨 수 있다.
6 보라색 변을 바깥으로 돌리면 교차점이 하나만 남는다.|이 그림으로 cr(K₃,₃) ≤ 1을 얻는다.
6 K₃,₃은 평면 그래프가 아니므로 교차를 피할 수 없다.|어떤 그림에서든 교차점이 하나 이상이다.
5 한 번은 반드시 필요하고 실제로 한 번이면 충분하다.|따라서 cr(K₃,₃) = 1이다.`,
d=>{
 const {i,s,edge,label,point,disk,path,trace,alpha}=d;
 const u=(a=0,b=.72)=>ease((s-a)/(b-a));
 const o=[274,253],p=ring(6,161,o);p[0][0]-=93;
 const detour=[p[0],...Array.from({length:65},(_,k)=>orbit(o,212,-Math.PI/2-.51+(Math.PI+.51)*k/64)),p[3]];
 path(closed(p),L);edge(p[1],p[4],A,6);edge(p[2],p[5],Y,6);
 // At height y from the centre the third chord has x = m*y - 93/2.
 const m=93/322;
 const hits=[-1,1].map(a=>{
   const y=46.5/(m-a*Math.sqrt(3));
   return [o[0]+a*Math.sqrt(3)*y,o[1]+y];
 });
 const removed=i===1?u(0,.24):i>1?1:0;
 alpha(1-removed,()=>edge(p[0],p[3],V,7));
 trace(detour,i===1?u(.15,.74):i>1?1:0,V,7);
 p.forEach((v,j)=>point(v,j%2?Y:A,'',16));
 [...hits,o].forEach((v,j)=>alpha(i===0?u(.5+j*.12,.63+j*.12):j===2?1:1-removed,()=>{
   disk(v,16,B);disk(v,16,R,4);disk(v,5,R);
 }));
 label([733,117],'K₃,₃',W,42);
 if(i===0)alpha(u(.76,.91),()=>label([733,246],'이 그림의 교차점   3개',R,33));
 if(i>=1)alpha(i===1?u(.57,.86):1,()=>label([733,215],'cr(K₃,₃) ≤ 1',V,39));
 if(i>=2)alpha(i===2?u(.16,.66):1,()=>label([733,295],'cr(K₃,₃) ≥ 1',R,39));
 if(i===3)alpha(u(.2,.75),()=>{edge([552,351],[915,351],D,3);label([733,415],'cr(K₃,₃) = 1',G,43);});
})
// One decagon plays both roles. After the five transfers, the very same
// boundary is deleted and recoloured from the lists left by its neighbours.
function tenFace(d){
 const {i,s,path,point,disk,label,alpha,fill,edge}=d;
 const u=(a=0,b=.75)=>ease((s-a)/(b-a));
 const o=[261,251],p=ring(10,142,o),q=ring(5,210,o,-Math.PI*.4);
 const hidden=i===6?u(0,.46):i===7?1-u(0,.31):0;
 const different=i>=9;
 const colour=k=>k%2?A:different&&k===0?Y:G;
 const outside=k=>k===0&&different?G:Y;
 alpha(1-hidden,()=>{
   fill(p,A,.07);
   path(closed(p),L,5);
   q.forEach((v,k)=>{
     const tri=[p[2*k],v,p[2*k+1]];
     fill(tri,Y,i<6?.15:.06);
     path(tri,L,4);
   });
 });
 q.forEach((v,k)=>{
   point(v,W,'',13);
   if(i>=6)alpha(i===6?u(.48,.86):1,()=>point(v,outside(k),'',17));
 });
 if(i<6){
   let paid=0;
   q.forEach((v,k)=>{
     const amount=i===3?u(.14*k,.14*k+.22):i>3?1:0;
     const a=p[2*k],b=p[2*k+1];
     if(i===2||i===3)edge(a,b,Y,7,i===2?u(.14*k,.14*k+.22):1);
     if(amount>0){
       paid++;
       point(blend(o,blend(v,o,.235),amount),Y,'1',15);
     }
   });
   if(i===2)d.trace(closed(p),u(.23,.78),A,6);
   if(i===0)alpha(u(0,.5),()=>label(o,'10-면',A,38));
   else alpha(i===1?u(.25,.43):1,()=>label(o,String(4-paid),paid>4?R:A,52));
   p.forEach((v,k)=>{
     point(v,W,'',10);
     if(i===4||i===5)alpha(u(.06*k,.06*k+.24),()=>disk(v,17,i===4?A:Y,3));
   });
   return;
 }
 if(i===9||i===10){
   edge(p[9],p[0],Y,7);
   label([262,63],'첫 점',W,27);
   label([129,102],'끝 점',W,27);
 }
 p.forEach((v,k)=>{
   const selected=i===8?u(.068*k,.068*k+.16):i===9?(k===0?u(.38,.78):0):i===10?k===0?1:u(.07*(k-1),.07*(k-1)+.19):i>10?1:0;
   alpha(1-hidden,()=>point(v,L,'',11));
   if(i>=7)alpha((1-selected)*(i===7?u(.26+.045*k,.46+.045*k):1),()=>{
     for(const j of [-1,1])point([v[0]+12*j,v[1]],j===-1?A:outside(Math.floor(k/2))===G?Y:G,'',10);
   });
   alpha(selected,()=>point(v,colour(k),'',17));
 });
}
lesson('girth','3색 정리의 핵심 사례와 10-면',`
>6 [thm-8.52 삼각형을 금지한 경우] 삼각형이 없는 모든 단순 평면 그래프는|이웃한 점의 색이 다르도록 세 색 이하로 칠할 수 있다.
8 [thm-8.53 길이 4부터 9까지의 순환을 금지한 경우] 단순 평면 그래프에 길이 4부터 9까지의 순환이 없으면|삼각형이 있어도 세 색 이하로 칠할 수 있다.
8 증명에서 길이 10인 면이 왜 문제인지 살펴본다.|최소 반례에서 점에 2d(v) − 6, 면에 ℓ(F) − 6을 준다.
+8 이 값을 전하라 한다. 차수와 면 길이의 합은 각각 2m이다.|오일러 공식에 따라 전하의 총합은 −12다.
7 삼각형은 세 변 너머의 면에서 전하를 1씩 받는다.|길이가 10인 면은 처음에 전하가 4뿐이다.
6 이 면에 삼각형 다섯 개가 한 변씩 건너 붙어 있으면|전하를 5만큼 보내야 해서 1이 모자란다.
6 차수가 4 이상인 경계점이 있으면 1을 받을 수 있다.|문제는 열 점의 차수가 모두 3일 때다.
7 현을 그으면 길이 4부터 9 사이의 순환이 생긴다.|현이 없으므로 각 점의 바깥 이웃은 하나다.
6 열 점을 지우고 나머지를 세 색으로 칠한다.|가장 작은 반례를 택했으므로 가능하다.
6 각 점에는 바깥 이웃의 색을 뺀 두 색이 남는다.|이 목록에서 색을 고르는 것이 목록 색칠이다.
6 열 점의 목록이 모두 같으면 두 색을 번갈아 쓴다.|짝수 개라서 마지막 색과 첫 색도 다르다.
7 목록이 다른 두 이웃을 처음과 끝으로 잡는다.|첫 점에 끝 점의 목록에 없는 색을 쓴다.
7 긴 쪽으로 돌아가며 직전의 색을 피한다.|끝 점에서는 첫 색이 이미 목록에 없어 막히지 않는다.
6 열 점을 모두 칠할 수 있으므로 이 배치는|가장 작은 반례에 나타나지 않는다.
7 나머지 경우에도 최종 전하가 음수가 아님을 보이면|합이 −12일 수 없다. 이것이 전체 증명의 구조다.`,
d=>{
 const {i,s,label,alpha,edge,point,trace,disk}=d;
 const u=(a=0,b=.75)=>ease((s-a)/(b-a));
 tenFace(d);
 const line=(y,str,c=W,k=1,size=32)=>alpha(k,()=>label([728,y],str,c,size));
 if(i===0){
   line(128,'금지된 순환의 길이',L);
   line(220,'4, 5, 6, 7, 8, 9',R,u(0,.42),42);
   line(350,'세 색이면 충분하다',A,u(.45,.84),34);
 }else if(i===1){
   line(101,'점     2d(v) − 6',A,u(0,.19),35);
   line(175,'면     ℓ(F) − 6',A,u(.21,.4),35);
   line(263,'총합    6m − 6n − 6f',W,u(.51,.68));
   line(341,'= −6(n − m + f)',W,u(.64,.8));
   line(420,'= −12',R,u(.79,.92),42);
 }else if(i===2||i===3){
   line(123,'삼각형    −3 + 3 = 0',Y,i===2?u(0,.4):1);
   line(237,'10-면    10 − 6 = 4',A,i===2?u(.28,.73):1);
   if(i===3)line(352,'4 − 5 = −1',R,u(.62,.88),43);
 }else if(i===4){
   line(104,'차수 ≥ 4인 점이 있으면',L);
   line(193,'−1 + 1 = 0',G,u(0,.34),38);
   line(314,'열 점 모두 차수 3',A,u(.38,.7));
   line(395,'전하    −1',R,u(.6,.85),39);
 }else if(i===5){
   const p=ring(10,98,[734,148]);
   d.path(closed(p),D,4);
   edge(p[0],p[4],R,6,u(0,.28));
   trace(p.slice(0,5),u(.24,.54),R,6);
   d.nodes(p,L,7);
   line(294,'예시    길이 5인 순환',R,u(.32,.58),30);
   line(391,'바깥 이웃    3 − 2 = 1',A,u(.56,.84));
 }else if(i===6||i===7||i===8){
   line(122,i===6?'경계의 열 점 삭제':i===7?'바깥 이웃의 색 제외':'같은 두 색의 목록',A);
   [A,Y,G].forEach((c,j)=>alpha(i===6?u(.42,.82):i===7&&j===1?1-u(.3,.6):i===8&&j===1?0:1,()=>disk([648+80*j,235],25,c)));
   line(357,['나머지는 3색으로 색칠 가능','각 점에 두 색이 남는다','짝수 순환    10 = 2 × 5'][i-6],W,u(.52,.82),30);
 }else if(i===9||i===10){
   [[A,Y],[A,G]].forEach((row,k)=>{
     label([628,137+98*k],k?'끝 점':'첫 점',W,31);
     row.forEach((c,j)=>point([758+70*j,137+98*k],c,'',20));
   });
   alpha(i===9?u(.38,.7):1,()=>disk([828,137],30,Y,4));
   line(365,i===9?'끝 점에는 주황색이 없다':'직전의 색만 피하면 된다',A,u(.4,.76),30);
 }else if(i===11){
   line(162,'열 점을 모두 복원',G,u(0,.42),36);
   line(295,'최소 반례에 없는 배치',W,u(.41,.8));
 }else{
   line(108,'전체 증명의 구조',L);
   line(213,'초기 전하의 합    −12',R,u(0,.34));
   line(298,'최종 전하의 합    ≥ 0',G,u(.25,.64));
   line(398,'총합 보존과 모순',A,u(.55,.85),36);
 }
})

// These conclusions extend the running example to the next claim on the page.
function finish(id,script,draw){
 const film=lessons[id],start=4*film.sceneStarts.length,first=film.draw;
 addScenes(film,script);
 film.draw=d=>d.t<start?first(d):draw(d);
}
finish('k5-k33',`
6 다섯 점을 모두 이은 K₅에서는|다섯 점을 지나는 cycle에 현 다섯이 남는다.
7 한쪽에 현 하나를 그리면 사각형이 남는다.|그 사각형에는 현을 하나만 더 그릴 수 있다.
+7 바깥쪽도 마찬가지다. 안팎에 둘씩 그려도|다섯 번째 현이 남으므로 K₅도 planar가 아니다.`,
({t,step,nodes,trace,label,edge,fill})=>{
 const o=[350,268],p=ring(5,142,o);
 trace(closed(p),step(16,17.4),L);
 for(let j=0;j<5;j++)edge(p[j],p[(j+2)%5],D,4,step(17.5+.33*j,18.1+.33*j)-step(19.6,20),true);
 fill([p[0],p[2],p[3],p[4]],A,.14*(step(20.55,20.9)-step(21.68,22)));
 trace([p[0],p[2]],step(20,20.76),A);trace([p[0],p[3]],step(21,21.7),A);
 for(const j of [-1,1]){
   const q=[p[1],...Array.from({length:51},(_,k)=>orbit(o,197,-Math.PI/2+TAU/5+TAU*2*j*(.04+.92*k/50)/5)),p[(6+2*j)%5]];
   trace(q,step(22+(j+1)*.25,22.65+(j+1)*.25),Y);
 }
 trace([p[2],p[4]],step(23.12,23.78),R);
 nodes(p);label([744,264],t<20?'K₅':t<22?'1 + 1 = 2':'2 + 2 < 5',W,44);
})

finish('outerplanar',`
>7 [lem-8.15 두 점을 잇는 세 길] 같은 두 끝점 외에는 만나지 않는 세 길은 평면을|세 면으로 나눈다. 두 길씩 짝지으면 각 면의 경계가 된다.
7 두 점과 세 점을 서로 잇는 K₂,₃도 2-connected다.|모두 바깥에 놓이려면 길이 5인 cycle이 필요하다.
+7 두 편을 번갈아 지나면 짝수 번 만에 돌아온다.|길이 5는 불가능해 K₂,₃도 outerplanar가 아니다.`,
({step,edge,trace,nodes,label,halo,t})=>{
 const p=[[178,264],[548,264]],q=[[363,105],[363,264],[363,423]];
 for(const a of p)for(const b of q)edge(a,b,L,5,step(16,17.1));
 trace([p[0],q[0],p[1],q[2],p[0]],step(18,19.45),G);
 nodes(p,A,19);nodes(q,Y,19);halo(q[1],step(19.3,20),R);
 label([779,263],t<19.4?'K₂,₃':'4 ≠ 5',W,48);
})
finish('kuratowski',`
7 [thm-8.33 Minor를 이용한 평면성 판정] 그래프가 planar일 필요충분조건은|K₅와 K₃,₃ 중 어느 것도 minor로 갖지 않는 것이다.
+6 이 그림에서는 각 길에서 변을 하나씩 축약하면|K₃,₃이 minor로 남는다.
7 교차 없는 그림에서 변을 따라 두 끝을 합쳐도|교차는 생기지 않는다. 점이나 변을 지워도 마찬가지다.
+7 [prop-8.23 금지된 minor] 따라서 K₅나 K₃,₃을 minor로 가지면 planar가 아니다.|역은 Kuratowski 정리와 앞의 축약에서 따른다.`,
({t,step,path,point,nodes,label,edge,trace,alpha})=>{
 if(t>=24&&t<26){
   const p=[[200,93],[490,93],[490,395],[200,395]],q=blend(p[1],p[0],step(24.25,25.33));
   const pts=[p[0],q,p[2],p[3]];
   path(closed(pts),L,5);edge(p[0],q,Y,7);edge(p[3],p[2],B,7,step(25.36,25.9));
   nodes(pts);label([749,253],t<25.36?'축약':'삭제',A,38);return;
 }
 const a=[[180,87],[180,238],[180,393]],b=[[820,93],[820,278],[820,387]];
 for(let j=0;j<9;j++){
   const p=a[Math.floor(j/3)],q=b[j%3],u=step(22.15+j*.15,22.72+j*.15);
   edge(p,q,A,5);
   if(u<1)point(blend(p,q,.218*(1-u)),Y,'',11*(1-u));
 }
 nodes(a,A,17);nodes(b,V,17);label([500,458],t>=26?'K₅  /  K₃,₃':'K₃,₃',W,34);
})

finish('tait',`
7 거꾸로 변의 세 색에서 면 색을 복원한다. 한 면을 00으로|정한 뒤 변을 건널 때마다 변 색에서 1인 자리를 뒤집는다.
6 한 점을 한 바퀴 돌면 01, 11, 10을 한 번씩 더한다.|각 자리가 두 번씩 뒤집혀 처음 색 00으로 돌아온다.
7 여러 점을 감싸는 폐곡선도 마찬가지다. 안쪽 점들에서|세 색을 더하면 내부 변은 두 번 들어가 사라진다.
7 따라서 한 바퀴 돌 때 더한 변 색의 합은 항상 00이다.|어느 길로 가도 같은 면에는 같은 색이 정해진다.`,
({t,step,edge,fill,label,point,trace,alpha,disk,path})=>{
 const o=[307,255],c=[A,Y,V],side=(y,s,h=W,z=32)=>label([764,y],s,h,z);
 if(t<24){
  const p=ring(3,197,o),face=ring(3,125,o,-Math.PI/6);
  for(let j=0;j<3;j++){
   const r=Array.from({length:35},(_,h)=>orbit(o,197,-Math.PI/2+TAU*(j+h/34)/3));
   alpha(step([16,17.2,19.2][j],[16.8,18.1,20.1][j]),()=>{
    fill([o,...r],c[j],.24);
    label(face[j],['00','01','10'][j],W,37);
   });
   edge(o,p[j],c[j],9);
   label(j===0?[366,74]:orbit(o,246,-Math.PI/2+j*TAU/3),['10','01','11'][j],c[j],34);
  }
  const arc=Array.from({length:97},(_,j)=>orbit(o,70,-Math.PI/6+TAU*j/96));
  trace(arc,(step(16.4,18.3)+step(18.3,20.2)+step(20.2,22.5))/3,G,6);
  point(o);side(98,'면 색 복원',L);
  for(const [j,s] of ['00 ⊕ 01 = 01','01 ⊕ 11 = 10','10 ⊕ 10 = 00'].entries())
   alpha(step(17.2+j*2,18.1+j*2),()=>side(194+j*80,s,c[(j+1)%3],35));
 }else{
  const a=[223,255],b=[391,255],outer=[[78,83],[78,427],[536,83],[536,427]];
  const loop=Array.from({length:97},(_,i)=>[307+206*Math.cos(TAU*i/96),255+126*Math.sin(TAU*i/96)]);
  trace(loop,step(24,25.4),G,5);
  edge(a,b,A,9);
  outer.forEach((q,j)=>{
   edge(j<2?a:b,q,j%2?V:Y,9);
   label([q[0],q[1]+(j%2?35:-35)],j%2?'11':'01',j%2?V:Y,29);
  });
  point(a);point(b);
  for(const [j,q] of [a,b].entries()){
   alpha(step(25+j*.5,25.5+j*.5),()=>label([q[0],204],'10',A,32));
  }
  side(111,'내부 변',L);
  alpha(step(26,27.3),()=>side(191,'10 ⊕ 10 = 00',A));
  alpha(step(28,30),()=>{side(302,'폐곡선이 건넌 변',L,29);side(386,'01 ⊕ 11 ⊕ 11 ⊕ 01 = 00',G,29);});
 }
})
finish('vizing-planar',`
7 다른 차수에서도 지출을 제한하면 모든 점의 최종 전하가|0 이상이다. 차수별 계산은 본문에서 다룬다.
7 그런데 평면 그래프에서는 처음 전하의 합이 음수다.|전하를 옮겨도 합은 같으므로 모순이다.
7 차수가 D인 점에는 서로 다른 D색이 필요하다.|따라서 D가 8 이상이면 필요한 최소 색 수는 정확히 D다.`,
({step,t,label,point,alpha,edge,trace})=>{
 const o=[265,255],p=ring(t<28?7:8,172,o,0);
 if(t<28){
  p.forEach((q,j)=>{edge(o,q,D);point(q,j?A:Y,j?8:3,23);});
  point(o,W,7,28);
  alpha(step(20.3,21.6),()=>label([735,146],'최종 전하의 합 ≥ 0',G,34));
  alpha(step(24,25),()=>label([735,238],'m ≤ 3n − 6',L,33));
  alpha(step(25,26),()=>label([735,317],'2m − 6n ≤ −12',R,37));
  alpha(step(26,27),()=>label([735,407],'같은 총합이므로 모순',R,29));
 }else{
  p.forEach((q,j)=>{
   const c=[...palette,W,'#0e829c','#977119'][j],a=step(28+j*.32,28.6+j*.32);
   edge(o,q,D);trace([o,q],a,c,9);point(q);
   alpha(a,()=>point(blend(o,q,.7),c,j+1,18));
  });
  point(o,W,8,27);
  label([735,155],'한 점에서 만나는 D개의 변',L,28);
  alpha(step(29,30),()=>label([735,252],'최소 D색 필요',W,34));
  alpha(step(30.3,31.4),()=>label([735,361],'χ′(G) = D',G,45));
 }
})
finish('five-choosable',`
7 현이 없으면 미리 칠한 두 점 중 하나의 이웃 v를 지운다.|그 점의 색 1을 피해 v에 쓸 두 색 2와 3을 남겨 둔다.
7 v를 지워 바깥으로 드러난 안쪽 이웃의 목록에서|2와 3을 빼도 세 색이 남는다. 작은 그래프를 먼저 칠한다.
7 v의 다른 바깥 이웃은 3을 썼다. 따라서|남겨 둔 2로 v를 칠하면 모든 이웃과 색이 다르다.
7 점이 셋 이상이면 변을 더해 삼각분할할 수 있다.|다섯 색씩 주어지면 바깥 변 양 끝부터 칠하면 된다.`,
({t,point,edge,path,step,disk,label,alpha,trace,halo})=>{
 const o=[286,264],p=ring(5,173,o),v=p[0],side=(y,s,c=W,z=31)=>label([752,y],s,c,z);
 const gap=step(21.8,23.7)-step(29.4,30.8);
 path(p.slice(1),L);
 for(const q of p.slice(1))edge(o,q,L);
 alpha(1-gap,()=>{path([p[4],v,p[1]],L);edge(o,v,L);});
 trace([p[4],o,p[1]],step(24,25)-step(29,30),G,7);
 p.forEach((q,j)=>{
  if(j===0){
   alpha(1-gap,()=>point(q,L,'v',23));alpha(step(30.4,31),()=>point(q,Y,2,23));
  }else{
   const k=[0,2,0,3,0][j];
   point(q,L,'',20);
   alpha(j>=3?1:step(26.1+j*.35,26.8+j*.35),()=>point(q,palette[k],k+1,23));
  }
 });
 point(o,L,'',20);alpha(step(27,27.8),()=>point(o,R,5,22));
 if(t<32){
  side(91,'v에 남겨 둔 두 색',L);
  [Y,G].forEach((h,j)=>alpha(step(21+j*.5,21.8+j*.5),()=>point([716+72*j,169],h,j+2,22)));
  if(t<28)alpha(step(24,24.7),()=>{
   side(281,'새로 드러난 점의 목록',L,29);
   palette.forEach((c,j)=>alpha(j===1||j===2?1-.87*step(24.7,26):1,()=>point([616+j*68,363],c,j+1,20)));
  });
  else {
   halo(p[1],step(28,29.8),G);
   side(293,'다른 바깥 이웃의 색은 3',G,29);
   alpha(step(29.7,30.7),()=>side(380,'v의 색은 2',Y,35));
  }
 }else{
  side(138,'각 점에 다섯 색 이상',L,30);
  alpha(step(32.7,33.7),()=>{side(246,'바깥 변의 두 색 고정',W,30);halo(p[3],step(33,35),V);halo(p[4],step(33,35),A);});
  alpha(step(34,35),()=>side(359,'5-choosable',G,40));
 }
})
finish('cycle-bond',`
7 쌍대 그래프의 cycle 하나만으로도|그 선을 가로지르는 원래 변들을 자르면 안팎이 갈라진다.
7 따라서 cycle이 여럿이면 일부만 잘라도 된다.|더 줄일 수 없는 bond에는 cycle이 하나뿐이다.
+7 거꾸로 cycle 하나에서 한 변이라도 빼면 cycle이 없다.|더 작은 절단이 없으므로 원래 절단은 bond다.`,
({t,step,edge,nodes,trace,point,path,alpha,fill,label})=>{
 const o=[318,258],p=ring(5,85,o),q=ring(5,199,o),c=ring(5,142,o,-Math.PI/2+Math.PI/5);
 path(closed(p));path(closed(q));fill(c,A,.09);
 const end=step(26,27.4);
 for(let j=0;j<5;j++){
   edge(p[j],q[j],D,4,1,true);
   edge(p[j],q[j],j===0&&end>0?G:Y,6,1-step(22.5,23.9)+(j===0?end:0));
   point(p[j]);point(q[j]);
 }
 trace(closed(c),step(20,22.45)-end/5,A,7);nodes(c,A,11);
 label([751,206],'쌍대 그래프',L,30);
 label([751,290],end>.8?'열린 길':'cycle',A,43);
})

finish('faces',`
8 [lem-8.4 곡선의 양쪽] 단순 닫힌 다각 곡선 C를 따라 충분히 얇은 띠를 두르면|고리 모양이 된다. C를 빼면 왼쪽과 오른쪽 두 조각이 남는다.
7 [lem-8.4 교점 수의 홀짝] C 위에 없는 점 p에서 꼭짓점을 피해 변을 가로지르는|반직선을 그으면 교점 수의 홀짝은 방향에 무관하다.
7 [lem-8.4 교점 수의 홀짝] p를 C에 닿지 않게 옮기면 홀짝은 그대로이고,|변 하나를 가로질러 반대쪽으로 옮기면 홀짝이 바뀐다.`,
({i,s,path,trace,point,edge,label,alpha,disk})=>{
 const p=[[92,76],[248,76],[248,311],[402,311],[402,76],[548,76],[548,419],[92,419]];
 const u=(a,b)=>ease((s-a)/(b-a)),side=(y,msg,c=W)=>label([812,y],msg,c,33);
 if(i===5){
   path(closed(p),D,45,u(0,.4));
   for(const sign of [-1,1]){
     const offsets=[[1,1],[-1,1],[-1,1],[1,1],[1,1],[-1,1],[-1,-1],[1,-1]];
     const q=p.map(([x,y],j)=>[x+offsets[j][0]*12*sign,y+offsets[j][1]*12*sign]);
     path(closed(q),sign>0?A:Y,18,u(.38,.81));
   }
   path(closed(p),W,4);
   trace(closed(p),u(.24,.97),W,4);
   side(119,'곡선 C');
   alpha(u(.42,.74),()=>{side(236,'한쪽 띠',A);side(319,'다른 쪽 띠',Y);});
   return;
 }
 path(closed(p),W,5);
 const x=165+(i===7?166*u(.27,.78):0),q=[x,198];
 const hits=[248,402,548].filter(k=>k>x);
 const arrow=(a,b,c)=>{
   const dir=Math.atan2(b[1]-a[1],b[0]-a[0]);
   edge(a,b,c,4);path([orbit(b,19,dir+2.65),b,orbit(b,19,dir-2.65)],c,4);
 };
 if(i===6){
   arrow(q,[165,12],A);point([165,76],A,'',11);side(126,'1번   ·   홀수',A);
 }
 alpha(i===6?u(.32,.63):1,()=>{
   arrow(q,[648,198],G);
   hits.forEach(k=>point([k,198],G,'',11));
   side(244,hits.length===3?'3번   ·   홀수':'2번   ·   짝수',G);
 });
 if(i===7)alpha(u(.65,.89),()=>side(356,'한 변을 통과',Y));
 point(q,Y,'',12);label([x,244],'p',Y,32,'math');
})

finish('tw-dp',`
8 [thm-8.41 점화식의 출발점] 잎의 빈 bag에서 0으로 시작한다. 독립인 선택만 남기며|점을 넣거나 빼거나 같은 bag에서 두 표를 합친다.
7 [thm-8.41 점을 넣고 뺄 때] 점 v를 넣을 때는 v를 고른 경우에만 1을 더한다.|v를 뺄 때는 고른 경우와 안 고른 경우 중 큰 값을 남긴다.
7 [thm-8.41 두 표를 합칠 때] 같은 bag에서 같은 집합 S를 고른 두 표를 합치면|S가 두 번 세어진다. 두 값의 합에서 S의 크기를 한 번 뺀다.
7 [thm-8.41 루트에서 읽는 값] 이렇게 잎부터 계산하면 루트의 빈 bag에 적힌 값이|그래프 전체에서 고를 수 있는 독립집합의 최대 크기다.
8 [thm-8.41 계산 시간] 점이 n개이고 분해의 너비가 r ≥ 1일 때, 분해 트리의|노드가 O(rn)개이면 계산 시간은 O(2^(r+1) r³ n)이다.`,
({i,s,edge,point,label,alpha,trace})=>{
 const u=(a,b)=>ease((s-a)/(b-a));
 const row=(y,txt,c=W,size=36)=>label([500,y],txt,c,size);
 if(i===16){
   row(75,'잎의 bag = ∅',L);row(191,'F(∅) = 0',A,44);
   const p=[[335,345],[500,345],[665,345]];
   alpha(u(.18,.6),()=>{trace(p,u(.18,.6),L);p.forEach((v,j)=>point(v,j===1?L:G,j+1,26));});
   alpha(u(.59,.88),()=>row(443,'독립인 선택   { 1, 3 }',G,31));
 }else if(i===17){
   const k=u(.47,.69);
   row(71,'점 v를 추가     ·     이전 표 F₁',A,32);
   row(157,'v ∉ S     F(S) = F₁(S)',W,34);
   row(222,'v ∈ S     F(S) = Fᵤ(S ∖ {v}) + 1',G,35);
   alpha(k,()=>{row(332,'점 v를 제거',A,32);row(413,'F(S) = max { F₁(S), Fᵤ(S ∪ {v}) }',W,35);});
 }else if(i===18){
   const a=[240,352],b=[760,352],o=[500,177];
   for(const [q,c] of [[a,A],[b,V]]){trace([q,o],u(0,.54),c);point(q,c,'S',29);}
   point(o,G,'S',29);
   label([240,430],'F₁(S)',A,36);label([760,430],'F₂(S)',V,36);
   row(68,'F(S) = F₁(S) + F₂(S) − |S|',s>.43?G:W,42);
   alpha(u(.43,.79),()=>label([500,303],'중복된 |S|만큼 뺀다',G,29));
 }else if(i===19){
   const p=[[205,374],[205,237],[205,93]];
   trace(p,u(.03,.7),A,7);
   for(const [j,name] of ['잎','표','루트'].entries()){
     point(p[j],j===2?G:A,'',16);label([108,p[j][1]],name,W,31);
   }
   label([648,163],'루트의 bag = ∅',L,36);
   alpha(u(.3,.74),()=>label([648,273],'F(∅) = α(G)',G,47));
   alpha(u(.58,.88),()=>label([648,376],'오각형에서는 2',W,33));
 }else{
   row(81,'너비 r인 분해    ·    한 bag에 최대 r + 1개',L,32);
   alpha(u(0,.25),()=>row(180,'표의 수    O(rn)',A,35));
   alpha(u(.2,.5),()=>row(263,'표마다 최대 2^(r+1)행    ·    한 행에 O(r²)',W,32));
   alpha(u(.5,.82),()=>row(389,'O(2^(r+1) r³ n)',G,47));
 }
})
