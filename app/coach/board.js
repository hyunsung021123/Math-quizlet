// Logical 720 × 432 board. A frame depends on the step, progress and answers only.
export const C = {
  ink:'#192f3c', muted:'#5b707d', light:'#cbd8d9', paper:'#f7f9f8', white:'#ffffff',
  teal:'#007d72', blue:'#3164b1', gold:'#b45b0a', red:'#c64348', violet:'#7550a5',
  mint:'#d8f1e9', sky:'#e1edff', sand:'#ffedd5', rose:'#fbe2e2'
};
const clamp = x => Math.max(0, Math.min(x, 1));
const ease = x => { const t=clamp(x); return t*t*(3-2*t); };
const lerp = (a,b,t) => a+(b-a)*t;
const mix = (p,q,t) => [lerp(p[0],q[0],t),lerp(p[1],q[1],t)];

export function board(ctx) {
  ctx.lineJoin=ctx.lineCap='round';
  function label([x,y],text,color=C.ink,size=25,weight=600,align='center') {
    ctx.font=weight+' '+size+'px "Coach KR", Pretendard, "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", "DejaVu Sans", sans-serif';
    ctx.textAlign=align; ctx.textBaseline='middle'; ctx.fillStyle=color;
    ctx.fillText(String(text),x,y);
  }
  function paint(fill,stroke,width,dashed) {
    if(fill){ctx.fillStyle=fill;ctx.fill();}
    if(stroke && width>0){
      ctx.strokeStyle=stroke;ctx.lineWidth=width;
      if(dashed)ctx.setLineDash([9,8]);
      ctx.stroke();
      if(dashed)ctx.setLineDash([]);
    }
  }
  function path(pts,color=C.ink,width=4,fraction=1,dashed=false) {
    if(fraction<=0||pts.length<2)return;
    ctx.beginPath();ctx.moveTo(...pts[0]);
    if(fraction>=1) {
      for(let i=1;i<pts.length;i++)ctx.lineTo(...pts[i]);
    }else{
      const lengths=pts.map(([x,y],i)=>i?Math.hypot(x-pts[i-1][0],y-pts[i-1][1]):0);
      let left=fraction*lengths.reduce((a,b)=>a+b,0);
      for(let i=1;i<pts.length && left>0;i++){
        const len=lengths[i];
        ctx.lineTo(...(left<len?mix(pts[i-1],pts[i],left/len):pts[i]));
        left-=len;
      }
    }
    paint(null,color,width,dashed);
  }
  function poly(pts,fill=C.mint,stroke=null,width=3) {
    ctx.beginPath();pts.forEach(p=>ctx.lineTo(...p));ctx.closePath();paint(fill,stroke,width);
  }
  function dot(p,fill=C.ink,r=10,name='',textColor=C.white,size=22) {
    if(r<=0)return;
    ctx.beginPath();ctx.arc(...p,r,0,2*Math.PI);paint(fill);
    if(name!=='' && name!=null)label(p,name,textColor,size,700);
  }
  function ring(p,r,color=C.teal,width=3,dashed=false) {
    if(r<=0)return;
    ctx.beginPath();ctx.arc(...p,r,0,2*Math.PI);paint(null,color,width,dashed);
  }
  function box(x,y,w,h,fill=C.white,stroke=null,radius=14,width=2){
    ctx.beginPath();ctx.roundRect(x,y,w,h,radius);paint(fill,stroke,width);
  }
  function fade(a,fn){
    if(a<=0)return;
    ctx.save();ctx.globalAlpha*=clamp(a);fn();ctx.restore();
  }
  return {ctx,C,line:(p,q,...args)=>path([p,q],...args),path,poly,dot,ring,label,box,fade,lerp,mix,ease};
}
export function frame(ctx,lesson,i,t,value,answers) {
  ctx.save();
  ctx.setTransform(ctx.canvas.width/720,0,0,ctx.canvas.height/432,0,0);
  ctx.fillStyle=C.paper;ctx.fillRect(0,0,720,432);
  lesson.draw(board(ctx),i,clamp(t),value,answers);
  ctx.restore();
}
