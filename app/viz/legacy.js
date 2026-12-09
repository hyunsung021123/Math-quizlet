// app/viz/legacy.js — the V1 visualization renderer (viz_core), ported verbatim from V1 index.html.
//
// V2 wraps every V1 `visualization` object as {kind:"legacy", ...V1} and draws it with this file, so the
// ~370 V1 figures render exactly as before. Do NOT "improve" this file: behaviour must stay identical to V1.
// The only changes from V1 are the module wrapper and the export at the bottom (output verified identical to
// V1's buildVizSVG for every V1 figure in data/*.json when ported).
//
// Supported V1 types: zonotope_2d, hyperplane_arrangement_2d, convex_hull_2d, vectors_2d, custom_2d
// (incl. [x,y,z] points, cross/wedge/annulus, axis_labels, camera), identification_polygon_2d, complex_2d,
// torus_2d, cylinder_2d. Authoring reference: pipeline/prompts/system_prompt.md (V1).
//
// Pure: returns an SVG string; no DOM access. Labels are plain text (escaped), never KaTeX.

/* eslint-disable */
/* ---------- 벡터/기하 헬퍼 ---------- */
function _cross(o, a, b){ return (a[0]-o[0])*(b[1]-o[1]) - (a[1]-o[1])*(b[0]-o[0]); }
function _norm(a){ a = a % (2*Math.PI); if(a < 0) a += 2*Math.PI; return a; }
function _escXML(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function _sub2(s){ // x_1 또는 x_{1} → x₁
  var subs='₀₁₂₃₄₅₆₇₈₉';
  return String(s).replace(/_\{?([0-9])\}?/g, function(m,d){ return subs[+d]; });
}

/* ---------- 볼록껍질 (Andrew monotone chain), 반시계 방향 ---------- */
function convexHull(points){
  var pts = points.map(function(p){ return [+p[0], +p[1]]; })
                  .sort(function(a,b){ return a[0]-b[0] || a[1]-b[1]; });
  if(pts.length < 3) return pts;
  var lower=[], i, p;
  for(i=0;i<pts.length;i++){ p=pts[i]; while(lower.length>=2 && _cross(lower[lower.length-2],lower[lower.length-1],p)<=0) lower.pop(); lower.push(p); }
  var upper=[];
  for(i=pts.length-1;i>=0;i--){ p=pts[i]; while(upper.length>=2 && _cross(upper[upper.length-2],upper[upper.length-1],p)<=0) upper.pop(); upper.push(p); }
  lower.pop(); upper.pop();
  return lower.concat(upper);
}

/* ---------- 조노곤(2D 조노토프): 생성벡터 v_i에 대한 Σ[-v_i, v_i] ----------
   구성: 2n개의 모서리 벡터 {±v_i}를 각도순으로 정렬해 tip-to-tail로 이으면
   닫힌 중심대칭 볼록다각형(zonogon)이 된다. 자동 맞춤이 스케일을 처리한다. */
function zonogon(gens){
  var edges=[], k, v;
  for(k=0;k<gens.length;k++){ v=gens[k]; edges.push([+v[0],+v[1]]); edges.push([-v[0],-v[1]]); }
  edges.sort(function(a,b){ return Math.atan2(a[1],a[0]) - Math.atan2(b[1],b[0]); });
  var pts=[], x=0, y=0, e;
  for(k=0;k<edges.length;k++){ e=edges[k]; x+=e[0]; y+=e[1]; pts.push([x,y]); }
  var cx=0, cy=0;
  for(k=0;k<pts.length;k++){ cx+=pts[k][0]; cy+=pts[k][1]; }
  cx/=pts.length; cy/=pts.length;
  return pts.map(function(p){ return [p[0]-cx, p[1]-cy]; });
}

/* ---------- 좌표 자동 맞춤기 (world → pixel, y축 뒤집기) ---------- */
function makeFit(pts, W, H, M){
  var minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity, i, p;
  if(!pts.length){ minX=minY=-1; maxX=maxY=1; }
  for(i=0;i<pts.length;i++){ p=pts[i];
    if(p[0]<minX)minX=p[0]; if(p[0]>maxX)maxX=p[0];
    if(p[1]<minY)minY=p[1]; if(p[1]>maxY)maxY=p[1];
  }
  var wW=maxX-minX, wH=maxY-minY;
  if(wW<1e-9)wW=1; if(wH<1e-9)wH=1;
  var padX=wW*0.10, padY=wH*0.10;
  minX-=padX; maxX+=padX; minY-=padY; maxY+=padY; wW=maxX-minX; wH=maxY-minY;
  var availW=W-2*M, availH=H-2*M;
  var s=Math.min(availW/wW, availH/wH);
  var offX=M+(availW-wW*s)/2, offY=M+(availH-wH*s)/2;
  return {
    s:s, bbox:[minX,minY,maxX,maxY],
    map:function(q){ return [ offX+(q[0]-minX)*s, H-(offY+(q[1]-minY)*s) ]; }
  };
}

/* ---------- SVG 프리미티브 ---------- */
function _n(v){ return (Math.round(v*10)/10); }
function _poly(mp, fill, stroke, sw, dash){
  return '<polygon points="'+mp.map(function(p){return _n(p[0])+','+_n(p[1]);}).join(' ')+
         '" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"'+(dash?' stroke-dasharray="'+dash+'"':'')+' stroke-linejoin="round"/>';
}
function _segEl(a,b,stroke,sw,dash){
  return '<line x1="'+_n(a[0])+'" y1="'+_n(a[1])+'" x2="'+_n(b[0])+'" y2="'+_n(b[1])+
         '" stroke="'+stroke+'" stroke-width="'+sw+'"'+(dash?' stroke-dasharray="'+dash+'"':'')+' stroke-linecap="round"/>';
}
function _dot(p,r,fill,stroke){
  return '<circle cx="'+_n(p[0])+'" cy="'+_n(p[1])+'" r="'+r+'" fill="'+fill+'"'+
         (stroke?' stroke="'+stroke+'" stroke-width="1.2"':'')+'/>';
}
function _text(p,str,fill,anchor,size){
  return '<text x="'+_n(p[0])+'" y="'+_n(p[1])+'" fill="'+fill+
         '" font-family="\'JetBrains Mono\', ui-monospace, monospace" font-size="'+(size||13)+
         '" text-anchor="'+(anchor||'middle')+'">'+_escXML(_sub2(str))+'</text>';
}
/* 화살촉 삼각형만(선분 없이) — 곡선 중간에 방향 표시(등고선 진행 방향 등)를 찍을 때 재사용한다. */
function _arrowHead(tip, ux, uy, color, hs){
  hs = hs || 8;
  var base=[tip[0]-ux*hs, tip[1]-uy*hs], nx=-uy, ny=ux;
  var p1=[base[0]+nx*hs*0.55, base[1]+ny*hs*0.55];
  var p2=[base[0]-nx*hs*0.55, base[1]-ny*hs*0.55];
  return '<polygon points="'+_n(tip[0])+','+_n(tip[1])+' '+_n(p1[0])+','+_n(p1[1])+' '+_n(p2[0])+','+_n(p2[1])+'" fill="'+color+'"/>';
}
function _arrow(a,b,color,sw){
  var dx=b[0]-a[0], dy=b[1]-a[1], L=Math.hypot(dx,dy)||1, ux=dx/L, uy=dy/L, hs=8;
  var base=[b[0]-ux*hs, b[1]-uy*hs];
  return _segEl(a,base,color,sw)+_arrowHead(b,ux,uy,color,hs);
}
function _axes(fit,C,labels){
  var bb=fit.bbox, out=[];
  if(bb[0]<=0 && bb[2]>=0){
    out.push(_segEl(fit.map([0,bb[1]]),fit.map([0,bb[3]]),C.axis,1));
    if(labels && labels.y) out.push(_text(fit.map([0,bb[3]]),labels.y,C.faint,'middle',12));
  }
  if(bb[1]<=0 && bb[3]>=0){
    out.push(_segEl(fit.map([bb[0],0]),fit.map([bb[2],0]),C.axis,1));
    if(labels && labels.x) out.push(_text([fit.map([bb[2],0])[0]+4,fit.map([bb[2],0])[1]+12],labels.x,C.faint,'start',12));
  }
  return out.join('');
}

/* 픽셀 좌표 점열을 지나는 부드러운 곡선(Catmull-Rom → 3차 베지어 변환). closed=true면 닫힌 루프.
   "펜으로 자유롭게 그린 듯한" 곡선(임베딩된 매듭·구불구불한 호모토피 경로 등)이 필요할 때,
   저자는 점만 나열하고 나머지 곡률 계산은 여기서 한다 — 다른 프리미티브와 같은 설계 원칙. */
function _catmullRom2bezier(pts, closed){
  var n=pts.length;
  if(n<2) return '';
  if(n===2) return 'M '+_n(pts[0][0])+' '+_n(pts[0][1])+' L '+_n(pts[1][0])+' '+_n(pts[1][1]);
  function P(i){
    if(closed) return pts[((i%n)+n)%n];
    if(i<0) return pts[0];
    if(i>=n) return pts[n-1];
    return pts[i];
  }
  var d=['M '+_n(pts[0][0])+' '+_n(pts[0][1])];
  var last = closed ? n : n-1;
  for(var i=0;i<last;i++){
    var p0=P(i-1), p1=P(i), p2=P(i+1), p3=P(i+2);
    var c1=[p1[0]+(p2[0]-p0[0])/6, p1[1]+(p2[1]-p0[1])/6];
    var c2=[p2[0]-(p3[0]-p1[0])/6, p2[1]-(p3[1]-p1[1])/6];
    d.push('C '+_n(c1[0])+' '+_n(c1[1])+', '+_n(c2[0])+' '+_n(c2[1])+', '+_n(p2[0])+' '+_n(p2[1]));
  }
  if(closed) d.push('Z');
  return d.join(' ');
}
function _ellipsePts(cx,cy,rx,ry,a0,a1,n){
  n = n||24; var pts=[];
  for(var i=0;i<=n;i++){ var t=a0+(a1-a0)*i/n; pts.push([cx+rx*Math.cos(t), cy+ry*Math.sin(t)]); }
  return pts;
}

/* 고정 카메라 평행(정사) 투영 — 진짜 3D 엔진이 아니라, "3/4 각도에서 본 것처럼" 좌표만 한 번
   돌려서 2D로 내리는 도구다. 회전·원근(거리에 따른 크기 변화)은 없다 — 저자가 [x,y,z] 점을
   주면 여기서 고정된 각도로 눌러 2D 점을 만들고, 그 다음은 기존 2D 파이프라인(bbox, fit.map)을
   그대로 탄다. 가려짐 자동 처리도 없으므로, 뒤에 그릴 것을 앞서 그리는 순서는 저자가 정한다
   (지금 render 순서 = 그리는 순서 = 쌓이는 순서, painter's algorithm을 손으로 하는 셈). */
function _project3(p, cam){
  var az = ((cam && cam.azimuth != null) ? cam.azimuth : 35) * Math.PI/180;
  var el = ((cam && cam.elevation != null) ? cam.elevation : 22) * Math.PI/180;
  var x=+p[0], y=+p[1], z=+p[2]||0;
  var x1 = x*Math.cos(az) + z*Math.sin(az);
  var z1 = -x*Math.sin(az) + z*Math.cos(az);
  var y2 = y*Math.cos(el) - z1*Math.sin(el);
  return [x1, y2];
}

/* ---------- 유형별 렌더러 ---------- */
function _vizZono(viz,W,H,M,C){
  var gens=(viz.generators||[]).map(function(v){return [+v[0],+v[1]];});
  var poly=zonogon(gens);
  var show=viz.show_generators!==false;
  var tips=gens.map(function(v){return [v[0]/2, v[1]/2];});
  var bb=poly.slice(); if(show){ tips.forEach(function(t){bb.push(t);}); bb.push([0,0]); }
  var fit=makeFit(bb,W,H,M), P=[];
  P.push(_axes(fit,C));
  P.push(_poly(poly.map(fit.map), C.primaryFill, C.primary, 2));
  poly.forEach(function(p){ P.push(_dot(fit.map(p),3,C.primary)); });
  if(show){
    var O=fit.map([0,0]);
    tips.forEach(function(t,i){
      var T=fit.map(t);
      P.push(_arrow(O,T,C.amber,2));
      var lbl=(viz.labels&&viz.labels[i])||('v_'+(i+1));
      P.push(_text([T[0]+(T[0]>=O[0]?9:-9), T[1]+(T[1]<=O[1]?-5:13)], lbl, C.amber, T[0]>=O[0]?'start':'end', 13));
    });
    P.push(_dot(O,2.6,C.ink));
  }
  return P.join('');
}

function _vizArr(viz,W,H,M,C){
  var normals=(viz.normals||[]).map(function(n){return [+n[0],+n[1]];});
  var fit=makeFit([[-1.15,-1.15],[1.15,1.15]],W,H,M), P=[];
  var dirs=normals.map(function(n){ return Math.atan2(n[0], -n[1]); }); // 직선 방향 = perp(n)=(-n_y,n_x)
  var Rbig=4;
  if(viz.shade_chambers!==false && normals.length>=2){
    var rset={}; dirs.forEach(function(a){ rset[_norm(a).toFixed(6)]=1; rset[_norm(a+Math.PI).toFixed(6)]=1; });
    var rays=Object.keys(rset).map(Number).sort(function(x,y){return x-y;});
    for(var i=0;i<rays.length;i++){
      var r0=rays[i], r1=(i+1<rays.length)?rays[i+1]:rays[0]+2*Math.PI;
      var O=fit.map([0,0]);
      var A=fit.map([Rbig*Math.cos(r0), Rbig*Math.sin(r0)]);
      var B=fit.map([Rbig*Math.cos(r1), Rbig*Math.sin(r1)]);
      var fill=(i%2===0)?C.chamberA:C.chamberB;
      P.push('<polygon points="'+_n(O[0])+','+_n(O[1])+' '+_n(A[0])+','+_n(A[1])+' '+_n(B[0])+','+_n(B[1])+'" fill="'+fill+'"/>');
    }
  }
  dirs.forEach(function(a){
    var d=[Math.cos(a),Math.sin(a)];
    P.push(_segEl(fit.map([-Rbig*d[0],-Rbig*d[1]]), fit.map([Rbig*d[0],Rbig*d[1]]), C.blue, 1.8));
  });
  dirs.forEach(function(a,i){
    var d=[Math.cos(a),Math.sin(a)], lp=fit.map([1.02*d[0],1.02*d[1]]);
    var lbl=(viz.labels&&viz.labels[i])||('\u2113_'+(i+1));
    P.push(_text(lp, lbl, C.blue, d[0]>=0?'start':'end', 12));
  });
  P.push(_dot(fit.map([0,0]),3,C.ink));
  return P.join('');
}

function _vizHull(viz,W,H,M,C){
  var pts=(viz.points||[]).map(function(p){return [+p[0],+p[1]];});
  var hull=convexHull(pts);
  var fit=makeFit(pts.length?pts:[[-1,-1],[1,1]],W,H,M), P=[];
  P.push(_axes(fit,C));
  if(hull.length>=3) P.push(_poly(hull.map(fit.map),C.primaryFill,C.primary,2));
  else if(hull.length===2) P.push(_segEl(fit.map(hull[0]),fit.map(hull[1]),C.primary,2));
  var hs={}; hull.forEach(function(p){ hs[p[0]+','+p[1]]=1; });
  pts.forEach(function(p,i){
    var on=hs[p[0]+','+p[1]]===1;
    P.push(_dot(fit.map(p), on?4:3, on?C.primary:C.faint));
    var lbl=viz.labels&&viz.labels[i];
    if(lbl){ var q=fit.map(p); P.push(_text([q[0],q[1]-9],lbl,C.ink,'middle',12)); }
  });
  return P.join('');
}

function _vizVec(viz,W,H,M,C){
  var vecs=(viz.vectors||[]).map(function(v){return [+v[0],+v[1]];});
  var pts=(viz.points||[]).map(function(p){return [+p[0],+p[1]];});
  var segs=(viz.segments||[]).map(function(s){return [[+s[0][0],+s[0][1]],[+s[1][0],+s[1][1]]];});
  var bb=[[0,0]]; vecs.forEach(function(v){bb.push(v);}); pts.forEach(function(p){bb.push(p);}); segs.forEach(function(s){bb.push(s[0],s[1]);});
  var fit=makeFit(bb,W,H,M), P=[];
  P.push(_axes(fit,C));
  segs.forEach(function(s){ P.push(_segEl(fit.map(s[0]),fit.map(s[1]),C.primary,2)); });
  var O=fit.map([0,0]);
  vecs.forEach(function(v,i){
    P.push(_arrow(O,fit.map(v),C.amber,2));
    var lbl=(viz.vector_labels&&viz.vector_labels[i])||('v_'+(i+1));
    var T=fit.map(v); P.push(_text([T[0]+7,T[1]-6],lbl,C.amber,'start',13));
  });
  pts.forEach(function(p,i){
    P.push(_dot(fit.map(p),3.5,C.primary));
    var lbl=viz.point_labels&&viz.point_labels[i];
    if(lbl){ var q=fit.map(p); P.push(_text([q[0],q[1]-9],lbl,C.ink,'middle',12)); }
  });
  if(vecs.length) P.push(_dot(O,2.6,C.ink));
  return P.join('');
}

function _vizCustom(viz,W,H,M,C){
  var prims=viz.primitives||[], bb=[];
  // pr.points/from/to/at/center에 [x,y,z]가 오면(길이 3) 고정 카메라로 2D 투영하고, [x,y]는 그대로
  // 둔다 — 기존 2D 콘텐츠는 손댈 필요 없이 그대로 호환된다. viz.camera로 각도 조정 가능.
  function to2(p){ return (p && p.length >= 3) ? _project3(p, viz.camera) : [+p[0], +p[1]]; }
  prims.forEach(function(pr){
    if(pr.points) pr.points.forEach(function(p){bb.push(to2(p));});
    if(pr.from) bb.push(to2(pr.from));
    if(pr.to) bb.push(to2(pr.to));
    if(pr.at) bb.push(to2(pr.at));
    if(pr.center){
      var ex=pr.rx!=null?+pr.rx:(pr.r!=null?+pr.r:(pr.r_outer!=null?+pr.r_outer:1)), ey=pr.ry!=null?+pr.ry:ex;
      var cc=to2(pr.center);
      bb.push([cc[0]-ex,cc[1]-ey]); bb.push([cc[0]+ex,cc[1]+ey]);
    }
  });
  var fit=makeFit(bb.length?bb:[[-1,-1],[1,1]],W,H,M), P=[];
  P.push(_axes(fit,C,viz.axis_labels));
  prims.forEach(function(pr){
    var col=pr.color||C.primary;
    switch(pr.shape){
      case 'polygon': P.push(_poly((pr.points||[]).map(function(p){return fit.map(to2(p));}), pr.fill||C.primaryFill, col, 2, pr.dash)); break;
      case 'polyline': { var mp=(pr.points||[]).map(function(p){return fit.map(to2(p));}); for(var i=0;i+1<mp.length;i++) P.push(_segEl(mp[i],mp[i+1],col,2,pr.dash)); break; }
      case 'curve': {
        var cp=(pr.points||[]).map(function(p){return fit.map(to2(p));});
        P.push('<path d="'+_catmullRom2bezier(cp,!!pr.closed)+'" fill="'+(pr.closed?(pr.fill||'none'):'none')+
               '" stroke="'+col+'" stroke-width="2"'+(pr.dash?' stroke-dasharray="'+pr.dash+'"':'')+' stroke-linecap="round" stroke-linejoin="round"/>');
        // arrow_at: 등고선(contour)이 도는 방향을 표시하는 화살촉. 매끄러운 곡선을 다시 매개변수화하지
        // 않고, 지정한 두 입력점 사이 선분의 중점·방향으로 근사한다 — "이 방향으로 돈다" 표시로 충분.
        var arrowIdx = pr.arrow_at || (pr.arrow ? [Math.max(0, Math.floor((cp.length-(pr.closed?1:2))/2))] : []);
        arrowIdx.forEach(function(i){
          var n=cp.length, a=cp[((i%n)+n)%n], b=cp[((i+1)%n+n)%n];
          var dx=b[0]-a[0], dy=b[1]-a[1], L=Math.hypot(dx,dy)||1;
          P.push(_arrowHead([(a[0]+b[0])/2,(a[1]+b[1])/2], dx/L, dy/L, pr.arrow_color||col, pr.arrow_size||9));
        });
        break;
      }
      case 'ellipse': {
        var ec=fit.map(to2(pr.center)), erx=(pr.rx||1)*fit.s, ery=(pr.ry||pr.rx||1)*fit.s, erot=pr.rotation||0;
        P.push('<ellipse cx="'+_n(ec[0])+'" cy="'+_n(ec[1])+'" rx="'+_n(erx)+'" ry="'+_n(ery)+'"'+
               (erot?' transform="rotate('+erot+' '+_n(ec[0])+' '+_n(ec[1])+')"':'')+
               ' fill="'+(pr.fill||'none')+'" stroke="'+col+'" stroke-width="2"'+(pr.dash?' stroke-dasharray="'+pr.dash+'"':'')+'/>');
        break;
      }
      case 'segment': P.push(_segEl(fit.map(to2(pr.from)),fit.map(to2(pr.to)),col,2,pr.dash)); break;
      case 'arrow': P.push(_arrow(fit.map(to2(pr.from||[0,0])),fit.map(to2(pr.to)),pr.color||C.amber,2)); break;
      case 'point': P.push(_dot(fit.map(to2(pr.at)),pr.r||3.5,col)); break;
      case 'arc': {
        var a0=fit.map(to2(pr.from)), a1=fit.map(to2(pr.to));
        var mx=(a0[0]+a1[0])/2, my=(a0[1]+a1[1])/2;
        var dx=a1[0]-a0[0], dy=a1[1]-a0[1], L=Math.hypot(dx,dy)||1;
        var nx=-dy/L, ny=dx/L, bulge=(pr.bulge==null?0.5:pr.bulge)*Math.max(L,40);
        // self-loop (from == to): draw a small loop using two control points
        var isLoop = Math.abs(dx)<0.5 && Math.abs(dy)<0.5;
        if(isLoop){
          var r=(pr.loop_radius||0.5)*fit.s;
          var cx=a0[0]+r, cy=a0[1]-r;
          P.push('<path d="M '+_n(a0[0])+' '+_n(a0[1])+' C '+_n(cx+r*0.9)+' '+_n(cy-r*0.9)+', '+_n(cx-r*0.9)+' '+_n(cy-r*0.9)+', '+_n(a0[0])+' '+_n(a0[1])+'" fill="none" stroke="'+col+'" stroke-width="2"/>');
          if(pr.arrow) P.push(_dot([a0[0]-2,a0[1]-2*r-2],2.2,col));
        } else {
          var cx2=mx+nx*bulge, cy2=my+ny*bulge;
          var d='M '+_n(a0[0])+' '+_n(a0[1])+' Q '+_n(cx2)+' '+_n(cy2)+' '+_n(a1[0])+' '+_n(a1[1]);
          P.push('<path d="'+d+'" fill="none" stroke="'+col+'" stroke-width="2"'+(pr.dash?' stroke-dasharray="'+pr.dash+'"':'')+'/>');
          if(pr.arrow){
            var t=0.5, qx=(1-t)*(1-t)*a0[0]+2*(1-t)*t*cx2+t*t*a1[0], qy=(1-t)*(1-t)*a0[1]+2*(1-t)*t*cy2+t*t*a1[1];
            var tx=2*(1-t)*(cx2-a0[0])+2*t*(a1[0]-cx2), ty=2*(1-t)*(cy2-a0[1])+2*t*(a1[1]-cy2);
            var tl=Math.hypot(tx,ty)||1; P.push(_arrow([qx-tx/tl*10,qy-ty/tl*10],[qx+tx/tl*2,qy+ty/tl*2],col,2));
          }
        }
        break;
      }
      case 'circle': { var c=fit.map(to2(pr.center)), rr=(pr.r||1)*fit.s; P.push('<circle cx="'+_n(c[0])+'" cy="'+_n(c[1])+'" r="'+_n(rr)+'" fill="'+(pr.fill||'none')+'" stroke="'+col+'" stroke-width="2"'+(pr.dash?' stroke-dasharray="'+pr.dash+'"':'')+'/>'); break; }
      case 'label': P.push(_text(fit.map(to2(pr.at)), pr.text||'', pr.color||C.ink, pr.anchor||'middle', pr.size||13)); break;
      // ×표(극점 표시 등). r는 point과 같은 방식으로 화면 픽셀 크기 — 세계 좌표 스케일과 무관하다.
      case 'cross': {
        var xc=fit.map(to2(pr.at)), xr=pr.r||6, xsw=pr.stroke_width||2.2;
        P.push(_segEl([xc[0]-xr,xc[1]-xr],[xc[0]+xr,xc[1]+xr],col,xsw));
        P.push(_segEl([xc[0]-xr,xc[1]+xr],[xc[0]+xr,xc[1]-xr],col,xsw));
        break;
      }
      // 부채꼴(각도 범위 — 편각 구간, 가지 자름, 부채꼴 영역 등). from/to는 도(degree) 단위,
      // 수학 관례대로 +x축에서 반시계 방향으로 잰다(다른 프리미티브의 세계 좌표계와 동일).
      case 'wedge': {
        var wc=to2(pr.center);
        var wrx=(pr.rx!=null?+pr.rx:(pr.r!=null?+pr.r:1)), wry=(pr.ry!=null?+pr.ry:wrx);
        var wa0=(pr.from==null?0:+pr.from)*Math.PI/180, wa1=(pr.to==null?90:+pr.to)*Math.PI/180;
        var wn=Math.max(8,Math.round(Math.abs(wa1-wa0)/Math.PI*24));
        var arcPts=_ellipsePts(wc[0],wc[1],wrx,wry,wa0,wa1,wn).map(fit.map);
        var wctr=fit.map(wc);
        var wd='M '+_n(wctr[0])+' '+_n(wctr[1])+' L '+arcPts.map(function(p){return _n(p[0])+' '+_n(p[1]);}).join(' L ')+' Z';
        P.push('<path d="'+wd+'" fill="'+(pr.fill||C.primaryFill)+'" stroke="'+col+'" stroke-width="2"'+(pr.dash?' stroke-dasharray="'+pr.dash+'"':'')+'/>');
        break;
      }
      // 뚫린 원판/고리 영역(수렴 영역, 로랑 급수 환형 영역, 특이점 주변 등) — 바깥·안쪽 원 사이를
      // torus_2d와 같은 evenodd 트릭으로 채운다.
      case 'annulus': {
        var nc=to2(pr.center), ro=(pr.r_outer!=null?+pr.r_outer:1), ri=(pr.r_inner!=null?+pr.r_inner:0.4);
        var outerPts=_ellipsePts(nc[0],nc[1],ro,ro,0,2*Math.PI,48).map(fit.map);
        var innerPts=_ellipsePts(nc[0],nc[1],ri,ri,0,2*Math.PI,48).map(fit.map);
        P.push('<path d="'+_catmullRom2bezier(outerPts,true)+' '+_catmullRom2bezier(innerPts,true)+
               '" fill="'+(pr.fill||C.primaryFill)+'" fill-rule="evenodd" stroke="'+col+'" stroke-width="2"'+(pr.dash?' stroke-dasharray="'+pr.dash+'"':'')+'/>');
        break;
      }
    }
  });
  return P.join('');
}

function _outward(p, center, d){ var dx=p[0]-center[0], dy=p[1]-center[1], L=Math.hypot(dx,dy)||1; return [p[0]+dx/L*d, p[1]+dy/L*d]; }

/* 변 동일시 다이어그램 (torus, Klein bottle, RP^2, 구, 뫼비우스 띠 등).
   edge에 label이 없거나 free:true면 "동일시 안 된 실제 경계"로 취급해 화살표·라벨 없이 회색
   점선으로만 그린다 — 뫼비우스 띠(한 쌍만 뒤집어 동일시, 나머지 한 쌍은 자유 경계)가 바로 이 경우다. */
function _vizIdent(viz,W,H,M,C){
  var edges=viz.edges||[], n=edges.length||4, i;
  var rot=(n===4)?Math.PI/4:Math.PI/2;   // 정사각형은 축정렬로
  var pts=[];
  for(i=0;i<n;i++){ var a=rot+2*Math.PI*i/n; pts.push([Math.cos(a),Math.sin(a)]); }
  var fit=makeFit(pts,W,H,M), P=[], O=fit.map([0,0]);
  P.push(_poly(pts.map(fit.map),'rgba(46,67,116,0.05)','#D3D7CC',1));
  var palette=['#2E4374','#B77F27','#3E7D5B','#9B3B7A','#4A6FB0','#B0483C'];
  var lc={}, ci=0;
  edges.forEach(function(e){ if(!e || e.free || !e.label) return; if(!(e.label in lc)){ lc[e.label]=palette[ci%palette.length]; ci++; } });
  for(i=0;i<n;i++){
    var A=fit.map(pts[i]), B=fit.map(pts[(i+1)%n]);
    var e=edges[i]||{};
    if(e.free || !e.label){ P.push(_segEl(A,B,'#B7BCC4',2,'4,3')); continue; }
    var col=lc[e.label]||C.primary, dir=(e.dir==null?1:e.dir);
    P.push(_segEl(A,B,col,3));
    var mx=(A[0]+B[0])/2, my=(A[1]+B[1])/2;
    var vx=B[0]-A[0], vy=B[1]-A[1], vl=Math.hypot(vx,vy)||1; vx/=vl; vy/=vl;
    if(dir<0){ vx=-vx; vy=-vy; }
    P.push(_arrow([mx-vx*8,my-vy*8],[mx+vx*8,my+vy*8],col,3));
    P.push(_text(_outward([mx,my],O,16), e.label, col,'middle',14));
  }
  return P.join('');
}

/* 일반 복합체 (CW / 단체 복합체): 0-셀(vertices), 1-셀(edges; 직선·곡선·자기루프), 2-셀(faces) */
function _vizComplex(viz,W,H,M,C){
  var V=(viz.vertices||[]).map(function(p){return [+p[0],+p[1]];});
  var E=viz.edges||[], F=viz.faces||[];
  var fit=makeFit(V.length?V:[[-1,-1],[1,1]],W,H,M), P=[];
  F.forEach(function(f){
    var idx=f.vertices||f;
    P.push(_poly(idx.map(function(i){return fit.map(V[i]);}), (f.fill||'rgba(46,67,116,0.08)'),'none',0));
  });
  E.forEach(function(e){
    var i=(e.from!=null?e.from:e[0]), j=(e.to!=null?e.to:e[1]);
    var col=e.color||C.primary, a=fit.map(V[i]), b=fit.map(V[j]);
    if(i===j){
      var r=(e.loop_radius||0.35)*fit.s;
      P.push('<path d="M '+_n(a[0])+' '+_n(a[1])+' C '+_n(a[0]+r*1.5)+' '+_n(a[1]-r*2.4)+', '+_n(a[0]-r*1.5)+' '+_n(a[1]-r*2.4)+', '+_n(a[0])+' '+_n(a[1])+'" fill="none" stroke="'+col+'" stroke-width="2"/>');
    } else if(e.arc){
      var mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L,bulge=(+e.arc)*Math.max(L,40)*0.5;
      P.push('<path d="M '+_n(a[0])+' '+_n(a[1])+' Q '+_n(mx+nx*bulge)+' '+_n(my+ny*bulge)+' '+_n(b[0])+' '+_n(b[1])+'" fill="none" stroke="'+col+'" stroke-width="2"/>');
    } else {
      P.push(_segEl(a,b,col,2));
    }
    if(e.label){ var mm=fit.map([(V[i][0]+V[j][0])/2,(V[i][1]+V[j][1])/2]); P.push(_text([mm[0],mm[1]-7],e.label,col,'middle',12)); }
  });
  V.forEach(function(p,idx){
    P.push(_dot(fit.map(p),4,C.primary,'#fff'));
    var lbl=viz.vertex_labels&&viz.vertex_labels[idx];
    if(lbl){ var q=fit.map(p); P.push(_text([q[0]+8,q[1]-8],lbl,C.ink,'start',12)); }
  });
  return P.join('');
}

/* 도넛 모양 토러스 개관도: 바깥/안쪽 테두리 타원 + (선택) 능선(경선)과 관 단면 루프(자오선).
   자오선은 도넛 몸통 바깥쪽 절반은 실선(보이는 면), 구멍 쪽 절반은 점선(가려진 면)으로 그려
   "관을 한 바퀴 도는 고리"라는 입체감을 스키마틱하게 전달한다. */
function _vizTorus(viz,W,H,M,C){
  var R=(viz.R==null?2:+viz.R), r=(viz.r==null?0.8:+viz.r);
  var sq=(viz.squash==null?0.42:+viz.squash);
  var bb=[[-(R+r),-(R+r)*sq],[R+r,(R+r)*sq]];
  var fit=makeFit(bb,W,H,M), P=[];
  function ell(cx,cy,rx,ry,dash,strokeCol){
    var c=fit.map([cx,cy]);
    return '<ellipse cx="'+_n(c[0])+'" cy="'+_n(c[1])+'" rx="'+_n(rx*fit.s)+'" ry="'+_n(ry*fit.s)+
           '" fill="none" stroke="'+(strokeCol||C.primary)+'" stroke-width="2"'+(dash?' stroke-dasharray="5,4"':'')+'/>';
  }
  var rInX=Math.max(R-r,0.05), rInY=rInX*sq;
  // 바깥/안쪽 테두리 사이(도넛 몸통)를 옅게 채워야 "동심원 두 개"가 아니라 "가운데 구멍 뚫린 도넛"으로 읽힌다.
  var outerRing=_ellipsePts(0,0,R+r,(R+r)*sq,0,2*Math.PI,60).map(fit.map);
  var innerRing=_ellipsePts(0,0,rInX,rInY,0,2*Math.PI,60).map(fit.map);
  P.push('<path d="'+_catmullRom2bezier(outerRing,true)+' '+_catmullRom2bezier(innerRing,true)+
         '" fill="'+C.primaryFill+'" fill-rule="evenodd" stroke="none"/>');
  P.push(ell(0,0,R+r,(R+r)*sq));
  P.push(ell(0,0,rInX,rInY));
  if(viz.show_longitude!==false){
    P.push(ell(0,0,R,R*sq));
    if(viz.labels && viz.labels.longitude) P.push(_text(fit.map([0,-R*sq*1.18]), viz.labels.longitude, C.primary,'middle',13));
  }
  if(viz.show_meridian!==false){
    var th=((viz.meridian_angle==null?0:+viz.meridian_angle))*Math.PI/180;
    var cx=R*Math.cos(th), cy=R*sq*Math.sin(th), mrx=r, mry=r*sq;
    function half(a0,a1){ return _ellipsePts(cx,cy,mrx,mry,a0,a1,16).map(fit.map); }
    P.push('<path d="'+_catmullRom2bezier(half(-Math.PI/2,Math.PI/2),false)+'" fill="none" stroke="'+C.amber+'" stroke-width="2"/>');
    P.push('<path d="'+_catmullRom2bezier(half(Math.PI/2,3*Math.PI/2),false)+'" fill="none" stroke="'+C.amber+'" stroke-width="2" stroke-dasharray="5,4"/>');
    if(viz.labels && viz.labels.meridian) P.push(_text(fit.map([cx+mrx*1.6,cy]), viz.labels.meridian, C.amber,'start',13));
  }
  if(viz.mark){
    var mp=fit.map(viz.mark);
    P.push(_dot(mp,4,C.ink));
    if(viz.mark_label) P.push(_text([mp[0],mp[1]-10], viz.mark_label, C.ink,'middle',12));
  }
  return P.join('');
}

/* 원기둥/사상원기둥 개관도: 위쪽 타원(열린 끝, 완전히 보임) + 옆면 두 접선 + 아래쪽 타원
   (몸통에 가려지는 뒤쪽 절반은 점선). mapping cylinder M_f처럼 "위 원판=X, 아래 원판=Y,
   옆면=X×I"로 쓰는 그림이 챕터 0 전반에서 계속 나오므로 이 스키마가 그 자리를 직접 대신한다. */
function _vizCylinder(viz,W,H,M,C){
  var h=(viz.height==null?3:+viz.height), rx=(viz.rx==null?1.2:+viz.rx), ry=(viz.ry==null?0.4:+viz.ry);
  var bb=[[-rx,-ry],[rx,h+ry]];
  var fit=makeFit(bb,W,H,M), P=[];
  var topC=fit.map([0,h]), botC=fit.map([0,0]);
  var rxp=rx*fit.s, ryp=ry*fit.s;
  P.push(_segEl([topC[0]-rxp,topC[1]],[botC[0]-rxp,botC[1]],C.primary,2));
  P.push(_segEl([topC[0]+rxp,topC[1]],[botC[0]+rxp,botC[1]],C.primary,2));
  var backBot=_ellipsePts(botC[0],botC[1],rxp,ryp,Math.PI,2*Math.PI,20);
  var frontBot=_ellipsePts(botC[0],botC[1],rxp,ryp,0,Math.PI,20);
  P.push('<path d="'+_catmullRom2bezier(backBot,false)+'" fill="none" stroke="'+C.primary+'" stroke-width="2" stroke-dasharray="5,4"/>');
  P.push('<path d="'+_catmullRom2bezier(frontBot,false)+'" fill="none" stroke="'+C.primary+'" stroke-width="2"/>');
  (viz.rungs||[]).forEach(function(t){
    var cc=fit.map([0,h*(+t)]);
    P.push('<ellipse cx="'+_n(cc[0])+'" cy="'+_n(cc[1])+'" rx="'+_n(rxp)+'" ry="'+_n(ryp)+'" fill="none" stroke="'+C.faint+'" stroke-width="1.4" stroke-dasharray="3,3"/>');
  });
  P.push('<ellipse cx="'+_n(topC[0])+'" cy="'+_n(topC[1])+'" rx="'+_n(rxp)+'" ry="'+_n(ryp)+'" fill="'+C.primaryFill+'" stroke="'+C.primary+'" stroke-width="2"/>');
  if(viz.top_label) P.push(_text([topC[0],topC[1]-ryp-10], viz.top_label, C.ink,'middle',13));
  if(viz.bottom_label) P.push(_text([botC[0],botC[1]+ryp+16], viz.bottom_label, C.ink,'middle',13));
  if(viz.mark_top){ var u=viz.mark_top[0]||0, v=viz.mark_top[1]||0; P.push(_dot(fit.map([u*rx,h+v*ry]),3.5,C.amber)); }
  if(viz.mark_bottom){ var u2=viz.mark_bottom[0]||0, v2=viz.mark_bottom[1]||0; P.push(_dot(fit.map([u2*rx,v2*ry]),3.5,C.amber)); }
  return P.join('');
}

/* ---------- 진입점 ---------- */
function buildVizSVG(viz){
  var W=520, H=360, M=30;
  var C={ primary:'#2E4374', primaryFill:'rgba(46,67,116,0.10)', amber:'#B77F27', blue:'#3E63A8',
          ink:'#1B2333', faint:'#8A90A3', axis:'#C7CCD6', bg:'#FCFCFA',
          chamberA:'rgba(62,99,168,0.08)', chamberB:'rgba(183,127,39,0.10)' };
  var body='';
  try{
    switch(viz && viz.type){
      case 'zonotope_2d': body=_vizZono(viz,W,H,M,C); break;
      case 'hyperplane_arrangement_2d': body=_vizArr(viz,W,H,M,C); break;
      case 'convex_hull_2d': body=_vizHull(viz,W,H,M,C); break;
      case 'vectors_2d': body=_vizVec(viz,W,H,M,C); break;
      case 'custom_2d': body=_vizCustom(viz,W,H,M,C); break;
      case 'identification_polygon_2d': body=_vizIdent(viz,W,H,M,C); break;
      case 'complex_2d': body=_vizComplex(viz,W,H,M,C); break;
      case 'torus_2d': body=_vizTorus(viz,W,H,M,C); break;
      case 'cylinder_2d': body=_vizCylinder(viz,W,H,M,C); break;
      default: body=_text([W/2,H/2],'지원하지 않는 시각화 유형: '+String(viz&&viz.type),C.faint,'middle',13);
    }
  }catch(e){ body=_text([W/2,H/2],'그림을 그릴 수 없습니다',C.faint,'middle',12); }
  return '<svg viewBox="0 0 '+W+' '+H+'" width="100%" preserveAspectRatio="xMidYMid meet" '+
         'xmlns="http://www.w3.org/2000/svg" role="img" style="display:block">'+
         '<rect x="0.5" y="0.5" width="'+(W-1)+'" height="'+(H-1)+'" rx="12" fill="'+C.bg+'" stroke="#E4E7E0"/>'+
         body+'</svg>';
}

export const LEGACY_TYPES = ['zonotope_2d', 'hyperplane_arrangement_2d', 'convex_hull_2d', 'vectors_2d', 'custom_2d',
  'identification_polygon_2d', 'complex_2d', 'torus_2d', 'cylinder_2d'];

// spec: the V1 object (a `kind:"legacy"` key, if present, is ignored by the V1 code).
export function buildLegacySVG(spec) { return buildVizSVG(spec); }
