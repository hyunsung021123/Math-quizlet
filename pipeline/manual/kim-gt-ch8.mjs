// Hand-built sample unit: Kim, Introduction to Graph Theory (30 Nov), ch. 8 Planar graphs — the whole chapter (§8.1–§8.11; §8.3–§8.4, §8.6–§8.11 added 2026-12-11).
// Style under test (user feedback 2026-12-10): the figure teaches, text is 1–2 lines per step, intuition first,
// the formal statement next, the rigorous proof folded. Coordinates are computed here, not by hand.
//   node pipeline/manual/kim-gt-ch8.mjs   → writes content/kim-gt/ch8.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const R = String.raw;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const r3 = x => Math.round(x * 1000) / 1000;
const pol = (r, deg) => [r3(r * Math.cos(deg * Math.PI / 180)), r3(r * Math.sin(deg * Math.PI / 180))];
const add = (p, q) => [r3(p[0] + q[0]), r3(p[1] + q[1])];
function bez2(A, P, B, k = 16) { // quadratic Bézier samples, endpoints included
  const out = [];
  for (let i = 0; i <= k; i++) { const t = i / k, s = 1 - t; out.push([r3(s * s * A[0] + 2 * s * t * P[0] + t * t * B[0]), r3(s * s * A[1] + 2 * s * t * P[1] + t * t * B[1])]); }
  return out;
}
function bez3(A, P, Q, B, k = 24) {
  const out = [];
  for (let i = 0; i <= k; i++) {
    const t = i / k, s = 1 - t;
    out.push([0, 1].map(j => r3(s * s * s * A[j] + 3 * s * s * t * P[j] + 3 * s * t * t * Q[j] + t * t * t * B[j])));
  }
  return out;
}
function arcPts(r, a0, a1, step = 6) { // polar arc from angle a0 to a1 (degrees, either direction)
  const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / step)), out = [];
  for (let i = 0; i <= n; i++) out.push(pol(r, a0 + (a1 - a0) * i / n));
  return out;
}
const P = (id, at, label, o = {}) => Object.assign({ type: 'point', id, at, label, size: 4.5 }, o);
const S = (id, from, to, o = {}) => Object.assign({ type: 'segment', id, from, to }, o);
const L = (id, points, o = {}) => Object.assign({ type: 'polyline', id, points }, o);
const F = (id, points, o = {}) => Object.assign({ type: 'polygon', id, points, width: 0.01 }, o);
const T = (id, at, text, o = {}) => Object.assign({ type: 'label', id, at, text }, o);
let bn = 0;
const fig = (viz, explains, caption) => Object.assign({ type: 'figure', id: 'f' + (++bn), viz, explains }, caption ? { caption } : {});
const text = (md, o = {}) => Object.assign({ type: 'text', id: 't' + (++bn), md }, o);
const box = (tone, md, o = {}) => Object.assign({ type: 'box', id: 'x' + (++bn), tone, md }, o);
const st = (ref, o = {}) => Object.assign({ type: 'statement', id: 's' + (++bn), ref }, o);
const pf = (ref, o = {}) => Object.assign({ type: 'proof', id: 'p' + (++bn), ref, layer: 'rigor' }, o);
const qn = (prompt, answer, o = {}) => Object.assign({ type: 'question', id: 'q' + (++bn), kind: 'open', prompt, answer }, o);
const tf = (prompt, key, answer) => ({ type: 'question', id: 'q' + (++bn), kind: 'truefalse', prompt, key, answer });

/* ───────────────────────── the running example G (source Figure 8.1) ─────────────────────────
   a=(0,0) b=(1,0) c=(1,1) d=(0,1); e1=ab e2=bc e3=cd e4=da e5=ac; faces F1=abc, F2=acd, F0 outer. */
const A = [0, 0], B = [1, 0], Cc = [1, 1], D = [0, 1];
const F1c = [0.68, 0.3], F2c = [0.32, 0.7], F0c = [-0.62, 0.5];
function exampleG(withFaces = true) {
  return [
    ...(withFaces ? [F('F1', [A, B, Cc], { color: 'accent' }), F('F2', [A, Cc, D], { color: 'blue' })] : []),
    S('e1', 'a', 'b', { label: '$e_1$', labelPos: 's' }), S('e2', 'b', 'c', { label: '$e_2$', labelPos: 'e' }),
    S('e3', 'c', 'd', { label: '$e_3$', labelPos: 'n' }), S('e4', 'd', 'a', { label: '$e_4$', labelPos: 'w' }),
    S('e5', 'a', 'c', { label: '$e_5$', labelPos: 'nw' }),
    P('a', A, '$a$', { labelPos: 'sw' }), P('b', B, '$b$', { labelPos: 'se' }), P('c', Cc, '$c$', { labelPos: 'ne' }), P('d', D, '$d$', { labelPos: 'nw' }),
  ];
}
const faceLabels = () => [T('lF1', [0.74, 0.2], '$F_1$'), T('lF2', [0.26, 0.8], '$F_2$'), T('lF0', [-0.45, 1.25], '$F_0$ (바깥 면)')];
// dual: vertices in faces, one dual edge per primal edge, crossing only that edge
const dualEls = () => {
  const o = { color: 'purple', width: 2, hidden: true };
  return [
    P('D0', F0c, '$F_0^*$', { color: 'purple', size: 6, hidden: true, labelPos: 'w' }),
    P('D1', F1c, '$F_1^*$', { color: 'purple', size: 6, hidden: true, labelPos: 'e' }),
    P('D2', F2c, '$F_2^*$', { color: 'purple', size: 6, hidden: true, labelPos: 'w' }),
    L('d5', bez2(F1c, [0.5, 0.5], F2c, 6), o),
    L('d1', bez3(F1c, [0.6, -0.4], [-0.45, -0.45], F0c), o),
    L('d2', [...bez3(F1c, [1.35, 0.3], [1.45, -0.55], [0.6, -0.72]), ...bez3([0.6, -0.72], [-0.25, -0.88], [-1.05, -0.45], F0c).slice(1)], o),
    L('d4', bez2(F2c, [-0.15, 0.65], F0c, 8), o),
    L('d3', bez3(F2c, [0.5, 1.55], [-0.75, 1.5], F0c), o),
  ];
};

/* ───────────────────────── entities ───────────────────────── */
const E = [];
const ent = (id, kind, label, name, statement, src, extra = {}) => E.push(Object.assign({ id, kind, label, ...(name ? { name } : {}), statement, source: src }, extra));
const steps = (...xs) => ({ steps: xs.map((x, i) => Object.assign({ id: 's' + (i + 1) }, typeof x === 'string' ? { md: x } : x)) });
const s81 = (page) => ({ loc: '§8.1', page });
const s82 = (page) => ({ loc: '§8.2', page });
const s85 = (page) => ({ loc: '§8.5', page });

ent('rem-ch8-drawing', 'remark', 'Convention', '그림과 polygonal arc',
  R`multigraph를 평면에 **그린다**는 것은 서로 다른 vertex를 서로 다른 점으로, 각 edge를 두 끝점을 잇는 곡선으로 보내는 것이다. edge 곡선은 단순하다(loop만 두 끝이 같은 점). 교차는 유한 개이고 모두 횡단적이며, 세 edge가 한 내부점을 공유하지 않고, 어떤 edge도 vertex를 내부점으로 지나지 않는다고 가정한다. planarity 문제에서는 이웃한 edge끼리 교차하지 않는다고 가정해도 된다.

**규약.** 이 장에서 그림의 모든 edge는 **polygonal arc**, 곧 유한 개 선분의 합집합이다. loop는 그 vertex를 지나는 단순 닫힌 다각형이다. 모든 planar multigraph는 면 경계 walk와 각 vertex에서의 edge 순환 순서가 같은 다각 embedding을 가지므로(표준 근사 논증) 잃는 것은 없다. 이 규약 아래에서 다각형에 대한 Jordan curve theorem(정리 8.5)를 plane multigraph의 모든 cycle과 loop에 쓸 수 있다.`, s81(74));
ent('def-8.1', 'definition', 'Definition 8.1', '교차, embedding, planar',
  R`multigraph의 그림에서 두 edge의 **crossing**는 공통 내부점이다. **embedding**은 교차가 없는 그림이다. 평면에 매장되는 multigraph는 **planar**다. planar multigraph의 특정한 plane embedding을 **plane multigraph**라 한다.`, s81(74), { uses: ['rem-ch8-drawing'] });
ent('prop-8.2', 'proposition', 'Proposition 8.2', null, R`$K_5$와 $K_{3,3}$은 planar가 아니다.`, s81(74), {
  uses: ['def-8.1', 'thm-8.5'],
  proof: steps(
    { md: R`$K_5$ 또는 $K_{3,3}$의 그림을 하나 잡고, $C$를 Hamiltonian cycle이라 하자($K_5$에는 5-cycle, $K_{3,3}$에는 6-cycle이 있다). 그림에 교차가 없다면 $C$는 닫힌 곡선으로 그려진다.`, why: R`정리 8.5에 의해 이 닫힌 곡선은 평면을 안쪽과 바깥쪽 두 면으로 나눈다.` },
    { md: R`$C$의 현(chord)은 각각 이 곡선의 안쪽이나 바깥쪽에 그려져야 한다. 두 현의 끝점이 $C$ 위에서 번갈아 나타나면 두 현이 **충돌**한다고 하자. 충돌하는 두 현은 같은 쪽에 그릴 수 없으므로, 하나는 안쪽에, 다른 하나는 바깥쪽에 그려야 한다.`, why: R`같은 쪽에 그린 현 하나는 그쪽 면을 둘로 나누고, 충돌하는 다른 현의 두 끝점은 그 두 조각의 경계에 따로 놓인다. 그러므로 두 번째 현은 첫 번째 현을 건너야 한다.` },
    R`$K_{3,3}$의 6-cycle에는 서로 충돌하는 현이 셋 있다. 안쪽과 바깥쪽에 많아야 하나씩만 둘 수 있으므로 embedding을 완성할 수 없다.`,
    { md: R`$K_5$에서 $C$가 5-cycle이면 현이 다섯 개인데, 어느 쪽에도 많아야 두 개만 들어간다. 따라서 역시 embedding을 완성할 수 없다. 그러므로 두 그래프 모두 planar가 아니다.`, why: R`5-cycle의 두 현은 끝점을 공유하지 않으면 항상 충돌한다. 서로 충돌하지 않는 현 셋은 둘씩 끝점을 공유해야 하는데, 한 vertex에서 나가는 현은 둘뿐이고 현 셋으로 삼각형을 만들 수도 없다.` },
  ) });
ent('def-8.3', 'definition', 'Definition 8.3', '영역, 면, 닫힌·단순 곡선',
  R`집합 $U\subseteq\mathbb R^2$가 **열린집합**이라는 것은 모든 $p\in U$에 대해 $p$에서 충분히 가까운 모든 점이 $U$에 속한다는 뜻이다. **region**은 열린집합 $U$로서 $U$의 임의의 두 점이 $U$ 안의 곡선 위에 놓이는 것이다. plane multigraph의 **face**은 그 vertex와 edge와 서로소인 극대 영역이다. 평면의 곡선은 첫 점과 끝 점이 같으면 **닫혀** 있고, 그 밖에 자기 자신과 만나지 않으면 **단순**하다.`, s81(75), {
  notes: R`유한 개의 edge를 가진 plane multigraph에는 유계가 아닌 면이 정확히 하나 있다. 그림 밖의 두 점 $p,q$는 $p$에서 $q$로 가는 곡선이 모든 vertex와 edge를 피할 수 있을 때, 그리고 그때만 같은 면에 있다.` });
ent('lem-8.4', 'lemma', 'Lemma 8.4', '다각형의 띠와 교차 홀짝성',
  R`$C$를 단순 닫힌 다각 곡선이라 하자.
- (i) $C$의 충분히 얇은 근방은 고리 모양 띠(annular collar)이다. $C$를 제거하면 정확히 두 연결 조각이 남고, $C$에 방향을 주면 이것들은 국소적인 왼쪽과 오른쪽이다.
- (ii) $p\notin C$이고 $p$에서 무한으로 가는 반직선이 $C$의 vertex를 피하며 $C$의 edge와 횡단적으로 만나면, 교점 개수의 홀짝은 반직선의 선택과 무관하다. 이 홀짝은 $\mathbb R^2-C$ 안의 모든 곡선을 따라 일정하고, 짧은 선분이 $C$의 edge 하나를 횡단적으로 건너면 바뀐다.`, s81(75), {
  proof: steps(
    R`(i) $C$의 유한 개 vertex 둘레에 서로소인 작은 원판을, 각 edge 내부 둘레에 얇은 직사각형을 잡는다. 이웃하지 않는 edge는 컴팩트하고 서로소이므로, 원판과 직사각형이 정해진 이웃 순서로만 만나도록 고를 수 있다. 각 원판에서 두 직사각형은 굽은 띠로 이어진다. 이 조각들을 모두 붙이면 원통과 homeomorphic인 띠가 되고, 그 두 쪽이 국소적인 왼쪽과 오른쪽 조각이다.`,
    R`(ii) 허용되는 반직선 하나를 $p$ 둘레로 연속적으로 돌린다. 교점 개수는 반직선이 $C$의 vertex를 지날 때만 바뀐다. 그때 교점 두 개가 생기거나 사라지거나, 교점 하나가 한 edge에서 이웃 edge로 옮겨 간다. 따라서 개수는 0 또는 2만큼 변하고 홀짝은 그대로다.`,
    R`$p$를 $C$를 피하는 곡선을 따라 조금 움직이면, 반직선을 아주 조금 흔든 뒤에도 횡단적 교점이 보존된다. 한 edge를 횡단적으로 건너면 교점이 정확히 하나 생기거나 사라지므로 홀짝이 뒤집힌다.`,
  ) });
ent('thm-8.5', 'theorem', 'Theorem 8.5', '다각형에 대한 Jordan curve theorem',
  R`단순 닫힌 다각 곡선 $C$는 평면을 정확히 두 면으로 나눈다. 하나는 유계이고 하나는 유계가 아니며, $C$는 두 면 모두의 경계이다.`, s81(75), {
  uses: ['lem-8.4'],
  proof: steps(
    { md: R`띠의 두 조각은 교차 홀짝이 서로 반대이므로, 보조정리 8.4에 의해 $\mathbb R^2-C$ 안의 어떤 곡선도 둘을 잇지 못한다. 따라서 여집합에는 connected component가 적어도 둘 있다.`, why: R`8.4(i)의 두 조각은 edge 하나를 사이에 두고 마주 보므로 8.4(ii)에 의해 홀짝이 다르고, 홀짝은 $C$를 피하는 곡선을 따라 일정하다.` },
    R`거꾸로 $p\notin C$를 잡자. $C$는 컴팩트하므로 $p$에서 $C$까지의 최단 선분이 있다. 그 내부는 $C$를 피하고 마지막 부분은 띠의 두 조각 중 하나로 들어간다(가장 가까운 점이 vertex인 경우는 무해한 섭동으로 처리한다). 따라서 $p$는 여집합 안에서 띠 조각 하나와 이어진다. 각 띠 조각은 연결되어 있으므로 여집합의 connected component는 많아야 둘이고, 결국 정확히 둘이다.`,
    R`충분히 큰 원은 $C$를 피하므로 그 원을 포함하는 성분은 유계가 아니다. 더 구체적으로 $C$를 내부에 포함하는 닫힌 원판을 잡으면, 원판의 연결된 바깥은 그 유계가 아닌 성분에 들어가므로 다른 성분은 원판 안에 있어 유계이다. $C$의 모든 점은 띠의 두 조각의 점들과 얼마든지 가까우므로 두 성분 모두의 경계 위에 있다. $C$ 밖의 점은 자기 성분 안에 작은 원판을 가지므로 어느 경계에도 있지 않다. 따라서 두 경계는 정확히 $C$이다.`,
  ) });
ent('def-8.6', 'definition', 'Definition 8.6', 'dual graph',
  R`plane multigraph $G$의 **dual** $G^*$는 vertex가 $G$의 면에, edge가 $G$의 edge에 대응하는 plane multigraph다. $e\in E(G)$에 대응하는 edge $e^*\in E(G^*)$는 $e$의 양쪽에 있는 면들에 대응하는 vertex를 잇는다. 같은 면이 양쪽에 있으면 $e^*$는 loop이다.

$G^*$의 embedding은 $G$의 각 면 $X$에 대한 dual vertex $x$를 $X$의 내부에 둔다. $X$의 경계에 edge $e$가 나타날 때마다, $X$ 안에서 $x$로부터 $e$ 위의 한 점까지 가는 곡선을 그리되 이 곡선들은 서로 교차하지 않게 한다. $e$로 가는 곡선이 $e$의 다른 쪽에서 온 곡선과 $e$ 위의 같은 점에서 만나 dual edge $e^*$를 이룬다.`, s81(76), {
  notes: R`그러면 $G^*$는 plane multigraph이고, $G$의 각 면에는 $G^*$의 vertex가 하나씩 있으며, embedding에서 $G^*$의 각 edge는 대응하는 $G$의 edge만 건넌다. $(G^*)^*$가 $G$와 isomorphic일 필요충분조건은 $G$가 connected라는 것임을 보일 수 있다. connected graph에서 각 면의 경계는 closed walk다.` });
ent('def-8.7', 'definition', 'Definition 8.7', 'face length',
  R`plane multigraph $G$에서 면의 **길이**는 그 면의 경계를 이루는 closed walk(들)의 길이의 합이다.`, s81(76));
ent('prop-8.8', 'proposition', 'Proposition 8.8', null,
  R`$\ell(F)$를 edge가 $m$개인 plane multigraph $G$의 면 $F$의 길이라 하면 $2m=\sum_F \ell(F)$이다.`, s81(76), {
  uses: ['def-8.6', 'def-8.7'],
  proof: steps(R`face length는 dual vertex의 degree와 같다. $|E(G)|=|E(G^*)|$이므로 handshake lemma(degree-sum formula)를 $G^*$에 적용하면 된다.`) });
ent('def-8.9', 'definition', 'Definition 8.9', 'bond',
  R`비어 있지 않은 edge cut $B$의 진부분집합 중 비어 있지 않은 edge cut이 없으면 $B$를 **bond**라 한다.`, s81(77));
ent('thm-8.10', 'theorem', 'Theorem 8.10', 'cycle–bond duality',
  R`$G$를 connected plane multigraph라 하자. edge set이 $G$의 어떤 cycle의 edge set일 필요충분조건은 대응하는 dual edge들이 $G^*$의 bond를 이루는 것이다.`, s81(77), {
  uses: ['thm-8.5', 'def-8.6', 'def-8.9'],
  proof: steps(
    R`$C$가 cycle이면 Jordan curve theorem에 의해 $G$의 면들은 $C$의 안쪽 면과 바깥쪽 면으로 나뉜다. 이 두 부류는 각각 $G^*$의 connected subgraph를 유도한다. $C$의 같은 쪽에 있는 두 면의 내부점을 잇는 곡선은 $C$를 피하도록 고를 수 있고, 그 곡선이 건너는 $G$의 edge들이 dual walk를 이루기 때문이다. $C$를 건너는 dual edge는 정확히 이 두 connected subgraph 사이의 edge이므로 bond를 이룬다.`,
    R`거꾸로 $B^*$를 $G^*$의 bond, $B$를 대응하는 $G$의 edge set이라 하자. $B^*$를 지우면 $G^*$는 두 connected component로 나뉘고, 이것이 $G$의 면들을 두 부류로 나눈다. $G$의 vertex $v$를 하나 고정하고 $v$ 둘레의 작은 원을 한 바퀴 돈다. 이 원은 $v$에 붙은 면들을 순환 순서대로 지나고, $v$의 edge를 건널 때 정확히 다음 면으로 옮겨 간다($v$의 loop는 두 번 건넌다).`,
    R`한 부류의 면에서 다른 부류의 면으로 옮겨 가는 것은 정확히 $B$의 edge를 건널 때이다. 원은 출발한 면으로 돌아오므로 $B$의 edge를 짝수 번 건넌다. 따라서 edge set이 $B$인 spanning subgraph에서 모든 vertex의 degree가 짝수이므로, $B$는 edge가 서로소인 cycle들의 합집합이다.`,
    R`cycle이 둘 이상이라면 그중 하나에 대응하는 dual edge들이 $B^*$에 포함된 공집합이 아닌 진부분 절단을 이루어 극소성에 모순이다. 따라서 $B^*$에 대응하는 $G$의 edge들은 cycle 하나를 이룬다.`,
  ) });
ent('ex-8.11', 'example', 'Example 8.11', 'dual의 완전한 계산',
  R`그림 8.1의 이름을 쓴다($a,b,c,d$, $e_1=ab$, $e_2=bc$, $e_3=cd$, $e_4=da$, $e_5=ac$, 면 $F_1=abc$, $F_2=acd$, 바깥 면 $F_0$). $G$의 세 cycle은
$$C_1=abca,\ E(C_1)=\{e_1,e_2,e_5\};\quad C_2=acda,\ E(C_2)=\{e_3,e_4,e_5\};\quad C_0=abcda,\ E(C_0)=\{e_1,e_2,e_3,e_4\}$$
이고, 이들의 dual edge 집합은 각각 $[\{F_1\},\overline{\{F_1\}}]$, $[\{F_2\},\overline{\{F_2\}}]$, $[\{F_0\},\overline{\{F_0\}}]$, 곧 dual vertex 하나를 나머지 둘에서 떼어 내는 $G^*$의 edge cut이다. 따라서 각각 bond다. 반대 방향으로, $G$의 bond $[\{b\},\overline{\{b\}}]=\{e_1,e_2\}$는 $G^*$에서 parallel edge $e_1^*,e_2^*$가 이루는 2-cycle에 대응한다.

같은 예가 뒤에서 쓸 흐름–장력 관계도 보여 준다. $e_1:a\to b$, $e_2:b\to c$, $e_3:c\to d$, $e_4:d\to a$, $e_5:a\to c$로 방향을 주고 dual vertex에 퍼텐셜 $p(F_0)=0$, $p(F_1)=1$, $p(F_2)=3$을 준다. $L(e),R(e)$를 방향 edge의 왼쪽·오른쪽 면이라 하고 $f(e)=p(L(e))-p(R(e))$로 두면 $(f(e_1),\dots,f(e_5))=(1,1,3,3,2)$이다. 이것은 흐름이다. 예컨대 $a$에서 나가는 값 $f(e_1)+f(e_5)=1+2$가 들어오는 값 $f(e_4)=3$과 같고, $b,c,d$에서의 등식은 $1=1$, $1+2=3$, $3=3$이다. 각 dual edge $e^*$를 $R(e)$에서 $L(e)$로 향하게 하면 $f(e)$는 정확히 퍼텐셜 차 $p(\mathrm{head}(e^*))-p(\mathrm{tail}(e^*))$, 곧 dual에서의 **장력**(tension)이다. dual의 모든 장력은 이렇게 원래 그래프의 순환(circulation)을 정한다.`, s81(77), { uses: ['thm-8.10'] });
ent('def-8.12', 'definition', 'Definition 8.12', 'multigraph의 축약',
  R`$e=uv$를 multigraph $G$의 loop가 아닌 edge라 하자. multigraph $G/e$는 $G$에서 $e$를 지우고 $u$와 $v$를 하나로 합쳐 얻는다. 다른 edge는 모두 남긴다. 그래서 $e$와 평행한 edge는 loop가 되고, $u$와 $v$를 공통 이웃에 잇는 두 edge는 parallel edge가 된다.`, s81(78), {
  notes: R`connectivity 장에서는 simple graph에 대해 축약을 정의하고 생기는 loop와 parallel edge를 지웠다. multigraph, 특히 plane multigraph에서는 그것들을 남긴다. loop가 아닌 edge를 축약하면 vertex 수와 edge 수가 정확히 하나씩 준다. $G$가 plane multigraph이면 $e$를 한 점으로 줄여 $G/e$를 그린다. 교차는 생기지 않고 $G/e$의 면은 $G$의 면과 대응하며, 경계만 짧아진다.` });
ent('rem-ch8-contract-dual', 'remark', 'Remark', '삭제와 축약은 dual',
  R`이 규약에서, $G$의 cut edge가 아닌 edge를 지우면 그 양쪽 두 면이 합쳐지므로 $G^*$에서 대응하는 edge를 축약하는 것이 된다. $G$의 loop가 아닌 edge를 축약하면 $G^*$에서 대응하는 edge를 지우는 것이 된다.`, s81(78), { uses: ['def-8.6', 'def-8.12'] });
ent('thm-8.13', 'theorem', 'Theorem 8.13', 'Euler’s formula',
  R`connected plane multigraph $G$의 vertex가 $n$개, edge가 $m$개, 면이 $f$개이면 $$n-m+f=2.$$`, s81(78), {
  uses: ['thm-8.5', 'def-8.12'],
  proof: steps(
    R`먼저 vertex 수는 아무래도 좋고 모든 edge가 loop인 plane multigraph를 생각하고, $m$에 대한 귀납법으로 면이 $m+1$개임을 보인다. edge가 없으면 면은 정확히 하나다.`,
    { md: R`$\ell$이 loop이면 $\ell$은 단순 닫힌 다각형이므로, 정리 8.5에 의해 그 양쪽은 $\mathbb R^2-\ell$의 서로 다른 성분에 놓인다. 따라서 $\ell$ 양쪽의 면은 서로 다르고, $\ell$을 지우면 정확히 이 두 면이 하나로 합쳐진다. 그러므로 loop 하나를 지우면 면이 하나 줄고, 주장이 따른다. 특히 $n=1$일 때 공식이 성립한다.`, why: R`vertex가 하나뿐인 connected graph는 loop만 가지므로 $f=m+1$, 곧 $1-m+(m+1)=2$.` },
    R`이제 $n$에 대한 귀납법을 쓴다. $n>1$이면 $G$가 connected이므로 loop가 아닌 edge $e$가 있다. 정의 8.12의 plane multigraph $G/e$는 connected이고 vertex $n-1$개, edge $m-1$개, 면 $f$개를 가진다. 귀납 가정에 의해 $(n-1)-(m-1)+f=2$이므로 $n-m+f=2$이다.`,
  ) });
ent('cor-8.14', 'corollary', 'Corollary 8.14', null,
  R`plane multigraph의 vertex가 $n$개, edge가 $m$개, 면이 $f$개, connected component가 $c$개이면 $$n-m+f=1+c.$$`, s81(79), {
  uses: ['thm-8.13'],
  proof: steps(R`Euler’s formula의 증명에서처럼 loop가 아닌 edge를 축약하면 $n$과 $m$이 하나씩 줄고 $f$와 $c$는 바뀌지 않는다. 모든 edge가 loop가 될 때까지 반복한다. 결과로 얻는 plane multigraph는 각 성분에 vertex가 하나씩, 정확히 $c$개의 vertex를 가지고, 그 증명의 첫 문단에 의해 면이 edge보다 하나 많다. 따라서 끝에서 $n-m+f=c+1$이고 원래 multigraph에서도 그렇다.`) });
ent('lem-8.15', 'lemma', 'Lemma 8.15', '세타 보조정리',
  R`$P_1,P_2,P_3$이 같은 두 끝점을 가지고 그 밖에는 서로소인 polygonal arc라 하자. 그러면 $\mathbb R^2-(P_1\cup P_2\cup P_3)$은 정확히 세 면을 가지고, 그 경계는 $P_1\cup P_2$, $P_2\cup P_3$, $P_1\cup P_3$이다.`, s81(79), {
  notes: R`Jordan curve theorem과 같은 종류의 위상적 사실로, 원문은 증명 없이 [Die25, §4.1]을 인용한다.` });
ent('lem-8.16', 'lemma', 'Lemma 8.16', null, R`.replace(/([a-zA-Z])그래프/g에서 모든 면의 경계는 그래프의 cycle이다.`, s81(79), {
  uses: ['thm-8.5', 'lem-8.15'],
  proof: steps(
    R`connectivity 장의 Whitney ear decomposition 정리에 의해 $G$는 ear decomposition $Q_0,\dots,Q_r$를 가진다. $H_i=Q_0\cup\dots\cup Q_i$로 두고 그림은 $G$에서 물려받는다. $i$에 대한 귀납법으로 $H_i$의 모든 면이 $H_i$의 cycle로 둘러싸임을 보인다. $i=0$이면 $H_0$은 cycle이고 정리 8.5가 두 면을 주며 둘 다 $H_0$으로 둘러싸인다.`,
    R`$i\ge1$이고 $P=Q_i$를 끝점이 $H_{i-1}$ 위의 $x,y$인 귀라 하자. $P$의 내부는 connected이고 $H_{i-1}$과 서로소이므로 $H_{i-1}$의 한 면 $F$ 안에 있다. 귀납 가정에 의해 $F$의 경계는 cycle $C_F$이다. 정리 8.5에 의해 $F$는 $\mathbb R^2-C_F$의 두 면 중 하나, 이를테면 $O$ 안에 있고, 사실 $F=O$이다. $F$는 열려 있고, $F$의 경계점은 $O$와 서로소인 $C_F$ 위에 있으므로 $F$는 $O$ 안에서 닫혀 있기도 하기 때문이다.`,
    R`끝점 $x,y$는 $F$의 폐포와 $H_{i-1}$에 있으므로 $C_F$ 위에 있고, $C_F$를 두 $x,y$-길 $R_1,R_2$로 나눈다. 보조정리 8.15를 $R_1,R_2,P$에 적용하면 $C_F\cup P$의 여집합은 정확히 세 면을 가지며 각각 $C_F$, $R_1\cup P$, $R_2\cup P$로 둘러싸인다. $\mathbb R^2-C_F$의 다른 면은 $P$와 만나지 않으므로 $C_F$로 둘러싸인 면이다. 따라서 $O-P$는 cycle $R_1\cup P$와 $R_2\cup P$로 둘러싸인 두 면으로 이루어지고, 이것들이 정확히 $F$ 안에 있는 $H_i$의 면이다. $H_{i-1}$의 다른 면은 같은 경계 cycle을 가진 채 $H_i$의 면으로 남는다. $H_r=G$이므로 보조정리가 따른다.`,
  ) });
ent('thm-8.17', 'theorem', 'Theorem 8.17', null,
  R`$G$가 vertex $n\ge3$개, edge $m$개인 **단순** planar graph이면 $m\le 3n-6$이다. $G$에 삼각형이 없으면 $m\le 2n-4$이다.`, s81(79), {
  uses: ['thm-8.13', 'prop-8.8'],
  proof: steps(
    R`connected graph만 생각하면 충분하다(그렇지 않으면 edge를 더할 수 있다). $f$를 $G$의 어떤 embedding의 면 개수라 하자. $f$를 위로 누르면 Euler’s formula가 $n$과 $m$을 이어 준다.`,
    R`$G$가 단순하고 connected이며 $n\ge3$이므로 모든 면 경계의 길이는 적어도 3이다. 따라서 $2m=\sum_F\ell(F)\ge 3f$이다. 이것을 $n-m+f=2$에 넣으면 $m\le 3n-6$이다. $G$에 삼각형이 없으면 모든 face length가 적어도 4이므로 $2m\ge 4f$이고 $m\le 2n-4$이다.`,
  ), notes: R`edge와 vertex를 세는 것만으로 $K_5$와 $K_{3,3}$이 planar가 아님도 이 정리에서 따른다.` });
ent('def-8.18', 'definition', 'Definition 8.18', 'outerplanar',
  R`multigraph가 모든 vertex가 유계가 아닌 면의 경계 위에 있는 embedding을 가지면 **outerplanar**다. 그런 embedding을 **outerplane multigraph**라 한다.`, s81(80));
ent('prop-8.19', 'proposition', 'Proposition 8.19', null, R`$K_4$와 $K_{2,3}$은 planar지만 outerplanar가 아니다.`, s81(80), {
  uses: ['lem-8.16', 'def-8.18'],
  proof: steps(
    R`두 그래프 모두 planar다. 2-connected graph의 outerplane embedding에서 바깥 면의 경계는 보조정리 8.16에 의해 cycle이고, 모든 vertex를 포함하므로 Hamiltonian cycle이다.`,
    R`$K_{2,3}$에는 Hamiltonian cycle이 없으므로 outerplanar가 아니다. $K_4$의 outerplane embedding에서 바깥 면을 둘러싸는 생성 4-cycle $C$를 빼면 edge 둘이 남는데, 이것들은 끝점이 번갈아 놓인 $C$의 현이다. 어느 현도 바깥 면에 놓일 수 없으므로 둘 다 $C$ 안에 놓이고, 거기서 교차해야 한다. 따라서 $K_4$도 outerplanar가 아니다.`,
  ) });
ent('def-8.20', 'definition', 'Definition 8.20', 'subdivision',
  R`$F$의 **subdivision**, 곧 $F$-subdivision은 그래프 $F$에서 edge subdivision을 거듭해 얻는 그래프이다. edge가 새 degree 2 vertex들을 지나는 길이 된다. $\delta(F)\ge3$이고 $H$가 $F$-subdivision이면, $H$에서 degree가 3 이상인 vertex들을 $H$의 **branch vertex**이라 한다. 이것들은 $F$의 vertex들의 상이다.`, s82(80));
ent('def-8.21', 'definition', 'Definition 8.21', 'minor, topological minor',
  R`그래프 $H$가 $G$에서 edge와 vertex를 지우고 edge를 축약해서 얻어지면 $H$는 $G$의 **minor**이다, 또는 $G$가 $H$-minor를 가진다고 한다. 여기서 그래프는 단순하고, 축약은 connectivity 장의 것으로 생기는 loop와 parallel edge를 지운다.

$G$가 $H$의 subdivision을 subgraph로 가지면 $H$는 $G$의 **topological minor**이다.`, s82(80));
ent('ex-8.22', 'example', 'Example 8.22', 'topological minor가 아닌 minor',
  R`첨자는 $\mathbb Z_5$에서 생각하고, vertex $\{a_i,b_i: i\in\mathbb Z_5\}$와 edge $a_ib_i,\ a_ib_{i+1},\ a_ib_{i+2}\ (i\in\mathbb Z_5)$를 가진 그래프 $G$를 정의한다. 모든 vertex의 degree는 3이다. 각 $i$에 대해 $B_i:=\{a_i,b_i\}$로 두면 $B_i$들은 서로소이고 connected이며, 서로 다른 $B_i$와 $B_j$ 사이에 edge가 정확히 하나 있다. 따라서 다섯 edge $a_ib_i$를 축약하면 $K_5$가 되므로 $G$는 $K_5$-minor를 가진다. 연결 집합 $B_i$를 이 minor의 **가지 집합**(branch set)이라 한다.

한편 $G$는 $K_5$의 subdivision을 가질 수 없다. 그런 subdivision의 다섯 branch vertex는 subdivision 안에서 각각 degree 4를 가져야 하는데 $\Delta(G)=3$이다. 따라서 $K_5$는 $G$의 minor이지만 topological minor는 아니다.`, s82(80), { uses: ['def-8.20', 'def-8.21'] });
ent('prop-8.23', 'proposition', 'Proposition 8.23', null, R`그래프 $G$가 $K_5$-minor나 $K_{3,3}$-minor를 가지면 $G$는 planar가 아니다.`, s82(81), {
  uses: ['def-8.21', 'prop-8.2'],
  proof: steps(
    R`planarity는 minor를 취해도 보존된다. vertex이나 edge를 지우면 평면 그림이 그대로 남고, edge contraction은 그 edge의 그림을 한 점으로 줄인 뒤 생기는 loop와 parallel edge를 지우는 것과 같기 때문이다.`,
    R`따라서 $G$가 planar라면 그 minor도 모두 planar다. 명제 8.2에 의해 $K_5$와 $K_{3,3}$은 planar가 아니므로 대우가 따른다.`,
  ), notes: R`$G$가 $H$의 subdivision을 가지면 $G$는 $H$-minor를 가진다. 그래서 $K_5$나 $K_{3,3}$의 subdivision을 가진 그래프도 planar가 아니다.` });
ent('def-8.24', 'definition', 'Definition 8.24', 'Kuratowski subgraph',
  R`$G$의 **Kuratowski subgraph**는 $K_5$나 $K_{3,3}$의 subdivision인 $G$의 subgraph다.`, s82(81));
ent('def-8.25', 'definition', 'Definition 8.25', '$S$-lobe',
  R`$G$의 separating set $S$와 $G-S$의 성분 $C$에 대해, induced subgraph $G[V(C)\cup S]$를 $G$의 **$S$-lobe**라 한다.`, s82(81), {
  notes: R`그래프가 planar가 아니지만 모든 proper subgraph가 planar라면 **subgraph-minimal nonplanar**이라 한다.` });
ent('lem-8.26', 'lemma', 'Lemma 8.26', null,
  R`plane graph의 지정된 아무 면이나, 각 vertex에서의 edge 순환 순서를 바꾸지 않고 유계가 아닌 면으로 만들 수 있다.`, s82(81), {
  proof: steps(R`평면을 구면으로 사영하고, 지정된 면 안에 사영점을 잡아 구면을 다시 그 점에서 평면으로 사영한다.`) });
ent('lem-8.27', 'lemma', 'Lemma 8.27', null, R`모든 subgraph-minimal nonplanar graph는 2-connected다.`, s82(81), {
  uses: ['lem-8.26', 'def-8.25'],
  proof: steps(
    R`$G$를 subgraph-minimal nonplanar graph라 하자. $G$가 disconnected라면 각 성분은 planar인 proper subgraph이므로, 성분들을 서로소인 원판들에 매장하면 된다. 모순.`,
    R`$G$에 절단 vertex $v$가 있으면 $G_1,\dots,G_k$를 $\{v\}$-lobe라 하자. 극소성에 의해 각 $G_i$는 planar다. 각 $G_i$에서 $v$에 붙은 면 하나를 유계가 아닌 면으로 고르고(보조정리 8.26), 그림들을 $v$에서만 만나는 서로소인 부채꼴들로 줄여 넣은 뒤 $v$의 사본들을 하나로 합친다. 그러면 $G$의 평면 그림을 얻으므로 모순이다.`,
  ) });
ent('lem-8.28', 'lemma', 'Lemma 8.28', '두 lobe 보조정리',
  R`$\{x,y\}$를 $G$의 분리 2-집합, $G_1,\dots,G_k$를 $\{x,y\}$-lobe라 하고 $H_i=G_i\cup xy$라 하자. $G$가 planar가 아니면 어떤 $H_i$가 planar가 아니다.`, s82(82), {
  uses: ['lem-8.26'],
  proof: steps(R`모든 $H_i$가 planar이라 하자. 각 $H_i$를 닫힌 원판 안에, 인공 edge $xy$가 원판 경계에 오도록 매장한다. 이 원판들을 경계가 $x$와 $y$에서만 만나는, 내부가 서로소인 꽃잎들로 배열한다. 인공 edge $xy$의 사본들을 모두 지우되, $xy\in E(G)$이면 하나만 남긴다. 남은 그림들이 합쳐져 $G$의 평면 그림이 되므로 모순이다.`) });
ent('lem-8.29', 'lemma', 'Lemma 8.29', null,
  R`$G$가 Kuratowski subgraph가 없는 nonplanar graph 가운데 edge가 가장 적고, 그중에서 vertex가 가장 적으면 $G$는 3-connected다.`, s82(82), {
  uses: ['lem-8.27', 'lem-8.28', 'def-8.24'],
  proof: steps(
    R`edge를 지워서 Kuratowski subgraph가 생길 수는 없다. 따라서 $G$의 선택에 의해 $G$의 모든 proper subgraph는 planar이고, 보조정리 8.27에 의해 $G$는 2-connected다.`,
    R`$S=\{x,y\}$가 separating set이라 하자. 보조정리 8.28에 의해 어떤 $S$-lobe $G'$에 대해 $H=G'\cup xy$가 planar가 아니다. 2-connected graph의 모든 $S$-lobe는 $x,y$-길을 가진다. 그 lobe의 $G-S$ 쪽 성분은 $x$와 $y$ 각각의 이웃을 가지기 때문이다(그렇지 않으면 $x$나 $y$가 절단 vertex가 된다). 특히 다른 lobe에 그런 길이 있으므로 $H$는 $G$보다 edge가 적다.`,
    R`$G$의 선택에 의해 $H$는 Kuratowski subgraph $K$를 가진다. $K$가 인공 edge $xy$를 쓰면 그 edge를 다른 lobe를 지나는 $x,y$-길로 바꾼다. 바꾼 길은 $K$와 내부가 서로소이므로 $G$의 Kuratowski subgraph를 만들고, 이는 모순이다. 따라서 $G$에는 크기 2인 separating set이 없다.`,
  ) });
ent('lem-8.30', 'lemma', 'Lemma 8.30', 'Kuratowski의 3-connectivity 보조정리',
  R`모든 3-connected nonplanar graph는 $K_5$나 $K_{3,3}$의 subdivision을 가진다.`, s82(82), {
  uses: ['def-8.24', 'lem-8.16'],
  notes: R`**직선 그림**(straight-line drawing)은 모든 edge를 두 끝점을 잇는 선분으로 나타낸다. **convex embedding**은 모든 면의 경계가 볼록다각형인 평면 직선 그림이다. 유계가 아닌 면에 대해서는 그 면이 볼록다각형의 바깥이라는 뜻이다. 증명 속 Claim 2는 Thomassen [Tho81]을 따른다([Wes01, §6.2]도 보라). 고전적인 증명은 cycle 하나를 고정하고 나머지를 그 cycle에 붙은 다리(bridge)로 분해한 뒤, 붙는 점이 번갈아 놓인 다리의 패턴에서 $K_5$나 $K_{3,3}$의 subdivision을 뽑아낸다([Die25, §4.4]).`,
  proof: steps(
    R`convex embedding은 평면 그림이므로, 보조정리는 아래 Claim 2에서 따른다. 여기서 $G/xy$는 connectivity 장의 축약, 곧 생기는 loop와 parallel edge를 지우는 축약이다.`,
    R`**Claim 1.** $xy$가 그래프 $G$의 edge일 때, $G/xy$가 Kuratowski subgraph를 가지면 $G$도 가진다.

*증명.* $K$를 $G/xy$의 Kuratowski subgraph, $z$를 $xy$에서 얻은 vertex이라 하자. $z\notin V(K)$이면 $K\subseteq G$이다. 그렇지 않으면 $K$의 각 edge $zw$는 $G$의 edge $xw$나 $yw$에서 온다. 하나를 고정하고 $zw$가 각각 $x$에 있다, $y$에 있다고 하자. $z$가 $K$에서 degree 2이면 $z$를 $x$나 $y$나 길 $xy$로 바꾼다. $z$가 branch vertex이고 $x$에 있는 edge가 많아야 하나이면, $y$를 branch vertex로 삼고 $x$에 있는 edge(있다면)를 $x$를 지나도록 늘린다. $y$에 있는 edge가 많아야 하나인 경우도 대칭이다.`,
    R`그 밖의 경우 $K$는 $K_5$의 subdivision이고, $z$는 $x$에서 branch vertex $u_1,u_2$로 가는 edge 둘, $y$에서 $v_1,v_2$로 가는 edge 둘을 가진다. $K$의 $u_1,u_2$-길과 $v_1,v_2$-길을 지우고 $xy$를 더하면, 두 부분이 $\{y,u_1,u_2\}$와 $\{x,v_1,v_2\}$인 $K_{3,3}$의 subdivision이 $G$ 안에 생긴다.`,
    R`**Claim 2 (Thomassen).** Kuratowski subgraph가 없는 모든 3-connected graph는 세 vertex가 한 직선 위에 놓이지 않는 convex embedding을 가진다.

*증명.* vertex 수에 대한 귀납법을 쓴다. 3-connected graph는 vertex가 적어도 넷이고, 넷이면 $K_4$이므로 삼각형 안에 vertex 하나를 둔 그림을 쓴다. $G$의 vertex가 다섯 이상이라 하자. contraction lemma(보조정리 6.16)에 의해 $G$는 $H=G/xy$가 3-connected인 edge $xy$를 가진다. Claim 1에 의해 $H$에는 Kuratowski subgraph가 없으므로, 귀납 가정에 의해 $H$는 세 vertex가 한 직선 위에 없는 convex embedding을 가진다. $z$를 $xy$에서 얻은 vertex이라 하자.`,
    R`$H-z$는 2-connected이므로 점 $z$를 포함하는 $H-z$의 면은 cycle $C$로 둘러싸인다(보조정리 8.16). $z$의 모든 이웃은 $C$ 위에 있고, $z$ 둘레에서 $C$를 따라가는 순서와 같은 순환 순서로 나타난다. $X=N_G(x)\setminus\{y\}$를 $C$를 따른 순환 순서대로 $\{x_1,\dots,x_k\}$라 쓰고 $Y=N_G(y)\setminus\{x\}$라 하자. 두 집합 모두 vertex가 적어도 둘이다. $C_i$를 $X$의 다른 vertex를 지나지 않는 $C$의 $x_i,x_{i+1}$-길이라 하자(첨자는 $k$를 법으로). $Y$가 어떤 $C_i$에도 들어 있지 않으면 다음 중 하나가 일어난다.
- (1) $x$와 $y$가 공통 이웃 $u,v,w$ 셋을 가진다.
- (2) $y$는 이웃 $u,v$를 가지고 $x$는 $C$를 따라 이들과 번갈아 놓이는 이웃 $x',x''$를 가진다.`,
    R`실제로 어떤 $u\in Y\setminus X$가 $C_i$의 내부 vertex이면, $C_i$ 밖에 있는 $Y$의 아무 vertex가 $x_i,x_{i+1}$과 함께 (2)를 준다. $Y\subseteq X$이면 $|Y|\ge3$이어서 (1)이 되거나, $Y=\{x_a,x_b\}$이고 $x_a,x_b$가 $X$에서 연속하지 않아 (2)가 된다. (1)의 경우 $C$와 $x,y$에서 $u,v,w$로 가는 edge들과 edge $xy$는 $K_5$의 subdivision이다. (2)의 경우 $C$와 edge $yu,yv,xx',xx''$, $xy$는 $K_{3,3}$의 subdivision이다. 둘 다 불가능하므로 어떤 $i$에 대해 $Y\subseteq V(C_i)$이다.`,
    R`$W$를 $z$에서 $zx_i$와 $zx_{i+1}$ 사이, $C_i$ 쪽에 있는 $H$의 면들이 이루는 영역이라 하자. $x$를 점 $z$에 두고 $y$를 $W$ 안에서 $z$에 아주 가깝게 두고, $G$의 모든 edge를 선분으로 그린다. $H-z$의 edge와 $x$에서 $X$로 가는 edge는 예전 선분을 유지한다. $W$ 밖의 $H$의 면은 바뀌지 않는다. $W$ 안에서 $z$에 있던 각 면은 모퉁이 $z$가 $y$로 조금 옮겨진 같은 다각형이 되는데, 양 끝은 예외이다. $x_i\in Y$이면 새 삼각형 $xx_iy$가 생기고, 그렇지 않으면 $zx_i$에 있던 면이 $x$와 $y$에 모퉁이 둘을 새로 얻는다. $x_{i+1}$에서도 마찬가지다. $z$에서 $y$의 방향을 알맞게 고르면 새 선분들은 $W$ 안에 머물고, 세 vertex가 한 직선에 놓이지 않으며, $x$와 $y$의 새 모퉁이는 볼록하다(Remark 8.31). 이것이 $G$의 convex embedding이므로 귀납이 끝난다.`,
  ) });
ent('rem-8.31', 'remark', 'Remark 8.31', '갈라내는 단계; 다른 증명',
  R`Claim 2의 증명에서 $y$를 고르는 아이디어는 이렇다. $z$에서 $y$로의 방향을
- (A) $C_i$ 위에 있는 $y$의 첫 이웃과 마지막 이웃의 방향 사이에 엄격하게 놓이고,
- (B) $W$ 안의 각 $\angle x_ixy$와 $\angle x_{i+1}xy$가 모두 $\pi$보다 작으며,

다른 두 vertex를 지나는 유한 개의 직선을 $y$가 피하도록 고른다. (B)에 의해 $W$ 안의 모든 방향은 $y$의 방향과 $\pi$보다 작은 각을 이루므로, 새 선분 $yw$가 $z$를 감아 돌아 $xx_i$나 $xx_{i+1}$을 건너는 일이 없다. $x_i\notin Y$이면 $zx_i$에 있던 면이 $x$와 $y$에서 새 모퉁이를 얻는데, $x$의 모퉁이는 (B)에 의해, $y$의 모퉁이는 $y$가 첫 이웃 너머에 있으므로 (A)에 의해 볼록하다. $x_{i+1}$에서도 같고, 다른 모퉁이는 $y$가 $z$에 가까울 때 조금만 움직인다. 이런 방향은 존재한다. $W$의 이등분선은 (B)를 만족하고, (A)를 어기면 더 가까운 $y$의 극단 이웃 바로 너머로 돌리면 된다. 양 끝의 면에서 각이 $\pi$보다 작으므로 (B)는 유지된다. 끝의 면이 유계가 아닌 면이면 그 모퉁이의 부등식들이 뒤집히고, 같은 아이디어로 알맞은 방향을 얻는다.`, s82(83), { uses: ['lem-8.30'] });
ent('thm-8.32', 'theorem', 'Theorem 8.32', 'Kuratowski, 1930',
  R`그래프가 planar일 필요충분조건은 $K_5$나 $K_{3,3}$의 subdivision을 가지지 않는 것이다.`, s82(84), {
  uses: ['prop-8.2', 'lem-8.29', 'lem-8.30'],
  proof: steps(
    R`(⇒) $G$가 planar이고 $K_5$나 $K_{3,3}$의 subdivision을 가진다고 하자. 이 subdivision은 planar다. 세분된 각 길에서 edge 하나만 남기고 모두 축약하면 $K_5$나 $K_{3,3}$의 평면 그림을 얻는데, 이는 불가능하다(명제 8.2).`,
    R`(⇐) Kuratowski subgraph가 없는 nonplanar graph가 있다고 하고, 그중 edge가 가장 적고 그다음으로 vertex가 가장 적은 것을 고르자. 보조정리 8.29가 그것을 3-connected로 만들고, 보조정리 8.30이 그것에 Kuratowski subgraph를 준다. 모순이다.`,
  ) });
ent('thm-8.33', 'theorem', 'Theorem 8.33', 'Wagner, 1937',
  R`그래프가 planar일 필요충분조건은 $K_5$-minor와 $K_{3,3}$-minor를 모두 가지지 않는 것이다.`, s82(84), {
  uses: ['thm-8.32', 'prop-8.23'],
  proof: steps(
    R`planarity는 minor에 대해 닫혀 있으므로(명제 8.23) 정방향이 성립한다.`,
    R`$G$가 planar가 아니면 정리 8.32가 $G$ 안에 $K_5$나 $K_{3,3}$의 subdivision을 준다. subdivision 밖의 edge와 vertex를 지우고, 세분된 각 길에서 edge 하나만 남기고 모두 축약하면 해당하는 minor를 얻는다.`,
  ) });
ent('rem-ch8-degenerate', 'remark', 'Remark', 'plane graph는 6-colorable',
  R`vertex가 셋 이상인 모든 단순 planar graph는 edge가 많아야 $3n-6$개이므로 degree가 5 이하인 vertex를 가진다. 같은 논증이 모든 subgraph에 적용되므로 모든 planar graph는 5-퇴화(5-degenerate)이고, 따라서 6-colorable하다.`, s85(89), {
  uses: ['thm-8.17'],
  notes: R`역사: 1852년에 "지도의 영역들을 경계를 공유하는 영역끼리 다른 색이 되도록 네 색으로 칠할 수 있는가"라는 물음이 제기되었다. 1879년 Kempe가 "해답"을 발표했지만, 1890년 Heawood가 Kempe의 증명이 틀렸음을 지적하고, five color theorem을 증명하는 데 필요한 부분을 고쳤다.` });
ent('def-8.43', 'definition', 'Definition 8.43', '$k$-critical',
  R`$k$-chromatic number 그래프 $G$의 모든 proper subgraph가 $(k-1)$-colorable하면 $G$는 **$k$-critical**($k$-critical)이다.`, s85(89), {
  notes: R`$k$-critical 그래프가 $\delta(G)\ge k-1$을 만족함은 쉽게 확인된다. degree가 $k-2$ 이하인 vertex $v$가 있으면, $G-v$의 $(k-1)$-coloring에서 $v$의 이웃이 쓰지 않은 색을 $v$에 주어 $G$를 $(k-1)$-색칠할 수 있기 때문이다.` });
ent('thm-8.44', 'theorem', 'Theorem 8.44', 'Heawood, 1890',
  R`모든 planar graph는 5-colorable하다.`, s85(89), {
  uses: ['def-8.43', 'thm-8.17', 'thm-8.5'],
  proof: steps(
    R`planar graph의 subgraph는 planar이므로, 6-critical인 planar graph가 없음을 보이면 충분하다. $G$를 6-critical planar graph라 하자. 6-critical이므로 $\delta(G)\ge5$이고, planarity에 의해 $\delta(G)=5$이다. $v$를 degree 5인 vertex, $f$를 $G-v$의 적절한 5-coloring이라 하자. $N(v)$에는 다섯 색이 모두 나타나야 한다. $v_1,\dots,v_5$를 $v$ 둘레에서 시계 방향 순서로 놓인 이웃이라 하고 $f(v_i)=i$가 되도록 색 이름을 붙인다.`,
    R`$G_{i,j}$를 $G-v$에서 색 $i$와 $j$를 받은 vertex들이 유도하는 subgraph라 하자. $G_{i,j}$의 한 성분에서 두 색을 맞바꾸면 $G-v$의 또 다른 적절한 5-coloring이 된다. $v_i$를 포함하는 $G_{i,j}$의 성분이 $v_j$를 포함하지 않으면, 그 성분에서 색을 바꾸면 $N(v)$에서 색 $i$가 사라지고, $v$에 색 $i$를 주면 $G$의 적절한 5-coloring이 된다. 따라서 모든 $i,j$에 대해 $v_i$를 포함하는 $G_{i,j}$의 성분이 $v_j$도 포함하지 않는 한 $G$는 5-colorable하다. $P_{i,j}$를 $G_{i,j}$ 안의 $v_i$에서 $v_j$로 가는 길이라 하자.`,
    R`cycle $C=vv_1P_{1,3}v_3v$는 $v_2$와 $v_4$를 분리한다. edge $vv_2$와 $vv_4$가 $v$에서 $vv_1$과 $vv_3$ 사이의 서로 다른 두 부채꼴로 나가므로, 정리 8.5에 의해 $v_2$와 $v_4$는 $C$의 반대쪽에 놓인다. 따라서 길 $P_{2,4}$는 $C$를 건너야 한다. plane graph에서 두 길은 공통 vertex에서만 건널 수 있다. 그런데 $P_{1,3}$의 vertex는 모두 색 1이나 3이고 $P_{2,4}$의 vertex는 모두 색 2나 4이므로 두 길에는 공통 vertex가 없다. 이 모순이 모든 planar graph가 5-colorable함을 증명한다.`,
  ) });
ent('def-ch8-kempe', 'definition', 'Definition', 'Kempe chain',
  R`색칠된 그래프에서 지정된 두 색이 유도하는 subgraph의 connected component를 **Kempe chain**이라 한다. 두 vertex가 같은 Kempe chain에 있으면 둘 사이에 색이 번갈아 나타나는 길을 고를 수 있다.`, s85(89));
ent('rem-ch8-kempe-flaw', 'remark', 'Remark', 'Kempe의 틀린 네 색 증명',
  R`Kempe의 증명: $v$를 극소 반례 $G$의 degree 5 vertex, $f$를 $G-v$의 적절한 4-coloring이라 하고, $v_1,\dots,v_5$를 $v$의 이웃을 시계 방향으로 놓은 것으로 $i\in[4]$에 대해 $f(v_i)=i$, $f(v_5)=2$라 하자. 위 증명처럼 길 $P_{1,3}$과 $P_{1,4}$가 있다고 가정할 수 있다(그렇지 않으면 한 번의 교환으로 색 1이 풀린다). $P_{1,3}$과 $v$를 지나는 두 edge가 이루는 cycle이 $v_2$와 $v_4$를 분리하므로, $v_2$를 포함하는 $G_{2,4}$의 성분 $H$는 $v_4$를 포함하지 않는다. 마찬가지로 $P_{1,4}$가 이루는 cycle이 $v_5$와 $v_3$을 분리하므로, $v_5$를 포함하는 $G_{2,3}$의 성분 $H'$은 $v_3$을 포함하지 않는다. Kempe는 $H$에서 색 2와 4를, $H'$에서 색 2와 3을 바꿔 $N(v)$에서 색 2를 없애자고 했다.

빠진 주장은 두 교환이 서로 독립이라는 것인데, 그럴 필요가 없다. $H$의 색 4 vertex가 $H'$의 색 3 vertex와 이웃하면, 두 교환 뒤 이 edge의 양 끝이 모두 색 2가 된다. $P_{1,3}$과 $P_{1,4}$가 $v_1$만 공유하면 이런 일은 없다($H$와 $H'$이 $v$를 지나는 두 cycle로 둘러싸인 서로소인 영역에 놓인다). 그러나 두 길은 얽혀서 색 1인 vertex에서 다시 만날 수 있다. Kempe 교환은 **현재의** 두 색 그래프의 성분에서 할 때만 적절성을 보장하는데, 첫 교환 뒤에는 두 번째 교환에 고른 vertex set이 더 이상 그런 성분이 아닐 수 있다.

그림 8.2는 vertex 9개인 plane triangulation에서 이것을 보여 준다. 길 $P_{1,3}=v_1awv_3$과 $P_{1,4}=v_1bwv_4$가 색 1인 vertex $w$에서 교차하고, $H=\{v_2,b\}$, $H'=\{v_5,a\}$이다. 각 교환은 따로 하면 적절성을 유지하지만, 함께 하면 edge $ab$의 양 끝이 모두 색 2가 된다. 실제로 $H$에서 교환한 뒤 $v_5$를 포함하는 $\{2,3\}$-성분은 $\{v_5,a,b,v_3\}$이고 $v_3$을 포함한다.`, s85(89), { uses: ['thm-8.44', 'def-ch8-kempe'] });
ent('thm-8.45', 'theorem', 'Theorem 8.45', 'four color theorem; Appel–Haken, 1976',
  R`모든 planar graph는 4-colorable하다.`, s85(90), {
  notes: R`Appel과 Haken의 증명, 그리고 Robertson, Sanders, Seymour, Thomas(1997)의 간결해진 증명은 정리를 유한 개의 배치 목록으로 환원하고, 그 배치들이 필요한 성질을 가지는지 컴퓨터로 확인한다. 컴퓨터 없이 된 증명은 알려져 있지 않다. Kempe의 전략은 결국 컴퓨터의 도움을 받아 훨씬 정교한 형태로 완성되었다.` });

/* ───────────────────────── figures ───────────────────────── */
// 1. K4: move one diagonal outside
const kb = [1.2, 0], kd = [0, 1.2];
const diag = [];
for (let i = 0; i <= 20; i++) {
  const t = i / 20, s1 = 1 - t;
  const cx = `(0.6+2*s)`;
  diag.push([`${r3(s1 * s1 * kb[0] + t * t * kd[0])}+${r3(2 * s1 * t)}*${cx}`, `${r3(s1 * s1 * kb[1] + t * t * kd[1])}+${r3(2 * s1 * t)}*${cx}`]);
}
const figK4 = {
  kind: 'plane', view: [-0.35, 2.05, -0.35, 2.05], axes: false, params: { s: 0 },
  controls: [{ type: 'slider', param: 's', min: 0, max: 1, step: 0.05, value: 0, label: '대각선 $bd$ 옮기기' }],
  elements: [
    S('ab', 'a', 'b'), S('bc', 'b', 'c'), S('cd', 'c', 'd'), S('da', 'd', 'a'), S('ac', 'a', 'c'),
    L('bd', diag, { color: 'accent', width: 2.5 }),
    P('X', [0.6, 0.6], '교차', { color: 'red', size: 7, when: 's<0.1', labelPos: 'e' }),
    P('a', [0, 0], '$a$', { labelPos: 'sw' }), P('b', kb, '$b$', { labelPos: 'se' }), P('c', [1.2, 1.2], '$c$', { labelPos: 'nw' }), P('d', kd, '$d$', { labelPos: 'nw' }),
  ],
  frames: [
    { caption: R`$K_4$를 이렇게 그리면 두 대각선이 한 번 교차한다.`, params: { s: 0 } },
    { caption: R`대각선 $bd$를 바깥으로 돌려 그리면 교차가 없다. 그러니 $K_4$는 **planar**다.`, params: { s: 1 } },
  ],
};

// 2. K3,3 on its 6-cycle
const hexAng = { a1: 90, b1: 30, a2: -30, b2: -90, a3: -150, b3: 150 };
const hx = Object.fromEntries(Object.entries(hexAng).map(([k, g]) => [k, pol(1, g)]));
const lab6 = { a1: '$a_1$', b1: '$b_1$', a2: '$a_2$', b2: '$b_2$', a3: '$a_3$', b3: '$b_3$' };
const outArc = (r, g0, g1) => [pol(1, g0), ...arcPts(r, g0, g1), pol(1, g1)];
const crossOf = (r, g) => pol(r, g);
const figK33 = {
  kind: 'plane', view: [-2.25, 2.25, -2.1, 2.25], axes: false,
  sets: { chords: ['h1', 'h2', 'h3'] },
  elements: [
    F('C', ['a1', 'b1', 'a2', 'b2', 'a3', 'b3'].map(k => hx[k]), { color: 'gray', width: 2.2, fill: 'none' }),
    S('h1', 'a1', 'b2', { color: 'accent', width: 2.5 }), S('h2', 'a2', 'b3', { color: 'blue', width: 2.5 }), S('h3', 'a3', 'b1', { color: 'red', width: 2.5 }),
    L('h2o', outArc(1.55, -30, 150), { color: 'blue', width: 2.5, hidden: true }),
    L('h3o', outArc(1.95, 30, 210), { color: 'red', width: 2.5, dash: true, hidden: true }),
    S('h3i', 'a3', 'b1', { color: 'red', width: 2.5, dash: true, hidden: true }),
    P('X0', [0, 0], '', { color: 'red', size: 7, hidden: true }),
    P('X1', crossOf(1.55, 30), '', { color: 'red', size: 7, hidden: true }),
    ...Object.keys(hx).map(k => P(k, hx[k], lab6[k], { labelPos: k[0] === 'a' ? (hexAng[k] > 0 ? 'n' : 'sw') : (hexAng[k] > -60 && hexAng[k] < 60 ? 'e' : (hexAng[k] < 0 ? 's' : 'w')), color: k[0] === 'a' ? 'primary' : 'teal' })),
  ],
  frames: [
    { caption: R`$K_{3,3}$를 생성 6-cycle $C$(회색)와 그 현 세 개로 본다.` },
    { caption: R`세 현은 끝점이 $C$ 위에서 서로 번갈아 놓인다. 같은 쪽에 두면 반드시 교차한다.`, show: ['X0'] },
    { caption: R`그래서 현 하나는 안에, 하나는 밖에 둔다.`, hide: ['h2', 'h3'], show: ['h2o'] },
    { caption: R`세 번째 현은 안에 그리면 첫 번째 현과, 밖에 그리면 두 번째 현과 교차한다. **어느 쪽에서도 교차를 피할 수 없다.**`, hide: ['h2', 'h3'], show: ['h2o', 'h3o', 'h3i', 'X0', 'X1'] },
  ],
};

// 3. K5 on its 5-cycle
const pentAng = [90, 162, 234, 306, 18];
const pv = pentAng.map(g => pol(1, g));
const figK5 = (() => {
  const ch = (i, j, o) => S(`c${i}${j}`, `v${i}`, `v${j}`, o);
  return {
    kind: 'plane', view: [-2.2, 2.2, -2.05, 2.2], axes: false,
    elements: [
      F('C', pv, { color: 'gray', width: 2.2, fill: 'none' }),
      ch(0, 2, { color: 'accent', width: 2.5 }), ch(0, 3, { color: 'accent', width: 2.5 }),
      ch(1, 3, { width: 2 }), ch(1, 4, { width: 2 }), ch(2, 4, { width: 2 }),
      L('c13o', outArc(1.5, 162, 306), { color: 'blue', width: 2.5, hidden: true }),
      L('c14o', outArc(1.5, 162, 18), { color: 'blue', width: 2.5, hidden: true }),
      S('c24i', 'v2', 'v4', { color: 'red', width: 2.5, dash: true, hidden: true }),
      L('c24o', outArc(1.9, 234, 378), { color: 'red', width: 2.5, dash: true, hidden: true }),
      ...pv.map((p, i) => P('v' + i, p, `$${i}$`, { labelPos: ['n', 'w', 'sw', 'se', 'e'][i] })),
    ],
    frames: [
      { caption: R`$K_5$는 회색으로 표시한 생성 5-cycle과 다섯 개의 현으로 이루어져 있다.` },
      { caption: R`끝점을 공유하지 않는 두 현은 항상 엇갈린다. 따라서 한쪽에 교차 없이 그릴 수 있는 현은 $02, 03$처럼 많아야 두 개다.`, hide: ['c13', 'c14', 'c24'] },
      { caption: R`안쪽에 두 개, 바깥쪽에 두 개($13, 14$)를 그리면 어느 쪽에도 현을 더 그릴 수 없다.`, hide: ['c13', 'c14', 'c24'], show: ['c13o', 'c14o'] },
      { caption: R`다섯 번째 현 $24$는 안에 두든 밖에 두든 교차한다. 그래서 $K_5$는 planar가 아니다.`, hide: ['c13', 'c14', 'c24'], show: ['c13o', 'c14o', 'c24i', 'c24o'] },
    ],
  };
})();

// 4. faces of G
const figFaces = {
  kind: 'plane', view: [-0.95, 1.55, -0.5, 1.5], axes: false,
  elements: [
    ...exampleG(), ...faceLabels(),
    P('p', [-0.55, 0.2], '$p$', { color: 'green', size: 5.5, hidden: true }), P('q', [1.3, 1.2], '$q$', { color: 'green', size: 5.5, hidden: true }),
    Object.assign({ type: 'curve', id: 'pq', points: [[-0.55, 0.2], [-0.4, -0.3], [0.6, -0.35], [1.35, 0.3], [1.3, 1.2]], color: 'green', width: 2, dash: true, hidden: true }),
    P('r', [0.72, 0.42], '$r$', { color: 'red', size: 5.5, hidden: true, labelPos: 'n' }),
    Object.assign({ type: 'curve', id: 'rp', points: [[0.72, 0.42], [0.62, -0.15], [-0.2, -0.15], [-0.55, 0.2]], color: 'red', width: 2, dash: true, hidden: true }),
  ],
  frames: [
    { caption: R`그림 $G$는 평면을 세 **면**으로 나눈다. 안쪽의 두 면은 $F_1$과 $F_2$이고 바깥 면은 $F_0$이다.` },
    { caption: R`같은 면의 두 점($p,q\in F_0$)은 그림을 건드리지 않고 이을 수 있다.`, show: ['p', 'q', 'pq'] },
    { caption: R`다른 면에 있는 점 $r\in F_1$으로 가려면 그래프의 vertex이나 edge를 지나야 한다.`, show: ['p', 'r', 'rp'] },
  ],
};

// 5. Jordan parity on a U-shaped polygon
const U = [[0, 0], [4, 0], [4, 3], [3, 3], [3, 1], [1, 1], [1, 3], [0, 3]];
const cnt = '(px<0)+(px<1)+(px<3)+(px<4)';
const figJordan = {
  kind: 'plane', view: [-1, 5.6, -0.6, 3.6], axes: false, params: { px: 0.5 },
  controls: [{ type: 'slider', param: 'px', min: -0.8, max: 4.6, step: 0.1, value: 0.5, label: '점 $p$ 옮기기' }],
  elements: [
    F('C', U, { color: 'blue', width: 2.4 }),
    { type: 'ray', id: 'ray', from: ['px', 2], dir: [1, 0], color: 'accent', width: 2, dash: true },
    P('p', ['px', 2], '$p$', { color: 'accent', size: 6, drag: true, labelPos: 'nw' }),
    T('cnt', [2, 3.35], `반직선과 $C$의 교점: {{${cnt}}}개`),
    T('odd', [2, -0.35], '홀수 → $p$는 **안쪽**', { when: `mod(${cnt},2)==1`, color: 'blue' }),
    T('even', [2, -0.35], '짝수 → $p$는 **바깥쪽**', { when: `mod(${cnt},2)==0`, color: 'red' }),
  ],
  frames: [
    { caption: R`$p$에서 오른쪽으로 반직선을 그어 다각형 $C$와 만나는 횟수를 센다.`, params: { px: 0.5 } },
    { caption: R`$C$의 변 하나를 가로지르면 교점이 하나 늘거나 줄어 홀짝이 바뀐다.`, params: { px: 2 } },
    { caption: R`$C$를 건너지 않고 움직이면 홀짝은 그대로다. 그래서 홀짝이 '안'과 '밖'을 정한다.`, params: { px: 3.5 } },
  ],
};

// 6. dual
const figDual = {
  kind: 'plane', view: [-1.05, 1.6, -0.95, 1.5], axes: false,
  sets: { dual: ['D0', 'D1', 'D2', 'd1', 'd2', 'd3', 'd4', 'd5'] },
  elements: [...exampleG(), ...dualEls()],
  frames: [
    { caption: R`plane graph $G$에는 안쪽 면 $F_1, F_2$와 바깥 면 $F_0$이 있다.` },
    { caption: R`면마다 점을 하나 찍는다.`, show: ['D0', 'D1', 'D2'] },
    { caption: R`각 edge $e$의 **양쪽 면**에 놓인 점을 잇는다. 이때 $e$만 가로지르도록 그린 선이 dual edge $e^*$다.`, show: ['D0', 'D1', 'D2', 'd5', 'd1'], highlight: { purple: ['d5', 'd1'], accent: ['e5', 'e1'] } },
    { caption: R`$G^*$에는 vertex가 세 개, edge가 다섯 개 있다. $e_1^*, e_2^*$는 parallel edge가 된다.`, show: ['dual'], dim: ['F1', 'F2'] },
    { caption: R`각 face length는 dual vertex의 degree와 같으므로 $\ell(F_0)=4,\ \ell(F_1)=\ell(F_2)=3$이다. 이를 모두 더하면 $10=2\cdot5$이다.`, show: ['dual'], dim: ['F1', 'F2'], labels: { D0: '$\\deg 4$', D1: '$\\deg 3$', D2: '$\\deg 3$' } },
  ],
};

// 7. cycle ↔ bond
const figBond = {
  kind: 'plane', view: [-1.05, 1.6, -0.95, 1.5], axes: false,
  sets: { dual: ['D0', 'D1', 'D2', 'd1', 'd2', 'd3', 'd4', 'd5'] },
  elements: [...exampleG(false), ...dualEls().map(e => Object.assign(e, { hidden: false, color: 'light', opacity: 1 }))],
  frames: [
    { caption: R`cycle $C_1=abca$는 edge $e_1,e_2,e_5$로 이루어져 있다. 안쪽에는 $F_1$만 있다.`, highlight: { accent: ['e1', 'e2', 'e5'] } },
    { caption: R`$C_1$을 가로지르는 dual edge는 $e_1^*,e_2^*,e_5^*$이다. 이들을 모두 제거하면 $F_1^*$ 하나만 분리된다. 이 edge set이 **bond**다.`, highlight: { accent: ['e1', 'e2', 'e5'], purple: ['d1', 'd2', 'd5', 'D1'] } },
    { caption: R`바깥 cycle $C_0=abcda$에 대응하는 bond $\{e_1^*,e_2^*,e_3^*,e_4^*\}$를 제거하면 $F_0^*$가 분리된다.`, highlight: { accent: ['e1', 'e2', 'e3', 'e4'], purple: ['d1', 'd2', 'd3', 'd4', 'D0'] } },
    { caption: R`반대로 $b$를 분리하는 bond $\{e_1,e_2\}$에 대응하는 edge를 $G^*$에서 찾으면 2-cycle $e_1^*e_2^*$이 된다.`, highlight: { accent: ['e1', 'e2', 'b'], purple: ['d1', 'd2'] } },
  ],
};

// 8. Euler by contraction
const O = [0.5, 0.5];
const st1 = { A: [0, 0], c: [1, 1], d: [0, 1] };
const e2s1 = bez2(st1.A, [1.25, -0.25], st1.c);
const st2 = { A: [0, 0], C: [1, 1] };
const e2s2 = e2s1, e4s2 = bez2(st2.A, [-0.25, 1.25], st2.C);
const loop2 = bez3(O, [1.9, 0.75], [0.75, -0.9], O), loop4 = bez3(O, [-0.9, 0.25], [0.25, 1.9], O);
const tag = (k, els) => els.map(e => Object.assign(e, { id: `${e.id}_${k}`, hidden: k > 0 }));
const figEuler = {
  kind: 'plane', view: [-0.55, 1.6, -0.5, 1.5], axes: false,
  sets: {
    S0: ['F1_0', 'F2_0', 'e1_0', 'e2_0', 'e3_0', 'e4_0', 'e5_0', 'a_0', 'b_0', 'c_0', 'd_0'],
    S1: ['F1_1', 'F2_1', 'e2_1', 'e3_1', 'e4_1', 'e5_1', 'A_1', 'c_1', 'd_1'],
    S2: ['F1_2', 'F2_2', 'e2_2', 'e4_2', 'e5_2', 'A_2', 'C_2'],
    S3: ['F1_3', 'F2_3', 'e2_3', 'e4_3', 'O_3'],
  },
  elements: [
    ...tag(0, [F('F1', [A, B, Cc], { color: 'accent' }), F('F2', [A, Cc, D], { color: 'blue' }),
      S('e1', [0, 0], [1, 0], { label: '$e_1$', labelPos: 's' }), S('e2', [1, 0], [1, 1], { label: '$e_2$', labelPos: 'e' }), S('e3', [1, 1], [0, 1], { label: '$e_3$', labelPos: 'n' }),
      S('e4', [0, 1], [0, 0], { label: '$e_4$', labelPos: 'w' }), S('e5', [0, 0], [1, 1], { label: '$e_5$', labelPos: 'nw' }),
      P('a', A, '$a$', { labelPos: 'sw' }), P('b', B, '$b$', { labelPos: 'se' }), P('c', Cc, '$c$', { labelPos: 'ne' }), P('d', D, '$d$', { labelPos: 'nw' })]),
    ...tag(1, [F('F1', [...e2s1, ...[[0.5, 0.5]]], { color: 'accent' }), F('F2', [st1.A, st1.c, st1.d], { color: 'blue' }),
      L('e2', e2s1, { label: '$e_2$', labelPos: 'se' }), S('e3', st1.c, st1.d, { label: '$e_3$', labelPos: 'n' }), S('e4', st1.d, st1.A, { label: '$e_4$', labelPos: 'w' }), S('e5', st1.A, st1.c, { label: '$e_5$', labelPos: 'nw' }),
      P('A', st1.A, '$a{=}b$', { labelPos: 'sw' }), P('c', st1.c, '$c$', { labelPos: 'ne' }), P('d', st1.d, '$d$', { labelPos: 'nw' })]),
    ...tag(2, [F('F1', e2s2, { color: 'accent' }), F('F2', e4s2, { color: 'blue' }),
      L('e2', e2s2, { label: '$e_2$', labelPos: 'se' }), L('e4', e4s2, { label: '$e_4$', labelPos: 'nw' }), S('e5', st2.A, st2.C, { label: '$e_5$', labelPos: 'se' }),
      P('A', st2.A, '$a{=}b$', { labelPos: 'sw' }), P('C', st2.C, '$c{=}d$', { labelPos: 'ne' })]),
    ...tag(3, [F('F1', loop2, { color: 'accent' }), F('F2', loop4, { color: 'blue' }),
      L('e2', loop2, { label: '$e_2$', labelPos: 'se' }), L('e4', loop4, { label: '$e_4$', labelPos: 'nw' }),
      P('O', O, '', { size: 6 })]),
  ],
  frames: [
    { caption: R`처음 그림에서는 $n-m+f = 4-5+3 = 2$이다. 이제 edge를 하나씩 **축약해** 보자.`, highlight: ['e1_0'] },
    { caption: R`$e_1$을 축약하면 $n$과 $m$은 각각 1씩 줄고 면의 수는 그대로다. 따라서 $3-4+3=2$이다. 이때 $e_2,e_5$는 parallel edge로 남겨 둔다.`, hide: ['S0'], show: ['S1'], highlight: ['e3_1'] },
    { caption: R`이어서 $e_3$을 축약한다. vertex와 edge가 다시 하나씩 줄어들어 $2-3+3=2$가 된다.`, hide: ['S0'], show: ['S2'], highlight: ['e5_2'] },
    { caption: R`마지막으로 $e_5$를 축약하면 vertex 하나와 loop 두 개가 남는다. Jordan curve theorem에 따라 loop 하나마다 면이 하나씩 늘어나므로, 이 그림에서도 $1-2+3=2$이다.`, hide: ['S0'], show: ['S3'] },
  ],
};

// 9. edge bound as a formula
const figBound = {
  kind: 'formula',
  parts: [{ id: 'L', tex: '2m' }, { id: 'eq', tex: '=' }, { id: 'S', tex: R`\sum_F \ell(F)` }, { id: 'ge', tex: R`\ge` }, { id: 'Rr', tex: '3f' }],
  frames: [
    { caption: R`모든 면의 둘레를 더하면 각 edge는 양쪽에서 한 번씩, 모두 두 번 계산된다.`, highlight: ['L', 'S'] },
    { caption: R`simple graph($n\ge3$)라면 모든 면의 둘레는 3 이상이다.`, highlight: ['S', 'ge', 'Rr'] },
    { caption: R`Euler’s formula에서 얻은 $f = 2-n+m$을 대입한다.`, labels: { Rr: '3(2-n+m)' }, highlight: ['Rr'] },
    { caption: R`부등식을 edge 수에 대해 정리하면 $m \le 3n-6$이다.`, labels: { L: 'm', eq: R`\le`, S: '3n-6', ge: '', Rr: '' }, highlight: ['L', 'eq', 'S'] },
    { caption: R`삼각형이 없으면 각 면의 둘레가 4 이상이므로 $2m\ge 4f$이다. 앞과 같은 방식으로 계산하면 $m\le 2n-4$를 얻는다.`, labels: { L: 'm', eq: R`\le`, S: '2n-4', ge: '', Rr: '' }, highlight: ['S'] },
  ],
};

// 10. outerplanar: K4 and K2,3
const sq = [[0, 0], [1, 0], [1, 1], [0, 1]].map(p => [p[0] - 0.5, p[1] - 0.5]);
const figOuter = {
  kind: 'plane', view: [-0.95, 0.95, -0.85, 0.95], axes: false,
  elements: [
    // K4 on a circle (outerplane attempt)
    F('cyc', sq, { color: 'gray', width: 2.2, fill: 'none' }),
    S('dg1', sq[0], sq[2], { color: 'red', width: 2.4, dash: true }), S('dg2', sq[1], sq[3], { color: 'red', width: 2.4, dash: true }),
    P('X', [0, 0], '', { color: 'red', size: 7 }),
    ...sq.map((p, i) => P('k' + i, p, '')),
    // K4 plane: triangle + centre
    F('tri', [[-0.6, -0.45], [0.6, -0.45], [0, 0.6]], { color: 'gray', width: 2.2, fill: 'none', hidden: true }),
    S('t1', [-0.6, -0.45], [0, -0.05], { hidden: true }), S('t2', [0.6, -0.45], [0, -0.05], { hidden: true }), S('t3', [0, 0.6], [0, -0.05], { hidden: true }),
    P('m', [0, -0.05], '', { color: 'accent', size: 6.5, hidden: true }),
    ...[[-0.6, -0.45], [0.6, -0.45], [0, 0.6]].map((p, i) => P('tv' + i, p, '', { hidden: true })),
    // K2,3 plane
    ...[['u1', [0, 0.75]], ['u2', [0, -0.75]]].map(([id, p]) => P(id, p, '', { color: 'teal', hidden: true })),
    ...[['w1', [-0.6, 0]], ['w2', [0, 0]], ['w3', [0.6, 0]]].map(([id, p]) => P(id, p, '', { hidden: true, color: id === 'w2' ? 'accent' : 'primary', size: id === 'w2' ? 6.5 : 4.5 })),
    ...['w1', 'w2', 'w3'].flatMap(w => [S(`${w}u1`, w, 'u1', { hidden: true }), S(`${w}u2`, w, 'u2', { hidden: true })]),
  ],
  sets: {
    att: ['cyc', 'dg1', 'dg2', 'X', 'k0', 'k1', 'k2', 'k3'],
    k4p: ['tri', 't1', 't2', 't3', 'm', 'tv0', 'tv1', 'tv2'],
    k23: ['u1', 'u2', 'w1', 'w2', 'w3', 'w1u1', 'w1u2', 'w2u1', 'w2u2', 'w3u1', 'w3u2'],
  },
  compare: true,
  frames: [
    { caption: R`$K_4$의 네 점을 바깥 면에 두면 두 대각선이 안에서 엇갈린다.` },
    { caption: R`교차를 피하려면 그림에서 주황색으로 표시한 vertex 하나를 안쪽에 놓아야 한다.`, hide: ['att'], show: ['k4p'] },
    { caption: R`$K_{2,3}$도 planar지만 가운데 점이 바깥 면에 닿지 못한다.`, hide: ['att'], show: ['k23'] },
  ],
};

// 11. subdivision vs K4
const figSubdiv = {
  kind: 'graph', layout: 'given', vertexShape: 'dot',
  vertices: [
    { id: '1', at: [0, 0] }, { id: '2', at: [2, 0] }, { id: '3', at: [1, 1.6] }, { id: '4', at: [1, 0.55] },
    { id: 's1', at: [1, 0], hidden: true, color: 'gray' }, { id: 's2', at: [1.5, 0.8], hidden: true, color: 'gray' }, { id: 's3', at: [0.5, 0.8], hidden: true, color: 'gray' }, { id: 's4', at: [0.5, 0.275], hidden: true, color: 'gray' },
  ],
  edges: [
    { id: 'e12', from: '1', to: '2' }, { id: 'e23', from: '2', to: '3' }, { id: 'e13', from: '1', to: '3' }, { id: 'e14', from: '1', to: '4' }, { id: 'e24', from: '2', to: '4' }, { id: 'e34', from: '3', to: '4' },
    { id: 'x1', from: '1', to: 's1', hidden: true }, { id: 'x2', from: 's1', to: '2', hidden: true },
    { id: 'y1', from: '2', to: 's2', hidden: true }, { id: 'y2', from: 's2', to: '3', hidden: true },
    { id: 'z1', from: '1', to: 's3', hidden: true }, { id: 'z2', from: 's3', to: '3', hidden: true },
    { id: 'w1', from: '1', to: 's4', hidden: true }, { id: 'w2', from: 's4', to: '4', hidden: true },
  ],
  sets: { sub: ['s1', 's2', 's3', 's4', 'x1', 'x2', 'y1', 'y2', 'z1', 'z2', 'w1', 'w2'], orig: ['e12', 'e23', 'e13', 'e14'] },
  compare: true,
  frames: [
    { caption: R`$K_4$` },
    { caption: R`$K_4$의 edge 몇 개에 회색으로 표시한 degree 2의 vertex를 끼워 넣었다. 이렇게 세분해도 위상은 변하지 않는다.`, hide: ['orig'], show: ['sub'], highlight: { accent: ['1', '2', '3', '4'] } },
  ],
};

// 12. Example 8.22: contract the pairs
const aA = i => pol(1, 90 + 72 * i), bA = i => pol(1.75, 90 + 72 * i + 14);
const figMinor = (() => {
  const els = [];
  const bAt = i => { const a = aA(i), b = bA(i); return [`${b[0]}+s*(${r3(a[0] - b[0])})`, `${b[1]}+s*(${r3(a[1] - b[1])})`]; };
  for (let i = 0; i < 5; i++) {
    els.push(S('m' + i, 'A' + i, 'B' + i, { color: 'accent', width: 3 }));
    els.push(S('p' + i, 'A' + i, 'B' + ((i + 1) % 5)));
    els.push(S('q' + i, 'A' + i, 'B' + ((i + 2) % 5)));
  }
  for (let i = 0; i < 5; i++) {
    els.push(P('A' + i, aA(i), `$a_${i}$`, { size: 5, labelPos: 'c', color: 'primary' }));
    els.push(P('B' + i, bAt(i), `$b_${i}$`, { size: 5, color: 'teal', labelPos: ['n', 'nw', 'sw', 'se', 'ne'][i] }));
  }
  els.forEach(e => { if (e.type === 'point' && e.id[0] === 'A') e.labelPos = ['s', 'e', 'n', 'n', 'w'][+e.id[1]]; });
  return {
    kind: 'plane', view: [-2.15, 2.15, -1.85, 2.15], axes: false, params: { s: 0 },
    controls: [{ type: 'slider', param: 's', min: 0, max: 1, step: 0.05, value: 0, label: '쌍 $\\{a_i,b_i\\}$ 줄이기' }],
    sets: { contract: ['m0', 'm1', 'm2', 'm3', 'm4'] },
    elements: els,
    frames: [
      { caption: R`그래프 $G$의 모든 vertex는 degree가 3이다. 주황색 edge $a_ib_i$는 vertex 쌍 $B_i=\{a_i,b_i\}$를 잇는다.`, params: { s: 0 } },
      { caption: R`각 쌍을 잇는 edge를 차례로 축약해 보자.`, params: { s: 0.6 } },
      { caption: R`이렇게 얻은 그래프가 $K_5$이므로 $G$는 $K_5$를 **minor**로 갖는다.`, params: { s: 1 }, labels: { B0: null, B1: null, B2: null, B3: null, B4: null } },
      { caption: R`$K_5$의 **subdivision**에는 degree가 4인 vertex가 다섯 개 필요하다. 그런데 $G$의 maximum degree는 3이므로 이런 subdivision을 subgraph로 포함할 수 없다.`, params: { s: 0 } },
    ],
  };
})();

// 13. Petersen: K3,3 subdivision and K5 minor
const figPetersen = {
  kind: 'graph', generator: { name: 'petersen' }, showIds: true,
  sets: { v1: ['1', '1-2', '5-1', '1-6'], spokes: ['1-6', '2-7', '3-8', '4-9', '5-10'] },
  frames: [
    { caption: R`Petersen 그래프에서 $K_{3,3}$의 subdivision을 찾아보자.` },
    { caption: R`vertex 1을 지운다.`, hide: ['v1'] },
    { caption: R`degree 2가 된 2, 5, 6은 길 $3\text{–}2\text{–}7$, $4\text{–}5\text{–}10$, $8\text{–}6\text{–}9$의 중간점일 뿐이다.`, hide: ['v1'], highlight: { gray: ['2', '5', '6'] } },
    { caption: R`주황색 vertex $\{3,9,10\}$과 파란색 vertex $\{4,7,8\}$을 두 부류의 branch vertex로 보면 $K_{3,3}$의 **subdivision**임을 알 수 있다.`, hide: ['v1'], highlight: { accent: ['3', '9', '10'], blue: ['4', '7', '8'] } },
    { caption: R`다른 방법으로 바퀴살 다섯 개를 축약해 보자. 바깥 5-cycle과 안쪽 별의 vertex가 쌍으로 합쳐지면서 $K_5$를 **minor**로 얻는다.`, highlight: { accent: ['spokes'] } },
  ],
};

// 14–15. coloring around a degree-5 vertex (shared example)
const COL = { 1: 'red', 2: 'blue', 3: 'green', 4: 'purple', 5: 'teal', 6: 'accent' };
const nb = [90, 18, -54, -126, 162].map(g => pol(1, g));
const kv = {
  v: [0, 0], v1: nb[0], v2: nb[1], v3: nb[2], v4: nb[3], v5: nb[4],
  x: [1.05, 1.55], y: [1.95, 0.15], z: [1.45, 0.75], w: [-1.7, -0.9],
};
const kcol = { v1: 1, v2: 2, v3: 3, v4: 4, v5: 5, x: 3, y: 1, z: 4, w: 2 };
const kEdges = [['v', 'v1'], ['v', 'v2'], ['v', 'v3'], ['v', 'v4'], ['v', 'v5'], ['v1', 'v2'], ['v2', 'v3'], ['v3', 'v4'], ['v4', 'v5'], ['v5', 'v1'],
  ['v1', 'x'], ['x', 'y'], ['y', 'v3'], ['v2', 'z'], ['z', 'x'], ['z', 'y'], ['v4', 'w'], ['v5', 'w']];
const kempeGraph = (extra = {}) => Object.assign({
  kind: 'graph', layout: 'given', aspect: 1.25,
  vertices: Object.entries(kv).map(([id, at]) => Object.assign({ id, at, label: id === 'v' ? '$v$' : String(kcol[id]) }, id === 'v' ? { fill: 'light' } : { fill: COL[kcol[id]] })),
  edges: kEdges.map(([a, b]) => ({ id: `${a}-${b}`, from: a, to: b })),
}, extra);
const figSix = kempeGraph({
  sets: { star: ['v-v1', 'v-v2', 'v-v3', 'v-v4', 'v-v5'] },
  frames: [
    { caption: R`plane graph에는 degree 5 이하인 vertex $v$가 있다($m\le3n-6$이라 average degree가 6 미만).`, highlight: { accent: ['v'] } },
    { caption: R`$v$를 빼고 나머지를 귀납적으로 색칠한다. $v$의 이웃은 5개뿐이니 색은 많아야 5개 쓰인다.`, highlight: { accent: ['star'] } },
    { caption: R`색이 6개면 하나가 반드시 남는다. $v$에 6번 색을 준다.`, labels: { v: '6' }, style: { v: { fill: 'accent' } } },
  ],
});
const figKempe = kempeGraph({
  sets: {
    c13: ['v1-x', 'x-y', 'y-v3'],
    cyc: ['v-v1', 'v1-x', 'x-y', 'y-v3', 'v-v3'],
    c24: ['v2-z'],
  },
  frames: [
    { caption: R`다섯 색만 쓸 수 있다고 하자. 이웃 다섯 개가 모두 다른 색이면 $v$에 쓸 색이 없다.` },
    { caption: R`색 1과 3만 남겼을 때 생기는 connected component가 1–3 사슬이다. 이 사슬에서 두 색을 맞바꿔도 $v_1$ 주변에 색 1이 남는다. 사슬이 $v_3$까지 이어지기 때문이다.`, highlight: { accent: ['c13'] } },
    { caption: R`그런데 이 사슬과 $v$가 **닫힌 고리**를 만든다. 이웃 2는 고리 안에, 이웃 4는 밖에 있다.`, highlight: { accent: ['cyc'] }, focus: ['cyc', 'v2', 'v4'] },
    { caption: R`그래서 2에서 출발한 2–4 사슬은 고리를 건너지 못해 4에 닿지 못한다.`, highlight: { accent: ['cyc'], blue: ['c24'] } },
    { caption: R`그 사슬에서만 2와 4를 맞바꾼다. 색칠은 여전히 적절하고, $v$ 주변에서 색 2가 사라졌다.`, labels: { v2: '4', z: '2' }, style: { v2: { fill: 'purple' }, z: { fill: 'blue' } }, highlight: { blue: ['c24'] }, focus: ['v2', 'z', 'v', 'v1', 'v3', 'v4', 'v5'] },
    { caption: R`$v$에 색 2를 준다. **다섯 색으로 충분하다.**`, labels: { v2: '4', z: '2', v: '2' }, style: { v2: { fill: 'purple' }, z: { fill: 'blue' }, v: { fill: 'blue' } } },
  ],
});

// 16. Kempe's flaw (source Figure 8.2)
const fv = { v: [0, 0], v1: pol(1, 90), v2: pol(1, 18), v3: pol(1, -54), v4: pol(1, -126), v5: pol(1, 162), a: [-2.1, 1.3], b: [2.1, 1.3], w: [0, -2.05] };
const fcol = { v1: 1, v2: 2, v3: 3, v4: 4, v5: 2, a: 3, b: 4, w: 1 };
const fEdges = [['v', 'v1'], ['v', 'v2'], ['v', 'v3'], ['v', 'v4'], ['v', 'v5'], ['v1', 'v2'], ['v2', 'v3'], ['v3', 'v4'], ['v4', 'v5'], ['v5', 'v1'],
  ['a', 'v1'], ['a', 'v5'], ['a', 'v4'], ['a', 'w'], ['b', 'v1'], ['b', 'v2'], ['b', 'v3'], ['b', 'w'], ['w', 'v3'], ['w', 'v4']];
const nm = { v1: '$v_1$', v2: '$v_2$', v3: '$v_3$', v4: '$v_4$', v5: '$v_5$', a: '$a$', b: '$b$', w: '$w$' };
const figFlaw = {
  kind: 'graph', layout: 'given', aspect: 1.45,
  vertices: Object.entries(fv).map(([id, at]) => Object.assign({ id, at, label: id === 'v' ? '$v$' : String(fcol[id]) }, id === 'v' ? { fill: 'light' } : { fill: COL[fcol[id]] })),
  edges: [...fEdges.map(([p, q]) => ({ id: `${p}-${q}`, from: p, to: q })), { id: 'a-b', from: 'a', to: 'b' }],
  sets: {
    P13: ['a-v1', 'a-w', 'w-v3'], P14: ['b-v1', 'b-w', 'w-v4'],
    H: ['b-v2'], Hp: ['a-v5'],
  },
  frames: [
    { caption: R`네 색으로 칠해 보자. degree가 5인 $v$의 이웃은 $1,2,3,4,2$의 색을 쓴다. 위에서 시계 방향으로 읽으면 $v_1,\dots,v_5$이다. 왼쪽 위는 $a$, 오른쪽 위는 $b$, 맨 아래는 $w$이다.` },
    { caption: R`1–3 길 $v_1\,a\,w\,v_3$ (초록)과 1–4 길 $v_1\,b\,w\,v_4$ (보라)가 **색 1인 $w$에서 교차**한다.`, highlight: { green: ['P13'], purple: ['P14'] } },
    { caption: R`$v_2$를 포함하는 2–4 사슬 $H=\{v_2,b\}$에서 두 색을 맞바꾼다. 이 단계에서는 이웃한 vertex들의 색이 여전히 다르다.`, highlight: { blue: ['H'] }, labels: { v2: '4', b: '2' }, style: { v2: { fill: 'purple' }, b: { fill: 'blue' } } },
    { caption: R`이번에는 처음에 $v_5$의 2–3 사슬이었던 $H'=\{v_5,a\}$에서도 두 색을 바꾼다. 이제 $N(v)$ 주변에는 색 2가 보이지 않는다.`, highlight: { blue: ['Hp'] }, labels: { v2: '4', b: '2', v5: '3', a: '2' }, style: { v2: { fill: 'purple' }, b: { fill: 'blue' }, v5: { fill: 'green' }, a: { fill: 'blue' } } },
    { caption: R`하지만 $a$와 $b$가 모두 색 2가 되어 edge $ab$의 양 끝점이 같은 색이다. 첫 번째 교환 뒤에는 $H'$이 더 이상 하나의 사슬이 아니었기 때문이다.`, highlight: { red: ['a-b'] }, labels: { v2: '4', b: '2', v5: '3', a: '2' }, style: { v2: { fill: 'purple' }, b: { fill: 'blue' }, v5: { fill: 'green' }, a: { fill: 'blue' } } },
  ],
};

/* ───────────────────────── figures inside proofs (step figures) ───────────────────────── */
const sf = (viz, caption) => Object.assign({ viz }, caption ? { caption } : {});
const lerp = (p, q, t) => [r3(p[0] + (q[0] - p[0]) * t), r3(p[1] + (q[1] - p[1]) * t)];
const scale = (pts, k) => pts.map(p => [r3(p[0] * k), r3(p[1] * k)]);
const ring = (outer, inner) => [...outer, outer[0], inner[0], ...inner.slice(1).reverse(), inner[0]]; // keyhole band
const mov = (p, q) => [`${p[0]}+s*(${r3(q[0] - p[0])})`, `${p[1]}+s*(${r3(q[1] - p[1])})`]; // p → q as s: 0 → 1

// prop-8.2 s2: a chord splits the inside; a conflicting chord must go outside
const cA = pol(1, 120), cB = pol(1, -60), cCc = pol(1, 30), cDd = pol(1, 210);
const figChord = {
  kind: 'plane', view: [-1.7, 1.7, -1.35, 1.6], axes: false,
  elements: [
    F('R1', arcPts(1, -60, 120), { color: 'accent', hidden: true }), F('R2', arcPts(1, 120, 300), { color: 'blue', hidden: true }),
    { type: 'circle', id: 'C', center: [0, 0], r: 1, color: 'gray', width: 2.2 },
    S('ab', 'a', 'b', { color: 'ink', width: 2.5 }),
    S('cdIn', 'c', 'd', { color: 'red', width: 2.5, dash: true, hidden: true }),
    P('X', [0, 0], '', { color: 'red', size: 7, hidden: true }),
    L('cdOut', [cCc, ...arcPts(1.4, 30, 210), cDd], { color: 'green', width: 2.5, hidden: true }),
    P('a', cA, '$a$', { labelPos: 'nw' }), P('b', cB, '$b$', { labelPos: 'se' }), P('c', cCc, '$c$', { labelPos: 'e', color: 'green' }), P('d', cDd, '$d$', { labelPos: 'w', color: 'green' }),
  ],
  frames: [
    { caption: R`현 $ab$를 원 안에 그리면 안쪽이 두 칸(주황·파랑)으로 갈린다.`, show: ['R1', 'R2'] },
    { caption: R`$ab$와 충돌하는 현 $cd$의 두 끝점 $c,d$는 서로 다른 영역의 경계에 놓인다. 두 끝점을 원 안에서 이으면 반드시 $ab$와 만난다.`, show: ['R1', 'R2', 'cdIn', 'X'] },
    { caption: R`그래서 $cd$는 바깥쪽에 그려야 한다. **충돌하는 두 현은 서로 다른 쪽**에 놓인다.`, show: ['cdOut'] },
  ],
};

// a convex pentagon used by the Jordan-curve proofs
const pent = [90, 18, -54, -126, 162].map(g => pol(1.2, g));
// lem-8.4 s1: the collar and its two sides
const figCollar = {
  kind: 'plane', view: [-1.75, 1.75, -1.4, 1.6], axes: false,
  elements: [
    F('out', ring(scale(pent, 1.22), pent), { color: 'accent', hidden: true }),
    F('in', ring(pent, scale(pent, 0.78)), { color: 'green', hidden: true }),
    F('o1', scale(pent, 1.22), { color: 'gray', fill: 'none', dash: true, width: 1.5, hidden: true }),
    F('o2', scale(pent, 0.78), { color: 'gray', fill: 'none', dash: true, width: 1.5, hidden: true }),
    F('C', pent, { color: 'blue', fill: 'none', width: 2.6 }),
    T('lC', [0, 0], '$C$'),
  ],
  frames: [
    { caption: R`단순 닫힌 다각형 $C$를 생각하자.` },
    { caption: R`$C$에 바짝 붙은 얇은 띠(점선 사이)를 잡는다. vertex에서는 작은 원판, edge에서는 얇은 직사각형을 이어 붙인 것이다.`, show: ['o1', 'o2'] },
    { caption: R`띠에서 $C$를 제외하면 초록색 안쪽 부분과 주황색 바깥쪽 부분이 남는다. $C$를 따라 걸으면 한쪽은 왼편에, 다른 쪽은 오른편에 놓인다.`, show: ['in', 'out'] },
  ],
};

// lem-8.4 s2: rotating the ray past a vertex changes the count by 0 or 2
const triV = [[1, 0], [3, -1], [3, 1]];
function rayHits(th) {
  const d = [Math.cos(th), Math.sin(th)], out = [];
  for (let i = 0; i < 3; i++) {
    const p = triV[i], q = triV[(i + 1) % 3], e = [q[0] - p[0], q[1] - p[1]];
    const den = d[0] * -e[1] - d[1] * -e[0];
    if (Math.abs(den) < 1e-9) continue;
    const t = (p[0] * -e[1] - p[1] * -e[0]) / den, u = (d[0] * p[1] - d[1] * p[0]) / den;
    if (t > 1e-6 && u >= -1e-9 && u <= 1 + 1e-9) out.push([r3(t * d[0]), r3(t * d[1])]);
  }
  return out.filter((p, i, a) => a.findIndex(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-3) === i);
}
const rayTh = [0.17, 0, -0.17, Math.atan(1 / 3), 0.42];
const figRayTurn = {
  kind: 'plane', view: [-0.4, 3.9, -1.5, 1.7], axes: false, params: { th: rayTh[0] },
  elements: [
    F('T', triV, { color: 'blue', width: 2.4 }),
    { type: 'ray', id: 'ray', from: [0, 0], dir: ['cos(th)', 'sin(th)'], color: 'accent', width: 2, dash: true },
    P('p', [0, 0], '$p$', { color: 'accent', size: 6, labelPos: 'w' }),
    ...rayTh.flatMap((th, k) => rayHits(th).map((h, j) => P(`h${k}_${j}`, h, '', { color: 'red', size: 6, hidden: true }))),
  ],
  frames: rayTh.map((th, k) => {
    const n = rayHits(th).length;
    const cap = [
      R`$p$를 중심으로 반직선을 돌려 보자. 지금은 교점이 ${n}개다.`,
      R`반직선이 이 vertex를 지나면 교점 하나가 **이웃한 edge로 옮겨 갈** 뿐이다.`,
      R`vertex를 지난 뒤에도 교점은 여전히 ${n}개다.`,
      R`이 vertex에서는 두 edge가 같은 쪽에 있어, 두 교점이 **함께** vertex로 모인다.`,
      R`반직선이 vertex를 지나면 두 교점이 함께 사라져 교점이 ${n}개가 된다. 교점 수가 그대로이거나 두 개씩 변하므로 **홀짝은 바뀌지 않는다**.`,
    ][k];
    return { caption: cap, params: { th: r3(th) }, show: rayHits(th).map((_, j) => `h${k}_${j}`) };
  }),
};

// thm-8.5 s1: the two collar sides have different parity
const pM = lerp(pent[1], pent[2], 0.5), nrm = pol(0.13, -18);
const qIn = [r3(pM[0] - nrm[0]), r3(pM[1] - nrm[1])], qOut = [r3(pM[0] + nrm[0]), r3(pM[1] + nrm[1])];
const figParitySides = {
  kind: 'plane', view: [-1.6, 2.4, -1.4, 1.55], axes: false,
  elements: [
    F('C', pent, { color: 'blue', fill: 'none', width: 2.6 }),
    { type: 'ray', id: 'rIn', from: qIn, dir: [1, 0], color: 'green', width: 2, dash: true, hidden: true },
    { type: 'ray', id: 'rOut', from: qOut, dir: [1, 0], color: 'accent', width: 2, dash: true, hidden: true },
    P('qi', qIn, '', { color: 'green', size: 6 }), P('qo', qOut, '', { color: 'accent', size: 6 }),
    T('ti', [0.35, -0.75], '안쪽 조각: 교점 1개(홀수)', { color: 'green', hidden: true }),
    T('to', [1.6, -0.75], '바깥쪽: 0개(짝수)', { color: 'accent', hidden: true }),
  ],
  frames: [
    { caption: R`한 edge를 사이에 두고 두 점을 고른다. 한 점은 초록색으로 표시한 띠의 안쪽에, 다른 점은 주황색으로 표시한 바깥쪽에 있다.` },
    { caption: R`오른쪽으로 반직선을 쏘면 교점 수의 홀짝이 다르다. 홀짝은 $C$를 피해 움직이는 동안 변하지 않으므로, 두 조각은 $C$를 건너지 않고는 이어지지 않는다.`, show: ['rIn', 'rOut', 'ti', 'to'] },
  ],
};
// thm-8.5 s2: the shortest segment from p to C ends in one of the collar pieces
function nearestOn(poly, p) {
  let best = null;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], e = [b[0] - a[0], b[1] - a[1]];
    let t = ((p[0] - a[0]) * e[0] + (p[1] - a[1]) * e[1]) / (e[0] * e[0] + e[1] * e[1]);
    t = Math.max(0, Math.min(1, t));
    const q = [a[0] + t * e[0], a[1] + t * e[1]], d = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (!best || d < best.d) best = { q: [r3(q[0]), r3(q[1])], d };
  }
  return best.q;
}
const pFar = [-1.55, -1.15], pNear = [0.25, 0.35];
const figShortest = {
  kind: 'plane', view: [-1.9, 1.75, -1.45, 1.6], axes: false,
  elements: [
    F('out', ring(scale(pent, 1.22), pent), { color: 'accent' }),
    F('in', ring(pent, scale(pent, 0.78)), { color: 'green' }),
    F('C', pent, { color: 'blue', fill: 'none', width: 2.6 }),
    S('sp', pFar, nearestOn(pent, pFar), { color: 'accent', width: 2.4, arrow: 'end' }),
    S('sq', pNear, nearestOn(pent, pNear), { color: 'green', width: 2.4, arrow: 'end', hidden: true }),
    P('p', pFar, '$p$', { color: 'accent', size: 6, labelPos: 'w' }),
    P('q', pNear, '$q$', { color: 'green', size: 6, labelPos: 'n', hidden: true }),
  ],
  frames: [
    { caption: R`$C$ 밖의 아무 점 $p$에서 $C$까지 가장 짧은 선분을 긋는다. 끝부분이 띠의 한 조각(여기선 바깥쪽)에 들어간다.` },
    { caption: R`어느 점에서 출발해도 띠의 두 부분 중 하나에 닿을 수 있다. 따라서 $C$의 여집합에는 connected component가 **많아야 두 개**다. 앞에서 두 부분이 서로 이어지지 않음을 보였으므로 정확히 두 개다.`, show: ['sq', 'q'] },
  ],
};

// thm-8.10 s2–s3: a small circle around a vertex crosses the bond's edges an even number of times
const figCircleBond = {
  kind: 'plane', view: [-0.95, 1.55, -0.55, 1.5], axes: false,
  elements: [
    F('bg', [[-0.95, -0.55], [1.55, -0.55], [1.55, 1.5], [-0.95, 1.5]], { color: 'blue', opacity: 0.12, hidden: true }),
    F('F1', [A, B, Cc], { color: 'accent', hidden: true }), F('F2', [A, Cc, D], { color: 'blue', hidden: true }),
    ...exampleG(false).filter(e => e.type === 'segment'),
    { type: 'circle', id: 'ring', center: [0, 0], r: 0.3, color: 'purple', width: 2, dash: true, hidden: true },
    P('x1', [0.3, 0], '', { color: 'red', size: 6, hidden: true }), P('x5', pol(0.3, 45), '', { color: 'red', size: 6, hidden: true }),
    P('x4', [0, 0.3], '', { color: 'gray', size: 5, hidden: true }),
    ...exampleG(false).filter(e => e.type === 'point'),
    T('cls', [0.3, 1.3], '면의 두 부류: $\\{F_1\\}$ | $\\{F_0,F_2\\}$', { hidden: true }),
  ],
  frames: [
    { caption: R`bond $B^*=\{e_1^*,e_2^*,e_5^*\}$를 제거하면 면들이 주황색으로 표시한 $F_1$과 파란색으로 표시한 $F_0, F_2$로 나뉜다.`, show: ['bg', 'F1', 'F2', 'cls'], highlight: { accent: ['e1', 'e2', 'e5'] } },
    { caption: R`vertex $a$ 둘레로 작은 원을 돈다. 부류가 바뀌는 곳은 $B$의 edge($e_1, e_5$, 빨간 점)를 건널 때뿐이다.`, show: ['bg', 'F1', 'F2', 'ring', 'x1', 'x5', 'x4'], highlight: { accent: ['e1', 'e2', 'e5'] } },
    { caption: R`원을 한 바퀴 돌면 처음의 면으로 돌아오므로 $B$의 edge를 **짝수 번** 가로지른다. 따라서 $B$만 남긴 그래프에서는 모든 vertex의 degree가 짝수이고, $B$를 cycle들로 분해할 수 있다.`, show: ['bg', 'F1', 'F2', 'ring', 'x1', 'x5'], highlight: { accent: ['e1', 'e2', 'e5'] }, labels: { a: '$a$: 2', b: '$b$: 2', c: '$c$: 2', d: '$d$: 0' } },
  ],
};

// ex-8.11: flow from face potentials
const mid = (p, q) => lerp(p, q, 0.5);
const figFlow = {
  kind: 'plane', view: [-1.05, 1.6, -0.6, 1.5], axes: false,
  elements: [
    S('e1', 'a', 'b', { arrow: 'end' }), S('e2', 'b', 'c', { arrow: 'end' }), S('e3', 'c', 'd', { arrow: 'end' }),
    S('e4', 'd', 'a', { arrow: 'end' }), S('e5', 'a', 'c', { arrow: 'end' }),
    P('D0', F0c, '$p(F_0)=0$', { color: 'purple', size: 6, labelPos: 's', hidden: true }),
    P('D1', F1c, '$1$', { color: 'purple', size: 6, labelPos: 'e', hidden: true }),
    P('D2', F2c, '$3$', { color: 'purple', size: 6, labelPos: 'w', hidden: true }),
    T('f1', add(mid(A, B), [0, -0.13]), '$f=1$', { color: 'red', hidden: true }), T('f2', add(mid(B, Cc), [0.2, 0]), '$1$', { color: 'red', hidden: true }),
    T('f3', add(mid(Cc, D), [0, 0.13]), '$3$', { color: 'red', hidden: true }), T('f4', add(mid(D, A), [-0.13, 0]), '$3$', { color: 'red', hidden: true }),
    T('f5', add(mid(A, Cc), [0.12, -0.08]), '$2$', { color: 'red', hidden: true }),
    P('a', A, '$a$', { labelPos: 'sw' }), P('b', B, '$b$', { labelPos: 'se' }), P('c', Cc, '$c$', { labelPos: 'ne' }), P('d', D, '$d$', { labelPos: 'nw' }),
  ],
  sets: { pot: ['D0', 'D1', 'D2'], val: ['f1', 'f2', 'f3', 'f4', 'f5'] },
  frames: [
    { caption: R`edge에 방향을 주고, 면(dual vertex)에 퍼텐셜 $p(F_0)=0,\ p(F_1)=1,\ p(F_2)=3$을 준다.`, show: ['pot'] },
    { caption: R`$f(e)=p(\text{왼쪽 면})-p(\text{오른쪽 면})$이다. 예를 들어 $e_5$의 왼쪽 면 $F_2$의 퍼텐셜은 3이고 오른쪽 면 $F_1$의 퍼텐셜은 1이므로 $f(e_5)=2$이다.`, show: ['pot', 'val'], highlight: { accent: ['e5'] } },
    { caption: R`vertex $a$에서 나가는 값의 합 $1+2$는 들어오는 값의 합 $3$과 같다. 모든 vertex에서 이 등식이 성립하므로 $f$는 **흐름**이다.`, show: ['pot', 'val'], highlight: { accent: ['e1', 'e5'], blue: ['e4'] } },
  ],
};

// def-8.12: contraction in a multigraph keeps parallel edges and loops
const figContract = {
  kind: 'graph', layout: 'given', aspect: 1.2,
  vertices: [{ id: 'a', at: [0, 0], label: '$a$' }, { id: 'b', at: [1, 0], label: '$b$' }, { id: 'c', at: [1, 1], label: '$c$' }, { id: 'd', at: [0, 1], label: '$d$' },
    { id: 'ab', at: [0.5, 0], label: '$a{=}b$', hidden: true }, { id: 'abc', at: [0.7, 0.5], label: '$a{=}b{=}c$', hidden: true }],
  edges: [
    { id: 'e1', from: 'a', to: 'b', label: '$e_1$' }, { id: 'e2', from: 'b', to: 'c', label: '$e_2$' }, { id: 'e3', from: 'c', to: 'd', label: '$e_3$' },
    { id: 'e4', from: 'd', to: 'a', label: '$e_4$' }, { id: 'e5', from: 'a', to: 'c', label: '$e_5$' },
    { id: 'g2', from: 'ab', to: 'c', label: '$e_2$', hidden: true }, { id: 'g5', from: 'ab', to: 'c', label: '$e_5$', hidden: true },
    { id: 'g3', from: 'c', to: 'd', label: '$e_3$', hidden: true }, { id: 'g4', from: 'd', to: 'ab', label: '$e_4$', hidden: true },
    { id: 'h2', from: 'abc', to: 'abc', label: '$e_2$', hidden: true }, { id: 'h3', from: 'abc', to: 'd', label: '$e_3$', hidden: true }, { id: 'h4', from: 'd', to: 'abc', label: '$e_4$', hidden: true },
  ],
  sets: { G0: ['a', 'b', 'e1', 'e2', 'e3', 'e4', 'e5'], G1: ['ab', 'g2', 'g5', 'g3', 'g4'], G2: ['abc', 'h2', 'h3', 'h4'] },
  frames: [
    { caption: R`$e_1=ab$를 축약한다.`, highlight: { accent: ['e1'] } },
    { caption: R`$a,b$가 합쳐진다. 공통 이웃 $c$로 가던 $e_2, e_5$는 **parallel edge**로 남는다.`, hide: ['G0'], show: ['G1'], highlight: { accent: ['g2', 'g5'] } },
    { caption: R`이제 $e_5$를 축약하면 평행했던 $e_2$는 **loop**가 된다. 축약할 때마다 vertex와 edge가 하나씩 줄어든다.`, hide: ['G0', 'c', 'g3', 'g4', 'g2', 'g5', 'ab'], show: ['G2'], highlight: { accent: ['h2'] } },
  ],
};

// thm-8.13 s2: a loop separates its two sides
const figLoops = {
  kind: 'plane', view: [-0.55, 1.6, -0.5, 1.5], axes: false,
  elements: [
    F('A2', loop2, { color: 'accent' }), F('A4', loop4, { color: 'blue' }),
    L('l2', loop2, { label: '$\\ell_1$', labelPos: 'se' }), L('l4', loop4, { label: '$\\ell_2$', labelPos: 'nw' }),
    P('O', O, '', { size: 6 }),
    T('cnt', [0.5, 1.38], 'loop {{2-h}}개 → 면 {{3-h}}개'),
  ],
  params: { h: 0 },
  frames: [
    { caption: R`vertex 하나에 loop 두 개가 달려 있다. 주황색 면과 파란색 면에 바깥 면까지 합하면 면은 세 개다.`, params: { h: 0 } },
    { caption: R`loop $\ell_2$의 안과 밖은 조르당 정리에 의해 **다른** 면이다. $\ell_2$를 지우면 그 두 면이 하나로 합쳐진다.`, params: { h: 1 }, hide: ['l4', 'A4'] },
  ],
};

// cor-8.14: contract until every component is a single vertex
const figComp = {
  kind: 'graph', layout: 'given', aspect: 1.6,
  vertices: [{ id: 'p', at: [0, 0] }, { id: 'q', at: [1, 0] }, { id: 'r', at: [0.5, 0.85] }, { id: 's', at: [2, 0.4] }, { id: 't', at: [2.8, 0.4] },
    { id: 'pq', at: [0.5, 0.3], hidden: true }, { id: 'st', at: [2.4, 0.4], hidden: true }],
  edges: [{ id: 'pq0', from: 'p', to: 'q' }, { id: 'qr', from: 'q', to: 'r' }, { id: 'rp', from: 'r', to: 'p' }, { id: 'st0', from: 's', to: 't' },
    { id: 'L1', from: 'pq', to: 'pq', hidden: true }],
  vertexShape: 'dot',
  sets: { before: ['p', 'q', 'r', 's', 't', 'pq0', 'qr', 'rp', 'st0'], after: ['pq', 'st', 'L1'] },
  frames: [
    { caption: R`이 그래프는 connected component가 두 개이므로 $n-m+f=5-4+2=3=1+c$이다.` },
    { caption: R`loop가 아닌 edge를 모두 축약하면 각 성분에 vertex가 하나씩 남는다. 그림에는 loop가 하나, 면이 두 개 있으므로 $2-1+2=3$이다. 축약해도 $n-m$, $f$, $c$는 모두 변하지 않는다.`, hide: ['before'], show: ['after'] },
  ],
};

// lem-8.15: theta graph
const thX = [-1.2, 0], thY = [1.2, 0];
const P1 = bez2(thX, [0, 1.6], thY), P3 = bez2(thX, [0, -1.6], thY);
const figTheta = {
  kind: 'plane', view: [-1.7, 1.7, -1.05, 1.1], axes: false,
  elements: [
    F('U', [...P1, thX], { color: 'accent', hidden: true }), F('Dn', [...P3, thX], { color: 'blue', hidden: true }),
    L('P1', P1, { width: 2.4, label: '$P_1$', labelPos: 'n' }), S('P2', thX, thY, { width: 2.4, label: '$P_2$', labelPos: 'n' }), L('P3', P3, { width: 2.4, label: '$P_3$', labelPos: 's' }),
    P('x', thX, '$x$', { labelPos: 'w' }), P('y', thY, '$y$', { labelPos: 'e' }),
    T('tU', [0, 0.42], '$P_1\\cup P_2$', { hidden: true }), T('tD', [0, -0.42], '$P_2\\cup P_3$', { hidden: true }),
    T('tO', [1.25, 0.85], '바깥: $P_1\\cup P_3$', { hidden: true }),
  ],
  frames: [
    { caption: R`두 끝점 $x,y$만 공유하고 그 밖에서는 만나지 않는 세 호를 그린다.` },
    { caption: R`평면이 정확히 세 면으로 나뉜다. 각 면의 경계는 호 두 개의 합이다.`, show: ['U', 'Dn', 'tU', 'tD', 'tO'] },
  ],
};

// lem-8.16 s2–s3: adding an ear splits a face into two faces bounded by cycles
const hx6 = [120, 60, 0, -60, -120, 180].map(g => pol(1.2, g)); // x = hx6[0], y = hx6[3]
const earMid = [0.1, 0.05];
const figEar = {
  kind: 'plane', view: [-1.6, 1.6, -1.35, 1.45], axes: false,
  elements: [
    F('Fa', hx6, { color: 'gray', opacity: 0.35 }),
    F('Fr1', [hx6[0], hx6[1], hx6[2], hx6[3], earMid], { color: 'accent', hidden: true }),
    F('Fr2', [hx6[3], hx6[4], hx6[5], hx6[0], earMid], { color: 'blue', hidden: true }),
    F('CF', hx6, { color: 'ink', fill: 'none', width: 2.2 }),
    L('R1', [hx6[0], hx6[1], hx6[2], hx6[3]], { color: 'accent', width: 3, hidden: true }),
    L('R2', [hx6[3], hx6[4], hx6[5], hx6[0]], { color: 'blue', width: 3, hidden: true }),
    L('Pe', [hx6[0], earMid, hx6[3]], { color: 'red', width: 2.8, hidden: true, label: '$P$', labelPos: 'e' }),
    P('m', earMid, '', { color: 'red', size: 4, hidden: true }),
    ...hx6.map((p, i) => P('h' + i, p, i === 0 ? '$x$' : i === 3 ? '$y$' : '', { labelPos: i === 0 ? 'nw' : 'se' })),
    T('tF', [-0.55, -0.35], '$F$'),
  ],
  frames: [
    { caption: R`귀납 가정에 따라 $H_{i-1}$의 회색 면 $F$는 cycle $C_F$로 둘러싸여 있다.` },
    { caption: R`다음 귀 $P$(빨강)는 $H_{i-1}$과 끝점 $x,y$에서만 만나므로 한 면 $F$ 안을 지나간다.`, show: ['Pe', 'm'] },
    { caption: R`$x,y$가 $C_F$를 두 길 $R_1$(주황), $R_2$(파랑)로 나눈다.`, show: ['Pe', 'm', 'R1', 'R2'] },
    { caption: R`세타 보조정리에 따라 $F$는 각각 cycle $R_1\cup P$와 $R_2\cup P$를 경계로 하는 두 면으로 나뉜다. 다른 면은 변하지 않으므로 여전히 모든 면의 경계가 cycle이다.`, show: ['Pe', 'm', 'Fr1', 'Fr2'], hide: ['Fa', 'tF'] },
  ],
};

// prop-8.23 s1: contracting an edge of a plane drawing keeps it plane
const figShrink = {
  kind: 'plane', view: [-0.45, 1.45, -0.4, 1.4], axes: false, params: { s: 0 },
  controls: [{ type: 'slider', param: 's', min: 0, max: 1, step: 0.05, value: 0, label: 'edge $cd$ 줄이기' }],
  elements: [
    S('e1', 'a', 'b'), S('e2', 'b', 'c'), S('e5', 'a', 'c'), S('e4', 'dd', 'a'),
    S('e3', 'c', 'dd', { color: 'accent', width: 3 }),
    P('a', A, '$a$', { labelPos: 'sw' }), P('b', B, '$b$', { labelPos: 'se' }), P('c', Cc, '$c$', { labelPos: 'ne' }),
    P('dd', mov(D, Cc), '$d$', { labelPos: 'nw' }),
  ],
  frames: [
    { caption: R`평면 그림에서 edge $cd$를 고른다.`, params: { s: 0 } },
    { caption: R`$d$를 edge를 따라 $c$ 쪽으로 미끄러뜨린다. 다른 edge는 따라올 뿐 새 교차는 생기지 않는다.`, params: { s: 0.6 } },
    { caption: R`$c=d$가 되면 $da$와 $ca$가 겹친다(parallel edge). 하나만 남기면 simple graph의 평면 그림이다.`, params: { s: 1 } },
  ],
};

// thm-8.32 s1 / thm-8.33 s2: shrink the subdivided paths back to single edges
const subd = [['a1', 'b2'], ['a2', 'b3'], ['a3', 'b1'], ['a1', 'b1'], ['b1', 'a2']];
const figUnsub = {
  kind: 'plane', view: [-1.45, 1.45, -1.3, 1.35], axes: false, params: { s: 0 },
  controls: [{ type: 'slider', param: 's', min: 0, max: 1, step: 0.05, value: 0, label: 'subdivision 점 줄이기' }],
  elements: [
    ...['a1', 'b1', 'a2', 'b2', 'a3', 'b3'].map((k, i, arr) => {
      const n = arr[(i + 1) % 6];
      return subd.some(([u, v]) => (u === k && v === n)) ? null : S(`c${k}${n}`, k, n);
    }).filter(Boolean),
    ...subd.flatMap(([u, v], i) => {
      const m = lerp(hx[u], hx[v], 0.32);
      return [S(`su${i}`, u, `m${i}`, { color: 'accent', width: 2.4 }), S(`sv${i}`, `m${i}`, v, { color: 'accent', width: 2.4 }),
        P(`m${i}`, mov(m, hx[u]), '', { color: 'gray', size: 4.5 })];
    }),
    ...Object.keys(hx).map(k => P(k, hx[k], lab6[k], { labelPos: hexAng[k] > 0 ? 'n' : 's', color: k[0] === 'a' ? 'primary' : 'teal' })),
  ],
  frames: [
    { caption: R`$K_{3,3}$을 세분한 그림이다. 주황색 edge 위에 회색으로 표시한 degree 2의 vertex가 놓여 있다.`, params: { s: 0 } },
    { caption: R`세분된 길마다 edge 하나만 남기고 축약한다.`, params: { s: 0.5 } },
    { caption: R`축약한 결과는 $K_{3,3}$이다. subdivision을 교차 없이 그릴 수 있다면 $K_{3,3}$도 그렇게 그릴 수 있어 모순이다. 이 축약을 통해 Wagner 정리에서 말하는 minor도 얻는다.`, params: { s: 1 }, hide: ['m0', 'm1', 'm2', 'm3', 'm4'] },
  ],
};

// def-8.25: S-lobes
const figLobes = {
  kind: 'graph', layout: 'given', aspect: 1.6, vertexShape: 'dot',
  vertices: [{ id: 'x', at: [0, 1], label: '$x$' }, { id: 'y', at: [0, -1], label: '$y$' },
    { id: 'p1', at: [-1, 0.45] }, { id: 'p2', at: [-1, -0.45] }, { id: 'q1', at: [0.9, 0] }, { id: 'r1', at: [1.9, 0.5] }, { id: 'r2', at: [1.9, -0.5] }, { id: 'r3', at: [2.5, 0] }],
  edges: [['x', 'p1'], ['p1', 'p2'], ['p2', 'y'], ['x', 'p2'], ['x', 'q1'], ['q1', 'y'], ['x', 'r1'], ['r1', 'r2'], ['r2', 'y'], ['r1', 'r3'], ['r3', 'r2'], ['x', 'y']].map(([u, v]) => ({ id: `${u}-${v}`, from: u, to: v })),
  sets: { L1: ['p1', 'p2', 'x-p1', 'p1-p2', 'p2-y', 'x-p2', 'x-y'], L2: ['q1', 'x-q1', 'q1-y', 'x-y'], L3: ['r1', 'r2', 'r3', 'x-r1', 'r1-r2', 'r2-y', 'r1-r3', 'r3-r2', 'x-y'] },
  frames: [
    { caption: R`$S=\{x,y\}$를 지우면 성분이 셋 남는다.`, highlight: { accent: ['x', 'y'] }, dim: ['x-y'] },
    { caption: R`남은 성분 하나에 $S$와 그 사이의 edge를 다시 붙이면 $S$-lobe 하나가 된다.`, highlight: { accent: ['L1'] } },
    { caption: R`같은 방법으로 두 번째 lobe를 만든다.`, highlight: { accent: ['L2'] } },
    { caption: R`세 번째 lobe까지 그리면 세 lobe가 $S$에서만 겹친다는 것을 볼 수 있다.`, highlight: { accent: ['L3'] } },
  ],
};

// lem-8.26: any face can be made the outer face, rotation system kept
const k4a = { a: [-1, -0.7], b: [1, -0.7], c: [0, 1.1], d: [0, -0.05] };
const k4b = { a: [1, -0.7], b: [-1, -0.7], d: [0, 1.1], c: [0, -0.05] };
const k4E = [['a', 'b'], ['b', 'c'], ['c', 'a'], ['a', 'd'], ['b', 'd'], ['c', 'd']];
const figOuterFace = {
  kind: 'plane', view: [-1.5, 1.5, -1.05, 1.4], axes: false,
  elements: [
    F('Fa', [k4a.a, k4a.b, k4a.d], { color: 'accent' }),
    ...k4E.map(([u, v]) => S(`${u}${v}_0`, `${u}_0`, `${v}_0`)),
    ...Object.entries(k4a).map(([k, p]) => P(`${k}_0`, p, `$${k}$`, { labelPos: k === 'c' ? 'n' : k === 'd' ? 'n' : k === 'a' ? 'sw' : 'se' })),
    T('tF', [0, -0.45], '$F$'),
    ...k4E.map(([u, v]) => S(`${u}${v}_1`, `${u}_1`, `${v}_1`, { hidden: true, color: (u + v === 'ab' || u + v === 'ad' || u + v === 'bd') ? 'accent' : 'primary', width: (u + v === 'ab' || u + v === 'ad' || u + v === 'bd') ? 2.8 : 1.8 })),
    ...Object.entries(k4b).map(([k, p]) => P(`${k}_1`, p, `$${k}$`, { hidden: true, labelPos: k === 'd' ? 'n' : k === 'c' ? 's' : k === 'a' ? 'se' : 'sw' })),
    T('tF1', [1.05, 0.75], '$F$ = 이제 바깥 면', { hidden: true, color: 'accent' }),
  ],
  sets: {
    S0: ['Fa', 'tF', ...k4E.map(([u, v]) => `${u}${v}_0`), ...Object.keys(k4a).map(k => `${k}_0`)],
    S1: ['tF1', ...k4E.map(([u, v]) => `${u}${v}_1`), ...Object.keys(k4b).map(k => `${k}_1`)],
  },
  frames: [
    { caption: R`안쪽 면 $F=abd$(주황)를 바깥 면으로 만들고 싶다.` },
    { caption: R`그림을 구면에 올리고, $F$ 안의 한 점에서 다시 평면으로 펼친다. $F$의 경계 $abd$(주황)가 바깥을 둘러싸고, 각 vertex에서 edge의 순환 순서는 그대로다.`, hide: ['S0'], show: ['S1'] },
  ],
};

// lem-8.27 s2: glue the lobes at a cut vertex inside disjoint wedges
const lobeAt = (k, phi) => {
  const off = pol(0.75, phi), sh = p => mov(add(p, off), p);
  const p1 = pol(1, phi - 32), p2 = pol(1, phi + 32), p3 = pol(0.6, phi);
  return [
    ...[['v', 'p1'], ['v', 'p2'], ['v', 'p3'], ['p1', 'p2'], ['p1', 'p3'], ['p2', 'p3']].map(([u, w]) => S(`${k}${u}${w}`, `${k}${u}`, `${k}${w}`, { color: ['accent', 'blue', 'green'][k] })),
    P(`${k}v`, sh([0, 0]), k === 0 ? '$v$' : '', { size: 5, labelPos: 'e' }),
    P(`${k}p1`, sh(p1), ''), P(`${k}p2`, sh(p2), ''), P(`${k}p3`, sh(p3), ''),
    T(`${k}t`, mov(pol(1.95, phi), pol(1.4, phi)), `$G_${k + 1}$`),
  ];
};
const figGlueCut = {
  kind: 'plane', view: [-2.05, 2.05, -1.95, 2.25], axes: false, params: { s: 0 },
  controls: [{ type: 'slider', param: 's', min: 0, max: 1, step: 0.05, value: 0, label: 'lobe 붙이기' }],
  elements: [
    ...[30, 150, 270].map((g, i) => S(`w${i}`, [0, 0], pol(1.9, g), { color: 'gray', dash: true, width: 1.2, hidden: true })),
    ...lobeAt(0, 90), ...lobeAt(1, 210), ...lobeAt(2, 330),
  ],
  frames: [
    { caption: R`$v$에서 갈라지는 lobe $G_1,G_2,G_3$은 각각 원래 그래프보다 작으므로 planar다. 각 lobe에서 $v$가 바깥 면에 놓이도록 그린다(8.26).`, params: { s: 0 } },
    { caption: R`$v$에서만 만나는 부채꼴 안에 lobe를 하나씩 그리고 $v$의 사본들을 합친다. 그러면 $G$를 평면에 그릴 수 있어 가정과 모순이다.`, params: { s: 1 }, show: ['w0', 'w1', 'w2'] },
  ],
};

// lem-8.28: petals glued at x, y
const pX = [0, 1], pY = [0, -1];
const pc = h => bez2(pX, [2 * h, 0], pY, 18);
const petals = [[-0.05, -1.0], [0.05, 0.8], [0.95, 1.75]];
const figPetals = {
  kind: 'plane', view: [-1.3, 2.05, -1.2, 1.25], axes: false,
  elements: [
    ...petals.map(([h1, h2], i) => F(`pt${i}`, [...pc(h2), ...pc(h1).reverse()], { color: ['accent', 'blue', 'green'][i] })),
    ...petals.map(([h1], i) => L(`xy${i}`, pc(h1), { color: 'red', dash: true, width: 2 })),
    ...petals.flatMap(([h1, h2], i) => {
      const m = pc((h1 + h2) / 2), u = m[6], w = m[12];
      return [L(`g${i}`, m, { width: 2 }), P(`u${i}`, u, '', { size: 4 }), P(`w${i}`, w, '', { size: 4 })];
    }),
    P('x', pX, '$x$', { labelPos: 'n', size: 5.5 }), P('y', pY, '$y$', { labelPos: 's', size: 5.5 }),
  ],
  frames: [
    { caption: R`모든 $H_i=G_i+xy$가 planar이라 하자. 각각을 인공 edge $xy$(빨간 점선)가 경계에 오도록 원판(꽃잎)에 그린다.` },
    { caption: R`각 꽃잎은 $x, y$에서만 만난다. 인공 edge의 사본을 지우되 $xy\in E(G)$이면 하나는 남긴다. 이렇게 $G$의 평면 그림을 얻으므로 모순이다.`, hide: ['xy0', 'xy1', 'xy2'] },
  ],
};

// lem-8.29 s3: replace the virtual edge xy by an x,y-path through another lobe
const kq = { x: [0, 1], a2: [1, 1], a3: [2, 1], y: [0, -1], b2: [1, -1], b3: [2, -1] };
const figVirtual = {
  kind: 'plane', view: [-1.45, 2.4, -1.35, 1.35], axes: false,
  elements: [
    ...['x', 'a2', 'a3'].flatMap(u => ['y', 'b2', 'b3'].filter(v => !(u === 'x' && v === 'y')).map(v => S(`${u}${v}`, u, v, { color: 'accent', width: 2 }))),
    S('xy', 'x', 'y', { color: 'red', width: 2.6, dash: true }),
    L('path', [kq.x, [-0.95, 0.4], [-0.95, -0.4], kq.y], { color: 'blue', width: 2.6, hidden: true }),
    P('p', [-0.95, 0.4], '', { color: 'blue', hidden: true }), P('q', [-0.95, -0.4], '', { color: 'blue', hidden: true }),
    ...Object.entries(kq).map(([k, p]) => P(k, p, k === 'x' || k === 'y' ? `$${k}$` : '', { labelPos: k === 'x' ? 'n' : 's' })),
    T('tl', [-1.0, 0.95], '다른 lobe', { color: 'blue', hidden: true }),
  ],
  frames: [
    { caption: R`$H=G'+xy$ 안의 Kuratowski subgraph $K$가 인공 edge $xy$(빨간 점선)를 쓴다고 하자.` },
    { caption: R`$xy$를 다른 lobe를 지나는 파란색 $x,y$-길로 바꾼다. 이 길의 내부는 $K$와 겹치지 않으므로 $G$ 안에 Kuratowski subgraph가 생겨 모순이다.`, hide: ['xy'], show: ['path', 'p', 'q', 'tl'] },
  ],
};

// lem-8.30 Claim 1 (K5 case): splitting z gives a K3,3 subdivision
const c1 = { u1: pol(1.2, 162), u2: pol(1.2, 234), v1: pol(1.2, 306), v2: pol(1.2, 18) };
const figClaim1 = {
  kind: 'plane', view: [-1.75, 1.75, -1.35, 1.75], axes: false, params: { s: 0 },
  elements: [
    S('xu1', 'x', 'u1'), S('xu2', 'x', 'u2'), S('yv1', 'y', 'v1'), S('yv2', 'y', 'v2'),
    S('u1u2', 'u1', 'u2'), S('v1v2', 'v1', 'v2'), S('u1v1', 'u1', 'v1'), S('u1v2', 'u1', 'v2'), S('u2v1', 'u2', 'v1'), S('u2v2', 'u2', 'v2'),
    S('xy', 'x', 'y', { color: 'red', width: 3 }),
    P('x', ['-0.35*s', 1.2], '$z$', { labelPos: 'n', size: 5.5 }), P('y', ['0.35*s', 1.2], '', { labelPos: 'n', size: 5.5 }),
    ...Object.entries(c1).map(([k, p]) => P(k, p, `$${k[0]}_${k[1]}$`, { labelPos: k[0] === 'u' ? 'w' : 'e' })),
  ],
  frames: [
    { caption: R`$G/xy$의 $K_5$ subdivision에서 $z$가 branch vertex다.`, params: { s: 0 } },
    { caption: R`$G$에서는 $z$가 $x, y$로 갈라져 있다. 먼저 네 길 중 두 개($u_1,u_2$)는 $x$에서, 나머지 두 개($v_1,v_2$)는 $y$에서 시작하는 경우를 보자.`, params: { s: 1 }, labels: { x: '$x$', y: '$y$' } },
    { caption: R`$u_1u_2$ 길과 $v_1v_2$ 길을 지우고 $xy$를 사용하면 주황색 $\{y,u_1,u_2\}$과 파란색 $\{x,v_1,v_2\}$를 두 부류로 하는 $K_{3,3}$의 subdivision이 생긴다.`, params: { s: 1 }, labels: { x: '$x$', y: '$y$' }, hide: ['u1u2', 'v1v2'],
      style: { y: { color: 'accent' }, u1: { color: 'accent' }, u2: { color: 'accent' }, x: { color: 'blue' }, v1: { color: 'blue' }, v2: { color: 'blue' } } },
  ],
};

// lem-8.30 Claim 2: the cycle C around z, X and Y, the bad cases, and the split
const oc = Array.from({ length: 8 }, (_, k) => pol(1.3, 90 - 45 * k));
const ocIds = oc.map((_, k) => 'c' + k);
const Xs = [0, 3, 5], Ys = [1, 2];
const zx = [-0.28, -0.1], zy = [0.28, -0.1];
const figClaim2 = {
  kind: 'plane', view: [-1.75, 1.75, -1.6, 1.7], axes: false,
  elements: [
    ...oc.map((p, k) => S(`C${k}`, ocIds[k], ocIds[(k + 1) % 8], { color: 'gray', width: 2 })),
    ...[...Xs, ...Ys].map(k => S(`z${k}`, 'z', ocIds[k], { color: 'gray' })),
    // case (2): y→{c1,c4}, x→{c0,c3}
    ...[0, 3].map(k => S(`a${k}`, 'x2', ocIds[k], { color: 'blue', width: 2.2, hidden: true })),
    ...[1, 4].map(k => S(`b${k}`, 'y2', ocIds[k], { color: 'accent', width: 2.2, hidden: true })),
    S('xy2', 'x2', 'y2', { color: 'red', width: 2.6, hidden: true }),
    // case (1): common neighbours c0, c3, c5
    ...[0, 3, 5].flatMap(k => [S(`p${k}`, 'x1', ocIds[k], { color: 'blue', width: 2.2, hidden: true }), S(`q${k}`, 'y1', ocIds[k], { color: 'accent', width: 2.2, hidden: true })]),
    S('xy1', 'x1', 'y1', { color: 'red', width: 2.6, hidden: true }),
    P('z', [0, 0], '$z$', { labelPos: 's', size: 5.5 }),
    P('x2', zx, '$x$', { labelPos: 'w', hidden: true, color: 'blue' }), P('y2', zy, '$y$', { labelPos: 'e', hidden: true, color: 'accent' }),
    P('x1', zx, '$x$', { labelPos: 'w', hidden: true, color: 'blue' }), P('y1', zy, '$y$', { labelPos: 'e', hidden: true, color: 'accent' }),
    ...oc.map((p, k) => P(ocIds[k], p, '', { size: 4.5 })),
  ],
  sets: {
    H: ['z', ...[...Xs, ...Ys].map(k => `z${k}`)],
    case2: ['x2', 'y2', 'xy2', 'a0', 'a3', 'b1', 'b4'],
    case1: ['x1', 'y1', 'xy1', ...[0, 3, 5].flatMap(k => [`p${k}`, `q${k}`])],
    Ci: ['C0', 'C1', 'C2'],
  },
  frames: [
    { caption: R`$H=G/xy$의 convex embedding에서 $z$를 지워 보자. 그 자리에 생긴 면의 경계는 회색 cycle $C$이고, $z$의 이웃은 모두 $C$ 위에 있다.` },
    { caption: R`$x$의 파란색 이웃 $X$가 $C$를 여러 구간 $C_i$로 나눈다. 그림에서는 $y$의 주황색 이웃 $Y$가 굵게 표시한 한 구간 $C_i$ 안에 모두 놓인다.`,
      style: { c0: { color: 'blue' }, c3: { color: 'blue' }, c5: { color: 'blue' }, c1: { color: 'accent' }, c2: { color: 'accent' } }, highlight: { accent: ['Ci'] } },
    { caption: R`$y$의 이웃 $u,v$가 $x$의 이웃 $x',x''$와 $C$ 위에서 번갈아 나타난다고 하자. 그러면 $C$에 이 네 edge와 $xy$를 더해 $K_{3,3}$의 subdivision을 얻으므로 모순이다.`, hide: ['H'], show: ['case2'],
      style: { c0: { color: 'blue' }, c3: { color: 'blue' }, c1: { color: 'accent' }, c4: { color: 'accent' } } },
    { caption: R`$x,y$의 공통 이웃이 세 개라면 $C$에 여섯 edge와 $xy$를 더해 $K_5$의 subdivision을 얻는다. 이 경우도 불가능하므로 앞에서 본 한 구간에 이웃들이 모이는 경우만 남는다.`, hide: ['H'], show: ['case1'],
      style: { c0: { color: 'purple' }, c3: { color: 'purple' }, c5: { color: 'purple' } } },
  ],
};
const ySplit = pol(0.38, 22.5);
const figSplit = {
  kind: 'plane', view: [-1.75, 1.75, -1.6, 1.7], axes: false,
  elements: [
    F('W', [[0, 0], oc[0], oc[1], oc[2], oc[3]], { color: 'accent', opacity: 0.35 }),
    ...oc.map((p, k) => S(`C${k}`, ocIds[k], ocIds[(k + 1) % 8], { color: 'gray', width: 2 })),
    ...[...Xs, ...Ys].map(k => S(`z${k}`, [0, 0], ocIds[k], { color: 'gray' })),
    ...Xs.map(k => S(`x${k}`, 'x', ocIds[k], { color: 'blue', width: 2.2, hidden: true })),
    ...Ys.map(k => S(`y${k}`, 'y', ocIds[k], { color: 'accent', width: 2.2, hidden: true })),
    S('xy', 'x', 'y', { color: 'red', width: 2.6, hidden: true }),
    P('x', [0, 0], '$z$', { labelPos: 'sw', size: 5.5 }), P('y', ySplit, '$y$', { labelPos: 'n', size: 5.5, color: 'accent', hidden: true }),
    ...oc.map((p, k) => P(ocIds[k], p, '', { size: 4.5, color: Xs.includes(k) ? 'blue' : Ys.includes(k) ? 'accent' : 'primary' })),
    T('tW', [0.75, 0.2], '$W$'),
  ],
  sets: { zs: [...Xs, ...Ys].map(k => `z${k}`), xs: Xs.map(k => `x${k}`), ys: Ys.map(k => `y${k}`) },
  frames: [
    { caption: R`$Y$를 담은 구간 쪽, $zx_i$와 $zx_{i+1}$ 사이의 영역이 $W$(주황)다.` },
    { caption: R`$x$는 $z$ 자리에 두고, $y$는 $W$ 안에서 $z$ 바로 옆에 둔다. 모든 edge를 선분으로 그린다.`, hide: ['zs'], show: ['xs', 'ys', 'xy', 'y'], labels: { x: '$x$' } },
    { caption: R`$W$ 바깥은 변하지 않는다. $W$ 안의 면들은 vertex가 조금 움직여도 여전히 볼록하다(8.31). 이로써 $G$의 convex embedding을 얻었다.`, hide: ['zs', 'W', 'tW'], show: ['xs', 'ys', 'xy', 'y'], labels: { x: '$x$' } },
  ],
};

// thm-8.44 s2: a Kempe chain that misses v_j can be swapped
const figSwap = kempeGraph({
  frames: [
    { caption: R`색 1인 $v_1$을 포함하는 1–4 사슬을 보자. $v_1$의 이웃 중 색 4인 vertex가 없으므로 사슬에는 $\{v_1\}$만 있고 $v_4$까지 이어지지 않는다.`, focus: ['v1', 'v', 'v4'] },
    { caption: R`그 사슬에서 1과 4를 맞바꾼다. 여전히 적절한 색칠이고, $v$의 이웃에서 색 1이 사라졌다.`, labels: { v1: '4' }, style: { v1: { fill: 'purple' } } },
    { caption: R`$v$에 색 1을 준다. 그래서 막히는 경우는 **모든** 사슬이 반대편 이웃까지 닿을 때뿐이다.`, labels: { v1: '4', v: '1' }, style: { v1: { fill: 'purple' }, v: { fill: 'red' } } },
  ],
});
const figTrap = kempeGraph({
  sets: { cyc: ['v-v1', 'v1-x', 'x-y', 'y-v3', 'v-v3'], c24: ['v2-z'] },
  frames: [
    { caption: R`주황색 cycle $C=v\,v_1P_{1,3}v_3\,v$를 기준으로 $v_2$는 안쪽에, $v_4$는 바깥쪽에 놓인다.`, highlight: { accent: ['cyc'] } },
    { caption: R`2–4 사슬은 색 2·4 점만 지나고 $C$의 점은 색 1·3뿐이라 $C$를 건널 수 없다. 그래서 $v_2$의 2–4 사슬(파랑)은 $v_4$에 닿지 못한다.`, highlight: { accent: ['cyc'], blue: ['c24'] }, focus: ['cyc', 'c24', 'v2', 'z', 'v4'] },
  ],
});

/* ───────────────────────── pages ───────────────────────── */
const pages1 = [
  { id: 'p-ch8-planar', title: '그래프를 교차 없이 그릴 수 있을까?',
    goal: '같은 그래프를 두 가지로 그려 보며 ‘planar다(planar)’라는 성질과 ‘plane graph’라는 대상을 구별한다.',
    takeaway: '교차 없이 그릴 방법이 **하나라도 있으면** 그래프는 planar다. 그중 **특정한 그림 하나**를 고정한 것이 plane graph다.',
    about: ['def-8.1', 'rem-ch8-drawing'],
    blocks: [
      text(R`같은 그래프라도 그리는 방법에 따라 edge가 교차할 수도 있고, 전혀 교차하지 않을 수도 있다.`),
      fig(figK4, R`$K_4$처럼 교차가 있는 그림과 없는 그림이 모두 가능한 경우도 있다. planarity를 판단할 때는 **교차 없는 그림이 하나라도 있는지**를 묻는다.`),
      st('def-8.1'),
      st('rem-ch8-drawing', { layer: 'rigor' }),
    ] },
  { id: 'p-ch8-k5-k33', title: '$K_5$와 $K_{3,3}$은 왜 교차 없이 그릴 수 없을까?',
    goal: 'Hamiltonian cycle의 안쪽과 바깥쪽에 현을 나누어 그려 보면서, 두 그래프에서 왜 교차를 피할 수 없는지 알아본다.',
    takeaway: '끝점이 엇갈리는 두 현은 Hamiltonian cycle의 같은 쪽에 그릴 수 없다. $K_{3,3}$에서는 세 현이 서로 엇갈린다. $K_5$에서는 안팎에 각각 두 개까지 그릴 수 있지만, 그려야 할 현은 다섯 개다.',
    about: ['prop-8.2'],
    blocks: [
      box('idea', R`Hamiltonian cycle $C$를 원처럼 그리면 나머지 edge(현)는 **원 안** 아니면 **원 밖**에 놓인다. 끝점이 번갈아 놓인 두 현은 같은 쪽에 둘 수 없다.`),
      fig(figK33, R`$K_{3,3}$의 세 현은 어느 두 개를 골라도 끝점이 엇갈린다. 따라서 cycle의 안팎에 하나씩 그리고 나면 세 번째 현을 그릴 곳이 없다.`),
      fig(figK5, R`$K_5$의 다섯 현 중 안쪽과 바깥쪽에 각각 두 개까지만 그릴 수 있으므로 현 하나가 남는다.`),
      st('prop-8.2'),
      pf('prop-8.2', { figs: { s2: sf(figChord) } }),
      qn(R`$K_{3,3}$에서 edge 하나를 지운 그래프는 planar인가?`, R`planar다. 지운 edge가 위 그림의 현 하나라고 해도 된다(모든 edge가 대칭이므로). 그러면 엇갈리는 현이 둘뿐이라 하나는 안에, 하나는 밖에 두면 된다.`),
    ] },
  { id: 'p-ch8-faces', title: 'plane graph의 면은 어떻게 정해질까?',
    goal: '면의 정의를 알아보고 Jordan curve theorem을 그림으로 살펴본다. 반직선이 다각형과 만나는 횟수로 안과 밖을 구분해 본다.',
    takeaway: '평면에서 그래프의 vertex와 edge를 제외하고 남은 각 connected component가 면이다. 단순 다각형의 vertex를 피하도록 반직선을 그어 변을 가로지른 횟수가 홀수이면 출발점은 안쪽에, 짝수이면 바깥쪽에 있다.',
    about: ['def-8.3', 'thm-8.5', 'lem-8.4'],
    blocks: [
      fig(figFaces, R`plane graph를 그리면 평면이 몇 조각(면)으로 나뉜다. 같은 면의 점끼리는 그림을 건드리지 않고 이어진다.`),
      st('def-8.3'),
      text(R`Jordan curve theorem에 따르면 단순 닫힌 곡선은 평면을 안과 밖으로 나눈다. 다각형의 경우 반직선을 그어 어느 쪽에 있는지 확인해 보자.`),
      fig(figJordan, R`반직선과 다각형의 교점 수의 홀짝은 $C$를 건너지 않는 한 변하지 않는다. 그래서 홀짝이 안(홀수)과 밖(짝수)을 가른다.`),
      st('thm-8.5'),
      pf('thm-8.5', { figs: { s1: sf(figParitySides), s2: sf(figShortest) } }),
      st('lem-8.4', { layer: 'rigor' }),
      pf('lem-8.4', { figs: { s1: sf(figCollar), s2: sf(figRayTurn) } }),
    ] },
  { id: 'p-ch8-dual', title: '면을 vertex로 삼아 dual graph 그리기',
    goal: 'dual graph를 직접 그려 보자. 각 face length가 그 면에 대응하는 vertex의 degree와 같다는 사실로부터 $2m=\\sum_F\\ell(F)$를 이끌어 낸다.',
    takeaway: '$G^*$를 그리려면 각 면에 vertex를 하나씩 놓고 원래 edge마다 그 edge만 가로지르는 dual edge를 그린다. face length는 대응하는 dual vertex의 degree와 같으므로 $2m=\\sum_F \\ell(F)$이다.',
    about: ['def-8.6', 'def-8.7', 'prop-8.8'],
    blocks: [
      fig(figDual, R`dual graph $G^*$에서는 각 면이 vertex가 된다. 원래 edge $e$에 대응하는 dual edge는 $e$ 양쪽의 면을 잇는다. 따라서 face length는 대응하는 dual vertex의 degree와 같다.`),
      st('def-8.6'),
      st('def-8.7'),
      st('prop-8.8'),
      pf('prop-8.8'),
      box('warning', R`트리의 edge처럼 한 edge의 양쪽이 같은 면이면 dual edge는 **loop**다. 그런 edge는 그 면의 둘레에서 두 번 세어진다.`, { layer: 'example' }),
    ] },
  { id: 'p-ch8-cycle-bond', title: 'cycle은 dual에서 bond가 된다',
    goal: 'cycle이 면을 안과 밖으로 나누는 과정이 dual graph에서는 왜 극소 절단인 bond에 해당하는지 확인한다.',
    takeaway: '$G$의 cycle은 $G^*$의 bond에 대응한다. 이 bond를 제거하면 cycle 안쪽 면에 대응하는 vertex들과 바깥쪽 면에 대응하는 vertex들이 서로 분리된다.',
    about: ['def-8.9', 'thm-8.10', 'ex-8.11', 'rem-ch8-contract-dual'],
    blocks: [
      st('def-8.9'),
      fig(figBond, R`cycle $C$는 면들을 안쪽과 바깥쪽으로 나눈다. $C$를 가로지르는 dual edge를 모두 제거하면 두 쪽이 분리되고, 하나라도 남기면 다시 연결된다. 따라서 이 edge들이 bond를 이룬다.`),
      st('thm-8.10'),
      pf('thm-8.10', { figs: { s3: sf(figCircleBond) } }),
      st('ex-8.11', { layer: 'example' }),
      Object.assign(fig(figFlow, R`면의 퍼텐셜 차로 edge 값을 정하면, 모든 vertex에서 들어오는 값과 나가는 값이 같다. dual의 장력이 원래 그래프의 흐름이 된다.`), { layer: 'example' }),
      st('rem-ch8-contract-dual', { layer: 'example' }),
    ] },
  { id: 'p-ch8-euler', title: 'Euler’s formula: edge를 축약해도 변하지 않는 값',
    goal: 'edge를 축약해도 $n-m+f$가 변하지 않는 이유를 살펴본다. 이어 vertex 하나와 loop만 남았을 때 이 값이 2임을 확인하여 Euler’s formula를 증명한다.',
    takeaway: 'loop가 아닌 edge를 축약하면 $n$과 $m$은 각각 1씩 줄고, 면의 수 $f$는 변하지 않는다. 이 과정을 반복해 vertex 하나만 남기면, 남은 loop가 $m$개일 때 면은 $m+1$개이므로 $n-m+f=2$이다.',
    about: ['thm-8.13', 'def-8.12', 'cor-8.14'],
    blocks: [
      fig(figEuler, R`loop가 아닌 edge를 축약하면 vertex와 edge가 하나씩 줄어들므로 $n-m+f$는 변하지 않는다. vertex가 하나만 남은 그림에서는 loop가 하나 늘 때마다 면도 하나 늘어난다. 따라서 이 값은 2이다.`),
      st('thm-8.13'),
      pf('thm-8.13', { figs: { s2: sf(figLoops) } }),
      st('def-8.12', { layer: 'rigor' }),
      Object.assign(fig(figContract, R`multigraph의 edge를 축약할 때는 새로 생긴 parallel edge와 loop를 **그대로 남겨 둔다**. 따라서 축약할 때마다 vertex 수 $n$과 edge 수 $m$이 정확히 하나씩 줄어든다.`), { layer: 'rigor' }),
      st('cor-8.14', { layer: 'example' }),
      pf('cor-8.14', { layer: 'example', figs: { s1: sf(figComp) } }),
    ] },
  { id: 'p-ch8-edge-bound', title: 'plane graph의 edge는 최대 몇 개일까?',
    goal: '각 면의 둘레가 3 이상이라는 사실과 Euler’s formula를 이용해 $m\\le3n-6$을 보이고, 이를 $K_5$와 $K_{3,3}$에 적용한다.',
    takeaway: '$2m=\\sum\\ell(F)\\ge3f$에 Euler’s formula를 적용하면 $m\\le3n-6$을 얻는다. 삼각형이 없으면 더 강한 상한인 $m\\le 2n-4$를 얻는다.',
    about: ['thm-8.17'],
    blocks: [
      fig(figBound, R`면 둘레의 합을 두 가지로 세고 Euler’s formula를 넣으면 edge 수의 상한이 나온다.`),
      st('thm-8.17'),
      pf('thm-8.17'),
      { type: 'table', id: 'tb1', head: ['그래프', '$n$', '$m$', '평면이라면', '결론'],
        rows: [['$K_5$', '5', '10', '$m\\le 3\\cdot5-6=9$', '✗ planar 아님'], ['$K_{3,3}$ (삼각형 없음)', '6', '9', '$m\\le 2\\cdot6-4=8$', '✗ planar 아님']] },
      qn(R`vertex가 여섯 개이고 모든 면이 삼각형인 plane graph에는 edge와 면이 각각 몇 개 있는가?`, R`모든 면이 삼각형이면 $2m=3f$이므로 앞의 부등식에서 등호가 성립한다. 따라서 $m=3\cdot6-6=12$이고 $f=2-n+m=8$이다. 정팔면체의 그래프가 그 예다.`),
    ] },
  { id: 'p-ch8-outerplanar', title: 'outerplane graph',
    goal: '모든 vertex가 바깥 면의 경계에 놓이는 그림을 바깥평면 그림이라 한다. $K_4$와 $K_{2,3}$을 이렇게 그릴 수 없는 이유를 알아본다.',
    takeaway: '.replace(/([a-zA-Z])그래프/g의 각 면은 cycle을 경계로 갖는다(8.16). 따라서 바깥평면 그림의 바깥 면 경계는 Hamiltonian cycle이어야 한다. $K_4$에서는 두 대각선이 안쪽에서 교차하고, $K_{2,3}$에는 Hamiltonian cycle이 없다.',
    about: ['def-8.18', 'prop-8.19', 'lem-8.16', 'lem-8.15'],
    blocks: [
      fig(figOuter, R`$K_4$와 $K_{2,3}$은 평면에는 그려지지만, 모든 점을 바깥 면에 두는 그림은 없다.`),
      st('def-8.18'),
      st('prop-8.19'),
      pf('prop-8.19'),
      st('lem-8.16', { layer: 'rigor' }),
      pf('lem-8.16', { figs: { s3: sf(figEar) } }),
      st('lem-8.15', { layer: 'rigor' }),
      Object.assign(fig(figTheta, R`끝점을 공유하는 세 호는 평면을 세 면으로 나누고, 각 면의 경계는 호 두 개로 이루어진 cycle이다.`), { layer: 'rigor' }),
    ] },
];
const pages2 = [
  { id: 'p-ch8-minors', title: 'subdivision과 minor',
    goal: 'edge에 vertex를 끼워 넣는 subdivision과 삭제·축약으로 얻는 minor를 그림으로 비교한다. 예 8.22에서 minor가 topological minor보다 넓은 개념인 이유를 살펴본다.',
    takeaway: '어떤 그래프의 subdivision을 포함하면 그 그래프를 minor로 갖지만, 역은 성립하지 않는다. 예 8.22의 그래프는 $K_5$를 minor로 갖는다. 그러나 모든 vertex의 degree가 3이므로 degree가 4인 vertex가 다섯 개 필요한 $K_5$의 subdivision은 포함할 수 없다.',
    about: ['def-8.20', 'def-8.21', 'ex-8.22'],
    blocks: [
      fig(figSubdiv, R`subdivision은 edge 위에 점을 끼워 넣을 뿐이라 그래프의 모양(위상)이 같다.`),
      st('def-8.20'),
      fig(figMinor, R`가지 집합 $B_i=\{a_i,b_i\}$를 각각 한 vertex로 축약하면 $K_5$가 된다. 이처럼 연결된 vertex set을 하나의 vertex로 바꾸어 minor를 얻을 수 있다.`),
      st('def-8.21'),
      st('ex-8.22', { layer: 'example' }),
    ] },
  { id: 'p-ch8-kuratowski', title: 'Kuratowski와 Wagner의 planarity 판정법',
    goal: 'planarity의 장애물이 정확히 $K_5$와 $K_{3,3}$뿐이라는 두 정리를 Petersen 그래프에서 확인한다.',
    takeaway: 'Kuratowski 정리에 따르면 $K_5$와 $K_{3,3}$ 중 어느 쪽의 subdivision도 포함하지 않을 때, 그리고 그때에만 그래프는 planar다. Wagner 정리에서는 같은 조건을 $K_5$와 $K_{3,3}$ 중 어느 쪽도 minor로 갖지 않는다고 표현한다.',
    about: ['thm-8.32', 'thm-8.33', 'prop-8.23', 'def-8.24'],
    blocks: [
      text(R`plane graph에서 vertex이나 edge를 삭제하거나 edge를 축약해도 planarity가 유지된다. 따라서 $K_5$나 $K_{3,3}$을 minor로 갖는 그래프는 planar일 수 없다.`),
      st('prop-8.23'),
      pf('prop-8.23', { figs: { s1: sf(figShrink) } }),
      box('summary', R`**역도 성립한다.** planar하지 않은 그래프에는 반드시 $K_5$나 $K_{3,3}$의 subdivision이 있다.`),
      fig(figPetersen, R`Petersen 그래프는 $K_{3,3}$의 subdivision을 subgraph로 가지고, $K_5$를 minor로 가진다. 그래서 planar가 아니다.`),
      st('def-8.24'),
      st('thm-8.32'),
      st('thm-8.33'),
      pf('thm-8.33', { figs: { s2: sf(figUnsub) } }),
    ] },
  { id: 'p-ch8-kuratowski-proof', title: 'Kuratowski 정리의 증명', layer: 'rigor',
    goal: '가장 작은 반례가 3-connected여야 함을 보이고, 그 반례의 convex embedding을 구성해 모순을 얻는 과정을 살펴본다.',
    takeaway: '극소 반례는 2-connected이고(8.27), 나아가 3-connected다(8.28, 8.29). 그런데 3-connected graph에 Kuratowski subgraph가 없으면 edge 하나를 축약한 뒤 귀납법으로 convex embedding을 구성할 수 있다. 이것이 Thomassen의 논증이다.',
    about: ['thm-8.32', 'lem-8.26', 'lem-8.27', 'lem-8.28', 'lem-8.29', 'lem-8.30', 'rem-8.31', 'def-8.25'],
    blocks: [
      box('idea', R`1. Kuratowski subgraph가 없는 nonplanar graph 중 가장 작은 $G$를 택한다.
2. vertex 한두 개로 분리할 수 있다면 더 작은 그래프들을 평면에 그려 다시 합칠 수 있다. 따라서 극소 반례는 2-connected이고(8.27) 나아가 3-connected다(8.29).
3. edge 하나를 축약하고 귀납법으로 convex embedding을 얻는다. 축약한 vertex를 다시 둘로 나누면 $G$의 convex embedding이 생긴다(8.30). 이는 비평면이라는 가정과 모순이다.`),
      st('def-8.25'),
      fig(figLobes, R`separating set $S$를 지우고 남은 성분 하나에 $S$를 되붙인 것이 $S$-lobe다. lobe들은 $S$에서만 겹친다.`),
      st('lem-8.26'), pf('lem-8.26', { figs: { s1: sf(figOuterFace) } }),
      st('lem-8.27'), pf('lem-8.27', { figs: { s2: sf(figGlueCut) } }),
      st('lem-8.28'), pf('lem-8.28', { figs: { s1: sf(figPetals) } }),
      st('lem-8.29'), pf('lem-8.29', { figs: { s3: sf(figVirtual) } }),
      st('lem-8.30'), pf('lem-8.30', { figs: { s3: sf(figClaim1), s6: sf(figClaim2), s7: sf(figSplit) } }),
      st('rem-8.31'),
      pf('thm-8.32', { layer: 'core', figs: { s1: sf(figUnsub) } }),
    ] },
];
const pages3 = [
  { id: 'p-ch8-six-colors', title: 'plane graph를 여섯 색으로 칠하는 방법',
    goal: 'edge 수의 상한을 이용해 degree가 5 이하인 vertex를 찾고, 이 vertex를 하나씩 제거하며 6색 정리를 증명한다.',
    takeaway: '$m\\le3n-6$이므로 degree가 $5$ 이하인 vertex가 있다. 이 vertex를 빼고 나머지를 여섯 색으로 칠한 뒤 다시 넣으면, 이웃이 쓰지 않은 색이 적어도 하나 남는다.',
    about: ['rem-ch8-degenerate', 'def-8.43'],
    blocks: [
      fig(figSix, R`degree 5 이하인 vertex를 빼고 칠한 뒤 다시 넣으면, 이웃이 쓴 색이 많아야 5개라 6번째 색이 남는다.`),
      st('rem-ch8-degenerate'),
      st('def-8.43'),
    ] },
  { id: 'p-ch8-five-colors', title: 'Kempe chain을 이용한 five color theorem의 증명',
    goal: 'Heawood의 five color theorem을 Kempe chain 교환과 Jordan curve theorem으로 이해한다.',
    takeaway: '1–3 사슬이 $v_1$과 $v_3$을 이으면 $v$와 함께 cycle을 이룬다. 이 cycle이 $v_2$와 $v_4$를 갈라놓으므로 두 vertex는 서로 다른 2–4 사슬에 속한다. 한쪽 사슬에서만 두 색을 맞바꾸면 색 2를 쓸 수 있다.',
    about: ['thm-8.44', 'def-ch8-kempe'],
    blocks: [
      fig(figKempe, R`한 Kempe chain 안에서 두 색을 바꿔도 올바른 색칠이 유지된다. 1–3 사슬에서 색을 바꿔도 빈 색이 생기지 않는 경우에는 그 사슬이 만드는 cycle 덕분에 2–4 사슬에서 색을 바꿀 수 있다.`),
      st('def-ch8-kempe'),
      st('thm-8.44'),
      pf('thm-8.44', { figs: { s2: sf(figSwap), s3: sf(figTrap) } }),
    ] },
  { id: 'p-ch8-kempe-flaw', title: 'Kempe의 논증은 네 색에서 왜 실패할까?', layer: 'example',
    goal: '강의 노트 그림 8.2를 통해 네 색을 쓸 때 첫 번째 색 교환이 두 번째 교환에 어떤 영향을 미치는지 살펴본다.',
    takeaway: '교환은 **현재의** 사슬에서만 안전하다. 첫 교환이 두 번째 사슬을 바꿔 놓을 수 있다.',
    about: ['rem-ch8-kempe-flaw', 'thm-8.45'],
    blocks: [
      fig(figFlaw, R`두 Kempe 교환을 차례로 하면, 두 번째 교환에 쓴 집합은 첫 교환 뒤 더 이상 사슬이 아닐 수 있다. 그래서 edge $ab$의 양 끝이 같은 색이 된다.`),
      st('rem-ch8-kempe-flaw', { layer: 'rigor' }),
      st('thm-8.45'),
    ] },
];

/* ═══════════════════════ 2026-12-11 extension: §8.2 (Lemma 8.34), §8.3, §8.4, §8.6–§8.11 ═══════════════════════ */
const sAt = loc => page => ({ loc, page });
const s83 = sAt('§8.3'), s84 = sAt('§8.4'), s86 = sAt('§8.6'), s87 = sAt('§8.7'), s88 = sAt('§8.8'), s89 = sAt('§8.9'), s810 = sAt('§8.10'), s811 = sAt('§8.11');

ent('lem-8.34', 'lemma', 'Lemma 8.34', '극대 평면 보강',
  R`vertex가 셋 이상인 모든 simple plane graph는 같은 vertex set 위의 극대 simple plane graph의 spanning subgraph이고, 그렇게 얻은 그래프의 모든 면은 삼각형이다.`, s82(84), {
  uses: ['lem-8.16', 'lem-8.15', 'thm-8.5'],
  notes: R`원문은 이 보조정리 앞에서 "이제 위상적 planarity를 기하학적 직선 그림과 구별한다"고 말하고, 직선 그림과 convex embedding의 정의(보조정리 8.30의 주석)를 다시 상기시킨다.`,
  proof: steps(
    R`교차나 parallel edge를 만들지 않고 면 안에 edge를 더할 수 있는 한 계속 더한다. 그래프는 유한하므로 이 과정은 극대 simple plane graph $H$에서 멈춘다.`,
    { md: R`서로 다른 성분은 공통 면 안에서 이을 수 있고, 절단 vertex에서 서로 다른 lobe에 속하는 부채꼴들도 이을 수 있다. 따라서 $H$는 2-connected다.`,
      why: R`$H$가 disconnected라면 두 성분의 vertex가 같은 면의 경계에 놓이는 경우가 있고, 그 면 안에 둘을 잇는 edge를 그어도 교차나 parallel edge가 생기지 않는다. $v$가 절단 vertex이면 $v$ 둘레의 순환 순서에서 연속하는 두 edge $vu,vw$가 서로 다른 $\{v\}$-lobe로 들어가는 곳이 있다. 그 사이의 면은 $u$와 $w$를 경계에 가지며, $u,w$는 이웃하지 않으므로 그 면 안에 $uw$를 그을 수 있다. 두 경우 모두 $H$의 극대성에 모순이다.` },
    R`보조정리 8.16에 의해 $H$의 모든 면은 cycle로 둘러싸인다. 어떤 면 $F$가 cycle $C=v_1v_2\cdots v_kv_1$ ($k\ge4$)로 둘러싸인다고 하자. 보조정리 8.16의 증명에서처럼 $F$는 $\mathbb R^2-C$의 두 면 중 하나이다. $D$를 다른 면이라 하자.`,
    { md: R`대각선 $v_1v_3$은 $F$ 안에 그릴 수 있으므로, 극대성에 의해 $v_1v_3$은 이미 $H$의 edge다. 그것은 $C$의 edge가 아니므로 그 내부는 $D$ 안에 있다.`,
      why: R`$F$는 $H$의 면이므로 $F$ 안에 그은 곡선은 아무 edge와도 교차하지 않는다. $v_1v_3$이 $H$에 없다면 그것을 $F$ 안에 더해도 parallel edge가 생기지 않아 극대성에 어긋난다. $k\ge4$이므로 $v_1v_3$은 $C$의 edge가 아니고, 그 내부는 $C$와 만나지 않으며 면 $F$에 들어갈 수 없으므로 $D$에 놓인다.` },
    R`보조정리 8.15를 호 $v_1v_2v_3$, $v_3v_4\cdots v_kv_1$과 edge $v_1v_3$에 적용한다. 처음 두 호로 둘러싸인 면이 $F$이므로, $D-v_1v_3$은 $v_1v_2v_3+v_1v_3$과 $v_3v_4\cdots v_kv_1+v_1v_3$으로 둘러싸인 두 면으로 이루어진다. vertex $v_2$는 첫째 경계에만, $v_4$는 둘째 경계에만 놓인다.`,
    R`$H$의 edge $v_2v_4$가 있다면 그 연결된 내부는 $D-v_1v_3$ 안에, 따라서 이 두 면 중 하나 안에 있고, 두 끝점이 모두 그 면의 경계에 있어야 한다. 이는 불가능하다. 그러므로 $v_2v_4\notin E(H)$이고, 이 edge를 $F$ 안에 더할 수 있어 극대성에 모순이다. 따라서 모든 면은 삼각형이다.`,
  ) });
ent('lem-8.35', 'lemma', 'Lemma 8.35', null,
  R`vertex가 넷 이상인 극대 simple plane graph는 3-connected다.`, s83(85), {
  uses: ['lem-8.34'],
  proof: steps(
    R`$H$를 그런 그래프라 하자. 보조정리 8.34의 증명은 $H$가 2-connected이고 모든 면이 삼각형임을 보여 준다. $\{x,y\}$가 $H$를 분리한다고 하자.`,
    { md: R`$x$에서의 순환 순서에서 연속하는 두 edge $xu$, $xv$로서 $u,v\ne y$이고 $H-\{x,y\}$의 서로 다른 성분으로 들어가는 것을 잡는다. 그런 쌍은 있다. $x$는 모든 성분에 이웃을 가지므로, 순환 순서에서 $y$를 지운 순환 수열은 성분이 적어도 두 번 바뀌고, $y$의 한 번뿐인 출현(있다면)은 이 연속 쌍들 가운데 많아야 하나를 갈라 놓기 때문이다.`,
      why: R`$H$가 2-connected이므로 $H-y$는 connected이고, 따라서 $H-\{x,y\}$의 각 성분은 $H-y$에서 $x$와 이어져 $x$의 이웃을 가진다. 성분이 둘 이상이므로 순환 수열에서 성분이 바뀌는 자리는 적어도 둘이다.` },
    R`그 두 edge 사이의 면은 삼각형이므로 $uv\in E(H)$이다. 이것은 $u,v$가 서로 다른 성분에 있다는 선택에 모순이다. 따라서 크기가 2 이하인 어떤 집합도 $H$를 분리하지 않는다.`,
  ) });
ent('thm-8.36', 'theorem', 'Theorem 8.36', 'Tutte의 용수철 embedding 정리, 1963',
  R`$H$를 .replace(/([a-zA-Z])그래프/g라 하자. 바깥 면 cycle의 vertex들을 순볼록(strictly convex) 다각형의 vertex에 놓는다. 모든 내부 vertex $v$에 대해 $\sum_{u\in N(v)}\lambda_{vu}=1$인 양수 $\lambda_{vu}$ ($u\in N(v)$)를 고른다. 그러면 연립방정식
$$p(v)=\sum_{u\in N(v)}\lambda_{vu}\,p(u)$$
은 내부 vertex의 위치에 대해 유일한 해를 가진다. 모든 edge를 두 끝점을 잇는 선분으로 그리면 모든 면의 경계가 볼록인 평면 그림을 얻는다.`, s83(85), {
  notes: R`증명의 현황은 Remark 8.37을 보라. 원문은 기하학적 부분(교차가 없고 면이 볼록함)을 Tutte의 논문에서 인용한다.` });
ent('rem-8.37', 'remark', 'Remark 8.37', '증명 현황',
  R`위치의 존재와 유일성은 선형대수와 이산 최대 원리에서 따른다. 동차 연립방정식에서는 바깥 vertex의 좌표가 0이다. 어떤 좌표가 내부 vertex에서 양의 최댓값을 가지면, 가중 평균 방정식 때문에 모든 이웃이 같은 값을 가져야 한다. 이것을 길을 따라 바깥까지 전파하면 모순이 나온다. 음의 최솟값도 같은 방법으로 배제되므로 동차 연립방정식은 영해만 가진다. 어려운 결론은 두 선분이 교차하지 않고 모든 면이 볼록하다는 것이다. Tutte는 이것을 받침선(supporting line)과 같은 최대 원리로 증명한다. 우리는 정리의 이 기하학적 부분을 인용한다.`, s83(85), {
  uses: ['thm-8.36'],
  notes: R`동차 연립방정식이 영해만 가지면 계수 행렬이 가역이므로, 바깥 좌표가 주어진 원래 연립방정식은 해를 정확히 하나 가진다. 3-connected graph는 connected이므로 모든 내부 vertex에서 바깥 vertex까지 가는 길이 있다.` });
ent('rem-ch8-convex', 'remark', 'Remark', '.replace(/([a-zA-Z])그래프/g의 convex embedding',
  R`특히 모든 .replace(/([a-zA-Z])그래프/g는 볼록 직선 embedding을 가진다. 3-connected가 아니어도 직선 그림은 여전히 존재하지만, 일반적으로 모든 면을 볼록하게 할 수는 없다.`, s83(85), { uses: ['thm-8.36'] });
ent('thm-8.38', 'theorem', 'Theorem 8.38', 'Wagner–Fáry, 1936/1948',
  R`모든 단순 planar graph는 평면 직선 그림을 가진다.`, s83(85), {
  uses: ['lem-8.34', 'lem-8.35', 'thm-8.36'],
  proof: steps(
    R`vertex가 셋 이하인 그래프는 바로 된다. vertex가 넷 이상인 그래프 $G$의 plane embedding을 하나 고정하고, 보조정리 8.34로 같은 vertex set 위의 극대 simple plane graph $H$로 보강한다.`,
    R`$H$의 바깥 면은 삼각형이고, 보조정리 8.35에 의해 $H$는 3-connected다. Tutte 정리(정리 8.36)가 $H$를 교차 없이 직선 edge로 그린다.`,
    R`보강할 때 더한 edge를 지우면 $G$의 평면 직선 그림이 남는다. Wagner는 1936년에, Fáry는 1948년에 독립적으로 이 결론을 얻었다.`,
  ) });

ent('def-8.39', 'definition', 'Definition 8.39', 'tree decomposition, treewidth',
  R`그래프 $G$의 **tree decomposition**은 트리 $T$와 각 $t\in V(T)$에 대한 **bag** $B_t\subseteq V(G)$의 모임으로서 다음을 만족하는 것이다.
1. $G$의 모든 vertex는 어떤 bag에 속한다.
2. $G$의 모든 edge의 두 끝점은 어떤 bag에 함께 나타난다.
3. 모든 $v\in V(G)$에 대해, $v\in B_t$인 node $t$들은 $T$의 connected subtree를 유도한다.

**width**는 $\max_t|B_t|-1$이고, **treewidth** $\operatorname{tw}(G)$는 $G$의 모든 tree decomposition 중 width의 최솟값이다.`, s84(86), {
  notes: R`minor는 지우기와 축약으로 무엇을 얻을 수 있는지를 기술한다. tree decomposition은 상보적인 정보를 준다: 그래프가 겹치는 작은 조각들로부터 어떻게 조립되는지를 설명한다. bag의 연결 조건(3)이 본질적이다. 이 조건은 어떤 vertex가 사라졌다가, 분해가 그 두 출현의 관계를 잊어버린 뒤에 다시 나타나는 것을 막는다.` });
ent('ex-8.40', 'example', 'Example 8.40', '알고리즘 이전의 작은 분해들',
  R`트리 $T$의 root를 $r$로 정하고, $T$ 자체를 decomposition tree로 쓴다. $B_r=\{r\}$로 두고, $u$가 $v$의 부모이면 $B_v=\{v,u\}$로 둔다. $v$를 담는 bag은 $v$와 그 자식들에 있으므로 connected subtree를 이룬다. 트리에 edge가 있으면 이 분해의 width는 1이다. cycle $C_5=123451$은 width 2인 path decomposition $\{1,2,3\}$ — $\{1,3,4\}$ — $\{1,4,5\}$(bag 셋의 길)를 가진다. vertex 1은 세 bag 모두에, vertex 3은 처음 두 bag에, vertex 4는 마지막 두 bag에 속한다.

모든 cycle의 treewidth는 2이다. 더 일반적으로
$$\operatorname{tw}(K_n)=n-1,\qquad \operatorname{tw}(T)=1\ \ (\text{자명하지 않은 모든 트리 }T)$$
이고, $K_4$-minor가 없는 모든 그래프의 treewidth는 많아야 2이다.

$K_n$에 대한 등식은 트리의 subtree에 대한 Helly 성질에서 따른다. vertex들의 bag-subtree는 모든 쌍이 edge이므로 쌍마다 만나고, 따라서 모두 한 공통 bag에서 만난다. treewidth가 1 이하인 그래프는 forest이므로 cycle의 예는 width 1일 수 없다.`, s84(86), { uses: ['def-8.39'] });
ent('def-ch8-nice', 'definition', 'Definition', 'nice tree decomposition과 independent set 표',
  R`트리의 root를 하나 정한다. root의 bag이 비어 있고 모든 node가 다음 네 유형 중 하나이면 **nice tree decomposition**이라 한다.
- bag이 비어 있는 **leaf**
- 자식 $u$ 하나를 가지고, 어떤 $v\notin B_u$에 대해 $B_t=B_u\cup\{v\}$인 **introduce node**
- 자식 $u$ 하나를 가지고, 어떤 $v\in B_u$에 대해 $B_t=B_u\setminus\{v\}$인 **forget node**
- 자식 $u,w$ 둘을 가지고 $B_t=B_u=B_w$인 **join node**.

$r\ge1$이면, bag을 지우거나 추가하고 복제해서 width가 $r$인 tree decomposition을 같은 width의 nice tree decomposition으로 바꿀 수 있다. 이때 node 수는 $O(rn)$개면 충분하다. width 0은 그래프에 edge가 없다는 뜻이므로 maximum independent set은 바로 얻는다.

node $t$에 대해 $G_t$를 $t$를 root로 하는 subtree의 bag들에 나타나는 모든 vertex가 유도하는 subgraph라 하자. $S\subseteq B_t$에 대해
$$F_t(S):=\max\{|I|: I\text{는 }G_t\text{에서 독립},\ I\cap B_t=S\}$$
로 정의하고, $S$가 독립이 아니거나 그런 $I$가 없으면 값은 $-\infty$이다.`, s84(86), {
  uses: ['def-8.39'],
  notes: R`tree decomposition이 알고리즘에 쓸모 있는 이유는, bag이 이미 처리한 부분과 아직 보지 않은 부분 사이의 작은 경계이기 때문이다. 원문은 이것을 maximum independent set으로 보여 준다.` });
ent('thm-8.41', 'theorem', 'Theorem 8.41', 'independent set dynamic programming',
  R`nice tree decomposition에 대해 다음 점화식이 maximum independent set의 크기를 계산한다.
- 빈 bag을 가진 leaf에서: $F_t(\varnothing)=0$.
- $v$-introduce node에서: $F_t(S)=\begin{cases}F_u(S), & v\notin S,\\ F_u(S\setminus\{v\})+1, & v\in S.\end{cases}$
- $v$-forget node에서: $F_t(S)=\max\{F_u(S),\,F_u(S\cup\{v\})\}$.
- join node에서: $F_t(S)=F_u(S)+F_w(S)-|S|$.

독립인 상태만 남긴다. width $r\ge1$이고 node가 $O(rn)$개인 nice tree decomposition이 주어지면 모든 표를 $O(2^{r+1}r^3n)$ 시간에 계산할 수 있다.`, s84(87), {
  uses: ['def-ch8-nice', 'def-8.39'],
  proof: steps(
    { md: R`introduce node에서 새 vertex $v$는 $V(G_u)\setminus B_u$에 이웃이 없다. 그렇지 않으면 $v$와 그 이웃을 담는 edge bag 때문에 $v$가 처음 도입되는 곳보다 아래에 나타나야 한다. 따라서 $v$를 고르는 것은 bag 상태 $S$가 독립일 때 정확히 허용되고, 그때 자식의 해에 1을 더한다.`,
      why: R`$w\in V(G_u)\setminus B_u$라 하자. $w$의 bag들은 connected subtree를 이루고 $u$ 아래의 bag과 만나지만 $B_u$에는 없으므로, 모두 $u$의 진짜 아래에 있다. edge $vw$를 담는 bag도 그중 하나이므로 $v$가 $u$ 아래의 bag에 나타난다. 그러면 $v$의 bag-subtree가 그 node와 $t$를 이으려면 $u$를 지나야 하므로 $v\in B_u$가 되어 모순이다.` },
    R`forget node에서 해는 $v$를 쓰거나 쓰지 않으므로, 두 자식 상태 $S$와 $S\cup\{v\}$의 최댓값이 된다.`,
    { md: R`join node에서 두 자식 subgraph는 정확히 bag에서 만나고, bag 밖의 vertex들을 서로 다른 자식 subgraph에서 잇는 edge는 없다. 그런 edge는 bag의 연결 조건을 어긴다. 따라서 두 해는 교집합 $S$가 같을 때 합칠 수 있다. $S$의 vertex는 두 번 세어졌으므로 $|S|$를 뺀다.`,
      why: R`두 쪽 모두에 나타나는 vertex는 bag의 연결 조건에 의해 $B_t$에 있다. $a\in V(G_u)\setminus B_t$, $b\in V(G_w)\setminus B_t$이면 $a$의 bag은 모두 $u$의 subtree에, $b$의 bag은 모두 $w$의 subtree에 있으므로 둘을 함께 담는 bag이 없고, 따라서 $ab\notin E(G)$이다. 그래서 두 쪽의 independent set $I_u,I_w$가 $B_t$와 같은 $S$에서 만나면 $I_u\cup I_w$는 독립이고 크기는 $|I_u|+|I_w|-|S|$이다.` },
    R`leaf부터 귀납법을 적용하면 모든 점화식이 증명된다. 빈 bag을 가진 root에서 $F(\varnothing)$가 구하는 최댓값이다. 각 단계에서 최대를 주는 선택을 기록해 두면 root에서부터 그 선택들을 되짚어 independent set을 복원할 수 있다.`,
    R`각 bag은 vertex가 많아야 $r+1$개이므로 상태는 많아야 $2^{r+1}$개이다. 독립성 검사와 상태 하나의 갱신은 $O(r^2)$ 시간이고, nice tree decomposition의 node는 $O(rn)$개이다. 따라서 직접 구현하면 $O(2^{r+1}r^3n)$ 시간에 돈다. 표준적인 표 관리로 $r$ 인수 하나를 없앨 수 있다.`,
  ) });
const exDProws = [
  ['t_4', R`\{1,3\}`, R`\varnothing{:}\,1,\ \{1\}{:}\,1,\ \{3\}{:}\,1,\ \{1,3\}{:}\,2`],
  ['t_5', R`\{1,3,4\}`, R`\varnothing{:}\,1,\ \{1\}{:}\,1,\ \{3\}{:}\,1,\ \{4\}{:}\,2,\ \{1,3\}{:}\,2,\ \{1,4\}{:}\,2`],
  ['t_6', R`\{1,4\}`, R`\varnothing{:}\,1,\ \{1\}{:}\,2,\ \{4\}{:}\,2,\ \{1,4\}{:}\,2`],
  ['t_7', R`\{1,4,5\}`, R`\varnothing{:}\,1,\ \{1\}{:}\,2,\ \{4\}{:}\,2,\ \{5\}{:}\,2,\ \{1,4\}{:}\,2`],
  ['t_8', R`\{1,5\}`, R`\varnothing{:}\,2,\ \{1\}{:}\,2,\ \{5\}{:}\,2`],
  ['t_9', R`\{1\}`, R`\varnothing{:}\,2,\ \{1\}{:}\,2`],
  ['t_{10}', R`\varnothing`, R`\varnothing{:}\,2`],
];
ent('ex-8.42', 'example', 'Example 8.42', 'bag으로 $\\alpha(C_5)$ 계산하기',
  R`앞의 path decomposition에 introduce node와 forget node를 끼워 넣는다. 빈 bag을 가진 leaf에서 빈 bag을 가진 root까지의 bag은
$$\varnothing\xrightarrow{+1}\{1\}\xrightarrow{+2}\{1,2\}\xrightarrow{+3}\{1,2,3\}\xrightarrow{-2}\{1,3\}\xrightarrow{+4}\{1,3,4\}\xrightarrow{-3}\{1,4\}\xrightarrow{+5}\{1,4,5\}\xrightarrow{-4}\{1,5\}\xrightarrow{-5}\{1\}\xrightarrow{-1}\varnothing$$
이다. $+v$가 붙은 화살표는 $v$를 도입하고, $-v$가 붙은 화살표는 $v$를 잊는다. 이 순서로 node를 $t_0,\dots,t_{10}$이라 하자.

$t_3$에서 처리된 그래프는 길 $123$이므로 모든 독립 상태 $S\subseteq\{1,2,3\}$의 값은 $F_{t_3}(S)=|S|$이다. 2를 잊은 뒤 빈 상태의 값은
$$F_{t_4}(\varnothing)=\max\{F_{t_3}(\varnothing),F_{t_3}(\{2\})\}=1$$
이다. 이 값은 vertex 2가 더 이상 bag에 없는데도 그것을 쓸 수 있음을 기억한다. 다음에 4를 도입하면 점화식은
$$F_{t_5}(\{4\})=F_{t_4}(\varnothing)+1=2$$
를 주고, 이는 independent set $\{2,4\}$가 나타낸다. 나머지 표는 다음과 같다. 항목 $S{:}\,k$는 $F_t(S)=k$를 뜻하고, 독립이 아닌 상태는 값이 $-\infty$이므로 생략한다.
${exDProws.map(([t, b, s]) => `- $${t}$, bag $${b}$: $${s}$`).join('\n')}

예컨대 3을 잊으면 상태 $\{1\}$의 값이 1에서 $\max\{1,2\}=2$로 바뀐다. independent set $\{1,3\}$이 이제 bag과 1에서만 만나도 되기 때문이다. 5를 도입하면 5와 함께 1이나 4를 담는 상태가 빠지는데, 이것이 5에 붙은 두 edge를 모두 반영한다. 빈 bag을 가진 root의 값이 2이므로 $\alpha(C_5)=2$이다. 최대를 주는 선택을 되짚으면 예컨대 $\{2,4\}$를 복원한다.`, s84(87), { uses: ['thm-8.41', 'ex-8.40'] });
ent('rem-ch8-tw-planar', 'remark', 'Remark', 'treewidth와 plane graph',
  R`지수적 의존성은 그래프의 크기가 아니라 너비에 있다. 이것이 minor를 배제하거나 통제하는 것이 쓸모 있을 수 있는 첫 번째 알고리즘적 이유이다.

plane graph는 이 현상의 양면을 모두 보여 준다. $k\times k$ 격자의 treewidth는 $k\ge2$일 때 정확히 $k$이므로, plane graph의 treewidth는 유계가 아니다. 한편 Lipton과 Tarjan의 평면 분리 정리(planar separator theorem)는 vertex가 $n$개인 모든 plane graph의 treewidth가 $O(\sqrt n)$임을 함의한다. 이 width의 분해를 찾고 나면 위의 dynamic programming은 plane graph에서 $2^{O(\sqrt n)}$ 시간에 돈다. 반대 방향으로, 큰 treewidth는 큰 grid minor를 강제한다. Robertson–Seymour의 grid minor 정리에 의해, 모든 $k$에 대해 $N(k)$가 있어서 treewidth가 $N(k)$ 이상인 모든 그래프는 $k\times k$ grid minor를 가진다 [Die25, Chapter 12].

브램블 duality(bramble duality), grid minor 이론, 그래프 minor 구조 정리는 대학원 과정에 속한다. treewidth의 원래 알고리즘적 도입은 Robertson과 Seymour [RS86]에 의한 것이다.`, s84(88), { uses: ['thm-8.41', 'def-8.39'] });

ent('def-8.46', 'definition', 'Definition 8.46', 'triangulation',
  R`**triangulation**은 모든 면의 경계가 삼각형인 simple plane graph다.`, s86(90), {
  notes: R`five color theorem에는 Thomassen에 의한 list coloring 강화가 있다. four color theorem의 목록 판은 성립하지 않는다. Voigt(1993)는 4-choosable(4-choosable)하지 않은 plane graph를 만들었다. Thomassen의 증명에는 다음 개념들이 필요하다.` });
ent('def-ch8-weak-tri', 'definition', 'Definition', 'weak triangulation',
  R`바깥 면의 경계가 cycle이고 모든 유계 면이 삼각형인 plane graph를 **weak triangulation**이라 한다. 바깥 면 위의 vertex들을 그것의 **바깥 external vertex**이라 한다.`, s86(91), { uses: ['def-8.46'] });
ent('thm-8.47', 'theorem', 'Theorem 8.47', 'Thomassen, 1994',
  R`모든 planar graph는 5-choosable(5-choosable)하다 [Tho94].`, s86(91), {
  uses: ['def-ch8-weak-tri', 'def-8.46', 'lem-8.34'],
  proof: steps(
    R`먼저 더 강한 명제를 증명한다. $G$를 바깥 면이 cycle $C$로 둘러싸인 weak triangulation, $xy$를 $C$의 edge라 하자. $L(x)$와 $L(y)$가 서로 다른 한원소 목록이고, $C$의 다른 모든 vertex는 크기 3 이상의 목록을, 모든 내부 vertex는 크기 5 이상의 목록을 가진다고 하자. 그러면 $G$는 $L$-colorable하다.`,
    { md: R`$|V(G)|$에 대한 귀납법을 쓴다. $|V(G)|=3$인 경우는 바로 된다. $C$가 현 $uv$를 가지면 그 현은 $G$를 더 작은 두 weak triangulation $G_1$, $G_2$로 나누는데, $G_1$이 미리 색칠된 edge $xy$를 담는다고 하자. $G_1$에 귀납 가정을 적용한다. $G_2$에서 $u$와 $v$의 목록을 그들이 받은 색으로 제한한다. $uv\in E(G)$이므로 이 한원소 목록들은 서로 다르고, 귀납 가정을 한 번 더 적용하면 $G_2$가 색칠된다.`,
      why: R`$|V(G)|=3$이면 $G$는 삼각형 $xyz$이고 $z$의 목록에는 색이 셋 이상이므로 $x,y$의 색을 피할 수 있다. 현 $uv$와 $C$의 두 호가 이루는 두 cycle이 $G_1,G_2$의 바깥 cycle이고 안쪽 면은 여전히 삼각형이다. $G_2$의 미리 색칠된 edge는 $uv$이다. 두 색칠은 $u,v$에서 일치하므로 합치면 $G$의 $L$-coloring이 된다.` },
    { md: R`따라서 $C$에 현이 없다고 가정해도 된다. $C=v_1v_2\cdots v_pv_1$로 쓰고 $v_pv_1$이 미리 색칠된 edge라 하자. 순환 순서로 $v_2$의 이웃은
$$v_1,u_1,\dots,u_k,v_3$$
이다. $|V(G)|>3$이고 $C$에 현이 없으므로 $k\ge1$이고 모든 $u_i$는 내부 vertex다. 그래프 $G':=G-v_2$는 바깥 cycle이 $v_1u_1\cdots u_kv_3\cdots v_pv_1$인 weak triangulation이다.`,
      why: R`$v_2$ 둘레의 유계 면은 삼각형 $v_1v_2u_1,\ u_1v_2u_2,\ \dots,\ u_kv_2v_3$이다. $k=0$이면 $v_1v_3$이 edge인데, $p>3$이면 이것은 현이고 $p=3$이면 $G=C$가 되어 $|V(G)|=3$이다. $u_i$가 $C$ 위에 있으면 $v_2u_i$가 현이 된다. $v_2$를 지우면 이 삼각형들이 바깥 면에 합쳐지고 새 바깥 경계는 위의 cycle이다.` },
    R`$L(v_1)=\{c\}$로 쓰고 서로 다른 색 $a,b\in L(v_2)\setminus\{c\}$를 고른다. 그리고
$$M(u_i):=L(u_i)\setminus\{a,b\}\ \ (1\le i\le k),\qquad M(z):=L(z)\ \ (\text{그 밖의 }z)$$
로 둔다.`,
    R`원래 edge $v_pv_1$은 여전히 바깥 cycle 위에 있고, 서로 다른 두 한원소 목록도 그대로다. 새로 드러난 vertex $u_i$는 적어도 세 색을 유지하고, 미리 색칠되지 않은 다른 바깥 vertex도 적어도 세 색을 가진다. 내부 vertex는 여전히 적어도 다섯 색을 가진다. 귀납 가정에 의해 $G'$은 $M$-coloring을 가진다.`,
    { md: R`$v_1,u_1,\dots,u_k$ 가운데 $a$나 $b$를 쓰는 것은 없고, $v_3$에는 $a,b$ 가운데 많아야 하나가 쓰인다. $v_2$를 다른 하나로 칠한다.`,
      why: R`$v_1$의 색은 $c\notin\{a,b\}$이고 $u_i$의 목록 $M(u_i)$에는 $a,b$가 없다. $v_2$의 이웃은 정확히 $v_1,u_1,\dots,u_k,v_3$이므로 $a,b$ 가운데 $v_3$이 쓰지 않은 색이 $v_2$에 허용된다.` },
    { md: R`마지막으로, vertex가 둘 이하인 그래프는 바로 된다. vertex가 셋 이상인 그래프는 보조정리 8.34를 써서 plane embedding을 같은 vertex set 위의 triangulation으로 보강한다. 바깥 edge $xy$를 고르고 $L(x)$와 $L(y)$를 서로 다른 두 색으로 제한한 뒤 더 강한 명제를 적용한다. 이렇게 얻은 상위 그래프의 색칠은 원래 그래프의 $L$-coloring이기도 하다.`,
      why: R`triangulation은 바깥 면이 삼각형인 weak triangulation이다. 모든 목록의 크기가 5이므로 $L(x)$와 $L(y)$에서 서로 다른 한 색씩을 고를 수 있고, 나머지 바깥 vertex와 내부 vertex는 조건을 만족한다.` },
  ) });

ent('thm-8.48', 'theorem', 'Theorem 8.48', 'Tait, 1880',
  R`다리가 없는 3-regular plane graph가 3-edge coloring 가능할 필요충분조건은 4-face coloring 가능한 것이다.`, s87(91), {
  uses: ['thm-8.5', 'def-8.6'],
  notes: R`four color theorem을 증명하려는 과정에서 동치인 여러 형태가 제안되었다. 1880년 Tait는 평면 지도의 face coloring을 3-regular plane graph의 적절한 edge coloring과 연결했다. four color theorem은 triangulation에 대해 증명하면 충분하다. simple plane triangulation $G$의 dual $G^*$는 3-regular이고 다리가 없으며, Tait는 $G^*$의 3-edge coloring이 $G^*$의 4-face coloring, 따라서 $G$의 4-coloring을 준다는 것을 관찰했다.`,
  proof: steps(
    R`$G$를 그런 그래프라 하고, $G$가 4-face coloring 가능하다고 하자. 네 색을 이진 쌍 $00,01,10,11$과 동일시한다. 색이 $c_i$, $c_j$인 면 사이의 edge에 영 아닌 벡터 $c_i+c_j$를 준다. 덧셈은 좌표별 mod 2이다. $G$에 다리가 없으므로 각 edge는 서로 다른 두 면의 경계에 있고, 따라서 벡터 $00$은 나오지 않는다.`,
    { md: R`한 vertex에 붙은 두 edge가 같은 벡터를 받았다면, 그 공통 면의 색을 빼면 다른 두 인접 면이 같은 색이라는 것이 나와 모순이다.`,
      why: R`3-regular vertex 둘레에는 면 $F_1,F_2,F_3$이 있고, $F_i$와 $F_j$ 사이의 edge를 $e_{ij}$라 하자. $e_{12}$와 $e_{13}$이 같은 벡터이면 $c_1+c_2=c_1+c_3$, 곧 $c_2=c_3$이다. 그런데 $F_2$와 $F_3$은 edge $e_{23}$을 사이에 둔 서로 다른 면이므로 색이 다르다. 따라서 이 vertex의 세 edge는 서로 다른 세 벡터를 받고, 이것이 적절한 3-edge coloring이다.` },
    R`이제 $G$가 색 클래스 $E_a,E_b,E_c$를 가진 적절한 3-edge coloring을 가진다고 하자. $G$가 3-regular이므로 각 색은 모든 vertex에 나타나고, 세 색 클래스 중 두 개의 합집합은 $G$의 2-인자이다. 이 subgraph의 각 면은 $G$의 면들의 합집합이다. $H_1=E_a\cup E_b$, $H_2=E_b\cup E_c$로 두자. $G$의 각 면에, $i$번째 좌표가 내부가 그 면을 담는 $H_i$의 cycle 개수의 홀짝(짝수면 0, 홀수면 1)인 이진 쌍을 준다.`,
    { md: R`이것이 적절한 4-face coloring이라고 주장한다. 두 면 $F$, $F'$이 edge $e$로 나뉘면, $G$에 다리가 없으므로 둘은 서로 다르다. edge $e$는 $H_1$과 $H_2$ 중 적어도 하나의 cycle $C$에 속한다. Jordan curve theorem에 의해 $F,F'$ 중 하나는 $C$의 안에, 다른 하나는 밖에 있다. $H_1$이나 $H_2$의 $C$ 아닌 cycle에 대해서는 $F$와 $F'$이 같은 쪽에 있다. 따라서 $e$의 색이 $a$, $c$, $b$이면 홀짝이 각각 $H_1$에서, $H_2$에서, 둘 모두에서 다르다. 그러므로 $F$와 $F'$은 서로 다른 색을 받는다.`,
      why: R`2-인자의 cycle들은 vertex가 서로소이므로 $C$ 아닌 cycle $C'$은 $e$와 그 끝점을 지나지 않는다. $F\cup F'\cup(e\text{의 내부})$는 $C'$을 피하는 연결 영역이므로 $F,F'$은 $C'$의 같은 쪽에 있다. 색 $a$인 edge는 $H_1$에만, 색 $c$인 edge는 $H_2$에만, 색 $b$인 edge는 둘 모두에 속한다.` },
  ) });
ent('rem-ch8-hamilton-cubic', 'remark', 'Remark', '해밀턴 3-regular graph와 Tait의 추측',
  R`다리 없는 3-regular plane graph의 3-edge coloring 문제는 3-connected인 경우로 더 환원할 수 있다. 모든 해밀턴 3-regular graph는 3-edge coloring 가능하다. Hamiltonian cycle의 edge를 두 색으로 번갈아 칠하고, 남은 perfect matching에 세 번째 색을 주면 된다. 따라서 모든 해밀턴 3-regular plane graph는 4-face coloring 가능하다. Tait는 모든 3-connected 3-regular plane graph가 해밀턴이라고 추측했지만, Tutte가 1946년에 반례를 찾았다.`, s87(92), { uses: ['thm-8.48'] });

ent('rem-ch8-five-ingredients', 'remark', 'Remark', 'five color theorem의 두 재료',
  R`five color theorem은 두 재료를 쓴다.
1. 모든 plane graph는 degree가 5 이하인 vertex를 가진다.
2. $d(v)\le4$이면 $G-v$의 모든 5-coloring이 바로 확장된다. $d(v)=5$이면 Kempe chain 교환이 색칠을 고쳐 $v$에 쓸 수 있는 색을 만든다.

four color theorem도 같은 큰 전략을 따르지만, degree가 작은 vertex 하나 대신 피할 수 없는 환원 가능 배치들의 유한 집합을 쓴다. **방전**(discharging)은 그런 배치 가운데 하나가 반드시 나타남을 증명하는 데 쓰는 장부 정리 방법이다.`, s88(92), { uses: ['thm-8.44', 'thm-8.17'] });
ent('def-8.49', 'definition', 'Definition 8.49', '배치, 환원 가능, 피할 수 없음',
  R`그래프의 클래스(예: plane triangulation)와 그래프 성질 $Q$를 고정하자. **configuration**는 지정된 작은 subgraph와, 그 vertex들의 (그래프 전체에서의) 지정된 degree나 degree 범위를 함께 묶은 것이다. 배치가 $Q$에 대해 **환원 가능**(reducible)하다는 것은 그것이 극소 반례, 곧 $Q$를 만족하지 않지만 vertex가 더 적은 그 클래스의 모든 그래프는 $Q$를 가지는 그 클래스의 그래프에 나타날 수 없다는 뜻이다. 배치들의 집합이 **피할 수 없다**(unavoidable)는 것은 그 클래스의 모든 그래프가 그중 적어도 하나를 포함한다는 뜻이다.`, s88(92), {
  notes: R`따라서 그 클래스의 모든 그래프가 $Q$를 가짐을 보이려면 환원 가능한 배치들로 이루어진 피할 수 없는 집합을 찾으면 충분하다. five color theorem에서는 "degree 5 이하인 vertex"이라는 배치 하나가 plane graph 사이에서 피할 수 없고, 앞의 논증이 그것이 5-colorability에 대해 환원 가능함을 보인다.` });
ent('rem-ch8-4ct-history', 'remark', 'Remark', 'four color theorem 증명의 역사',
  R`정리 8.45의 역사를 조금 덧붙인다. Appel과 Haken은 1976년에 four color theorem의 첫 컴퓨터 보조 증명을 발표했다. 자세한 증명은 1977년에 두 부분으로, 방대한 마이크로피시 부록과 함께 나왔다. Robertson, Sanders, Seymour, Thomas는 1997년에 피할 수 없는 배치 633개와 방전 규칙 32개를 쓰는 간결해진 컴퓨터 보조 증명을 발표했다. Coq로 완전히 기계 검증된 형식화는 Gonthier가 2005년에 완성했고 2008년에 출판으로 기술했다.`, s88(92), { uses: ['thm-8.45', 'def-8.49'] });
ent('lem-8.50', 'lemma', 'Lemma 8.50', 'Vizing의 adjacency lemma',
  R`$G$를 maximum degree가 $D$인 그래프라 하고 $xy_1\in E(G)$라 하자. $G-xy_1$은 적절한 $D$-edge coloring을 가지지만 $G$는 가지지 않으면, $x$는 $y_1$ 말고도 degree가 $D$인 이웃을 적어도 $D-d(y_1)+1$개 가진다.`, s88(93), {
  notes: R`정리 7.45에 의해 edge가 있는 그래프의 chromatic index는 $\Delta$이거나 $\Delta+1$이다. 원문은 planarity가 $\Delta\ge8$일 때 두 번째 가능성을 배제함을 보이며, 증명에 필요한 국소 제한이 fan 논증을 강화한 이 보조정리에서 나온다. 이 보조정리에는 planarity가 필요 없다. 보조정리 7.44(fan 회전)는 7장의 결과이다.`,
  proof: steps(
    R`색 $D$개의 집합 $S$로 $G-xy_1$의 적절한 edge coloring $f$를 하나 고정한다. vertex $v$에 **없는** 색들의 집합을 $M(v)$라 쓴다. 조금 더 일반적인 fan을 쓴다. $x$의 서로 다른 이웃 $y_1,\dots,y_r$이 **multifan**을 이룬다는 것은 각 $i\ge2$에 대해 색 $f(xy_i)$가 $p(i)<i$인 어떤 $y_{p(i)}$에 없다는 뜻이다. 아무 $i$에서 첨자 $p(i)$를 거꾸로 따라가면 1에서 끝난다. 이 수열을 뒤집으면 보통의 fan이 되므로, 보조정리 7.44로 색칠되지 않은 edge를 $xy_1$에서 $xy_i$로 옮길 수 있다.`,
    { md: R`먼저 $M(x),M(y_1),\dots,M(y_r)$이 쌍마다 서로소임을 보인다. $x$와 $y_i$ 모두에 없는 색이 있다면, 위의 회전 뒤에 색칠을 끝낼 수 있다. 따라서 $M(x)$는 모든 $M(y_i)$와 서로소이다. $i<j$에 대해 $\beta\in M(y_i)\cap M(y_j)$라 하고, $j$를 가능한 한 작게 고른다. $x$에서 edge 하나가 색칠되지 않았으므로 $\alpha\in M(x)$를 고를 수 있다. $y_1,\dots,y_{j-1}$ 가운데 $\beta$가 없는 것은 $y_i$뿐이고, $\alpha$가 없는 것은 없다.`,
      why: R`회전 뒤에는 $xy_i$만 색칠되지 않았으므로, $x$와 $y_i$ 모두에 없는 색으로 $xy_i$를 칠하면 $G$의 $D$-edge coloring이 되어 가정에 어긋난다. $d(x)\le D$이고 $xy_1$이 색칠되지 않았으므로 $x$에서 쓰인 색은 많아야 $D-1$개이다. $l<j$, $l\ne i$인 $y_l$에도 $\beta$가 없다면 $\{i,l\}$이 더 작은 $j$를 주어 $j$의 선택에 어긋난다. $\alpha\in M(x)$는 모든 $M(y_l)$과 서로소이다.` },
    { md: R`$\alpha$ 또는 $\beta$로 색칠된 edge들의 그래프에서 $y_i$를 포함하는 성분을 생각하자. 그것은 끝점이 $y_i$인 길이다. 이 길이 $x$를 포함하지 않으면 두 색을 맞바꾼다. $x$에서는 어떤 edge도 바뀌지 않고, $y_1,\dots,y_{i-1}$에서 없는 색 집합도 바뀌지 않는다: 이 vertex들은 두 색 중 어느 것도 빠뜨리지 않으므로 길 위에 있다면 모두 내부 vertex다. 따라서 $y_i$까지의 multifan은 유효하게 남고, 이제 $\alpha$가 $x$와 $y_i$ 모두에 없다. 회전하면 색칠이 끝나므로 모순이다. 그러므로 이 길은 $y_i$와 $x$를 잇는다.`,
      why: R`두 색으로 칠한 edge들의 그래프는 maximum degree가 2이므로 각 성분은 길이나 even cycle이다. $y_i$에는 $\beta$가 없어 degree가 1 이하이므로 성분은 $y_i$를 끝점으로 하는 길이다. $l\le i$에 대해 $f(xy_l)$과 $M(y_{p(l)})$ ($p(l)<i$)은 바뀌지 않으므로 multifan 조건이 유지된다.` },
    R`$y_j$를 포함하는 성분은 다른 길이다. $y_j$도 그 끝점인데, 첫 번째 길은 이미 끝점 $x$, $y_i$를 가지기 때문이다. 이 두 번째 길에서 두 색을 맞바꾼다. 역시 $x$에서는 어떤 edge도 바뀌지 않는다. $y_1,\dots,y_{j-1}$의 없는 색 집합도 바뀌지 않는다. $y_i$는 첫 번째 길 위에 있고, 다른 vertex들은 두 색 중 어느 것도 빠뜨리지 않기 때문이다. 따라서 $y_j$까지의 multifan은 여전히 유효하지만, 이제 $\alpha$가 $x$와 $y_j$ 모두에 없다. 회전하면 같은 모순이 나오므로 서로소성이 증명된다.`,
    { md: R`더 늘릴 수 없는 multifan을 하나 고른다. 그 vertex 하나에 없는 모든 색은 $x$에서 쓰이고, $x$에서 그 색의 edge는 multifan의 다른 vertex로 가야 한다. 그렇지 않으면 그 이웃을 덧붙일 수 있다. $x$에서 multifan으로 가는 색칠된 edge는 $r-1$개뿐이다. $t$를 $y_2,\dots,y_r$ 가운데 degree가 $D$인 vertex의 개수라 하자. $y_1$에는 $D-d(y_1)+1$개의 색이 없고, 다른 $r-1-t$개 vertex는 각각 degree가 $D$보다 작아 적어도 한 색이 없으므로, 서로소성에서
$$D-d(y_1)+1+(r-1-t)\le r-1.$$
따라서 $t\ge D-d(y_1)+1$이다.`,
      why: R`$M(x)$가 모든 $M(y_l)$과 서로소이므로 fan vertex에 없는 색은 $x$에서 쓰인다. 서로 다른 fan vertex에 없는 색은 서로 다르므로, 이 색들은 $x$에서 fan으로 가는 서로 다른 색칠된 edge $xy_2,\dots,xy_r$에 일대일로 대응한다. $y_1$에서는 $xy_1$이 색칠되지 않았으므로 색칠된 edge가 $d(y_1)-1$개이고, 없는 색은 $D-d(y_1)+1$개이다.` },
  ) });
ent('thm-8.51', 'theorem', 'Theorem 8.51', 'Vizing',
  R`$G$가 $\Delta(G)\ge8$인 plane graph이면 $\chi'(G)=\Delta(G)$이다.`, s88(93), {
  uses: ['lem-8.50', 'thm-8.17', 'thm-8.13'],
  proof: steps(
    { md: R`$D=\Delta(G)$로 둔다. $G$가 적절한 $D$-edge coloring을 가지지 않는다고 하고, 그런 색칠이 없는 subgraph $H$ 가운데 edge가 가장 적은 것을 고른다. $H$의 isolated vertex는 지운다. 모든 $xy\in E(H)$에 대해 $H-xy$는 적절한 $D$-edge coloring을 가진다. 또한 $\Delta(H)=D$이다: 그렇지 않으면 정리 7.45가 $H$의 $D$-edge coloring을 준다. 또 $\delta(H)\ge2$이다. degree 1인 vertex에 붙은 edge로는 색칠이 항상 확장되기 때문이다. 아래의 모든 degree는 $H$에서의 degree다.`,
      why: R`$\Delta(H)\le D-1$이면 $\chi'(H)\le\Delta(H)+1\le D$. $d(u)=1$이고 $uv\in E(H)$이면 $H-uv$의 색칠에서 $v$의 다른 edge는 많아야 $D-1$개라 $uv$에 쓸 색이 남는다.` },
    { md: R`vertex $v$에 대해 $d=d(v)$로 쓰고, $j$를 $v$의 이웃의 가장 작은 degree라 하자. $j<D$이면 $v$에서 degree $j$인 이웃으로 가는 edge에 보조정리 8.50을 적용한다. 그러면 $v$는 고른 이웃 말고도 degree $D$인 이웃을 적어도 $D-j+1$개 가진다. 따라서
$$d+j\ge D+2\ge10,\qquad |\{u\in N_H(v): d(u)<D\}|\le d-D+j-1.\qquad(8.1)$$
$j=D$이면 모든 이웃이 이미 maximum degree다.`,
      why: R`$H-vu$는 $D$-edge coloring을 가지지만 $H$는 아니므로 보조정리 8.50을 $x=v$, $y_1=u$ ($d(u)=j$)로 쓸 수 있다. 그러면 $d\ge1+(D-j+1)$이고, degree $D$ 미만인 이웃은 많아야 $d-(D-j+1)$개이다.` },
    { md: R`각 vertex $v$에 초기 전하 $d(v)-6$을 준다. $H$가 planar이므로 Euler’s formula에서
$$\sum_{v\in V(H)}(d(v)-6)=2|E(H)|-6|V(H)|<0.$$`,
      why: R`$\delta(H)\ge2$이므로 $|V(H)|\ge3$이고, 정리 8.17(Euler’s formula에서 얻은 상한)에 의해 $|E(H)|\le3|V(H)|-6$이다.` },
    R`원래 degree를 계속 쓰면서 다음 규칙으로 전하를 재분배한다.
- (R1) degree $d\le4$인 vertex는 각 이웃에게서 $(6-d)/d$를 받는다.
- (R2) degree가 5나 6인 vertex는 degree 6 이상인 각 이웃에게서 $1/4$을 받는다.

각 이동은 출발점에서 빼고 도착점에 더하므로 총 전하는 변하지 않는다. degree 6인 두 vertex를 잇는 edge에서는 (R2)의 이동이 상쇄된다. 이제 모든 vertex의 최종 전하가 음이 아님을 보인다.`,
    { md: R`*degree 4 이하인 vertex.* 그 이웃은 모두 degree가 6 이상이다((8.1)에 의해, 또는 $j=D$에 의해). 따라서 전하를 내주지 않고, (R1)이 초기 전하 $d-6$에 정확히 $6-d$를 더한다.`,
      why: R`(8.1)에서 $j\ge D+2-d\ge 8+2-4=6$.` },
    { md: R`*degree 5인 vertex.* 여기서 $j\ge5$이므로 내주는 전하가 없다. $j=5$이면 degree $D$인 이웃이 적어도 $D-4\ge4$개 있고, $j\ge6$이면 다섯 이웃이 모두 전하를 보낸다. 어느 경우든 적어도 1을 받아 초기 전하 $-1$을 상쇄한다.`,
      why: R`$j\ge D+2-5\ge5$. degree 5인 vertex는 (R1)의 받는 쪽(degree $\le4$) 이웃이 없고 (R2)로 내주지도 않는다. degree $D\ge8$인 이웃 넷은 $4\cdot\frac14=1$을, $j\ge6$이면 다섯 이웃이 $\frac54$를 보낸다.` },
    { md: R`*degree 6인 vertex.* 여기서 $j\ge4$이다. $j=4$이면 적어도 $D-3\ge5$개 이웃이 degree $D$이고, 전하를 받는 다른 이웃은 많아야 하나이다. 이 vertex는 적어도 $5/4$를 얻고 많아야 $1/2$을 잃는다. $j=5$이면 적어도 $D-4\ge4$개 이웃이 degree $D$이므로 얻는 것은 적어도 1, 잃는 것은 많아야 $2/4$이다. $j\ge6$이면 degree 6인 이웃으로의 이동은 상쇄되고 나머지 이동은 모두 들어온다. 초기 전하가 0이므로 각 경우가 충분하다.`,
      why: R`$j=4$: (8.1)에 의해 degree $D$ 미만인 이웃은 많아야 $6-D+3\le1$개(degree 4인 그 이웃)이고, 그 이웃은 (R1)로 $\frac{6-4}{4}=\frac12$을 받는다. $j=5$: degree $D$ 미만인 이웃은 많아야 $6-D+4\le2$개이고 각각 많아야 $\frac14$을 받는다.` },
    { md: R`*degree 7인 vertex.* 초기 전하는 1이고 받는 전하는 없다. $j\ge7$이면 내주는 것도 없다. 그렇지 않으면 $j\in\{3,4,5,6\}$이고, (8.1)이 degree $D$ 미만인 이웃의 수를 $j-2$로 묶는다. 이 이웃들만 전하를 받을 수 있다. 총 손실은 많아야 1이다:
- $j=3$: 받을 수 있는 이웃 1개, 각각 많아야 $1$, 총 많아야 $1$;
- $j=4$: 2개, 각각 $\frac12$, 총 $1$;
- $j=5$: 3개, 각각 $\frac14$, 총 $\frac34$;
- $j=6$: 4개, 각각 $\frac14$, 총 $1$.`,
      why: R`$j\ge D+2-7\ge3$이고 (8.1)에서 $d-D+j-1\le7-8+j-1=j-2$. degree $j'\ge j$인 이웃이 받는 양은 $j'\le4$이면 $\frac{6-j'}{j'}\le\frac{6-j}{j}$, $j'\in\{5,6\}$이면 $\frac14$이다.` },
    { md: R`*degree 8 이상인 vertex.* 초기 전하는 적어도 2이다. 역시 degree 6 이하인 이웃만 전하를 받으므로 $j\ge7$이면 확인할 것이 없다. 그렇지 않으면 $d\le D$이므로 (8.1)에 의해 그런 이웃은 많아야 $j-1$개이다. 가능한 손실은
- $j=2$: 1개, 각각 $2$, 총 $2$;
- $j=3$: 2개, 각각 $1$, 총 $2$;
- $j=4$: 3개, 각각 $\frac12$, 총 $\frac32$;
- $j=5$: 4개, 각각 $\frac14$, 총 $1$;
- $j=6$: 5개, 각각 $\frac14$, 총 $\frac54$

이고, 각각 많아야 2이므로 최종 전하는 음이 아니다.`,
      why: R`$\delta(H)\ge2$이므로 $j\ge2$이고, $d\le D$이므로 $d-D+j-1\le j-1$이다. degree 2인 이웃은 (R1)로 $\frac{6-2}{2}=2$를 받는다.` },
    R`따라서 모든 vertex의 최종 전하가 음이 아닌데, 총 전하는 음이고 보존되었다. 이 모순이 정리를 증명한다.`,
  ) });
ent('rem-ch8-discharging-roles', 'remark', 'Remark', '두 부분의 역할',
  R`논증의 두 부분은 역할이 다르다. adjacency lemma는 극소 반례에서 이웃의 모양을 제한하고, 방전 규칙은 그런 제한이 Euler’s formula와 양립할 수 없음을 보인다. 특히 이동은 그래프를 바꾸지도, edge coloring을 만들지도 않는다. 반례의 존재를 배제할 뿐이다. 이 방전 접근과 더 많은 응용은 Cranston과 West [CW13]를 보라.`, s88(95), { uses: ['thm-8.51', 'lem-8.50'] });

ent('conj-ch8-hadwiger', 'conjecture', 'Conjecture', 'Hadwiger 추측, 1943',
  R`공집합이 아닌 그래프 $G$에 대해 $h(G)$를 $G$가 $K_r$-minor를 가지는 가장 큰 정수 $r$이라 하자. Hadwiger의 추측(1943)은
$$\chi(G)\le h(G)$$
라는 것이었다. 동치로, $K_{t+1}$-minor가 없는 모든 그래프는 $t$-colorable하다.`, s89(95), {
  uses: ['def-8.21'],
  notes: R`$t\le5$인 경우는 참이다. Hadwiger가 $t\le3$을 해결했고, Wagner의 구조 정리는 $t=4$를 four color theorem과 동치로 만들며, Robertson, Seymour, Thomas는 $t=5$도 four color theorem으로 환원했다.` });
ent('rem-ch8-hadwiger-counter', 'remark', 'Remark', '정확한 상한의 반례',
  R`2026년 10월 OpenAI 공개 자료는 보통의 Hadwiger 추측에 대한 반례를 보고한다 [Ope26b]. 더 정확히는, 위수 $m$이고 $\alpha(G)\le2$인 임의로 큰 그래프 $G$로서
$$h(G)<\frac{26m}{75}+\frac23<\frac m2\le\chi(G)$$
인 것을 만든다. 마지막 부등식은 간단히 설명된다: 각 색 클래스는 vertex가 많아야 둘이다. 따라서 이것은 list coloring 변형만이 아니라 보통의 색칠 명제의 실패이다. 위에서 말한 확립된 작은 경우들에는 영향을 주지 않는다.`, s89(95), { uses: ['conj-ch8-hadwiger'] });
ent('rem-ch8-linear-hadwiger', 'remark', 'Remark', '선형 상한',
  R`더 약한 물음은 계수 1을 절대 상수로 바꿀 수 있는가이다. Norin과 Steiner의 2026년 10월 프리프린트 [NS26]는 공집합이 아닌 모든 그래프 $G$에 대해
$$\chi(G)\le C\,h(G)$$
인 절대 상수 $C$가 있음을 증명한다. 특히 $K_t$-minor가 없는 그래프는 $Ct$-colorable하다. 저자들은 자신들의 지도 아래 작업한 GPT-6 Astra가 증명을 찾았다고 밝힌다. 이것은 Delcourt와 Postle의 이전 상한 $O(t\log\log t)$ [DP25]를 개선한다. OpenAI 공개 자료의 별도 원고는 더 강한 상한 $\chi_\ell(G)\le C\,h(G)$를 보고한다 [Ope26g]. $\chi(G)\le\chi_\ell(G)$이므로 선형 list coloring 상한은 선형 보통 색칠 상한도 함의한다. 두 선형 명제 모두 반례들이 반증한 정확한 계수 1을 요구하지 않는다.`, s89(95), { uses: ['conj-ch8-hadwiger'] });
ent('rem-ch8-recent-status', 'remark', 'Remark', '최근 결과의 현황',
  R`이 노트는 2026년 10월 12일 기준의 공개 자료를 기록한다. OpenAI 원고들은 최근의 프리프린트이다. 함께 공개된 저장소는 보통의 Hadwiger 반례와 선형 list coloring 상한의 Lean 형식화를 보고한다. 원문 저자는 그 형식화들이 진술하는 범위를 확인했을 뿐, 검증을 다시 돌리거나 전체 증명을 독립적으로 확인하지는 않았다. 아래에서 언급하는 최근 OpenAI 결과에도 같은 규약이 적용된다. 이 연구 노트들은 강의의 어떤 증명에도 쓰이지 않는다. 공개 자료, 검증 노트, 이후의 정정은 [Ope26h]를 보라.`, s89(95), { uses: ['rem-ch8-hadwiger-counter', 'rem-ch8-linear-hadwiger'] });

ent('def-ch8-crossing', 'definition', 'Definition', 'crossing number',
  R`planarity는 그래프를 교차 없이 그릴 수 있는지를 묻는다. 더 일반적으로 **crossing number** $\mathrm{cr}(G)$는 $G$를 평면에 그린 그림에서 edge 교차점의 최소 개수이다. 일반 위치의 그림만 생각한다: edge는 끝점이 아닌 vertex를 피하고, 교차는 횡단적이며, 세 edge가 한 내부점에서 만나지 않는다. edge는 곡선이어도 된다. 특히 $\mathrm{cr}(G)=0$일 필요충분조건은 $G$가 planar인 것이다.`, s810(96), { uses: ['def-8.1'] });
ent('rem-ch8-crossing-formulas', 'remark', 'Remark', 'Harary–Hill과 Zarankiewicz 공식',
  R`2026년 10월 OpenAI 공개 자료는 Harary–Hill 공식과 Zarankiewicz 공식의 증명을 보고한다 [Ope26e, Ope26d]:
$$\mathrm{cr}(K_n)=\frac14\left\lfloor\frac n2\right\rfloor\left\lfloor\frac{n-1}2\right\rfloor\left\lfloor\frac{n-2}2\right\rfloor\left\lfloor\frac{n-3}2\right\rfloor\quad(n\ge3),$$
$$\mathrm{cr}(K_{m,n})=\left\lfloor\frac m2\right\rfloor\left\lfloor\frac{m-1}2\right\rfloor\left\lfloor\frac n2\right\rfloor\left\lfloor\frac{n-1}2\right\rfloor\quad(m,n\ge1).$$
예컨대 이 공식들은 $\mathrm{cr}(K_5)=\mathrm{cr}(K_{3,3})=1$, $\mathrm{cr}(K_6)=3$을 준다. 이 결과들은 임의의 그림에 관한 것이며, 모든 edge가 곧은 선분이어야 하는 다른 문제에 관한 것이 아니다. 저장소는 상한을 달성하는 그림을 포함해 두 등식의 형식화를 보고한다. 8.9절의 프리프린트 현황 규약이 적용된다.`, s810(96), { uses: ['def-ch8-crossing', 'rem-ch8-recent-status'] });

ent('thm-8.52', 'theorem', 'Theorem 8.52', 'Grötzsch, 1959',
  R`삼각형이 없는 모든 planar graph는 3-colorable하다.`, s811(96), {
  notes: R`둘레 조건을 plane graph에 거는 연구의 첫 결과이다. 증명은 꽤 길어서 원문은 생략한다.` });
ent('rem-ch8-girth-list', 'remark', 'Remark', 'list coloring과 Steinberg 추측',
  R`Grötzsch 정리는 그대로 list coloring으로 확장되지 않는다. 삼각형이 없는 모든 plane graph는 3-퇴화이므로 4-choosable하고, 이것이 최선이다: Voigt는 3-choosable하지 않은 삼각형이 없는 plane graph를 만들었다 [Voi95]. 긍정적인 쪽으로, Thomassen은 둘레가 5 이상인 모든 plane graph가 3-choosable함을 증명했다 [Tho95]. 길이가 $j$인 면을 **$j$-면**이라 부른다. Steinberg는 1976년에 길이 4나 5인 cycle이 없는 모든 plane graph가 3-colorable하다고 추측했다. Cohen-Addad, Hebdige, Kráľ, Li, Salgado가 이 추측을 반증했고, 그 논문은 2017년에 출판되었다 [CAHK+17]. 긍정적인 결과로 Borodin, Glebov, Raspaud, Salavatipour는 길이 4부터 7까지의 cycle이 없는 모든 plane graph가 3-colorable하다고 밝혔다. discharging을 보여 주기 위해 다음의 더 약한 정리를 증명한다.`, s811(96), { uses: ['thm-8.52'] });
ent('thm-8.53', 'theorem', 'Theorem 8.53', null,
  R`$4\le j\le9$인 길이 $j$의 cycle이 없는 모든 simple plane graph는 3-colorable하다.`, s811(96), {
  uses: ['lem-8.16', 'thm-8.13', 'prop-8.8', 'def-8.49'],
  proof: steps(
    R`vertex가 가장 적은 반례 $G$를 고르고 plane embedding을 하나 고정한다. 성분들을 따로 색칠할 수 있으므로 $G$는 connected다. 또 $\delta(G)\ge3$이다: degree가 2 이하인 vertex를 지우면 더 작은 그래프의 3-coloring이 탐욕적으로 확장된다.`,
    { md: R`$G$는 2-connected다. 실제로 $v$가 절단 vertex이라면 $G$의 선택에 의해 각 $\{v\}$-lobe는 3-coloring을 가진다. 각 lobe에서 세 색을 치환해 $v$의 사본들이 같은 색을 받게 하면 이 색칠들이 합쳐져 $G$의 색칠이 된다. 따라서 보조정리 8.16에 의해 모든 면의 경계는 cycle이고, 그 길이는 3이거나 10 이상이다. 또 서로 다른 두 3-면은 edge를 공유할 수 없다: 그들의 두 셋째 vertex가 공유 edge와 함께 4-cycle을 이루기 때문이다. (삼각형 하나로 이루어진 예외적 그래프는 반례가 아니다.)`,
      why: R`두 3-면 $uvw$, $uvw'$이 edge $uv$를 공유하고 $w\ne w'$이면 $uwvw'u$가 길이 4인 cycle이다. $w=w'$이면 두 면의 경계가 같은 삼각형이어서 $G$가 그 삼각형 자체가 된다.` },
    { md: R`다음으로 셈의 끝에서 필요한 환원 가능 배치를 확인한다. 모든 경계 vertex의 degree가 3인 10-면은 없다. $C=v_1v_2\cdots v_{10}v_1$을 그런 면의 cycle이라 하자. $C$에는 현이 없다: 현은 $C$를 길이의 합이 12인 두 cycle로 나누고, 짧은 쪽의 길이는 3과 6 사이이다. 어느 경우든 두 길이 중 하나는 4와 9 사이에 있다.`,
      why: R`짧은 쪽 길이가 4, 5, 6이면 그것이, 3이면 긴 쪽 길이 9가 금지된 길이이다.` },
    { md: R`$G$의 선택을 써서 $G-V(C)$를 색칠한다. 각 $v_i$는 $C$ 밖에 이웃이 하나뿐이므로, $\{1,2,3\}$에서 그 이웃의 색을 지우면 적어도 두 색으로 이루어진 목록 $L(v_i)$가 남는다. even cycle은 그런 목록들로 색칠 가능하다. 완전성을 위해 모든 목록을 크기 2로 줄이자. 모든 목록이 같으면 두 색을 번갈아 쓴다. 그렇지 않으면 $L(v_1)\ne L(v_{10})$이 되도록 cycle의 첨자를 붙이고, $c\in L(v_1)\setminus L(v_{10})$을 골라 $v_1$에 색 $c$를 주고, $v_2,\dots,v_{10}$을 이 순서로 탐욕적으로 칠한다. 마지막 vertex에서 $v_1$의 색은 그 목록에 없으므로 $v_9$의 색만 피하면 된다. 따라서 색칠이 $C$ 위로 확장되어 모순이다.`,
      why: R`$v_i$는 degree 3이고 $C$ 위의 이웃 둘을 가지며 현이 없으므로, 남은 이웃 하나는 $C$ 밖에 있다. $v_2,\dots,v_9$를 칠할 때는 앞의 이웃 하나만 이미 칠해져 있으므로 크기 2인 목록으로 충분하다. 목록은 바깥 이웃의 색을 피하므로 합친 색칠은 적절하다.` },
    R`$n,m,f$를 $G$의 vertex, edge, 면의 개수라 하자. 이제 방전으로 그런 10-면이 피할 수 없음을 보인다. vertex와 면에 초기 전하
$$\phi(v)=2d(v)-6,\qquad \phi(F)=\ell(F)-6$$
을 준다. vertex와 면에 대한 handshake lemma에서
$$\sum_v\phi(v)+\sum_F\phi(F)=(4m-6n)+(2m-6f)=-6(n-m+f)=-12.$$`,
    { md: R`초기 전하가 음인 것은 3-면뿐이다. 다음 두 규칙으로 전하를 옮긴다.
- (R1) 3-면의 각 edge 건너편 면이 그 3-면에 1을 보낸다.
- (R2) $v$를 $d(v)\ge4$인 vertex, $F$를 면이라 하자. $v$에 붙은 어떤 edge가 $F$와, $F$와 다른 3-면 $T$의 경계 모두에 놓이면 $v$가 $F$에 1을 보낸다. 그런 edge가 둘 있어도 쌍 $(v,F)$는 한 번만 센다. ($v$에 붙지 않은 edge에서만 $F$와 만나는 3-면은 이 규칙을 발동하지 않는다.)`,
      why: R`$d(v)\ge3$이므로 $\phi(v)\ge0$이고, 3-면이 아닌 면은 길이가 10 이상이라 $\phi(F)\ge4$이다. 두 3-면은 edge를 공유하지 않으므로 (R1)에서 보내는 쪽은 길이 10 이상인 면이다.` },
    R`$\phi^*$를 최종 전하라 하자. 3-면은 세 edge 각각을 건너 한 단위씩 받아 $-3+3=0$으로 끝난다. degree 3인 vertex는 전하를 보내지도 받지도 않으므로 역시 0으로 끝난다.`,
    { md: R`다음으로 degree $j\ge4$인 vertex $v$를 확인한다. $v$ 둘레의 면 부채꼴 $j$개의 순환 목록을 보고 3-면인 부채꼴에 표시한다. 표시된 두 부채꼴은 연속하지 않는다. 그런 두 삼각형은 $v$에서 edge를 공유하기 때문이다. 규칙 (R2)는 $v$가 표시된 부채꼴에 이웃한 표시 안 된 각 부채꼴에 1을 내게 한다. 표시된 부채꼴이 $t$개이면 받는 부채꼴의 수 $q$는
$$q\le\min\{2t,\,j-t\}\le\left\lfloor\frac{2j}3\right\rfloor$$
를 만족한다. 실제로 첫째 상한은 각 표시된 부채꼴의 이웃이 많아야 둘임을 센 것이고, 둘째는 표시 안 된 부채꼴을 모두 센 것이다. $t\le j/3$이면 $2t$를, $t\ge j/3$이면 $j-t$를 쓴다. 따라서
$$\phi^*(v)\ge2j-6-\left\lfloor\frac{2j}3\right\rfloor=\left\lceil\frac{4j}3\right\rceil-6\ge0.$$`,
      why: R`$v$가 내는 전하는 (R2)뿐이고, 받는 면은 $v$에 붙은 edge를 3-면과 공유하는 면, 곧 표시된 부채꼴에 이웃한 표시 안 된 부채꼴이다. $j\ge4$이면 $\lceil 4j/3\rceil\ge6$.` },
    R`마지막으로 $F$를 $j\ge10$인 $j$-면이라 하자. 다른 쪽 면이 삼각형인 $F$의 경계 edge에 표시한다. $a$를 표시된 edge의 수, $b$를 표시된 edge에 붙은 degree 4 이상인 경계 vertex의 수라 하자. 두 규칙은 정확한 공식
$$\phi^*(F)=j-6-a+b\qquad(*)$$
을 준다.`,
    { md: R`모든 경계 edge가 표시되었으면 모든 경계 vertex의 degree가 4 이상이다. 표시된 두 edge 사이의 degree 3 vertex가 있으면 두 반대편 삼각형이 4-cycle을 닫기 때문이다. 따라서 $a=b=j$이고 $(*)$는 음이 아니다.`,
      why: R`$w$가 degree 3이고 표시된 경계 edge $uw$, $wx$ 사이에 있으면, $w$의 셋째 이웃 $z$에 대해 두 반대편 삼각형은 $uwz$, $wxz$이고 $uzxwu$가 4-cycle이다.` },
    R`그렇지 않으면 표시된 edge들은 경계 cycle 위의 서로소인 공집합 아닌 길들을 이루는데, 이것을 **런**(run)이라 부른다. 표시된 edge $r$개의 런에는 내부 경계 vertex가 $r-1$개 있다. 같은 4-cycle 논증에 의해 이 vertex들은 각각 degree가 4 이상이므로, 규칙 (R2)는 $F$가 그 런을 따라 낸 $r$ 단위 중 적어도 $r-1$을 돌려준다. 따라서 각 런이 일으키는 순손실은 많아야 1이다. 런들은 표시 안 된 edge로 분리되므로 그 수는 많아야 $\lfloor j/2\rfloor$이다. 따라서
$$\phi^*(F)\ge j-6-\left\lfloor\frac j2\right\rfloor=\left\lceil\frac j2\right\rceil-6$$
이고, 이는 $j\ge11$이면 음이 아니다.`,
    R`$j=10$이면, 음이 되려면 앞의 모든 상한에서 등호가 성립해야 한다: 한-edge 런 다섯 개가 표시 안 된 edge 다섯 개와 번갈아 놓이고, 어느 런의 끝점도 degree가 4 이상일 수 없다. 그러면 경계 vertex 열 개가 모두 degree 3이 되어, 정확히 위에서 배제한 환원 가능 배치가 된다. 따라서 모든 10-면도 최종 전하가 음이 아니다.`,
    R`모든 vertex와 면의 최종 전하가 음이 아닌데 규칙은 전하를 옮기기만 한다. 따라서
$$0\le\sum_v\phi^*(v)+\sum_F\phi^*(F)=\sum_v\phi(v)+\sum_F\phi(F)=-12$$
이 되어 모순이다.`,
  ) });

/* ───────── extension figures (all coordinates computed here) ───────── */
function segX(p1, p2, p3, p4) { // proper crossing point of two segments, or null
  const d = (p2[0] - p1[0]) * (p4[1] - p3[1]) - (p2[1] - p1[1]) * (p4[0] - p3[0]);
  if (Math.abs(d) < 1e-12) return null;
  const t = ((p3[0] - p1[0]) * (p4[1] - p3[1]) - (p3[1] - p1[1]) * (p4[0] - p3[0])) / d;
  const u = ((p3[0] - p1[0]) * (p2[1] - p1[1]) - (p3[1] - p1[1]) * (p2[0] - p1[0])) / d;
  return (t > 1e-9 && t < 1 - 1e-9 && u > 1e-9 && u < 1 - 1e-9) ? [r3(p1[0] + t * (p2[0] - p1[0])), r3(p1[1] + t * (p2[1] - p1[1]))] : null;
}
function polyCrossings(lines) { // lines: arrays of points; returns crossing points between different polylines
  const out = [];
  for (let i = 0; i < lines.length; i++) for (let j = i + 1; j < lines.length; j++)
    for (let a = 0; a + 1 < lines[i].length; a++) for (let b = 0; b + 1 < lines[j].length; b++) {
      const x = segX(lines[i][a], lines[i][a + 1], lines[j][b], lines[j][b + 1]);
      if (x) out.push(x);
    }
  return out;
}
const must = (cond, msg) => { if (!cond) throw new Error('figure check failed: ' + msg); };
const rect = (cx, cy, w, h) => [[r3(cx - w / 2), r3(cy - h / 2)], [r3(cx + w / 2), r3(cy - h / 2)], [r3(cx + w / 2), r3(cy + h / 2)], [r3(cx - w / 2), r3(cy + h / 2)]];
const bagBox = (id, c, w, h = 0.42) => F(id, rect(c[0], c[1], w, h), { fill: 'none', color: 'gray', width: 1.6 });
const setTex = xs => xs.length ? R`\{` + xs.join(',') + R`\}` : R`\varnothing`;
const cen = pts => [r3(pts.reduce((s, p) => s + p[0], 0) / pts.length), r3(pts.reduce((s, p) => s + p[1], 0) / pts.length)];
const COLN = { 1: 'red', 2: 'blue', 3: 'green', 4: 'purple', 5: 'teal' };

// ── lem-8.34: augment a hexagon to a maximal plane graph
const hexA = [150, 90, 30, -30, -90, -150];
const hv = hexA.map(g => pol(1, g));
const fanArc = (r, g1) => [pol(1, 90), ...arcPts(r, 78, g1 + 12), pol(1, g1)];
const triInner = [[0, 2], [0, 3], [0, 4]], triOuter = [[3, 1.3], [4, 1.55], [5, 1.8]];
must(polyCrossings([...hv.map((p, k) => [p, hv[(k + 1) % 6]]), ...triOuter.map(([k, r]) => fanArc(r, hexA[k]))]).length === 0, 'outer fan arcs cross');
const figTriangulate = {
  kind: 'plane', view: [-2.1, 2.1, -2.1, 2.05], axes: false,
  sets: { inner: triInner.map(([a, b]) => `i${a}${b}`), outer: triOuter.map(([k]) => `o${k}`) },
  elements: [
    F('Fin', hv, { color: 'gray', opacity: 0.25 }),
    ...hv.map((p, k) => S(`h${k}`, `v${k}`, `v${(k + 1) % 6}`, { width: 2.2 })),
    ...triInner.map(([a, b]) => S(`i${a}${b}`, `v${a}`, `v${b}`, { color: 'accent', width: 2.2, hidden: true })),
    ...triOuter.map(([k, r]) => L(`o${k}`, fanArc(r, hexA[k]), { color: 'blue', width: 2.2, hidden: true })),
    ...hv.map((p, k) => P(`v${k}`, p, '', { size: 5 })),
  ],
  frames: [
    { caption: R`6-cycle 하나에서 시작하자. 안쪽 면과 바깥 face length는 모두 6이다.` },
    { caption: R`안쪽 면에 교차나 parallel edge가 생기지 않는 한 계속 edge를 추가한다.`, show: ['inner'], highlight: { accent: ['inner'] } },
    { caption: R`바깥 면에도 파란색 edge를 추가한다. cycle 바깥으로 돌아가는 곡선으로 그리면 된다.`, show: ['inner', 'outer'], highlight: { blue: ['outer'] } },
    { caption: R`이제 edge를 더 그릴 수 없다. 바깥 면 $v_1v_5v_0$까지 모든 면이 삼각형이고 $m=12=3\cdot6-6$이다.`, show: ['inner', 'outer'], hide: ['Fin'] },
  ],
};
// lem-8.34 s4–s6: the diagonal v1v3 already lies in D, so v2v4 can be added in F
const pa = { v1: pol(1, 162), v2: pol(1, 90), v3: pol(1, 18), v4: pol(1, -54), v5: pol(1, -126) };
const arc13 = bez2(pa.v1, [0, 2.05], pa.v3, 20);
const try24 = [pa.v2, [0.12, 1.75], [1.35, 1.25], [1.55, 0], pa.v4];
const x24 = polyCrossings([arc13, try24]);
must(x24.length === 1, 'v2v4 attempt should cross v1v3 once');
const figAugDiag = {
  kind: 'plane', view: [-1.75, 1.85, -1.2, 1.75], axes: false,
  elements: [
    F('F', Object.values(pa), { color: 'gray', opacity: 0.3 }),
    F('Dsmall', [...arc13, pa.v2], { color: 'blue', opacity: 0.25, hidden: true }),
    F('C', Object.values(pa), { color: 'ink', fill: 'none', width: 2.2 }),
    L('d13', arc13, { color: 'red', width: 2.4, hidden: true }),
    L('t24', try24, { color: 'gray', width: 2, dash: true, hidden: true }),
    P('X', x24[0], '', { color: 'red', size: 7, hidden: true }),
    S('g24', 'v2', 'v4', { color: 'green', width: 2.6, hidden: true }),
    T('tF', [-0.3, -0.35], '$F$'), T('tD', [1.45, -0.85], '$D$'),
    ...Object.entries(pa).map(([k, p]) => P(k, p, `$v_${k[1]}$`, { labelPos: { v1: 'w', v2: 's', v3: 'e', v4: 'se', v5: 'sw' }[k] })),
  ],
  frames: [
    { caption: R`회색 면 $F$의 경계가 길이 $k\ge4$인 cycle $C=v_1\cdots v_k$라고 하자. 그림에서는 $k=5$이고, $D$는 $C$ 반대편의 면이다.` },
    { caption: R`대각선 $v_1v_3$은 $F$ 안에 그을 수 있으니 극대성에 의해 이미 $H$에 있다. $F$ 안에는 없으므로 $D$ 쪽에 있다(빨강).`, show: ['d13'] },
    { caption: R`세타 보조정리에 따라 $v_1v_3$이 $D$를 두 면으로 나눈다. $v_2$는 작은 파란색 면의 경계에만 있고 $v_4$는 큰 면의 경계에만 있다.`, show: ['d13', 'Dsmall'] },
    { caption: R`그래서 $v_2v_4$는 $D$ 안에 그을 수 없다. 그으려면 $v_1v_3$을 건너야 한다.`, show: ['d13', 'Dsmall', 't24', 'X'] },
    { caption: R`$v_2v_4\notin E(H)$이므로 초록색으로 표시한 edge를 $F$ 안에 추가할 수 있다. 이는 극대성에 모순이다. 따라서 모든 면은 삼각형이다.`, show: ['d13', 'g24'] },
  ],
};
// lem-8.35: rotation at x around a separating pair {x,y}
const rotAng = [90, 30, -30, -90, -150, 150];
const rotComp = ['y', 'A', 'A', 'B', 'B', 'B'];
const figSepPair = {
  kind: 'graph', layout: 'given', aspect: 1.1,
  vertices: [{ id: 'x', at: [0, 0], label: '$x$', fill: 'light' },
    ...rotAng.map((g, k) => ({ id: 'w' + k, at: pol(1.2, g), label: { 0: '$y$', 2: '$u$', 3: '$v$' }[k] || '', fill: { y: 'gray', A: 'blue', B: 'accent' }[rotComp[k]] }))],
  edges: [...rotAng.map((g, k) => ({ id: 'x-w' + k, from: 'x', to: 'w' + k })),
    ...[0, 1, 3, 4, 5].map(k => ({ id: `r${k}`, from: 'w' + k, to: 'w' + ((k + 1) % 6), color: 'gray' })),
    { id: 'uv', from: 'w2', to: 'w3', hidden: true }],
  frames: [
    { caption: R`$\{x,y\}$가 $H$를 가른다고 하자. $x$의 이웃을 순환 순서로 본다. 파랑과 주황은 $H-\{x,y\}$의 서로 다른 성분이다. 모든 면은 삼각형이다.` },
    { caption: R`$y$를 빼고 한 바퀴 돌면 성분이 적어도 두 번 바뀐다. $y$는 그중 한 곳만 가린다. 다른 한 곳에서 연속하는 $xu$, $xv$가 서로 다른 성분으로 간다.`, highlight: { accent: ['x-w2', 'x-w3'] } },
    { caption: R`$xu$와 $xv$ 사이의 면은 삼각형이므로 $uv$가 edge다(빨강). 그러면 두 성분이 이어져 모순이다. 따라서 $H$는 3-connected다.`, show: ['uv'], highlight: { red: ['uv'], accent: ['x-w2', 'x-w3'] } },
  ],
};

// ── Tutte spring embedding on Q3 + a centre vertex
const tuPos0 = { O0: [-1.9, -1.3], O1: [2.0, -1.6], O2: [1.6, 1.7], O3: [-1.5, 1.4], I0: [1.0, 0.9], I1: [-1.0, 0.7], I2: [-0.7, -0.8], I3: [1.1, -0.7], c: [0.15, -1.15] };
const tuInner = ['I0', 'I1', 'I2', 'I3', 'c'];
const tuE = [['O0', 'O1'], ['O1', 'O2'], ['O2', 'O3'], ['O3', 'O0'], ['I0', 'I1'], ['I1', 'I2'], ['I2', 'I3'], ['I3', 'I0'],
  ['O0', 'I0'], ['O1', 'I1'], ['O2', 'I2'], ['O3', 'I3'], ['c', 'I0'], ['c', 'I1'], ['c', 'I2'], ['c', 'I3']];
const tuN = v => tuE.filter(e => e.includes(v)).map(([a, b]) => a === v ? b : a);
const tuSnaps = [0, 1, 2, 4, 400];
const tuHist = [];
{
  let pos = Object.fromEntries(Object.entries(tuPos0).map(([k, p]) => [k, p.slice()]));
  for (let it = 0; it <= 400; it++) {
    if (tuSnaps.includes(it)) tuHist.push(Object.fromEntries(Object.entries(pos).map(([k, p]) => [k, [r3(p[0]), r3(p[1])]])));
    const nx = {};
    for (const v of tuInner) { const ns = tuN(v); nx[v] = [ns.reduce((s, u) => s + pos[u][0], 0) / ns.length, ns.reduce((s, u) => s + pos[u][1], 0) / ns.length]; }
    pos = Object.assign({}, pos, nx);
  }
}
const tuCross = tuHist.map(ps => polyCrossings(tuE.map(([a, b]) => [ps[a], ps[b]])).length);
must(tuCross[tuCross.length - 1] === 0, 'Tutte limit should be plane');
const tuFin = tuHist[tuHist.length - 1];
const figTutte = {
  kind: 'plane', view: [-2.25, 2.35, -1.95, 2.05], axes: false,
  sets: Object.fromEntries(tuSnaps.map((_, k) => [`K${k}`, [...tuE.filter(e => e.some(v => tuInner.includes(v))).map(([a, b]) => `${a}${b}_${k}`), ...tuInner.map(v => `${v}_${k}`)]])),
  elements: [
    F('outer', ['O0', 'O1', 'O2', 'O3'].map(v => tuPos0[v]), { color: 'gray', fill: 'none', width: 2.6 }),
    ...tuSnaps.flatMap((_, k) => [
      ...tuE.filter(e => e.some(v => tuInner.includes(v))).map(([a, b]) => S(`${a}${b}_${k}`, tuHist[k][a], tuHist[k][b], { color: 'primary', width: 1.8, hidden: k > 0 })),
      ...tuInner.map(v => P(`${v}_${k}`, tuHist[k][v], '', { color: v === 'c' ? 'accent' : 'blue', size: 5, hidden: k > 0 })),
    ]),
    ...['O0', 'O1', 'O2', 'O3'].map(v => P(v, tuPos0[v], '', { size: 5.5 })),
  ],
  frames: tuSnaps.map((it, k) => ({
    caption: [
      R`.replace(/([a-zA-Z])그래프/g의 바깥 cycle을 회색 볼록 사각형에 고정했다. 안쪽 vertex를 임의로 놓았더니 교차가 ${tuCross[0]}개 생겼다.`,
      R`각 안쪽 vertex를 이웃들의 평균 위치로 옮긴다. 가중치는 $\lambda_{vu}=1/d(v)$이다. 이제 교차 횟수는 ${tuCross[1]}이다.`,
      R`같은 과정을 한 번 더 반복해도 교차 횟수는 ${tuCross[2]}이다.`,
      R`네 번째로 위치를 조정한 모습이다. 교차 횟수는 ${tuCross[3]}이고 용수철이 당기듯 vertex의 위치가 조금씩 달라진다.`,
      R`위치가 $p(v)=\sum_u\lambda_{vu}p(u)$으로 수렴하면 교차가 없고 **모든 면이 볼록**하다. 이 조건을 만족하는 연립방정식의 해는 유일하다.`,
    ][k],
    hide: tuSnaps.map((_, i) => `K${i}`).filter((_, i) => i !== k), show: [`K${k}`],
  })),
};
// rem-8.37: discrete maximum principle on the same graph (homogeneous system)
const figMaxPrin = {
  kind: 'plane', view: [-2.25, 2.35, -1.95, 2.05], axes: false,
  elements: [
    ...tuE.map(([a, b]) => S(`${a}${b}`, a, b, { width: 1.8 })),
    ...Object.keys(tuFin).map(v => P(v, tuFin[v], v[0] === 'O' ? '$0$' : '', { size: 5.5, color: v[0] === 'O' ? 'gray' : 'blue', labelPos: v === 'c' ? 's' : 'n' })),
  ],
  frames: [
    { caption: R`두 해의 차이를 생각하면 바깥 좌표는 0이고 안쪽 좌표는 이웃 좌표의 가중 평균이다. 이 동차 연립방정식의 해가 영벡터뿐임을 보이자.` },
    { caption: R`안쪽 vertex $v$(여기선 가운데)에서 양의 최댓값 $M$이 난다고 하자.`, labels: { c: '$M$' }, highlight: { accent: ['c'] } },
    { caption: R`$M$이 이웃 값들(모두 $\le M$)의 가중 평균이려면 이웃이 **모두** $M$이어야 한다.`, labels: { c: '$M$', I0: '$M$', I1: '$M$', I2: '$M$', I3: '$M$' }, highlight: { accent: ['c', 'I0', 'I1', 'I2', 'I3', 'cI0', 'cI1', 'cI2', 'cI3'] } },
    { caption: R`같은 논리를 경계까지 이어지는 길에 차례로 적용하면 바깥 vertex의 값 $0$도 $M$이어야 하므로 모순이다. 음의 최솟값도 같은 이유로 불가능하다. 따라서 해는 유일하다.`, labels: { c: '$M$', I0: '$M$', I1: '$M$', I2: '$M$', I3: '$M$', O0: '$0=M?$' }, highlight: { red: ['O0I0', 'O0'], accent: ['c', 'I0', 'cI0'] } },
  ],
};

// ── Wagner–Fáry: curvy drawing → augment → Tutte → delete
const fyA = [-1.7, -1.05], fyB = [1.8, -0.9], fyC = [0.45, 1.75];
let fyD = [0, 0], fyE = [0, -0.6];
for (let it = 0; it < 300; it++) {
  fyD = [(fyA[0] + fyB[0] + fyC[0] + fyE[0]) / 4, (fyA[1] + fyB[1] + fyC[1] + fyE[1]) / 4];
  fyE = [(fyA[0] + fyB[0] + fyD[0]) / 3, (fyA[1] + fyB[1] + fyD[1]) / 3];
}
const fy = { a: fyA, b: fyB, c: fyC, d: [r3(fyD[0]), r3(fyD[1])], e: [r3(fyE[0]), r3(fyE[1])] };
const fyG = [['a', 'e', -0.2], ['e', 'b', -0.2], ['b', 'c', -0.2], ['c', 'd', -0.2], ['d', 'a', -0.2], ['d', 'e', -0.2]];
const fyAdd = [['a', 'b', -0.2], ['c', 'a', -0.2], ['d', 'b', -0.2]];
const bow = (u, v, k) => { // quadratic arc bowed sideways by k·|uv|, sampled; same t-samples for the straight segment
  const p = fy[u], q = fy[v], m = lerp(p, q, 0.5), n = [-(q[1] - p[1]) * k, (q[0] - p[0]) * k];
  return { curved: bez2(p, add(m, n), q, 12), straight: Array.from({ length: 13 }, (_, i) => lerp(p, q, i / 12)) };
};
const fyLines = [...fyG, ...fyAdd].map(([u, v, k]) => ({ id: u + v, ...bow(u, v, k) }));
must(polyCrossings(fyLines.map(l => l.curved)).length === 0, 'curvy Fary drawing must be plane');
const figFary = {
  kind: 'plane', view: [-2.05, 2.05, -1.55, 2.05], axes: false, params: { s: 0 },
  controls: [{ type: 'slider', param: 's', min: 0, max: 1, step: 0.05, value: 0, label: 'edge 곧게 펴기' }],
  sets: { added: fyAdd.map(([u, v]) => u + v) },
  elements: [
    ...fyLines.map((l, i) => L(l.id, l.curved.map((p, j) => mov(p, l.straight[j])), i < fyG.length ? { width: 2.2 } : { color: 'accent', width: 2.2, dash: true, hidden: true })),
    ...Object.entries(fy).map(([k, p]) => P(k, p, `$${k}$`, { size: 5.5, labelPos: { a: 'sw', b: 'se', c: 'n', d: 'e', e: 's' }[k] })),
  ],
  frames: [
    { caption: R`simple plane graph $G$의 edge를 곡선으로 그린 모습이다.`, params: { s: 0 } },
    { caption: R`보조정리 8.34에 따라 점선 edge를 추가해 vertex set이 같은 maximal plane graph $H$를 만든다. 이제 모든 면이 삼각형이다.`, params: { s: 0 }, show: ['added'] },
    { caption: R`$H$는 3-connected이고(8.35) 바깥 면의 경계는 삼각형 $abc$이다. 이 삼각형을 고정하고 안쪽 vertex $d,e$를 이웃의 평균 위치에 놓으면 Tutte 정리에 따라 교차 없는 직선 그림을 얻는다.`, params: { s: 1 }, show: ['added'] },
    { caption: R`보강한 edge를 지우면 $G$의 **직선** 평면 그림이 남는다.`, params: { s: 1 } },
  ],
};

// ── §8.4 tree decompositions: C5 and its path decomposition
const c5Ang = { 1: 90, 2: 18, 3: -54, 4: -126, 5: 162 };
const c5E = [[1, 2], [2, 3], [3, 4], [4, 5], [5, 1]];
const c5At = (cx, cy, r) => Object.fromEntries(Object.entries(c5Ang).map(([k, g]) => [k, add([cx, cy], pol(r, g))]));
const c5L = c5At(-2.2, 0, 0.9);
const tdBags = [[1, 2, 3], [1, 3, 4], [1, 4, 5]], tdX = [0.4, 1.95, 3.5];
const figTD = {
  kind: 'plane', view: [-3.35, 4.25, -1.2, 1.25], axes: false,
  elements: [
    ...c5E.map(([u, v]) => S(`c${u}${v}`, `n${u}`, `n${v}`, { width: 2.2 })),
    ...Object.entries(c5L).map(([k, p]) => P(`n${k}`, p, `$${k}$`, { size: 5.5, labelPos: { 1: 'n', 2: 'e', 3: 'se', 4: 'sw', 5: 'w' }[k] })),
    S('L12', [tdX[0] + 0.6, 0], [tdX[1] - 0.6, 0], { width: 2 }), S('L23', [tdX[1] + 0.6, 0], [tdX[2] - 0.6, 0], { width: 2 }),
    ...tdBags.map((b, i) => bagBox(`B${i + 1}`, [tdX[i], 0], 1.2, 0.5)),
    ...tdBags.map((b, i) => T(`tB${i + 1}`, [tdX[i], 0], `$${setTex(b)}$`)),
    T('tw', [1.95, -0.85], 'width $=3-1=2$', { hidden: true }),
  ],
  frames: [
    { caption: R`$C_5$를 bag 세 개가 길을 이루도록 분해한 그림이다.` },
    { caption: R`두 번째 조건을 확인하자. 각 edge의 양 끝점을 함께 담은 bag이 있다. 그림에서는 edge와 해당 bag을 같은 색으로 표시했다.`, highlight: { accent: ['c12', 'c23', 'B1'], blue: ['c34', 'B2'], green: ['c45', 'c51', 'B3'] } },
    { caption: R`세 번째 조건에 따르면 vertex 1을 담은 모든 bag이 트리에서 **서로 이어져야** 한다. 그림에서는 세 bag 모두 1을 담고 있다.`, highlight: { accent: ['n1', 'B1', 'B2', 'B3', 'L12', 'L23'] } },
    { caption: R`vertex 3은 앞의 두 bag에만 있고, 역시 이어져 있다.`, highlight: { blue: ['n3', 'B1', 'B2', 'L12'] } },
    { caption: R`vertex 4는 뒤의 두 bag에 들어 있다. 가장 큰 bag에 vertex가 세 개 있으므로 width는 2다.`, highlight: { green: ['n4', 'B2', 'B3', 'L23'] }, show: ['tw'] },
  ],
};
const figTreeTD = {
  kind: 'graph', layout: 'given', vertexShape: 'dot', aspect: 1.3,
  vertices: [{ id: 'r', at: [0, 0], label: '$r$' }, { id: 'a', at: [-1, -1], label: '$a$' }, { id: 'b', at: [1, -1], label: '$b$' },
    { id: 'c', at: [-1.6, -2], label: '$c$' }, { id: 'd', at: [-0.4, -2], label: '$d$' }],
  edges: [['r', 'a'], ['r', 'b'], ['a', 'c'], ['a', 'd']].map(([u, v]) => ({ id: `${u}-${v}`, from: u, to: v })),
  frames: [
    { caption: R`root가 $r$인 트리 $T$을 분해해 보자.` },
    { caption: R`$T$ 자체를 decomposition tree로 쓴다. root에서는 $B_r=\{r\}$로, 나머지 vertex에서는 $B_v=\{v,\text{부모}\}$로 정한다. 그러면 각 edge의 양 끝점이 자식 쪽 bag에 함께 들어간다.`, labels: { r: R`$\{r\}$`, a: R`$\{a,r\}$`, b: R`$\{b,r\}$`, c: R`$\{c,a\}$`, d: R`$\{d,a\}$` } },
    { caption: R`$a$를 담은 bag은 $a$와 그 자식 $c,d$의 bag이므로 모두 이어져 있다. 각 bag의 크기가 2 이하이므로 이 분해의 width는 1이다.`, labels: { r: R`$\{r\}$`, a: R`$\{a,r\}$`, b: R`$\{b,r\}$`, c: R`$\{c,a\}$`, d: R`$\{d,a\}$` }, highlight: { accent: ['a', 'c', 'd', 'a-c', 'a-d'] } },
  ],
};
const k4L = { 1: [-2.4, 0.8], 2: [-1.4, 0.8], 3: [-1.4, -0.4], 4: [-2.4, -0.4] };
const figK4TD = {
  kind: 'plane', view: [-3.0, 2.3, -1.15, 1.3], axes: false,
  elements: [
    ...[[1, 2], [2, 3], [3, 4], [4, 1], [1, 3]].map(([u, v]) => S(`k${u}${v}`, `q${u}`, `q${v}`, { width: 2 })),
    S('k24', 'q2', 'q4', { width: 2.4, color: 'red', dash: true }),
    ...Object.entries(k4L).map(([k, p]) => P(`q${k}`, p, `$${k}$`, { size: 5.5, labelPos: { 1: 'nw', 2: 'ne', 3: 'se', 4: 'sw' }[k] })),
    bagBox('A', [-0.2, 0.2], 1.2, 0.5), bagBox('Bb', [1.45, 0.2], 1.2, 0.5), S('Lab', [0.4, 0.2], [0.85, 0.2], { width: 2 }),
    T('tA', [-0.2, 0.2], R`$\{1,2,3\}$`), T('tBb', [1.45, 0.2], R`$\{1,3,4\}$`),
    bagBox('Big', [0.6, -0.75], 1.5, 0.5), T('tBig', [0.6, -0.75], R`$\{1,2,3,4\}$`),
  ],
  sets: { big: ['Big', 'tBig'] },
  frames: [
    { caption: R`$K_4$를 두 bag $\{1,2,3\}$과 $\{1,3,4\}$로 나누어 width 2인 분해를 시도해 보자. 빨간 edge $24$의 양 끝점을 함께 담은 bag이 없다.`, hide: ['big'], highlight: { blue: ['q2', 'A'], accent: ['q4', 'Bb'] } },
    { caption: R`vertex 2와 4를 함께 담는 bag이 필요하다. $K_n$에서는 어느 두 vertex도 이웃하므로 각 vertex에 대응하는 subtree들이 둘씩 만난다. Helly 성질에 따라 모든 subtree가 한 bag에서 만나므로 크기는 $n$이고 width는 $n-1$이다.`, highlight: { accent: ['Big'] } },
  ],
};

// nice decompositions: the four node types
const niceType = (k, parent, kids, edgeLab) => {
  const top = [0, 0.55], xs = kids.length === 2 ? [-0.75, 0.75] : [0];
  return [
    ...kids.map((kd, i) => S(`e${k}_${i}`, [xs[i] * 0.85, -0.34], [top[0], 0.34], { width: 1.8, hidden: true, label: edgeLab, labelPos: 'e' })),
    bagBox(`P${k}`, top, 1.15), T(`tP${k}`, top, `$${parent}$`, {}),
    ...kids.map((kd, i) => bagBox(`C${k}_${i}`, [xs[i], -0.55], 1.15)),
    ...kids.map((kd, i) => T(`tC${k}_${i}`, [xs[i], -0.55], `$${kd}$`)),
  ].map(e => Object.assign(e, { hidden: true }));
};
const niceSets = {
  N0: ['P0', 'tP0'],
  N1: ['P1', 'tP1', 'C1_0', 'tC1_0', 'e1_0'],
  N2: ['P2', 'tP2', 'C2_0', 'tC2_0', 'e2_0'],
  N3: ['P3', 'tP3', 'C3_0', 'tC3_0', 'C3_1', 'tC3_1', 'e3_0', 'e3_1'],
};
const figNice = {
  kind: 'plane', view: [-1.55, 1.55, -0.95, 0.95], axes: false, compare: true,
  sets: niceSets,
  elements: [
    ...niceType(0, R`\varnothing`, [], ''),
    ...niceType(1, R`\{1,3,4\}`, [R`\{1,3\}`], '$+4$'),
    ...niceType(2, R`\{1,4\}`, [R`\{1,3,4\}`], '$-3$'),
    ...niceType(3, R`\{1,4\}`, [R`\{1,4\}`, R`\{1,4\}`], ''),
  ],
  frames: [
    { caption: 'leaf · 빈 bag', show: ['N0'] },
    { caption: 'introduce · 점 하나를 추가한다', show: ['N1'] },
    { caption: 'forget · 점 하나를 뺀다', show: ['N2'] },
    { caption: '결합: 같은 bag 둘', show: ['N3'] },
  ],
};
// thm-8.41 s1: an introduced vertex has no neighbour among forgotten vertices
const ivL = c5At(-2.0, -0.05, 0.75);
const ivBags = [[1, 2], [1, 2, 3], [1, 3], [1, 3, 4]], ivX = [-0.35, 0.95, 2.25, 3.55];
const figIntro = {
  kind: 'plane', view: [-3.0, 4.3, -1.15, 1.2], axes: false,
  elements: [
    ...c5E.map(([u, v]) => S(`c${u}${v}`, `n${u}`, `n${v}`, { width: 2 })),
    S('c24', 'n2', 'n4', { color: 'red', width: 2.2, dash: true, hidden: true }),
    ...Object.entries(ivL).map(([k, p]) => P(`n${k}`, p, `$${k}$`, { size: 5.5, labelPos: { 1: 'n', 2: 'e', 3: 'se', 4: 'sw', 5: 'w' }[k] })),
    ...ivBags.slice(1).map((b, i) => S(`L${i}`, [ivX[i] + 0.5, 0], [ivX[i + 1] - 0.5, 0], { width: 1.8, arrow: 'end', label: ['$+3$', '$-2$', '$+4$'][i], labelPos: 'n' })),
    ...ivBags.map((b, i) => bagBox(`B${i}`, [ivX[i], 0], 0.95)),
    ...ivBags.map((b, i) => T(`tB${i}`, [ivX[i], 0], `$${setTex(b)}$`)),
  ],
  frames: [
    { caption: R`$t_5$에서 4를 도입한다. 그 아래에서 처리된 vertex는 1, 2, 3(파랑)이고 지금 bag은 $\{1,3\}$이다.`, highlight: { blue: ['n1', 'n2', 'n3', 'B2'], accent: ['n4', 'B3'] } },
    { caption: R`이미 처리한 vertex 중 4와 이웃하는 것은 bag 안의 3뿐이다. 따라서 4를 independent set에 넣어도 되는지는 현재 bag의 상태만 보고 판단할 수 있다.`, highlight: { accent: ['n4', 'c34', 'B3'], blue: ['n3'] } },
    { caption: R`만약 edge $24$(빨간 점선)가 있다면 2와 4를 함께 담는 bag이 필요하다. 2의 bag($t_2,t_3$)과 4의 bag($t_5$부터)은 만나지 못한다. 그래서 그런 edge는 없다.`, show: ['c24'], highlight: { blue: ['n2', 'B0', 'B1'], accent: ['n4', 'B3'] } },
  ],
};
// thm-8.41 s3: join node on C4 = a-x, a-y, b-x, b-y
const jg = { x: [-2.3, 0.9], y: [-2.3, -0.9], a: [-3.2, 0], b: [-1.4, 0] };
const jb = { J: [1.1, 0.85], U: [0.1, 0.05], W: [2.1, 0.05], UU: [0.1, -0.75], WW: [2.1, -0.75] };
const jt = { J: R`\{x,y\}`, U: R`\{x,y\}`, W: R`\{x,y\}`, UU: R`\{a,x,y\}`, WW: R`\{b,x,y\}` };
const figJoin = {
  kind: 'plane', view: [-3.65, 2.95, -1.25, 1.3], axes: false,
  elements: [
    ...[['a', 'x'], ['a', 'y'], ['b', 'x'], ['b', 'y']].map(([u, v]) => S(`g${u}${v}`, `v${u}`, `v${v}`, { width: 2 })),
    S('gab', 'va', 'vb', { color: 'red', width: 2.2, dash: true, hidden: true }),
    ...Object.entries(jg).map(([k, p]) => P(`v${k}`, p, `$${k}$`, { size: 5.5, labelPos: { x: 'n', y: 's', a: 'w', b: 'e' }[k] })),
    S('jU', [0.45, 0.26], [0.75, 0.64], { width: 1.8 }), S('jW', [1.75, 0.26], [1.45, 0.64], { width: 1.8 }),
    S('jUU', [0.1, -0.54], [0.1, -0.16], { width: 1.8, label: '$-a$', labelPos: 'w' }), S('jWW', [2.1, -0.54], [2.1, -0.16], { width: 1.8, label: '$-b$', labelPos: 'e' }),
    ...Object.entries(jb).map(([k, p]) => bagBox(`b${k}`, p, k.length === 2 ? 1.05 : 0.85)),
    ...Object.entries(jb).map(([k, p]) => T(`t${k}`, p, `$${jt[k]}$`)),
  ],
  frames: [
    { caption: R`join node $t$의 두 자식은 같은 bag $\{x,y\}$를 갖는다. 왼쪽 subtree에서는 $a$를, 오른쪽에서는 $b$를 처리했다.`, highlight: { accent: ['bJ'], blue: ['bU', 'bUU', 'va'], green: ['bW', 'bWW', 'vb'] } },
    { caption: R`$a$의 bag은 왼쪽에만, $b$의 bag은 오른쪽에만 있다. edge $ab$가 있다면 둘을 함께 담는 bag이 필요하니 불가능하다. 두 쪽은 bag $\{x,y\}$에서만 만난다.`, show: ['gab'], highlight: { blue: ['bUU', 'va'], green: ['bWW', 'vb'] } },
    { caption: R`$S=\varnothing$일 때 왼쪽에서는 $\{a\}$, 오른쪽에서는 $\{b\}$를 선택하는 것이 최선이다. 둘을 합치면 $\{a,b\}$가 되므로 $F_t(\varnothing)=1+1-0=2$이다.`, highlight: { accent: ['va', 'vb'] } },
    { caption: R`$S=\{x,y\}$이면 양쪽 모두 크기가 2인 $\{x,y\}$를 고른다. 이때 $x,y$를 두 번 셌으므로 중복을 빼면 $F_t(S)=2+2-|S|=2$이다.`, highlight: { accent: ['vx', 'vy'] } },
  ],
};
// Example 8.42: run the DP along the nice path decomposition of C5
const dpOps = [1, 2, 3, -2, 4, -3, 5, -4, -5, -1];
const c5adj = (u, v) => c5E.some(([p, q]) => (p === u && q === v) || (p === v && q === u));
const indep = S => S.every((u, i) => S.every((v, j) => j <= i || !c5adj(u, v)));
const keyOf = S => S.slice().sort((p, q) => p - q).join(',');
const dpSteps = [{ bag: [], tab: new Map([['', 0]]), seen: [] }];
for (const op of dpOps) {
  const prev = dpSteps[dpSteps.length - 1], v = Math.abs(op);
  const bag = op > 0 ? [...prev.bag, v].sort((p, q) => p - q) : prev.bag.filter(u => u !== v);
  const subsets = [[]];
  for (const u of bag) for (const s of subsets.slice()) subsets.push([...s, u]);
  const tab = new Map();
  for (const S of subsets) {
    if (!indep(S)) continue;
    let val;
    if (op > 0) val = S.includes(v) ? prev.tab.get(keyOf(S.filter(u => u !== v))) + 1 : prev.tab.get(keyOf(S));
    else val = Math.max(prev.tab.get(keyOf(S)) ?? -Infinity, prev.tab.get(keyOf([...S, v])) ?? -Infinity);
    tab.set(keyOf(S), val);
  }
  dpSteps.push({ bag, tab, seen: [...new Set([...prev.seen, v])] });
}
const tabTex = tab => [...tab.entries()].map(([k, val]) => [k ? k.split(',').map(Number) : [], val])
  .sort((p, q) => p[0].length - q[0].length || keyOf(p[0]).localeCompare(keyOf(q[0])))
  .map(([S, val]) => `${setTex(S)}{:}\\,${val}`).join(',\\ ');
exDProws.forEach(([t, b, s], i) => must(tabTex(dpSteps[4 + i].tab) === s, `DP table t${4 + i} differs from the source: ${tabTex(dpSteps[4 + i].tab)}`));
const dpPos = [[0, 0.75], [1.3, 0.75], [2.6, 0.75], [3.9, 0.75], [5.2, 0.75], [6.5, 0.75], [6.5, -0.35], [5.2, -0.35], [3.9, -0.35], [2.6, -0.35], [1.3, -0.35]];
const c5S = c5At(-0.15, -0.55, 0.42);
const figDP = {
  kind: 'plane', view: [-0.75, 7.15, -1.75, 1.2], axes: false,
  elements: [
    ...dpOps.map((op, i) => {
      const p = dpPos[i], q = dpPos[i + 1], dir = [Math.sign(q[0] - p[0]), Math.sign(q[1] - p[1])];
      const from = add(p, dir[0] ? [dir[0] * 0.5, 0] : [0, -0.21]), to = add(q, dir[0] ? [-dir[0] * 0.5, 0] : [0, 0.21]);
      return S(`a${i}`, from, to, { width: 1.6, arrow: 'end', color: 'gray', label: `$${op > 0 ? '+' : '-'}${Math.abs(op)}$`, labelPos: dir[0] ? (i < 5 ? 'n' : 's') : 'e' });
    }),
    ...dpSteps.map((st, i) => bagBox(`b${i}`, dpPos[i], 1.0)),
    ...dpSteps.map((st, i) => T(`tb${i}`, dpPos[i], `$${setTex(st.bag)}$`)),
    ...c5E.map(([u, v]) => S(`c${u}${v}`, `n${u}`, `n${v}`, { width: 1.6 })),
    ...Object.entries(c5S).map(([k, p]) => P(`n${k}`, p, `$${k}$`, { size: 4.5, color: 'gray', labelPos: { 1: 'n', 2: 'e', 3: 'se', 4: 'sw', 5: 'w' }[k] })),
    T('leaf', [0, 1.1], '잎', { color: 'gray' }), T('root', [1.3, -0.7], '뿌리', { color: 'gray' }),
    T('tab', [3.5, -1.3], ''),
  ],
  frames: dpSteps.map((st, i) => {
    const notes = {
      0: R`빈 bag을 가진 leaf $t_0$에서 시작하므로 $F(\varnothing)=0$이다.`,
      3: R`$t_3$까지 처리한 그래프는 길 $123$이므로 각 독립 상태에 대해 $F=|S|$이다.`,
      4: R`vertex 2를 잊으면 $F(\varnothing)=\max\{F(\varnothing),F(\{2\})\}=1$이다. 2가 bag에서 빠진 뒤에도 **2를 선택한 결과**는 표에 남는다.`,
      5: R`vertex 4를 도입하면 independent set $\{2,4\}$을 선택할 수 있으므로 $F(\{4\})=F_{t_4}(\varnothing)+1=2$이다. $\{3,4\}$는 independent set이 아니므로 제외한다.`,
      6: R`vertex 3을 잊은 뒤에는 independent set $\{1,3\}$을 선택해 $F(\{1\})=\max\{1,2\}=2$를 얻는다.`,
      7: R`vertex 5를 도입한다. 5는 1과 4에 모두 이웃하므로, 5와 함께 1이나 4를 선택한 상태는 제외한다.`,
      10: R`빈 bag을 가진 root에서 $F(\varnothing)=2=\alpha(C_5)$을 얻는다. 선택을 거슬러 올라가면 maximum independent set의 한 예로 $\{2,4\}$을 찾을 수 있다.`,
    };
    return {
      caption: notes[i] || (dpOps[i - 1] > 0 ? R`$t_{${i}}$에서 vertex ${dpOps[i - 1]}${dpOps[i - 1] === 1 ? '을' : '를'} 도입한다.` : R`$t_{${i}}$에서 vertex ${-dpOps[i - 1]}를 잊는다.`),
      labels: { tab: `$F_{t_{${i}}}$: $${tabTex(st.tab)}$` },
      highlight: { accent: [`b${i}`, ...st.bag.map(v => `n${v}`)], blue: st.seen.filter(v => !st.bag.includes(v)).map(v => `n${v}`) },
    };
  }),
};
const figGrid = {
  kind: 'graph', generator: { name: 'grid', rows: 5, cols: 5 }, vertexShape: 'dot',
  sets: { col: [1, 2, 3, 4, 5].map(r => `${r}.3`), left: [1, 2, 3, 4, 5].flatMap(r => [`${r}.1`, `${r}.2`]), right: [1, 2, 3, 4, 5].flatMap(r => [`${r}.4`, `${r}.5`]) },
  frames: [
    { caption: R`$5\times5$ 격자는 plane graph인데 treewidth가 정확히 5다. 격자가 커지면 treewidth도 커진다.` },
    { caption: R`가운데 열의 다섯 vertex를 지우면 격자가 두 부분으로 나뉜다. Lipton–Tarjan 정리에 따르면 plane graph는 $O(\sqrt n)$개의 vertex를 지워 균형 있게 나눌 수 있다. 이로부터 treewidth가 $O(\sqrt n)$임을 알 수 있다.`, highlight: { accent: ['col'] }, focus: ['col'] },
    { caption: R`나뉜 부분에 같은 방법을 반복해 bag을 구성하면 dynamic programming으로 $2^{O(\sqrt n)}$ 시간에 문제를 풀 수 있다.`, highlight: { accent: ['col'], blue: ['left'], green: ['right'] } },
  ],
};

// ── §8.6 Thomassen: weak triangulation on a hexagon
const wtAng = { v1: 150, v2: 90, v3: 30, v4: -30, v5: -90, v6: -150 };
const wtPos = Object.assign(Object.fromEntries(Object.entries(wtAng).map(([k, g]) => [k, pol(1.5, g)])), { w1: [-0.45, 0.05], w2: [0.45, 0.05] });
const wtC = [['v1', 'v2'], ['v2', 'v3'], ['v3', 'v4'], ['v4', 'v5'], ['v5', 'v6'], ['v6', 'v1']];
const wtIn = [['w1', 'w2'], ['w1', 'v1'], ['w1', 'v2'], ['w1', 'v5'], ['w1', 'v6'], ['w2', 'v2'], ['w2', 'v3'], ['w2', 'v4'], ['w2', 'v5']];
must(polyCrossings([...wtC, ...wtIn].map(([a, b]) => [wtPos[a], wtPos[b]])).length === 0, 'weak triangulation drawing');
const wtCol = { v6: 1, v1: 2, v2: 3, v3: 1, v4: 2, v5: 3, w1: 4, w2: 5 };
for (const [a, b] of [...wtC, ...wtIn]) must(wtCol[a] !== wtCol[b], `weak triangulation colouring ${a}${b}`);
const nameOf = k => k[0] === 'v' ? `$v_${k[1]}$` : `$u_${k[1]}$`;
const wtGraph = extra => Object.assign({
  kind: 'graph', layout: 'given', vertexShape: 'dot', aspect: 1.15,
  vertices: Object.entries(wtPos).map(([k, at]) => ({ id: k, at, label: nameOf(k) })),
  edges: [...wtC, ...wtIn].map(([a, b]) => ({ id: `${a}-${b}`, from: a, to: b })),
}, extra);
const fillAll = (col, ids) => Object.fromEntries(ids.map(k => [k, { fill: COLN[col[k]] }]));
const figWeakTri = wtGraph({
  sets: { C: wtC.map(([a, b]) => `${a}-${b}`) },
  frames: [
    { caption: R`weak triangulation에서는 바깥 면의 경계가 주황색 cycle $C$이고, 유계인 면은 모두 삼각형이다.`, highlight: { accent: ['C'] } },
    { caption: R`바깥 edge $xy=v_6v_1$의 두 끝점에는 서로 다른 색을 하나씩 지정한다. $C$의 나머지 vertex에는 세 색, 안쪽 vertex에는 다섯 색을 목록으로 준다.`, highlight: { red: ['v6-v1'] },
      labels: { v6: R`$\{1\}$`, v1: R`$\{2\}$`, v2: '$|L|=3$', v3: '$|L|=3$', v4: '$|L|=3$', v5: '$|L|=3$', w1: '$|L|=5$', w2: '$|L|=5$' } },
    { caption: R`이 조건이면 언제나 $L$-coloring이 있다. 5-목록이면 바깥 edge 하나를 미리 칠하면 되므로 5-choosability이 따른다.`, style: fillAll(wtCol, Object.keys(wtPos)),
      labels: Object.fromEntries(Object.keys(wtPos).map(k => [k, `$${wtCol[k]}$`])) },
  ],
});
// thm-8.47 s2: a chord splits G into two weak triangulations
const chPos = Object.assign(Object.fromEntries(Object.entries(wtAng).map(([k, g]) => [k, pol(1.5, g)])), { w: [0.7, 0] });
const chE = [...wtC, ['v2', 'v5'], ['v1', 'v5'], ['w', 'v2'], ['w', 'v3'], ['w', 'v4'], ['w', 'v5']];
const chCol = { v6: 1, v1: 2, v2: 3, v5: 4, v3: 1, v4: 2, w: 5 };
for (const [a, b] of chE) must(chCol[a] !== chCol[b], `chord colouring ${a}${b}`);
const G1v = ['v5', 'v6', 'v1', 'v2'];
const figChordSplit = {
  kind: 'graph', layout: 'given', aspect: 1.15,
  vertices: Object.entries(chPos).map(([k, at]) => ({ id: k, at, label: k === 'w' ? '' : `$${k[1]}$` })),
  edges: chE.map(([a, b]) => ({ id: `${a}-${b}`, from: a, to: b })),
  sets: { G1: ['v5-v6', 'v6-v1', 'v1-v2', 'v2-v5', 'v1-v5'], G2: ['v2-v3', 'v3-v4', 'v4-v5', 'v2-v5', 'w-v2', 'w-v3', 'w-v4', 'w-v5'] },
  frames: [
    { caption: R`바깥 cycle에 현 $uv=v_2v_5$(빨강)가 있으면 $G$가 두 weak triangulation으로 갈린다. 미리 칠한 $v_6v_1$은 왼쪽 $G_1$에 있다.`, highlight: { red: ['v2-v5'] } },
    { caption: R`먼저 귀납 가정을 적용해 $G_1$을 칠한다.`, focus: ['G1'], style: fillAll(chCol, G1v), labels: Object.fromEntries(G1v.map(k => [k, `$${chCol[k]}$`])) },
    { caption: R`$u,v$의 목록에는 방금 칠한 색만 남긴다. $uv$가 edge이므로 두 끝점의 색은 서로 다르다. 따라서 $G_2$에서는 이 edge를 미리 칠한 것으로 볼 수 있다.`, focus: ['G2'], highlight: { red: ['v2-v5'] }, style: fillAll(chCol, ['v2', 'v5']), labels: { v2: '$3$', v5: '$4$' } },
    { caption: R`귀납 가정에 따라 $G_2$도 칠한다. 두 색칠이 $u,v$에서 일치하므로 합치면 $G$의 $L$-coloring이 된다.`, style: fillAll(chCol, Object.keys(chPos)), labels: Object.fromEntries(Object.keys(chPos).map(k => [k, `$${chCol[k]}$`])) },
  ],
};
// thm-8.47 s3–s6: chordless case, delete v2
const v2Edges = ['v1-v2', 'v2-v3', 'w1-v2', 'w2-v2'];
const newOuter = ['w1-v1', 'w1-w2', 'w2-v3', 'v3-v4', 'v4-v5', 'v5-v6', 'v6-v1'];
const restIds = Object.keys(wtPos).filter(k => k !== 'v2');
const figV2 = wtGraph({
  sets: { at2: v2Edges, outer2: newOuter },
  frames: [
    { caption: R`현이 없다면 $v_2$의 이웃을 순환 순서로 나열해 보자. 그 순서는 $v_1,u_1,u_2,v_3$이다. 이때 $u_i$는 모두 안쪽 vertex다.`, highlight: { accent: ['at2'] } },
    { caption: R`$G'=G-v_2$도 weak triangulation이다. 새 바깥 cycle $v_1u_1u_2v_3\cdots v_6$(주황)에서 $u_1,u_2$가 새로 드러났다.`, hide: ['v2', 'at2'], highlight: { accent: ['outer2'] } },
    { caption: R`$L(v_1)=\{c\}=\{2\}$이다. $L(v_2)=\{1,2,3\}$에서 $c$를 제외한 두 색 $a,b=1,3$을 **따로 남겨 두고** $u_i$의 목록에서 지운다. 그래도 $|M(u_i)|\ge5-2=3$이다.`, dim: ['v2', 'at2'], highlight: { accent: ['outer2'] },
      labels: { v1: R`$\{2\}$`, v6: R`$\{1\}$`, v2: R`$\{1,2,3\}$`, w1: R`$\{2,4,5\}$`, w2: R`$\{2,4,5\}$` } },
    { caption: R`귀납으로 $G'$을 $M$-색칠한다. $v_1,u_1,u_2$는 $1,3$을 쓰지 않고, $v_3$만 둘 중 하나(여기선 1)를 쓸 수 있다.`, hide: ['v2', 'at2'], style: fillAll(wtCol, restIds), labels: Object.fromEntries(restIds.map(k => [k, `$${wtCol[k]}$`])) },
    { caption: R`두 색 중 아직 쓸 수 있는 색 3을 $v_2$에 칠하면 색칠이 완성된다.`, style: fillAll(wtCol, Object.keys(wtPos)), labels: Object.fromEntries(Object.keys(wtPos).map(k => [k, `$${wtCol[k]}$`])), highlight: { accent: ['at2'] } },
  ],
});

// ── §8.7 Tait on the cube graph
const tO = [[-1.7, -1.7], [1.7, -1.7], [1.7, 1.7], [-1.7, 1.7]], tI = [[-0.6, -0.6], [0.6, -0.6], [0.6, 0.6], [-0.6, 0.6]];
const tPos = Object.fromEntries([...tO.map((p, k) => [`O${k}`, p]), ...tI.map((p, k) => [`I${k}`, p])]);
const tFaces = { In: ['I0', 'I1', 'I2', 'I3'], T0: ['O0', 'O1', 'I1', 'I0'], T1: ['O1', 'O2', 'I2', 'I1'], T2: ['O2', 'O3', 'I3', 'I2'], T3: ['O3', 'O0', 'I0', 'I3'] };
const tFaceCol = { In: '00', Out: '11', T0: '01', T1: '10', T2: '01', T3: '10' };
const tEdges = [0, 1, 2, 3].flatMap(k => [
  { id: `o${k}`, a: `O${k}`, b: `O${(k + 1) % 4}`, f: [`T${k}`, 'Out'] },
  { id: `i${k}`, a: `I${k}`, b: `I${(k + 1) % 4}`, f: [`T${k}`, 'In'] },
  { id: `s${k}`, a: `O${k}`, b: `I${k}`, f: [`T${(k + 3) % 4}`, `T${k}`] },
]);
const xor = (p, q) => [0, 1].map(i => String(+(p[i] !== q[i]))).join('');
tEdges.forEach(e => { e.c = xor(tFaceCol[e.f[0]], tFaceCol[e.f[1]]); must(e.c !== '00', 'Tait: 00 edge'); });
for (const v of Object.keys(tPos)) { const cs = tEdges.filter(e => e.a === v || e.b === v).map(e => e.c); must(new Set(cs).size === 3, 'Tait: improper at ' + v); }
const tFcol = { '00': 'gray', '01': 'accent', '10': 'teal', '11': 'green' };
const tEcol = { '01': 'red', '10': 'blue', '11': 'purple' };
const outerRect = [[-2.35, -2.3], [2.35, -2.3], [2.35, 2.3], [-2.35, 2.3]];
const facePoly = f => f === 'Out' ? ring(outerRect, tO.slice().reverse()) : tFaces[f].map(v => tPos[v]);
const faceRep = f => f === 'Out' ? [2.05, 0] : cen(tFaces[f].map(v => tPos[v]));
const tFaceIds = ['Out', ...Object.keys(tFaces)];
const cubeBase = (faceColor, faceHidden) => [
  ...tFaceIds.map(f => F(`F${f}`, facePoly(f), { color: tFcol[faceColor[f]], opacity: f === 'Out' ? 0.18 : 0.3, hidden: faceHidden })),
  ...tEdges.map(e => S(e.id, e.a, e.b, { width: 2.4 })),
  ...Object.entries(tPos).map(([k, p]) => P(k, p, '', { size: 5 })),
  ...tFaceIds.map(f => T(`l${f}`, faceRep(f), '', {})),
];
const edgeStyle = Object.fromEntries(tEdges.map(e => [e.id, { color: tEcol[e.c], width: 3.2 }]));
const faceLabelsT = Object.fromEntries(tFaceIds.map(f => [`l${f}`, `$${tFaceCol[f]}$`]));
const figTaitFwd = {
  kind: 'plane', view: [-2.35, 2.35, -2.3, 2.3], axes: false,
  elements: cubeBase(tFaceCol, false),
  frames: [
    { caption: R`정육면체 그래프는 다리가 없는 3-regular plane graph다. 면을 네 색 $00,01,10,11$로 칠했고 바깥 면에는 $11$을 썼다.`, labels: faceLabelsT },
    { caption: R`한 edge의 양쪽 면에 적힌 값을 좌표별로 더하고 2로 나눈 나머지를 구한다. $01$은 빨강, $10$은 파랑, $11$은 보라로 표시한다. 다리가 없으므로 양쪽 면은 서로 다르고 색도 달라서 $00$은 나오지 않는다.`, labels: faceLabelsT, style: edgeStyle },
    { caption: R`어느 vertex에서나 세 edge의 색이 모두 다르다. 그래서 **3-edge coloring**이다.`, labels: faceLabelsT, style: edgeStyle, focus: ['I0', 's0', 'i0', 'i3', 'O1', 's1', 'o0', 'o1'] },
  ],
};
const tvAng = { e13: 90, e12: 210, e23: 330 };
const tvSector = (g0, g1) => [[0, 0], ...arcPts(1.5, g0, g1, 10)];
const figTaitVertex = {
  kind: 'plane', view: [-1.6, 1.6, -1.6, 1.6], axes: false,
  elements: [
    F('F1', tvSector(90, 210), { color: 'accent', opacity: 0.3 }), F('F2', tvSector(210, 330), { color: 'teal', opacity: 0.3 }), F('F3', tvSector(330, 450), { color: 'green', opacity: 0.3 }),
    ...Object.entries(tvAng).map(([k, g]) => S(k, [0, 0], pol(1.3, g), { width: 2.6, label: { e13: '$c_1+c_3$', e12: '$c_1+c_2$', e23: '$c_2+c_3$' }[k], labelPos: { e13: 'e', e12: 'n', e23: 'n' }[k] })),
    P('v', [0, 0], '', { size: 6 }),
    T('t1', pol(0.85, 150), '$F_1$'), T('t2', pol(0.85, 270), '$F_2$'), T('t3', pol(0.85, 30), '$F_3$'),
  ],
  frames: [
    { caption: R`degree가 3인 vertex에 모이는 세 면 $F_1,F_2,F_3$을 보자. 각 edge에는 양쪽 면의 색을 더한 값을 부여한다.` },
    { caption: R`$F_1$을 공유하는 두 edge의 값이 같다고 가정하면 $c_1+c_2=c_1+c_3$이다. 양변에서 공통인 면의 색을 빼면 $c_2=c_3$이 된다.`, highlight: { accent: ['e12', 'e13', 'F1'] } },
    { caption: R`그런데 $F_2,F_3$은 edge $e_{23}$을 사이에 둔 서로 다른 면이라 색이 다르다. 모순이므로 세 값은 모두 다르다.`, highlight: { red: ['e23'], accent: ['F2', 'F3'] } },
  ],
};
// thm-8.48 s3–s4: from a 3-edge-colouring back to a 4-face-colouring (computed by parity)
const cyclesOf = ids => {
  const es = tEdges.filter(e => ids.includes(e.c)), used = new Set(), out = [];
  for (const e0 of es) {
    if (used.has(e0.id)) continue;
    const cyc = [e0.a]; let cur = e0.b, last = e0; used.add(e0.id);
    while (cur !== e0.a) { cyc.push(cur); const nx = es.find(e => !used.has(e.id) && (e.a === cur || e.b === cur)); used.add(nx.id); cur = nx.a === cur ? nx.b : nx.a; last = nx; }
    out.push({ verts: cyc, edges: es.filter(e => cyc.includes(e.a) && cyc.includes(e.b)).map(e => e.id) });
  }
  return out;
};
const inPoly = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) c = !c; } return c; };
const H1 = cyclesOf(['01', '10']), H2 = cyclesOf(['10', '11']);
const parity = (H, f) => String(H.filter(c => inPoly(faceRep(f), c.verts.map(v => tPos[v]))).length % 2);
const backCol = Object.fromEntries(tFaceIds.map(f => [f, parity(H1, f) + parity(H2, f)]));
tEdges.forEach(e => must(backCol[e.f[0]] !== backCol[e.f[1]], 'Tait converse: improper face colouring'));
const figTaitBack = {
  kind: 'plane', view: [-2.35, 2.35, -2.3, 2.3], axes: false,
  sets: { H1: H1.flatMap(c => c.edges), H2: H2.flatMap(c => c.edges), faces: tFaceIds.map(f => `F${f}`) },
  elements: cubeBase(backCol, true),
  frames: [
    { caption: R`거꾸로, 3-edge coloring $E_a$(빨강), $E_b$(파랑), $E_c$(보라)에서 출발한다.`, style: edgeStyle },
    { caption: R`$H_1=E_a\cup E_b$는 cycle ${H1.length}개로 이루어진 2-인자다. 각 면을 둘러싼 $H_1$의 cycle 수가 홀수인지 짝수인지에 따라 그 면의 첫 좌표를 정한다.`, style: edgeStyle, focus: ['H1'], labels: Object.fromEntries(tFaceIds.map(f => [`l${f}`, `$${backCol[f][0]}\\,\\cdot$`])) },
    { caption: R`$H_2=E_b\cup E_c$(cycle ${H2.length}개)로 둘째 좌표를 정한다.`, style: edgeStyle, focus: ['H2'], labels: Object.fromEntries(tFaceIds.map(f => [`l${f}`, `$\\cdot\\,${backCol[f][1]}$`])) },
    { caption: R`색 $a$인 edge를 건너면 $H_1$의 cycle 하나를 지나므로 첫 좌표가 달라진다. 색이 $c$이면 둘째 좌표가, $b$이면 두 좌표가 모두 달라진다. 따라서 이웃한 두 면의 색은 항상 다르고 **네 색으로 면을 칠할 수 있다**.`, style: edgeStyle, show: ['faces'], labels: Object.fromEntries(tFaceIds.map(f => [`l${f}`, `$${backCol[f]}$`])) },
  ],
};
const hamC = ['O0', 'O1', 'O2', 'O3', 'I3', 'I2', 'I1', 'I0'];
const edgeBetween = (u, v) => tEdges.find(e => (e.a === u && e.b === v) || (e.a === v && e.b === u)).id;
const hamE = hamC.map((v, i) => edgeBetween(v, hamC[(i + 1) % 8]));
const matchE = tEdges.map(e => e.id).filter(id => !hamE.includes(id));
const figHamCubic = {
  kind: 'plane', view: [-2.35, 2.35, -2.3, 2.3], axes: false,
  sets: { ham: hamE, match: matchE },
  elements: tEdges.map(e => S(e.id, e.a, e.b, { width: 2.2 })).concat(Object.entries(tPos).map(([k, p]) => P(k, p, '', { size: 5 }))),
  frames: [
    { caption: R`Hamiltonian cycle(주황)을 찾는다.`, highlight: { accent: ['ham'] } },
    { caption: R`Hamiltonian cycle의 길이가 짝수이므로 빨강과 파랑을 번갈아 칠할 수 있다. 남은 edge들은 perfect matching을 이루므로 모두 보라색으로 칠하면 edge의 3색칠이 완성된다.`,
      highlight: { red: hamE.filter((_, i) => i % 2 === 0), blue: hamE.filter((_, i) => i % 2 === 1), purple: matchE } },
  ],
};

// ── §8.8 discharging
const triPos = { a: fy.a, b: fy.b, c: fy.c, d: fy.d, e: fy.e };
const triE = [...fyG, ...fyAdd].map(([u, v]) => [u, v]);
const triDeg = Object.fromEntries(Object.keys(triPos).map(v => [v, triE.filter(e => e.includes(v)).length]));
must(Object.values(triDeg).reduce((s, d) => s + d - 6, 0) === -12, 'charge sum −12');
const figCharge = {
  kind: 'graph', layout: 'given', aspect: 1.25,
  vertices: Object.entries(triPos).map(([k, at]) => ({ id: k, at, label: `$${k}$` })),
  edges: triE.map(([u, v]) => ({ id: `${u}-${v}`, from: u, to: v })),
  frames: [
    { caption: R`$n=5$이고 $m=9=3n-6$인 plane triangulation을 보자.` },
    { caption: R`각 vertex에 전하 $d(v)-6$을 부여한다. degree가 작을수록 처음에 받는 전하도 작다.`, labels: Object.fromEntries(Object.keys(triPos).map(v => [v, `$${triDeg[v] - 6}$`])) },
    { caption: R`전하의 합이 $2m-6n=-12<0$으로 음수이므로 degree가 5 이하인 vertex가 적어도 하나 있다. 따라서 ‘degree 5 이하’는 **피할 수 없는** 배치다. discharging에서는 전하를 옮겨 더 복잡한 배치도 피할 수 없음을 보인다.`, labels: Object.fromEntries(Object.keys(triPos).map(v => [v, `$${triDeg[v] - 6}$`])), highlight: { accent: Object.keys(triPos) } },
  ],
};
// Lemma 8.50: a concrete multi-fan (D = 4)
const mfX = [0, 0], mfY = { y1: pol(1.6, 62), y2: pol(1.6, 22), y3: pol(1.6, -18), y4: pol(1.6, -58) };
const mfStubs = { y1: [1, 4], y2: [1, 3, 4], y3: [1, 2], y4: [1, 2, 3] };
const mfXcol = { y1: 0, y2: 2, y3: 3, y4: 4 };
const ECOL = { 1: 'red', 2: 'blue', 3: 'green', 4: 'purple' };
const mfMiss = { x: [1], y1: [2, 3], y2: [], y3: [4], y4: [] };
const mfEls = [];
for (const [y, cols] of Object.entries(mfStubs)) {
  const g = Math.atan2(mfY[y][1], mfY[y][0]) * 180 / Math.PI;
  cols.forEach((c, i) => {
    const off = (i - (cols.length - 1) / 2) * 32;
    mfEls.push(S(`st_${y}_${c}`, mfY[y], add(mfY[y], pol(0.6, g + off)), { color: ECOL[c], width: 2.4 }));
  });
}
const mfLabel = (y, M) => `$M(${y[0]}${y[1] ? '_' + y[1] : ''})=${setTex(M)}$`;
const figMultiFan = {
  kind: 'plane', view: [-0.9, 3.25, -2.05, 2.15], axes: false,
  elements: [
    ...mfEls,
    ...Object.keys(mfY).map(y => S(`x${y}`, 'x', y, mfXcol[y] ? { color: ECOL[mfXcol[y]], width: 3, label: `$${mfXcol[y]}$`, labelPos: 'n' } : { color: 'gray', width: 2.4, dash: true })),
    P('x', mfX, '$x$', { size: 6, labelPos: 'w' }),
    ...Object.entries(mfY).map(([y, p]) => P(y, p, `$y_${y[1]}$`, { size: 5.5, labelPos: 'nw' })),
    T('Mx', [-0.2, -0.45], mfLabel('x', mfMiss.x), { hidden: true }),
    T('My1', add(mfY.y1, [-0.55, 0.45]), mfLabel('y1', mfMiss.y1), { hidden: true }),
    T('My3', add(mfY.y3, [0.15, -0.55]), mfLabel('y3', mfMiss.y3), { hidden: true }),
    T('leg', [1.2, -1.85], '색: 1 빨강, 2 파랑, 3 초록, 4 보라', { color: 'gray' }),
  ],
  sets: { M: ['Mx', 'My1', 'My3'] },
  frames: [
    { caption: R`$D=4$. $G-xy_1$을 4색으로 칠했고 $xy_1$(점선)만 비어 있다. 각 점에 없는 색 $M(\cdot)$을 적었다($y_2,y_4$는 degree 4라 빠진 색이 없다).`, show: ['M'] },
    { caption: R`multifan의 조건을 확인하자. $f(xy_2)=2$와 $f(xy_3)=3$은 $y_1$에 없고 $f(xy_4)=4$는 $y_3$에 없다. 따라서 $p(2)=p(3)=1$이고 $p(4)=3$이다.`, show: ['M'], highlight: { accent: ['xy2', 'xy3', 'xy4', 'My1', 'My3'] } },
    { caption: R`$4$에서 $p$를 거슬러 올라가면 $4\to3\to1$을 얻는다. 이를 역순으로 나열한 $y_1,y_3,y_4$는 보통의 fan이다.`, show: ['M'], highlight: { accent: ['xy1', 'xy3', 'xy4'] } },
    { caption: R`fan을 회전해 $xy_1\leftarrow3$, $xy_3\leftarrow4$로 색을 옮기고 $xy_4$는 비워 둔다. 이제 색칠하지 않은 edge는 $xy_4$이다(보조정리 7.44).`,
      style: { xy1: { color: 'green', dash: false, width: 3 }, xy3: { color: 'purple' }, xy4: { color: 'gray', dash: true, width: 2.4 } }, labels: { xy1: '$3$', xy3: '$4$', xy4: null } },
    { caption: R`$M(x),M(y_1),M(y_3)$은 서로소다. 또 $y_1$을 제외하고 degree가 $D$인 이웃은 $y_2,y_4$ 두 개다. 따라서 보조정리가 요구하는 부등식 $2\ge D-d(y_1)+1=4-3+1$이 성립한다.`, show: ['M'], highlight: { accent: ['y2', 'y4'] } },
  ],
};
// Lemma 8.50 s3–s4: the two α/β paths
const abX = [0, 0], abYi = [1.6, 0.8], abYj = [1.6, -0.8];
const abP1 = [abYi, [2.6, 1.35], [2.3, 2.15], [0.75, 2.2], abX];
const abP2 = [abYj, [2.6, -1.35], [2.2, -2.15], [1.0, -2.2]];
const abc = { a: 'red', b: 'blue' };
const figAlphaBeta = {
  kind: 'plane', view: [-0.75, 3.15, -2.55, 2.55], axes: false,
  elements: [
    S('xyi', abX, abYi, { color: 'gray', width: 2 }), S('xyj', abX, abYj, { color: 'gray', width: 2 }),
    ...abP1.slice(0, -1).map((p, i) => S(`p${i}`, p, abP1[i + 1], { color: i % 2 === 0 ? abc.a : abc.b, width: 2.8 })),
    ...abP2.slice(0, -1).map((p, i) => S(`q${i}`, p, abP2[i + 1], { color: i % 2 === 0 ? abc.a : abc.b, width: 2.8 })),
    P('x', abX, '$x$', { size: 6, labelPos: 'w' }), P('yi', abYi, '$y_i$', { size: 5.5, labelPos: 'se' }), P('yj', abYj, '$y_j$', { size: 5.5, labelPos: 'ne' }),
    ...abP1.slice(1, -1).map((p, i) => P(`pp${i}`, p, '', { size: 3.5 })), ...abP2.slice(1).map((p, i) => P(`qq${i}`, p, '', { size: 3.5 })),
    T('leg', [1.55, 0.05], '$\\alpha$ 빨강, $\\beta$ 파랑', { color: 'gray' }),
  ],
  sets: { abP1: ['p0', 'p1', 'p2', 'p3'], abP2: ['q0', 'q1', 'q2'] },
  frames: [
    { caption: R`$\alpha\in M(x)$, $\beta\in M(y_i)\cap M(y_j)$. $\alpha,\beta$ 색 edge만 보면 성분은 모두 길이다. $y_i$와 $y_j$는 $\beta$가 없으니 끝점이다.` },
    { caption: R`$y_i$의 길이 $x$에 닿지 않았다면, 뒤집으면 $\alpha$가 $x$와 $y_i$에 함께 없어 회전으로 색칠이 끝난다. 그러니 이 길은 $y_i$에서 $x$로 간다.`, highlight: { accent: ['abP1'] }, focus: ['abP1', 'x', 'yi'] },
    { caption: R`$y_j$에서 시작하는 길은 첫 번째 길과 다르다. 첫 번째 길의 양 끝점이 이미 $y_i,x$이기 때문이다. 두 번째 길에서 색을 바꿔도 $x$와 앞쪽 fan은 그대로다. 이제 $\alpha$가 $x$와 $y_j$에 모두 없으므로 앞과 같은 모순을 얻는다.`,
      style: { q0: { color: abc.b }, q1: { color: abc.a }, q2: { color: abc.b } }, focus: ['abP2', 'x', 'yj'] },
  ],
};
const figFanCount = {
  kind: 'formula',
  parts: [{ id: 'A', tex: R`D-d(y_1)+1` }, { id: 'p', tex: '+' }, { id: 'B', tex: '(r-1-t)' }, { id: 'le', tex: R`\le` }, { id: 'R', tex: 'r-1' }],
  frames: [
    { caption: R`$xy_1$이 아직 칠해지지 않았으므로 $y_1$에 빠진 색의 수는 $D-(d(y_1)-1)$이다.`, highlight: ['A'] },
    { caption: R`degree가 $D$보다 작은 나머지 fan vertex $r-1-t$개는 각각 적어도 한 색이 없다.`, highlight: ['B'] },
    { caption: R`없는 색들은 서로 다르고, 모두 $x$에서 fan으로 가는 색칠된 edge $r-1$개의 색이다.`, highlight: ['R'] },
    { caption: R`부등식을 정리하면 $t\ge D-d(y_1)+1$을 얻는다.`, labels: { A: 't', p: '', B: '', le: R`\ge`, R: 'D-d(y_1)+1' }, highlight: ['A', 'R'] },
  ],
};
// thm-8.51: discharging rules and the bound (8.1)
const starPanel = (k, deg, nbLabels, arrows, centerLabel) => {
  const els = [P(`c${k}`, [0, 0], centerLabel, { size: 6, labelPos: 'se', hidden: true })];
  for (let i = 0; i < deg; i++) {
    const p = pol(1.15, 90 + 360 * i / deg);
    els.push(S(`e${k}_${i}`, [0, 0], p, { width: 1.8, hidden: true }));
    els.push(P(`n${k}_${i}`, p, nbLabels[i], { size: 4.5, hidden: true, labelPos: p[1] > 0.2 ? 'n' : p[1] < -0.2 ? 's' : (p[0] > 0 ? 'e' : 'w') }));
    if (arrows[i]) {
      const [dir, lab] = arrows[i], a = pol(0.85, 90 + 360 * i / deg), b = pol(0.35, 90 + 360 * i / deg), sh = pol(0.12, 90 + 360 * i / deg + 90);
      els.push(S(`a${k}_${i}`, add(dir === 'in' ? a : b, sh), add(dir === 'in' ? b : a, sh), { color: dir === 'in' ? 'green' : 'red', width: 2.4, arrow: 'end', label: lab, labelPos: 'e', hidden: true }));
    }
  }
  return els;
};
const rulePanels = [
  starPanel(0, 4, ['$\\ge6$', '$\\ge6$', '$\\ge6$', '$\\ge6$'], [['in', '$\\frac12$'], ['in', '$\\frac12$'], ['in', '$\\frac12$'], ['in', '$\\frac12$']], '$d=4$'),
  starPanel(1, 5, ['$D$', '$D$', '$D$', '$D$', '$5$'], [['in', '$\\frac14$'], ['in', '$\\frac14$'], ['in', '$\\frac14$'], ['in', '$\\frac14$'], null], '$d=5$'),
  starPanel(2, 7, ['$3$', '$D$', '$D$', '$D$', '$D$', '$D$', '$D$'], [['out', '$1$'], null, null, null, null, null, null], '$d=7$'),
];
const figRules = {
  kind: 'plane', view: [-1.65, 1.65, -1.6, 1.6], axes: false, compare: true,
  elements: rulePanels.flat(),
  sets: Object.fromEntries(rulePanels.map((els, k) => [`S${k}`, els.map(e => e.id)])),
  frames: [
    { caption: R`(R1)에 따라 degree가 4인 vertex는 이웃마다 $\frac{6-4}4=\frac12$를 받아 최종 전하가 $-2+2=0$이 된다.`, show: ['S0'] },
    { caption: R`(R2)에 따라 degree가 5인 vertex는 degree가 $D$인 이웃 네 개로부터 $\frac14$씩 받아 최종 전하가 $-1+1=0$이 된다.`, show: ['S1'] },
    { caption: R`degree가 7이고 $j=3$이면 전하를 받는 이웃은 하나뿐이다. 그 이웃에게 1을 보내고 나면 $+1-1=0$이다.`, show: ['S2'] },
  ],
};
const figEq81 = {
  kind: 'graph', layout: 'given', aspect: 1.1,
  vertices: [{ id: 'v', at: [0, 0], label: '$v$', fill: 'light' },
    ...Array.from({ length: 7 }, (_, i) => ({ id: 'u' + i, at: pol(1.2, 90 + 360 * i / 7), label: i === 0 ? '$j$' : '$D$' }))],
  edges: Array.from({ length: 7 }, (_, i) => ({ id: 'e' + i, from: 'v', to: 'u' + i })),
  sets: { big: [1, 2, 3, 4, 5, 6].map(i => 'e' + i) },
  frames: [
    { caption: R`$v$의 이웃 중 degree가 가장 작은 vertex $u$을 고르고 그 degree를 $j<D$라 하자. edge $vu$를 지우면 $D$색으로 edge를 칠할 수 있지만, $H$에서는 불가능하다.`, highlight: { accent: ['e0'] } },
    { caption: R`보조정리 8.50에 따르면 $v$는 $u$을 제외하고도 degree가 $D$인 이웃을 적어도 $D-j+1$개 갖는다. 그림처럼 $D=8$이고 $j=3$이면 적어도 여섯 개다.`, highlight: { accent: ['e0'], blue: ['big'] } },
    { caption: R`따라서 $d\ge1+(D-j+1)$이고 이를 정리하면 $d+j\ge D+2\ge10$이다. degree가 $D$보다 작은 이웃이 많아야 $d-(D-j+1)$개라는 뜻이다. 이것이 식 (8.1)이다.`, highlight: { blue: ['big'] }, labels: { v: '$d$' } },
  ],
};
const figChargeSum = {
  kind: 'formula',
  parts: [{ id: 'L', tex: R`\sum_{v}(d(v)-6)` }, { id: 'eq', tex: '=' }, { id: 'M', tex: R`2|E|-6|V|` }, { id: 'le', tex: R`\le` }, { id: 'R', tex: R`2(3|V|-6)-6|V|` }, { id: 'eq2', tex: '=' }, { id: 'Z', tex: '-12' }],
  frames: [
    { caption: R`handshake lemma에 따르면 degree의 합은 $2|E|$이다.`, highlight: ['L', 'M'] },
    { caption: R`그래프가 planar이므로 정리 8.17에 따라 $|E|\le3|V|-6$이다.`, highlight: ['M', 'R'] },
    { caption: R`총 전하는 $-12$ 이하이므로 **음수**다. vertex 사이에서 전하를 옮겨도 총합은 변하지 않는다.`, highlight: ['Z'] },
  ],
};

// ── §8.9 Hadwiger: C5
const hadPos = c5At(0, 0, 1);
const figHad = {
  kind: 'graph', layout: 'given', aspect: 1.15,
  vertices: Object.entries(hadPos).map(([k, at]) => ({ id: k, at, label: `$${k}$` })),
  edges: c5E.map(([u, v]) => ({ id: `${u}-${v}`, from: String(u), to: String(v) })),
  frames: [
    { caption: R`$C_5$에서 서로 이웃하지 않는 vertex는 많아야 두 개다. 즉 $\alpha(C_5)=2$이다.` },
    { caption: R`같은 색을 칠한 vertex들은 independent set을 이루므로 한 색을 두 vertex까지만 쓸 수 있다. 따라서 $\chi\ge m/2$이고 이 예에서는 $\chi(C_5)=3\ge5/2$이다.`, style: { 1: { fill: 'red' }, 3: { fill: 'red' }, 2: { fill: 'blue' }, 4: { fill: 'blue' }, 5: { fill: 'green' } } },
    { caption: R`edge $34,45$를 축약하면 가지 집합 $\{1\},\{2\},\{3,4,5\}$로 이루어진 $K_3$ minor를 얻는다. 따라서 $h(C_5)=3$이고 이 예에서는 $\chi=h$이다. 보고된 반례에서는 $\alpha\le2$인 큰 그래프를 구성해 $h<m/2\le\chi$가 되도록 했다.`, highlight: { accent: ['3-4', '4-5'] } },
  ],
};

// ── §8.10 crossing numbers: drawings of K5, K3,3, K6 with 1, 1, 3 crossings
const crK5 = [pol(1.4, 90), pol(1.4, 210), pol(1.4, 330), [-0.25, -0.1], [0.25, -0.1]];
const crK33 = [[-0.2, 0.6], [-1.2, -1.3], [1, 1.2], [-0.5, -0.5], [1.1, -0.8], [-1.2, 1.1]];
const crK6 = [pol(1.5, 90), pol(1.5, 210), pol(1.5, 330), pol(0.5, 90), pol(0.5, 210), pol(0.5, 330)];
const allPairs = n => { const E = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) E.push([i, j]); return E; };
const crSpecs = [
  { k: 'A', P: crK5, E: allPairs(5), want: 1, col: () => 'primary' },
  { k: 'B', P: crK33, E: [0, 1, 2].flatMap(a => [3, 4, 5].map(b => [a, b])), want: 1, col: i => i < 3 ? 'primary' : 'teal' },
  { k: 'C', P: crK6, E: allPairs(6), want: 3, col: () => 'primary' },
];
const distPtSeg = (p, a, b) => { const e = [b[0] - a[0], b[1] - a[1]], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * e[0] + (p[1] - a[1]) * e[1]) / (e[0] ** 2 + e[1] ** 2))); return Math.hypot(a[0] + t * e[0] - p[0], a[1] + t * e[1] - p[1]); };
const crEls = [], crSets = {};
for (const sp of crSpecs) {
  const xs = [];
  for (let i = 0; i < sp.E.length; i++) for (let j = i + 1; j < sp.E.length; j++) {
    const [a, b] = sp.E[i], [c, d] = sp.E[j];
    if (a === c || a === d || b === c || b === d) continue;
    const x = segX(sp.P[a], sp.P[b], sp.P[c], sp.P[d]); if (x) xs.push(x);
  }
  must(xs.length === sp.want, `crossing count ${sp.k}: ${xs.length}`);
  sp.P.forEach((p, v) => sp.E.forEach(([a, b]) => { if (a !== v && b !== v) must(distPtSeg(p, sp.P[a], sp.P[b]) > 0.12, `vertex near edge in ${sp.k}`); }));
  const ids = [];
  sp.E.forEach(([a, b]) => { crEls.push(S(`${sp.k}${a}${b}`, sp.P[a], sp.P[b], { width: 1.8, hidden: true })); ids.push(`${sp.k}${a}${b}`); });
  xs.forEach((x, i) => { crEls.push(P(`${sp.k}x${i}`, x, '', { color: 'red', size: 6, hidden: true })); ids.push(`${sp.k}x${i}`); });
  sp.P.forEach((p, i) => { crEls.push(P(`${sp.k}v${i}`, p, '', { size: 5, color: sp.col(i), hidden: true })); ids.push(`${sp.k}v${i}`); });
  crSets[sp.k] = ids;
}
const figCross = {
  kind: 'plane', view: [-1.7, 1.7, -1.45, 1.75], axes: false, compare: true,
  sets: crSets, elements: crEls,
  frames: [
    { caption: R`$K_5$는 한 번의 교차로 그릴 수 있다. 공식에 따르면 $\mathrm{cr}(K_5)=1$이다.`, show: ['A'] },
    { caption: R`$K_{3,3}$도 한 번의 교차로 그릴 수 있다. 이때 $\mathrm{cr}(K_{3,3})=1$이다.`, show: ['B'] },
    { caption: R`$K_6$에서는 교차가 세 번 생긴다. 공식으로 계산해도 $\mathrm{cr}(K_6)=3$이다.`, show: ['C'] },
  ],
};

// ── §8.11 girth conditions
const ttU = [0, 0.8], ttV = [0, -0.8], ttW = [-1.25, 0], ttW2 = [1.25, 0];
const figTwoTri = {
  kind: 'plane', view: [-1.75, 1.75, -1.15, 1.15], axes: false,
  elements: [
    F('T1', [ttU, ttV, ttW], { color: 'accent', opacity: 0.3 }), F('T2', [ttU, ttV, ttW2], { color: 'blue', opacity: 0.3 }),
    S('uv', 'u', 'v', { width: 2.4 }), S('uw', 'u', 'w', { width: 2.4 }), S('vw', 'v', 'w', { width: 2.4 }), S('uw2', 'u', 'w2', { width: 2.4 }), S('vw2', 'v', 'w2', { width: 2.4 }),
    P('u', ttU, '$u$', { labelPos: 'n' }), P('v', ttV, '$v$', { labelPos: 's' }), P('w', ttW, '$w$', { labelPos: 'w' }), P('w2', ttW2, "$w'$", { labelPos: 'e' }),
  ],
  frames: [
    { caption: R`길이 4–9인 cycle이 없으면 면은 3-면이거나 길이가 10 이상이다. 두 3-면이 edge $uv$를 공유한다면?` },
    { caption: R`$u\,w\,v\,w'$이 4-cycle이다(빨강). 금지된 길이이므로 **두 3-면은 edge를 공유하지 않는다.**`, highlight: { red: ['uw', 'vw', 'uw2', 'vw2'] }, dim: ['uv'] },
  ],
};
const tenPos = Array.from({ length: 10 }, (_, i) => pol(1.3, 90 - 36 * i));
const figChord10 = {
  kind: 'plane', view: [-1.75, 1.75, -1.6, 1.65], axes: false,
  elements: [
    F('C', tenPos, { color: 'ink', fill: 'none', width: 2.2 }),
    ...[2, 3, 5].map(k => S(`ch${k}`, 'p0', `p${k}`, { color: 'red', width: 2.4, hidden: true })),
    ...tenPos.map((p, i) => P(`p${i}`, p, `$v_{${i + 1}}$`, { size: 4.5, labelPos: p[1] > 0.3 ? 'n' : p[1] < -0.3 ? 's' : (p[0] > 0 ? 'e' : 'w') })),
  ],
  frames: [
    { caption: R`10-면의 cycle $C$에 현이 있다고 하자. 현은 $C$를 길이 합이 $10+2=12$인 두 cycle로 나눈다.` },
    { caption: R`$v_1v_3$이면 두 cycle의 길이는 3과 9다. 길이가 9인 cycle은 가정에 어긋난다.`, show: ['ch2'] },
    { caption: R`$v_1v_4$이면 길이가 4와 8인 cycle이 생긴다. 둘 다 허용되지 않는다.`, show: ['ch3'] },
    { caption: R`$v_1v_6$이면 두 cycle의 길이가 모두 6이다. 어느 현을 그어도 길이가 4에서 9 사이인 cycle이 생기므로 현은 없다.`, show: ['ch5'] },
  ],
};
// thm-8.53 s4: list-colour the ten-face (outside colours fixed by minimality)
const tenOut = [3, 2, 3, 1, 2, 3, 1, 2, 3, 1];
const tenL = tenOut.map(c => [1, 2, 3].filter(x => x !== c));
const tenCol = []; {
  const cc = tenL[0].find(x => !tenL[9].includes(x)); tenCol[0] = cc;
  for (let i = 1; i < 10; i++) tenCol[i] = tenL[i].find(x => x !== tenCol[i - 1] && (i < 9 || x !== tenCol[0]));
}
tenCol.forEach((c, i) => must(c && c !== tenOut[i] && c !== tenCol[(i + 1) % 10], 'ten-face list colouring'));
const figTenList = {
  kind: 'graph', layout: 'given', vertexShape: 'dot', aspect: 1.1,
  vertices: [...tenPos.map((p, i) => ({ id: 'v' + i, at: p, label: `$v_{${i + 1}}$` })),
    ...tenPos.map((p, i) => ({ id: 'o' + i, at: pol(2.05, 90 - 36 * i), label: '', fill: COLN[tenOut[i]] }))],
  edges: [...tenPos.map((_, i) => ({ id: `c${i}`, from: 'v' + i, to: 'v' + ((i + 1) % 10) })), ...tenPos.map((_, i) => ({ id: `x${i}`, from: 'v' + i, to: 'o' + i, color: 'gray' }))],
  frames: [
    { caption: R`경계의 모든 vertex가 degree 3인 10-면을 생각하자. 극소성에 따라 $G-V(C)$는 세 색으로 칠할 수 있다. 각 $v_i$에는 색으로 표시한 바깥 이웃이 하나씩만 있다.` },
    { caption: R`그 이웃의 색을 $\{1,2,3\}$에서 제외하면 $v_i$의 목록에 두 색이 남는다.`, labels: Object.fromEntries(tenL.map((L0, i) => ['v' + i, `$${setTex(L0)}$`])) },
    { caption: R`$L(v_1)\ne L(v_{10})$. $c\in L(v_1)\setminus L(v_{10})$를 $v_1$에 준다.`, labels: Object.assign(Object.fromEntries(tenL.map((L0, i) => ['v' + i, `$${setTex(L0)}$`])), { v0: `$${tenCol[0]}$` }), style: { v0: { fill: COLN[tenCol[0]] } } },
    { caption: R`$v_2,\dots,v_9$를 차례로 칠한다. 앞 점의 색만 피하면 되니 두 색이면 충분하다.`, labels: Object.assign(Object.fromEntries(tenL.map((L0, i) => ['v' + i, `$${setTex(L0)}$`])), Object.fromEntries(tenCol.slice(0, 9).map((c, i) => ['v' + i, `$${c}$`]))),
      style: Object.fromEntries(tenCol.slice(0, 9).map((c, i) => ['v' + i, { fill: COLN[c] }])) },
    { caption: R`$v_{10}$을 칠할 때는 $v_1$의 색이 이미 목록에 없으므로 $v_9$의 색만 피하면 된다. 이렇게 $C$까지 칠할 수 있어 이 배치는 극소 반례에 나타날 수 없다.`, labels: Object.fromEntries(tenCol.map((c, i) => ['v' + i, `$${c}$`])), style: Object.fromEntries(tenCol.map((c, i) => ['v' + i, { fill: COLN[c] }])) },
  ],
};
const figGirthSum = {
  kind: 'formula',
  parts: [{ id: 'A', tex: R`\sum_v\phi(v)` }, '+', { id: 'B', tex: R`\sum_F\phi(F)` }, '=', { id: 'C', tex: '(4m-6n)' }, '+', { id: 'D', tex: '(2m-6f)' }, '=', { id: 'E', tex: '-6(n-m+f)' }, '=', { id: 'Z', tex: '-12' }],
  frames: [
    { caption: R`degree의 합이 $2m$이므로 vertex에 배정한 전하 $2d(v)-6$의 합은 $4m-6n$이다.`, highlight: ['A', 'C'] },
    { caption: R`명제 8.8에 따라 face length를 모두 더하면 $2m$이다. 따라서 면에 배정한 전하 $\ell(F)-6$의 합은 $2m-6f$이다.`, highlight: ['B', 'D'] },
    { caption: R`두 합을 더하면 $-6(n-m+f)$이고, Euler’s formula를 적용하면 $-12$이다. 처음 전하가 음수인 것은 3-면뿐이다.`, highlight: ['E', 'Z'] },
  ],
};
const grT = { A: [-0.7, -0.4], B: [0.7, -0.4], C: [0, 0.8] };
const figGirthRules = {
  kind: 'plane', view: [-2.0, 2.0, -1.7, 1.75], axes: false,
  elements: [
    F('T', Object.values(grT), { color: 'accent', opacity: 0.35 }),
    S('AB', 'A', 'B', { width: 2.4 }), S('BC', 'B', 'C', { width: 2.4 }), S('CA', 'C', 'A', { width: 2.4 }),
    S('B1', 'B', [1.6, -1.2], { width: 2, hidden: true }), S('B2', 'B', [1.8, 0.0], { width: 2, hidden: true }),
    ...[['AB', [0, -1.25], [0, -0.55]], ['BC', [1.15, 0.85], [0.55, 0.35]], ['CA', [-1.15, 0.85], [-0.55, 0.35]]].map(([e, a, b]) => S(`r${e}`, a, b, { color: 'green', width: 2.4, arrow: 'end', label: '$1$', labelPos: 'e', hidden: true })),
    S('rv', [0.62, -0.55], [0.35, -1.05], { color: 'purple', width: 2.4, arrow: 'end', label: '$1$', labelPos: 'e', hidden: true }),
    P('A', grT.A, '', { size: 5 }), P('B', grT.B, '$v$', { size: 5.5, labelPos: 'e' }), P('C', grT.C, '', { size: 5 }),
    T('tT', [0, 0.02], '$T$'), T('tF', [-0.9, -1.25], '$F$ (길이 $\\ge10$)'),
  ],
  sets: { R1: ['rAB', 'rBC', 'rCA'], R2: ['B1', 'B2', 'rv'] },
  frames: [
    { caption: R`(R1)에 따라 3-면 $T$는 세 edge의 건너편 면에서 각각 1을 받으므로 $-3+3=0$이다. 건너편 면은 3-면일 수 없으므로 길이가 $10$ 이상이다.`, show: ['R1'] },
    { caption: R`(R2) degree $\ge4$인 $v$에 붙은 edge가 $T$와 면 $F$에 함께 걸쳐 있으면 $v$가 $F$에 1을 보낸다. 쌍 $(v,F)$마다 한 번.`, show: ['R2'] },
  ],
};
const sectorFig = (k, j, marked) => {
  const R0 = 1.3, ang = i => 90 - 360 * i / j, nb = Array.from({ length: j }, (_, i) => pol(R0, ang(i)));
  const recv = new Set(); marked.forEach(m => [(m + 1) % j, (m + j - 1) % j].forEach(s => { if (!marked.includes(s)) recv.add(s); }));
  const els = [];
  for (let s = 0; s < j; s++) {
    if (marked.includes(s)) els.push(F(`m${k}_${s}`, [[0, 0], nb[s], nb[(s + 1) % j]], { color: 'accent', opacity: 0.4, hidden: true }));
    else if (recv.has(s)) els.push(F(`q${k}_${s}`, [[0, 0], ...arcPts(R0 * 0.95, ang(s), ang(s + 1), 8)], { color: 'blue', opacity: 0.22, hidden: true }));
  }
  marked.forEach(m => els.push(S(`rim${k}_${m}`, nb[m], nb[(m + 1) % j], { width: 2, hidden: true })));
  nb.forEach((p, i) => els.push(S(`sp${k}_${i}`, [0, 0], p, { width: 2, hidden: true })));
  [...recv].forEach(s => els.push(T(`tq${k}_${s}`, pol(0.8, ang(s + 0.5)), '$-1$', { color: 'blue', hidden: true })));
  els.push(P(`v${k}`, [0, 0], '', { size: 6, hidden: true }));
  return { els, q: recv.size, ids: els.map(e => e.id) };
};
const sec6 = sectorFig(0, 6, [0, 3]), sec5 = sectorFig(1, 5, [0, 2]);
must(sec6.q === 4 && sec5.q === 3, 'sector counts');
const figSectors = {
  kind: 'plane', view: [-1.55, 1.55, -1.45, 1.45], axes: false, compare: true,
  sets: { A: sec6.ids, B: sec5.ids },
  elements: [...sec6.els, ...sec5.els],
  frames: [
    { caption: R`$j=6$이고 주황색으로 표시한 3-면의 수는 $t=2$이다. 전하를 받는 부채꼴의 수는 $q=4\le\lfloor 12/3\rfloor$이므로 $\phi^*=12-6-4=2$이다.`, show: ['A'] },
    { caption: R`$j=5$, $t=2$. $q=3=\lfloor10/3\rfloor$. $\phi^*=10-6-3=1\ge0$.`, show: ['B'] },
  ],
};
const runJ = 12, runR = 1.5, runAng = i => 90 - 360 * i / runJ, runP = Array.from({ length: runJ }, (_, i) => pol(runR, runAng(i)));
const runMarked = [0, 1, 4, 7, 8, 9];
const runInternal = [1, 8, 9];
const figRuns = {
  kind: 'plane', view: [-2.3, 2.3, -2.3, 2.35], axes: false,
  elements: [
    ...runMarked.map(e => F(`tri${e}`, [runP[e], runP[(e + 1) % runJ], pol(2.15, runAng(e + 0.5))], { color: 'accent', opacity: 0.35, hidden: true })),
    ...runP.map((p, i) => S(`e${i}`, `p${i}`, `p${(i + 1) % runJ}`, { width: 2.2 })),
    ...runP.map((p, i) => P(`p${i}`, p, '', { size: 4.5 })),
    T('tF', [0, 0], '$F$'),
    T('net', [0, -0.45], '$\\phi^*(F)=12-6-6+3=3$', { hidden: true }),
  ],
  sets: { tri: runMarked.map(e => `tri${e}`), marked: runMarked.map(e => `e${e}`), inner: runInternal.map(i => `p${i}`) },
  frames: [
    { caption: R`$j$-면 $F$을 보자($j=12$). 건너편에 삼각형이 있는 edge를 주황색으로 표시한다.`, show: ['tri'], highlight: { accent: ['marked'] } },
    { caption: R`연속해서 표시된 edge들을 한 묶음인 **런**이라 부른다. 그림의 세 런은 길이가 각각 2, 1, 3이다. (R1)에 따라 $F$는 표시된 edge마다 1을 보내므로 $a=6$이다.`, show: ['tri'], highlight: { accent: ['marked'] } },
    { caption: R`런 안쪽의 파란 vertex는 앞의 4-cycle 논증에 따라 degree가 $4$ 이상이다. 각 vertex는 (R2)에 따라 $F$에 1씩 돌려준다. 따라서 런 하나당 순손실은 많아야 1이다.`, show: ['tri'], highlight: { accent: ['marked'], blue: ['inner'] } },
    { caption: R`런이 많아야 $\lfloor j/2\rfloor$개이므로 $\phi^*(F)\ge j-6-\lfloor j/2\rfloor=\lceil j/2\rceil-6$이다. 특히 $j\ge11$이면 최종 전하가 $0$ 이상이다.`, show: ['tri', 'net'], highlight: { accent: ['marked'], blue: ['inner'] } },
  ],
};
const tP = Array.from({ length: 10 }, (_, i) => pol(1.3, 90 - 36 * i));
const fig83 = {
  kind: 'plane', view: [-2.0, 2.0, -1.95, 2.0], axes: false,
  elements: [
    ...[0, 2, 4, 6, 8].map(e => F(`tri${e}`, [tP[e], tP[e + 1], pol(1.85, 90 - 36 * (e + 0.5))], { color: 'accent', opacity: 0.35 })),
    ...tP.map((p, i) => S(`e${i}`, `p${i}`, `p${(i + 1) % 10}`, { width: 2.2, color: i % 2 === 0 ? 'accent' : 'primary' })),
    ...tP.map((p, i) => P(`p${i}`, p, '', { size: 4.5, labelPos: p[1] > 0.3 ? 'n' : p[1] < -0.3 ? 's' : (p[0] > 0 ? 'e' : 'w') })),
    T('tF', [0, 0], '$F$'),
  ],
  frames: [
    { caption: R`$j=10$에서 최종 전하가 음수라면 모든 부등식에서 등호가 성립해야 한다. 즉 주황색 edge 다섯 개와 표시하지 않은 edge 다섯 개가 번갈아 나타나야 한다.` },
    { caption: R`런의 끝점 중 하나라도 degree가 $4$ 이상이면 전하를 돌려받으므로 모든 경계 vertex의 degree는 3이어야 한다. 그런데 이는 앞에서 환원한 강의 노트 그림 8.3의 배치이므로 모순이다.`, labels: Object.fromEntries(tP.map((_, i) => [`p${i}`, '$3$'])) },
  ],
};

/* ───────── extension pages ───────── */
const exfig = (layer, viz, explains, caption) => Object.assign(fig(viz, explains, caption), { layer });
const pagesStraight = [
  { id: 'p-ch8-triangulate', title: '면을 모두 삼각형으로 채우기',
    goal: 'plane graph에 edge를 더해 모든 면을 삼각형으로 만들 수 있고, 그렇게 얻은 maximal plane graph는 3-connected임을 본다.',
    takeaway: '더 이상 edge를 추가할 수 없으면 모든 면이 삼각형이다(8.34). vertex가 네 개 이상인 이런 그래프에서는 어느 두 vertex를 지워도 연결이 유지된다(8.35).',
    about: ['lem-8.34', 'lem-8.35'],
    blocks: [
      fig(figTriangulate, R`교차와 parallel edge를 피하며 edge를 더할 수 있는 만큼 더하면, 모든 면이 삼각형인 maximal plane graph가 된다.`),
      st('lem-8.34'),
      pf('lem-8.34', { figs: { s6: sf(figAugDiag) } }),
      st('lem-8.35'),
      pf('lem-8.35', { figs: { s3: sf(figSepPair) } }),
    ] },
  { id: 'p-ch8-tutte', title: 'Tutte의 용수철 그림',
    goal: '.replace(/([a-zA-Z])그래프/g의 바깥 vertex를 고정하고 안쪽 vertex를 이웃의 가중 평균 위치에 놓아 볼록 직선 embedding을 만든다. 최대 원리를 이용해 해가 유일한 이유도 알아본다.',
    takeaway: '바깥 cycle을 볼록다각형으로 고정하고 각 안쪽 vertex의 위치를 이웃들의 가중 평균으로 정하면 해가 하나로 정해진다. 이렇게 그리면 edge가 교차하지 않고 모든 면이 볼록하다.',
    about: ['thm-8.36', 'rem-8.37', 'rem-ch8-convex'],
    blocks: [
      fig(figTutte, R`안쪽 vertex를 이웃들의 평균 위치로 반복해 옮기면 유일한 해로 수렴하고, 그 해는 모든 면이 볼록한 평면 직선 그림이다.`),
      st('thm-8.36'),
      st('rem-8.37', { layer: 'rigor' }),
      exfig('rigor', figMaxPrin, R`안쪽에서 양의 최댓값을 갖는 vertex가 있다면 그 이웃도 모두 같은 값을 가져야 한다. 이 논리를 반복하면 값이 0인 경계에 도달해 모순이 생긴다. 음의 최솟값도 마찬가지이므로 해는 유일하다.`),
      st('rem-ch8-convex'),
    ] },
  { id: 'p-ch8-fary', title: 'Fáry 정리와 plane graph의 직선 그림',
    goal: 'edge를 추가해 모든 면을 삼각형으로 만들면(8.34) 3-connected graph가 된다(8.35). 여기에 Tutte 정리(8.36)를 적용한 뒤 추가한 edge를 지워 Wagner–Fáry 정리를 증명한다.',
    takeaway: 'plane graph의 모든 면을 삼각형으로 만든 뒤 Tutte의 방법으로 그린다. 추가한 edge를 지우면 원래 그래프의 모든 edge가 선분으로 남는다.',
    about: ['thm-8.38'],
    blocks: [
      fig(figFary, R`triangulation으로 보강한 그래프를 Tutte 방식으로 그리면 모든 edge가 선분이 되고, 더했던 edge를 지우면 원래 그래프의 직선 그림이 남는다.`),
      st('thm-8.38'),
      pf('thm-8.38', { figs: { s1: sf(figTriangulate, R`먼저 교차가 생기지 않도록 edge를 가능한 한 많이 추가한다.`) } }),
    ] },
];
const pagesTW = [
  { id: 'p-ch8-tree-decomp', title: 'tree decomposition에서 bag은 어떻게 겹쳐야 할까?',
    goal: '$C_5$와 트리, $K_n$을 예로 들어 tree decomposition의 세 조건과 너비의 뜻을 익힌다. 특히 같은 vertex를 담은 bag들이 어떻게 연결되는지 살펴본다.',
    takeaway: '모든 vertex가 적어도 한 bag에 속하고, 각 edge의 양 끝점이 같은 bag에 들어가야 한다. 또 한 vertex를 담은 bag들은 트리에서 서로 이어져야 한다. 가장 큰 bag의 크기에서 1을 빼면 분해의 width가 된다.',
    about: ['def-8.39', 'ex-8.40'],
    blocks: [
      fig(figTD, R`$C_5$의 bag 세 개짜리 path decomposition에서 edge 덮기 조건과 bag의 연결 조건을 차례로 확인한다. width는 2다.`),
      st('def-8.39'),
      st('ex-8.40', { layer: 'example' }),
      exfig('example', figTreeTD, R`트리는 각 점과 그 부모를 담는 bag으로 width 1의 분해를 가진다.`),
      exfig('example', figK4TD, R`$K_n$에서 각 vertex를 담는 bag들은 subtree를 이룬다. 이 subtree들이 둘씩 만나므로 Helly 성질에 따라 모든 vertex가 한 bag에 들어간다. 따라서 $\operatorname{tw}(K_n)=n-1$이다.`),
    ] },
  { id: 'p-ch8-tw-dp', title: 'tree decomposition으로 maximum independent set 구하기',
    goal: 'nice tree decomposition에서 node를 네 종류로 나누고, 각 node에서 maximum independent set의 크기를 기록한 표를 어떻게 갱신하는지 살펴본다.',
    takeaway: 'bag은 이미 처리한 부분과 아직 처리하지 않은 부분의 경계다. 표의 $F_t(S)$에는 지금까지 처리한 그래프에서 bag과의 교집합이 $S$인 independent set의 최대 크기를 기록한다. 계산 시간은 $2^{O(r)}n$이다.',
    about: ['def-ch8-nice', 'thm-8.41'],
    blocks: [
      fig(figNice, R`nice tree decomposition에는 leaf, introduce, forget, join 네 종류의 node만 있다.`),
      st('def-ch8-nice'),
      st('thm-8.41'),
      pf('thm-8.41', { figs: { s1: sf(figIntro), s3: sf(figJoin) } }),
    ] },
  { id: 'p-ch8-tw-example', title: 'path decomposition로 $\\alpha(C_5)$ 계산하기', layer: 'example',
    goal: '$C_5$의 좋은 path decomposition를 따라 표를 직접 채워 본다. 이어 plane graph의 vertex 수에 따라 treewidth가 얼마나 커질 수 있는지 살펴본다.',
    takeaway: R`vertex를 bag에서 빼도 그 vertex를 선택한 결과는 표에 남는다. plane graph의 treewidth는 얼마든지 커질 수 있지만 vertex 수가 $n$일 때는 $O(\sqrt n)$이다.`,
    about: ['ex-8.42', 'rem-ch8-tw-planar'],
    blocks: [
      fig(figDP, R`빈 bag을 가진 leaf에서 빈 bag을 가진 root까지 도입·망각을 하나씩 하며 표 $F_t$를 갱신하면, root의 값이 $\alpha(C_5)=2$이다.`),
      st('ex-8.42', { layer: 'example' }),
      { type: 'table', id: 'tb-dp', head: ['node', 'bag', '상태 : 값'], rows: exDProws.map(([t, b, s]) => [`$${t}$`, `$${b}$`, `$${s}$`]) },
      st('rem-ch8-tw-planar'),
      fig(figGrid, R`격자의 크기를 늘리면 plane graph의 treewidth도 얼마든지 커질 수 있다. 한편 plane graph는 vertex $O(\sqrt n)$개를 제거해 균형 있게 나눌 수 있다.`),
    ] },
];
const pagesList = [
  { id: 'p-ch8-five-choosable', title: 'plane graph의 5-choosability와 Thomassen 정리',
    goal: 'Thomassen은 weak triangulation에 대해 더 강한 명제를 귀납법으로 증명한다. 바깥 cycle에 현이 있으면 그 현을 따라 그래프를 나누고, 없으면 나중에 쓸 두 색을 미리 정해 둔다.',
    takeaway: '바깥 edge의 두 끝점을 서로 다른 색으로 미리 칠하자. 나머지 바깥 vertex에는 세 색 이상, 안쪽 vertex에는 다섯 색 이상의 목록이 있으면 색칠을 완성할 수 있다. 현이 없을 때는 $v_2$를 빼고 나중에 쓸 두 색을 일부 이웃의 목록에서 제외한다.',
    about: ['def-8.46', 'def-ch8-weak-tri', 'thm-8.47'],
    blocks: [
      fig(figWeakTri, R`바깥 edge의 두 끝점만 미리 칠하고, 나머지 바깥 vertex에는 세 색 이상, 안쪽 vertex에는 다섯 색 이상을 허용한다. 이 조건이면 그래프를 나눈 뒤에도 귀납 가정을 적용할 수 있다.`),
      st('def-8.46'),
      st('def-ch8-weak-tri'),
      st('thm-8.47'),
      pf('thm-8.47', { figs: { s2: sf(figChordSplit), s6: sf(figV2) } }),
    ] },
];
const pagesTait = [
  { id: 'p-ch8-tait', title: 'Tait 정리에서 면의 네 색과 edge의 세 색은 어떻게 대응할까?',
    goal: '다리가 없는 3-regular plane graph에서 면의 4색칠과 edge의 3색칠을 서로 변환하는 과정을 정육면체 그래프로 살펴본다.',
    takeaway: '면의 색을 $\\mathbb Z_2^2$의 원소로 나타내고 양쪽 면의 색을 더해 edge의 색을 정한다. 반대로 두 색의 edge로 이루어진 cycle 중 각 면을 둘러싼 cycle이 몇 개인지 세면, 그 홀짝으로 면의 색을 정할 수 있다.',
    about: ['thm-8.48', 'rem-ch8-hamilton-cubic'],
    blocks: [
      fig(figTaitFwd, R`면 색을 이진 쌍으로 두고 edge에 양쪽 면 색의 합을 주면 각 vertex의 세 edge 색이 모두 다르다.`),
      st('thm-8.48'),
      pf('thm-8.48', { figs: { s2: sf(figTaitVertex), s4: sf(figTaitBack) } }),
      st('rem-ch8-hamilton-cubic', { layer: 'example' }),
      exfig('example', figHamCubic, R`Hamiltonian cycle을 두 색으로 번갈아 칠하고 남은 perfect matching을 셋째 색으로 칠하면 3-edge coloring이 된다.`),
    ] },
];
const pagesDis = [
  { id: 'p-ch8-discharging', title: 'discharging: 피할 수 없는 배치 찾기',
    goal: '배치가 환원 가능하다는 뜻과 특정 배치들을 피할 수 없다는 뜻을 살펴본다. 이를 증명할 때 전하 $d(v)-6$의 총합이 음수라는 사실을 어떻게 이용하는지 알아본다.',
    takeaway: '극소 반례에는 환원 가능한 배치가 나타날 수 없다. 따라서 그런 배치 중 적어도 하나가 반드시 나타난다는 사실을 discharging으로 보이면 증명이 끝난다.',
    about: ['rem-ch8-five-ingredients', 'def-8.49', 'rem-ch8-4ct-history'],
    blocks: [
      fig(figCharge, R`plane graph에서 전하 $d(v)-6$을 모두 더하면 $-12$이므로 총합이 음수다. 따라서 모든 vertex의 degree가 6 이상일 수는 없다.`),
      st('rem-ch8-five-ingredients'),
      st('def-8.49'),
      st('rem-ch8-4ct-history', { layer: 'example' }),
    ] },
  { id: 'p-ch8-vizing-lemma', title: 'Vizing의 adjacency lemma', layer: 'rigor',
    goal: '칠할 수 없는 edge $xy_1$ 주변에 degree $D$인 이웃이 많아야 함을 multifan과 $\\alpha/\\beta$ 길 논증으로 증명한다.',
    takeaway: '극대 multifan에서는 각 fan vertex에 빠진 색의 집합들이 서로 겹치지 않는다. 그 색은 모두 $x$에서 fan으로 이어진 edge에 쓰인다. 이 edge들을 세면 $t\\ge D-d(y_1)+1$을 얻는다.',
    about: ['lem-8.50'],
    blocks: [
      fig(figMultiFan, R`multifan에서는 $p$를 거꾸로 따라가 보통 fan을 얻고, 회전으로 색칠되지 않은 edge를 옮길 수 있다.`),
      st('lem-8.50'),
      pf('lem-8.50', { figs: { s3: sf(figAlphaBeta), s5: sf(figFanCount) } }),
    ] },
  { id: 'p-ch8-vizing-planar', title: '$\\Delta\\ge8$인 plane graph는 $\\Delta$색으로 edge를 칠한다',
    goal: 'adjacency lemma에서 얻은 식 (8.1)을 이용해 두 방전 규칙을 적용한 뒤 극소 반례의 모든 vertex에서 전하가 0 이상임을 보인다.',
    takeaway: '처음 전하 $d-6$의 총합은 음수다. 그런데 (R1)과 (R2)를 적용하면 식 (8.1)에 따라 모든 vertex의 전하가 0 이상이 된다. 총합은 바뀌지 않으므로 모순이다.',
    about: ['thm-8.51', 'rem-ch8-discharging-roles'],
    blocks: [
      fig(figRules, R`degree가 작은 vertex는 이웃에게서 전하를 받아 최종 전하가 0이 된다. degree가 큰 vertex는 식 (8.1)에 따라 전하를 보낼 이웃의 수가 제한되므로 최종 전하가 음수가 되지 않는다.`),
      st('thm-8.51'),
      pf('thm-8.51', { figs: { s2: sf(figEq81), s3: sf(figChargeSum) } }),
      { type: 'table', id: 'tb-d7', caption: 'degree 7인 vertex의 손실', head: ['가장 작은 이웃 degree $j$', '3', '4', '5', '6'],
        rows: [['받을 수 있는 이웃 수', '1', '2', '3', '4'], ['각각 최대 이동', '1', '1/2', '1/4', '1/4'], ['총 손실 최대', '1', '1', '3/4', '1']] },
      { type: 'table', id: 'tb-d8', caption: 'degree 8 이상인 vertex의 손실', head: ['가장 작은 이웃 degree $j$', '2', '3', '4', '5', '6'],
        rows: [['받을 수 있는 이웃 수', '1', '2', '3', '4', '5'], ['각각 최대 이동', '2', '1', '1/2', '1/4', '1/4'], ['총 손실 최대', '2', '2', '3/2', '1', '5/4']] },
      st('rem-ch8-discharging-roles'),
    ] },
];
const pagesHad = [
  { id: 'p-ch8-hadwiger', title: 'Hadwiger 추측과 최근 결과', layer: 'example',
    goal: 'Hadwiger 추측 $\\chi\\le h$의 의미와 이미 증명된 경우를 살펴본다. 이어 강의 노트가 소개한 2026년 10월의 반례와 선형 상한에 관한 보고를 정리한다.',
    takeaway: '$h(G)$는 minor로 얻을 수 있는 가장 큰 clique의 vertex 수다. $t\\le5$인 경우에는 추측이 성립한다. 강의 노트는 원래 추측의 반례와 $\\chi\\le C\\,h$의 증명이 프리프린트로 보고되었다고 소개한다.',
    about: ['conj-ch8-hadwiger', 'rem-ch8-hadwiger-counter', 'rem-ch8-linear-hadwiger', 'rem-ch8-recent-status'],
    blocks: [
      fig(figHad, R`$\alpha(G)\le2$이면 같은 색으로 칠할 수 있는 vertex가 많아야 두 개이므로 $\chi\ge m/2$이다. 강의 노트에 소개된 반례에서는 이 하한이 $h(G)$를 넘는다.`),
      st('conj-ch8-hadwiger'),
      st('rem-ch8-hadwiger-counter'),
      st('rem-ch8-linear-hadwiger'),
      st('rem-ch8-recent-status', { layer: 'rigor' }),
    ] },
];
const pagesCross = [
  { id: 'p-ch8-crossing', title: 'crossing number', layer: 'example',
    goal: 'crossing number의 정의와 complete graph·complete bipartite graph의 crossing number 공식을 작은 그림으로 확인한다.',
    takeaway: '$\\mathrm{cr}(G)$는 그래프를 그리는 모든 방법 중 교차 횟수의 최솟값이다. 그림의 두 예에서는 각각 $\\mathrm{cr}(K_5)=\\mathrm{cr}(K_{3,3})=1$이고 $\\mathrm{cr}(K_6)=3$이다.',
    about: ['def-ch8-crossing', 'rem-ch8-crossing-formulas'],
    blocks: [
      fig(figCross, R`$K_5$, $K_{3,3}$은 교차 1개, $K_6$은 교차 3개로 그릴 수 있고, 공식은 이것이 최소임을 말한다.`),
      st('def-ch8-crossing'),
      st('rem-ch8-crossing-formulas'),
    ] },
];
const pagesGirth = [
  { id: 'p-ch8-girth', title: '길이가 4에서 9 사이인 cycle이 없을 때의 3색칠',
    goal: 'Grötzsch 정리와 관련 결과를 살펴본다. 이어 정리 8.53의 극소 반례가 어떤 조건을 만족하는지 알아보고, 특정한 10-면이 왜 극소 반례에 나타날 수 없는지 보인다.',
    takeaway: '극소 반례는 2-connected이고 $\\delta\\ge3$이다. 각 면은 삼각형이거나 길이가 $10$ 이상이다. 두 삼각형 면은 edge를 공유하지 않으며, 경계의 모든 vertex가 degree 3인 10-면도 없다.',
    about: ['thm-8.52', 'rem-ch8-girth-list', 'thm-8.53'],
    blocks: [
      fig(figTwoTri, R`길이 4–9인 cycle이 없으면 edge를 공유하는 두 삼각형은 4-cycle을 만들므로 있을 수 없다.`),
      st('thm-8.52'),
      st('rem-ch8-girth-list', { layer: 'example' }),
      st('thm-8.53'),
      pf('thm-8.53', { steps: ['s1', 's2', 's3', 's4'], figs: { s3: sf(figChord10), s4: sf(figTenList) } }),
    ] },
  { id: 'p-ch8-girth-discharging', title: 'discharging으로 정리 8.53 증명하기',
    goal: 'vertex와 면에 전하를 배정하고 두 규칙에 따라 옮긴다. 최종 전하가 모두 0 이상이면 처음 총합이 음수였다는 사실과 모순임을 보인다.',
    takeaway: '처음 전하의 합은 $-12$이다. 3-면은 이웃한 면에서, 큰 면은 degree가 $4$ 이상인 vertex에서 전하를 받는다. 그러면 최종 전하는 모두 0 이상이 된다. 유일하게 문제가 되는 배치는 앞에서 이미 환원했다.',
    about: ['thm-8.53'],
    blocks: [
      fig(figGirthSum, R`vertex 전하 $2d-6$과 면 전하 $\ell-6$의 합은 Euler’s formula로 $-12$이다.`),
      pf('thm-8.53', { steps: ['s5', 's6', 's7', 's8', 's9', 's10', 's11', 's12', 's13'], figs: { s6: sf(figGirthRules), s8: sf(figSectors), s11: sf(figRuns), s12: sf(fig83) } }),
    ] },
];

const unit = {
  schema: 'mq/unit@2', id: 'ch8', source: 'kim-gt', title: '8. Planar graphs',
  summary: R`어떤 그래프를 평면에 교차 없이 그릴 수 있을까? 먼저 Hamiltonian cycle의 안팎에 현을 그려 보며 $K_5$와 $K_{3,3}$을 그렇게 그릴 수 없는 이유를 살펴본다. 면과 Jordan curve theorem, dual graph를 배운 뒤 Euler’s formula $n-m+f=2$로 edge 수의 상한 $m\le3n-6$을 구한다. 이어 Kuratowski와 Wagner의 정리를 통해 $K_5$와 $K_{3,3}$이 planarity를 판정하는 데 어떤 역할을 하는지 알아본다. Tutte와 Fáry의 정리로 edge를 선분으로 그리는 방법을 살펴보고, tree decomposition을 이용해 dynamic programming을 적용한다. 색칠 문제에서는 Kempe chain으로 five color theorem을 증명하고 같은 논증이 네 색에서는 왜 실패하는지 확인한다. 이어 Thomassen의 list coloring 정리, Tait의 동치 정리, Hadwiger 추측과 crossing number를 다룬다. discharging은 Vizing의 $\Delta\ge8$ 정리와 짧은 cycle이 없는 plane graph의 3색 정리에 적용한다.`,
  origin: { kind: 'manual', createdAt: '2026-12-10', engine: 'claude-opus-5-5', notes: 'pipeline/manual/kim-gt-ch8.mjs — 그림 중심 단원(§8.1–§8.11 전체)' },
  covers: [{ loc: '§8.1–§8.4', pages: [74, 88] }, { loc: '§8.5–§8.11', pages: [89, 98] }],
  entities: E,
  parts: [
    { id: 'pt-ch8-plane', title: '8.1 평면에 그리기', pages: pages1 },
    { id: 'pt-ch8-minors', title: '8.2 subdivision과 minor', pages: pages2 },
    { id: 'pt-ch8-straight', title: '8.3 convex embedding과 직선 그림', pages: pagesStraight },
    { id: 'pt-ch8-treewidth', title: '8.4 tree decomposition과 dynamic programming', pages: pagesTW },
    { id: 'pt-ch8-color', title: '8.5 plane graph의 색칠', pages: pages3 },
    { id: 'pt-ch8-list', title: '8.6 plane graph의 list coloring', pages: pagesList },
    { id: 'pt-ch8-tait', title: '8.7 Tait의 동치', pages: pagesTait },
    { id: 'pt-ch8-discharging', title: '8.8 discharging', pages: pagesDis },
    { id: 'pt-ch8-hadwiger', title: '8.9 색칠과 clique minor: 최근 소식', pages: pagesHad },
    { id: 'pt-ch8-crossing', title: '8.10 complete graph의 crossing number', pages: pagesCross },
    { id: 'pt-ch8-girth', title: '8.11 둘레 조건과 확장된 방전 증명', pages: pagesGirth },
  ],
};
import { guideChapterEight } from './kim-gt-ch8-guide.mjs';
guideChapterEight(unit);
fs.writeFileSync(path.join(root, 'content/kim-gt/ch8.json'), JSON.stringify(unit, null, 1) + '\n');
console.log('wrote content/kim-gt/ch8.json —', E.length, 'entities,', unit.parts.reduce((s, p) => s + p.pages.length, 0), 'pages');
