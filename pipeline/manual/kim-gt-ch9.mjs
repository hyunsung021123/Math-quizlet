// Hand-built unit: Kim, Introduction to Graph Theory, ch. 9 Ramsey theory — §9.1–§9.5 (source pp. 100–103).
// Figure-first style (see kim-gt-ch8.mjs): the figure teaches, 1–2 lines per step, rigorous proofs folded,
// step figures inside proofs. Red edges are solid, blue edges dashed. Coordinates are computed here.
//   node pipeline/manual/kim-gt-ch9.mjs   → writes content/kim-gt/ch9.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const R = String.raw;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const r3 = x => Math.round(x * 1000) / 1000;
const pol = (r, deg) => [r3(r * Math.cos(deg * Math.PI / 180)), r3(r * Math.sin(deg * Math.PI / 180))];
const add = (p, q) => [r3(p[0] + q[0]), r3(p[1] + q[1])];
const ell = (c, rx, ry, k = 40) => Array.from({ length: k }, (_, i) => [r3(c[0] + rx * Math.cos(2 * Math.PI * i / k)), r3(c[1] + ry * Math.sin(2 * Math.PI * i / k))]);
const P = (id, at, label, o = {}) => Object.assign({ type: 'point', id, at, label, size: 4.5 }, o);
const S = (id, from, to, o = {}) => Object.assign({ type: 'segment', id, from, to }, o);
const F = (id, points, o = {}) => Object.assign({ type: 'polygon', id, points, width: 0.01 }, o);
const T = (id, at, text, o = {}) => Object.assign({ type: 'label', id, at, text }, o);
const RED = { color: 'red', width: 2.2 };
const BLUE = { color: 'blue', width: 2, dash: true };
let bn = 0;
const fig = (viz, explains, caption) => Object.assign({ type: 'figure', id: 'f' + (++bn), viz, explains }, caption ? { caption } : {});
const text = (md, o = {}) => Object.assign({ type: 'text', id: 't' + (++bn), md }, o);
const box = (tone, md, o = {}) => Object.assign({ type: 'box', id: 'x' + (++bn), tone, md }, o);
const st = (ref, o = {}) => Object.assign({ type: 'statement', id: 's' + (++bn), ref }, o);
const pf = (ref, o = {}) => Object.assign({ type: 'proof', id: 'p' + (++bn), ref, layer: 'rigor' }, o);
const qn = (prompt, answer, o = {}) => Object.assign({ type: 'question', id: 'q' + (++bn), kind: 'open', prompt, answer }, o);
const tf = (prompt, key, answer) => ({ type: 'question', id: 'q' + (++bn), kind: 'truefalse', prompt, key, answer });
const sf = (viz, caption) => Object.assign({ viz }, caption ? { caption } : {});
const binom = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return Math.round(r); };
// geometry checks used to make sure the captions match the computed pictures
const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
const inTri = (z, a, b, c) => { const s = [cross(a, b, z), cross(b, c, z), cross(c, a, z)]; return s.every(x => x > 0) || s.every(x => x < 0); };
const segX = (a, b, c, d) => cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0;
const assert = (c, m) => { if (!c) throw new Error('geometry check failed: ' + m); };

/* ───────────────────────── entities ───────────────────────── */
const E = [];
const ent = (id, kind, label, name, statement, src, extra = {}) => E.push(Object.assign({ id, kind, label, ...(name ? { name } : {}), statement, source: src }, extra));
const steps = (...xs) => ({ steps: xs.map((x, i) => Object.assign({ id: 's' + (i + 1) }, typeof x === 'string' ? { md: x } : x)) });
const sec = (loc, page) => ({ loc, page });

ent('def-9.1', 'definition', 'Definition 9.1', 'Ramsey number $R(p,q)$',
  R`양의 정수 $p,q$에 대해 **Ramsey number** $R(p,q)$는 $K_N$의 edge를 빨강–파랑으로 어떻게 칠해도 빨간 $K_p$ 또는 파란 $K_q$가 생기는 가장 작은 $N$이다.`, sec('§9.1', 100), {
  notes: R`Ramsey theory는 "충분히 큰 계는 조직된 부분계를 품는다"는 원리를 정밀하게 만든다. 그래프로 말하면, 큰 complete graph의 edge를 빨강–파랑으로 칠하면 큰 단색 clique가 반드시 생긴다.` });
ent('ex-9.2', 'example', 'Example 9.2', '$R(3,3)=6$', R`$R(3,3)=6$이다.`, sec('§9.1', 100), {
  uses: ['def-9.1'],
  proof: steps(
    { md: R`$K_6$의 edge를 빨강–파랑으로 칠하자. 비둘기집 원리에 의해 어떤 vertex $v$는 한 색의 edge를 적어도 셋 가진다. $vv_1,vv_2,vv_3$이 빨강이라 하자.`, why: R`$v$에는 edge가 5개 있다. 두 색 모두 2개 이하라면 합이 4 이하가 된다. 파랑이 셋이면 색 이름을 바꿔 같은 논증을 한다.` },
    R`어떤 $v_iv_j$가 빨강이면 그것은 $v$와 함께 빨간 삼각형을 이룬다. 그렇지 않으면 $v_1,v_2,v_3$ 사이의 세 edge가 모두 파랑이므로 파란 삼각형이다. 따라서 $R(3,3)\le6$이다.`,
    { md: R`하한: $K_5$에서 5-cycle 하나를 빨강으로, 그 complement인 5-cycle을 파랑으로 칠한다. 어느 색에도 삼각형이 없다. 따라서 $R(3,3)>5$이고, $R(3,3)=6$이다.`, why: R`$K_5$에서 5-cycle의 complement는 다시 5-cycle(오각별)이고, 5-cycle에는 삼각형이 없다.` },
  ),
  notes: R`이 예는 그래프 Ramsey theorem(정리 9.3)의 귀납 단계 전체를 담고 있다.` });
ent('thm-9.3', 'theorem', 'Theorem 9.3', '그래프 Ramsey theorem',
  R`$p,q\ge2$이면 수 $R(p,q)$가 존재하고 $$R(p,q)\le R(p-1,q)+R(p,q-1)$$이다.`, sec('§9.1', 100), {
  uses: ['def-9.1', 'ex-9.2'],
  proof: steps(
    { md: R`$p+q$에 대한 귀납법을 쓴다. 경계값은 $R(1,q)=R(p,1)=1$, $R(2,q)=q$, $R(p,2)=p$이다.`, why: R`점 하나는 그 자체로 빨간 $K_1$이다. $K_q$에 빨간 edge가 있으면 그것이 빨간 $K_2$이고, 없으면 $K_q$ 전체가 파랑이다. 모두 파랑인 $K_{q-1}$에는 둘 다 없으므로 $q$가 최소다. $R(p,2)=p$는 색을 바꾼 대칭이다. 이 값들은 $p=2$나 $q=2$일 때의 부등식도 준다: $R(2,q)=q=1+(q-1)=R(1,q)+R(2,q-1)$.` },
    { md: R`$p,q\ge3$이면 $$N=R(p-1,q)+R(p,q-1)$$로 두고(두 수는 귀납 가정으로 존재한다) $K_N$의 edge를 칠한다. vertex $v$를 하나 고정하고 나머지 vertex를 $v$의 빨간 이웃 $A$와 파란 이웃 $B$로 나눈다. 그러면 $$|A|\ge R(p-1,q)\quad\text{또는}\quad|B|\ge R(p,q-1)$$이다.`, why: R`$|A|+|B|=N-1$이다. 두 부등식이 모두 거짓이면 $|A|+|B|\le N-2$가 된다.` },
    { md: R`첫째 경우, $A$ 안의 칠하기는 빨간 $K_{p-1}$을 담거나 파란 $K_q$를 담는다. 빨간 $K_{p-1}$은 $v$와 합쳐 빨간 $K_p$가 된다.`, why: R`$v$에서 $A$로 가는 edge는 정의에 의해 모두 빨강이다.` },
    R`둘째 경우는 대칭이다. $B$ 안의 칠하기는 빨간 $K_p$를 담거나, 파란 $K_{q-1}$을 담아 $v$와 합쳐 파란 $K_q$가 된다.`,
    R`따라서 $K_N$의 모든 칠하기가 원하는 clique를 가진다. 곧 $R(p,q)$가 존재하고 $R(p,q)\le N$이다. 귀납법이 존재성과 점화 부등식을 함께 증명한다.`,
  ) });
ent('cor-9.4', 'corollary', 'Corollary 9.4', 'Erdős–Szekeres, 1935',
  R`모든 $p,q\ge2$에 대해 $$R(p,q)\le\binom{p+q-2}{p-1}.$$ 특히 $R(n,n)<4^n$이다.`, sec('§9.1', 101), {
  uses: ['thm-9.3'],
  proof: steps(
    { md: R`$p+q$에 대한 귀납법을 쓴다. $p=2$이면 $R(2,q)=q=\binom{q}{1}$이고, $q=2$이면 대칭으로 $R(p,2)=p=\binom{p}{p-1}$이다.`, why: R`정리 9.3의 증명에 나온 경계값이다.` },
    { md: R`$p,q\ge3$이면 점화식(정리 9.3)과 파스칼 항등식을 합친다: $$R(p,q)\le\binom{p+q-3}{p-2}+\binom{p+q-3}{p-1}=\binom{p+q-2}{p-1}.$$`, why: R`첫 항은 귀납 가정을 $R(p-1,q)$에, 둘째 항은 $R(p,q-1)$에 쓴 것이다.` },
    { md: R`대각 추정은 $\binom{2n-2}{n-1}<2^{2n}=4^n$에서 나온다.`, why: R`이항계수 하나는 전체 합 $\sum_k\binom{2n-2}{k}=2^{2n-2}$을 넘지 못한다.` },
  ) });
ent('rem-ch9-diagonal', 'remark', 'Remark', '대각 Ramsey number의 최근 결과',
  R`Campos, Griffiths, Morris, Sahasrabudhe는 이 1935년의 대각 상한을 처음으로 지수적으로 개선했다 [CGMS26]. 이어서 Gupta, Ndiaye, Norin, Wei가 그 방법을 최적화해 $$R(n,n)\le 3.8^{\,n+o(n)}$$을 증명했다 [GNNW24]. 다음 장의 probabilistic method는 다항식 인자를 무시하면 $2^{n/2}$ degree의 하한을 준다.`, sec('§9.1', 101), { uses: ['cor-9.4'] });
ent('def-9.5', 'definition', 'Definition 9.5', '그래프의 Ramsey number $R(G,H)$',
  R`그래프 $G$와 $H$에 대해 Ramsey number $R(G,H)$는 $E(K_N)$을 빨강–파랑으로 어떻게 칠해도 $G$의 빨간 복사본이나 $H$의 파란 복사본이 생기는 가장 작은 $N$이다.`, sec('§9.2', 101), {
  uses: ['def-9.1'], notes: R`Ramsey number는 clique가 아닌 그래프도 찾을 수 있다. $R(K_p,K_q)=R(p,q)$이다.` });
ent('thm-9.6', 'theorem', 'Theorem 9.6', 'Chvátal, 1977',
  R`$T$가 vertex $m$개인 트리이면 $$R(T,K_n)=(m-1)(n-1)+1.$$`, sec('§9.2', 101), {
  uses: ['def-9.5'],
  proof: steps(
    { md: R`하한: 빨간 그래프를 $K_{m-1}$의 서로소인 복사본 $n-1$개의 합으로 둔다. 여기에는 빨간 $T$가 없고, 파란 complement는 $(n-1)$-subgraph라 $K_n$을 담지 않는다. 따라서 $(m-1)(n-1)$개의 vertex로는 부족하다.`, why: R`$T$는 connected이고 vertex가 $m$개인데, 빨간 connected component는 vertex가 $m-1$개뿐이다. vertex $n$개 중 둘은 같은 복사본에 들어가고(비둘기집), 그 둘 사이 edge는 빨강이다.` },
    { md: R`상한: $n$에 대한 귀납법을 쓴다. $n=1$은 바로 나온다. $N=(m-1)(n-1)+1$로 두고 $K_N$을 칠한다. 어떤 vertex $x$가 파란 이웃을 적어도 $(m-1)(n-2)+1$개 가지면, 그 이웃 집합 안에서 귀납 가정이 빨간 $T$ 또는 파란 $K_{n-1}$을 준다. 뒤의 경우 $x$를 더하면 파란 $K_n$이다.`, why: R`$n=1$이면 점 하나가 파란 $K_1$이다. 귀납 가정은 $R(T,K_{n-1})=(m-1)(n-2)+1$이고, $x$에서 그 이웃들로 가는 edge는 모두 파랑이다.` },
    { md: R`그렇지 않으면 모든 vertex가 빨간 이웃을 적어도 $m-1$개 가진다.`, why: R`각 vertex의 이웃은 $N-1=(m-1)(n-1)$개이고 그중 파랑은 많아야 $(m-1)(n-2)$개이므로, 빨강은 적어도 $(m-1)(n-1)-(m-1)(n-2)=m-1$개다.` },
    { md: R`minimum degree가 $m-1$ 이상인 그래프는 vertex가 $m$개인 모든 트리를 담는다. 잎을 하나씩 떼어 내는 순서의 역순으로 vertex를 탐욕적으로 매장하면 된다. 각 단계에서 새 잎은 이미 매장된 이웃 하나만 존중하면 되고, 그 밖에 이미 쓰인 vertex는 $m-1$개보다 적다. 따라서 빨간 그래프가 $T$를 담는다.`, why: R`새 잎 $t$의 이웃 $s$가 $u$에 매장되어 있다고 하자. $u$의 빨간 이웃은 $m-1$개 이상인데, $t$보다 먼저 쓰인 vertex는 많아야 $m-1$개이고 그중 하나는 $u$ 자신이다. 그러니 $u$의 이웃 가운데 비어 있는 것이 남는다.` },
  ) });
ent('rem-ch9-cycle-clique', 'remark', 'Remark', '[O] cycle–clique Ramsey number',
  R`정리 9.6의 트리 $T$를 cycle로 바꾸면 훨씬 어려운 문제가 된다. 2026년 10월 OpenAI 발표는 cycle–clique 램지 추측의 증명을 보고한다 [Ope26f]: $$R(C_m,K_n)=(m-1)(n-1)+1\qquad(m\ge n\ge3,\ (m,n)\ne(3,3)).$$ 예외값은 $R(C_3,K_3)=6$이며 5가 아니다. 트리 때처럼 하한은 바로 나온다. $K_{m-1}$의 서로소인 빨간 복사본 $n-1$개를 잡고 그 사이의 edge를 모두 파랑으로 칠한다. 빨간 cycle은 한 조각 안에 갇히는데 그 조각은 $C_m$을 담기에 너무 작고, 파란 clique는 각 조각에 많아야 한 점을 가진다. 어려운 주장은 이 범위에서 점 하나를 더하면 항상 충분하다는 것이다. 예컨대 공식은 $R(C_4,K_3)=7$을 준다.

저장소는 위 전체 범위의 Lean 형식화를 보고한다. 이 결과는 8.9절의 검증 관례에 따라 최근의 프리프린트 결과로 기록하며, 그 증명은 이 과목에 필요하지 않다. 제한 $m\ge n$은 명제의 일부이므로 빼면 안 된다.`, sec('§9.3', 102), { uses: ['thm-9.6', 'ex-9.2'] });
ent('def-9.7', 'definition', 'Definition 9.7', 'hypergraph Ramsey number',
  R`**$r$-uniform hypergraph**는 edge가 vertex $r$개짜리 집합인 hypergraph다. 양의 정수 $p_1,\dots,p_k$에 대해 $R(p_1,\dots,p_k;r)$은 $\binom{[N]}{r}$의 모든 $k$-색칠이, 어떤 $i$에 대해 그 $r$-부분집합이 모두 색 $i$인 vertex $p_i$개의 집합을 담는 가장 작은 $N$이다.`, sec('§9.4', 102), {
  notes: R`이런 집합을 색 $i$에 대해 **단색**(homogeneous)이라 한다. $R(p,q;2)=R(p,q)$이다.` });
ent('thm-9.8', 'theorem', 'Theorem 9.8', 'Ramsey, 1930',
  R`고정된 양의 매개변수를 어떻게 고르든 수 $R(p_1,\dots,p_k;r)$이 존재한다.`, sec('§9.4', 102), {
  uses: ['def-9.7'],
  proof: steps(
    { md: R`먼저 두 색을 생각한다. $r=1$인 경우는 비둘기집 원리다.`, why: R`점 $p+q-1$개를 두 색으로 칠하면 빨강이 $p$개 이상이거나 파랑이 $q$개 이상이다. 그래서 $R(p,q;1)=p+q-1$이다.` },
    { md: R`$r>1$이면 $r$에 더해 $p+q$에 대해서도 귀납한다. $p<r$ 또는 $q<r$이면 해당 집합에 $r$-부분집합이 없어 공허하게 단색이다. 그렇지 않으면 $$p'=R(p-1,q;r),\qquad q'=R(p,q-1;r),\qquad N=1+R(p',q';r-1)$$로 둔다.`, why: R`$p',q'$는 $p+q$에 대한 귀납 가정으로, $R(p',q';r-1)$은 $r$에 대한 귀납 가정으로 존재한다.` },
    R`$N$-집합 $S$에서 $x$를 하나 고른다. 각 $(r-1)$-집합 $A\subseteq S\setminus\{x\}$를 $A\cup\{x\}$의 색으로 칠한다(유도 색칠). 그러면 이 유도 색칠에서 빨강인 크기 $p'$의 집합 $U$가 있거나, 파랑인 크기 $q'$의 집합이 있다.`,
    { md: R`첫째 경우, $U$ 안의 원래 색칠은 빨간 단색 $(p-1)$-집합을 담거나(이것은 $x$를 더해 늘어난다) 파란 단색 $q$-집합을 담는다. 둘째 경우는 대칭이다.`, why: R`$|U|=p'=R(p-1,q;r)$이다. $W\subseteq U$가 빨간 단색 $(p-1)$-집합이면, $W\cup\{x\}$의 $r$-부분집합 가운데 $x$를 포함하는 것은 $A\cup\{x\}$ ($A\subseteq W$) 꼴이라 유도 색칠에 의해 빨강이고, 나머지는 $W$ 안에 있어 빨강이다.` },
    { md: R`색이 더 많으면 $k$에 대한 귀납법으로 $M=R(p_2,\dots,p_k;r)$로 둔다. 색 1을 빨강, 나머지 모든 색을 파랑으로 보고 목표 $p_1,M$으로 두 색 정리를 적용한다. 파랑 단색인 $M$-집합은 $M$의 선택에 의해 필요한 단색 부분집합을 가진다.`, why: R`그 $M$-집합의 $r$-부분집합은 색 $2,\dots,k$만 쓰므로, $M$의 정의에 의해 어떤 $i\ge2$에 대해 색 $i$ 단색인 $p_i$-집합이 들어 있다.` },
  ) });
ent('def-ch9-convex', 'definition', 'Definition', 'convex position',
  R`평면의 점 집합이 **convex position**에 있다는 것은 모든 점이 그 볼록 껍질의 vertex이라는 뜻이다.`, sec('§9.5', 103));
ent('thm-9.9', 'theorem', 'Theorem 9.9', 'Erdős–Szekeres, 1935 (행복한 결말 정리)',
  R`모든 $m$에 대해 $N(m)$이 있어서, 세 점이 한 직선 위에 있지 않은 평면의 점 $N(m)$개는 convex position에 있는 점 $m$개를 담는다.`, sec('§9.5', 103), {
  uses: ['def-ch9-convex', 'thm-9.8'],
  proof: steps(
    { md: R`임의의 다섯 점 가운데 넷은 볼록 사각형을 이룬다. 볼록 껍질의 vertex가 넷 이상이면 그중 넷을 고른다.`, why: R`볼록 다각형의 vertex들은 convex position에 있다.` },
    { md: R`그렇지 않으면 껍질은 삼각형 $ABC$이고 안에 점 $p,q$가 있다. $p$에서 $A,B,C$로 가는 세 선분이 삼각형을 나누므로, $q$가 $ABp$ 안에 놓이도록 이름을 붙인다. 선분 $Cq$는 $Ap$나 $Bp$를 건너 이 작은 삼각형으로 들어간다. 이렇게 엇갈리는 두 선분은 볼록 사각형의 대각선이고, vertex는 각각 $A,p,C,q$ 또는 $B,p,C,q$이다.`, why: R`$C$는 삼각형 $ABp$ 밖에, $q$는 안에 있으므로 $Cq$는 그 경계를 건넌다. $AB$는 껍질의 변이라 $C$와 $q$가 같은 쪽에 있으므로 $AB$는 건너지 않는다. 두 선분이 서로의 내부에서 엇갈리면 네 끝점은 convex position에 있다.` },
    R`$m\le3$인 경우는 자명하다. $m\ge4$이면 각 4-집합을 convex position에 있으면 빨강, 아니면 파랑으로 칠한다. $N=R(m,5;4)$로 둔다. 앞의 관찰에 의해 파랑 단색인 5-집합은 없으므로 빨강 단색인 $m$-집합이 있다.`,
    { md: R`이 $m$개 점 중 하나가 나머지의 볼록 껍질 안에 있다면, 그 껍질을 triangulation한 한 삼각형 안에 놓여 convex position이 아닌 4-집합을 만든다. 따라서 $m$개 점은 모두 convex position에 있다.`, why: R`세 점이 한 직선 위에 있지 않으므로 그 점은 삼각형의 변 위에 있지 않고 안쪽에 있다. 그러면 삼각형의 세 vertex와 그 점은 convex position이 아니다(파랑).` },
  ) });
ent('rem-ch9-es-bounds', 'remark', 'Remark', '$ES(m)$의 크기',
  R`$ES(m)$을 가능한 가장 작은 $N(m)$이라 하면 $m\ge3$에 대해 $$2^{m-2}+1\le ES(m)\le 2^{\,m+O(\sqrt{m\log m})}.$$ Erdős와 Szekeres는 1935년에 하한이 정확한 값이라고 추측했고, 그에 맞는 구성은 1961년의 그들의 것이다. Suk이 상한 $2^{m+o(m)}$을 증명했다 [Suk17]. 위의 정밀한 오차항은 [HMPT20]을 보라.`, sec('§9.5', 103), { uses: ['thm-9.9'] });

/* ───────────────────────── figures ───────────────────────── */
// colour helpers for graph kind: red solid, blue dashed
const gE = (a, b, col, o = {}) => Object.assign({ id: `${a}-${b}`, from: a, to: b }, col === 'r' ? RED : BLUE, o);

// 1. R(3,3) ≤ 6 on a concrete coloring of K6
const k6ids = ['v', 'v1', 'v2', 'v3', 'v4', 'v5'];
const k6col = { 'v-v1': 'r', 'v-v2': 'r', 'v-v3': 'r', 'v-v4': 'b', 'v-v5': 'b', 'v1-v2': 'r', 'v1-v3': 'b', 'v2-v3': 'b',
  'v1-v4': 'b', 'v1-v5': 'r', 'v2-v4': 'r', 'v2-v5': 'b', 'v3-v4': 'r', 'v3-v5': 'b', 'v4-v5': 'r' };
const figR33 = {
  kind: 'graph', layout: 'given', aspect: 1.1,
  vertices: k6ids.map((id, k) => ({ id, at: pol(1, 90 - 60 * k), label: id === 'v' ? '$v$' : `$v_${id[1]}$` })),
  edges: Object.entries(k6col).map(([k, c]) => { const [a, b] = k.split('-'); return gE(a, b, c); }),
  sets: { star: ['v-v1', 'v-v2', 'v-v3', 'v-v4', 'v-v5'], red3: ['v-v1', 'v-v2', 'v-v3'], inner: ['v1-v2', 'v1-v3', 'v2-v3'] },
  frames: [
    { caption: R`$K_6$의 edge 15개를 빨강(실선)과 파랑(점선)으로 칠했다. 단색 삼각형을 찾아보자.` },
    { caption: R`$v$에서 뻗은 edge 다섯 개를 두 색으로 칠하면 비둘기집 원리에 따라 적어도 세 개는 같은 색이다. 그림에서는 $vv_1,vv_2,vv_3$이 모두 빨간색이다.`, focus: ['star'], highlight: { red: ['red3'] } },
    { caption: R`이제 $v_1,v_2,v_3$ 사이의 세 edge만 보면 된다.`, focus: ['red3', 'inner'], highlight: { red: ['red3'] } },
    { caption: R`그림의 $v_1v_2$처럼 빨간 edge가 하나라도 있으면 그 양 끝점과 $v$가 **빨간 삼각형**을 이룬다.`, focus: ['red3', 'inner'], highlight: { red: ['v-v1', 'v-v2', 'v1-v2'] } },
    { caption: R`세 edge가 모두 파란색이면 $v_1v_2v_3$이 **파란 삼각형**을 이룬다. 어느 경우든 단색 삼각형이 생긴다.`, focus: ['red3', 'inner'], style: { 'v1-v2': { color: 'blue', dash: true } }, highlight: { blue: ['inner'] } },
  ],
};

// 2. K5 with red C5 and blue C5 (lower bound)
const k5 = [0, 1, 2, 3, 4].map(i => ({ id: 'w' + i, at: pol(1, 90 + 72 * i), label: String(i + 1) }));
const k5E = [];
for (let i = 0; i < 5; i++) { k5E.push(gE('w' + i, 'w' + ((i + 1) % 5), 'r')); }
for (let i = 0; i < 5; i++) { k5E.push(gE('w' + i, 'w' + ((i + 2) % 5), 'b')); }
const figC5 = {
  kind: 'graph', layout: 'given', aspect: 1.1, vertices: k5, edges: k5E,
  sets: { red: k5E.filter(e => e.color === 'red').map(e => e.id), blue: k5E.filter(e => e.color === 'blue').map(e => e.id) },
  frames: [
    { caption: R`$K_5$를 오각형으로 그린 뒤 바깥쪽 다섯 변은 빨강으로, 안쪽 대각선은 파랑으로 칠한다.` },
    { caption: R`빨간 edge만 남기면 5-cycle이므로 삼각형이 없다.`, hide: ['blue'] },
    { caption: R`파란 edge도 별 모양의 5-cycle을 이룬다. 선이 교차하는 곳은 vertex가 아니므로 여기에도 삼각형이 없다.`, hide: ['red'] },
    { caption: R`세 vertex $1,2,3$을 잇는 edge 중 두 개는 빨간색이고 하나는 파란색이다. 어떤 세 vertex를 골라도 두 색이 모두 나타난다.`, focus: ['w0-w1', 'w1-w2', 'w0-w2'], highlight: { red: ['w0-w1', 'w1-w2'], blue: ['w0-w2'] } },
    { caption: R`vertex 다섯 개로는 단색 삼각형을 보장할 수 없으므로 $R(3,3)>5$이다. 앞에서 여섯 개면 충분함을 보였으므로 $R(3,3)=6$이다.` },
  ],
};

// 3. The split at v (opener of the recurrence page): general picture
const vS = [-2, 0];
const cA = [1, 1.05], cB = [1, -1.15];
const aPts = [165, 100, 35, 280].map((g, i) => add(cA, [r3(0.75 * 1.15 * Math.cos(g * Math.PI / 180)), r3(0.6 * 0.72 * Math.sin(g * Math.PI / 180))]));
const bPts = [175, 55, 300].map(g => add(cB, [r3(0.7 * 0.95 * Math.cos(g * Math.PI / 180)), r3(0.6 * 0.62 * Math.sin(g * Math.PI / 180))]));
const figSplit = {
  kind: 'plane', view: [-2.6, 4.4, -2.05, 2.05], axes: false,
  elements: [
    F('blobA', ell(cA, 1.15, 0.72), { color: 'red', opacity: 0.5 }),
    F('blobB', ell(cB, 0.95, 0.62), { color: 'blue', opacity: 0.5 }),
    ...aPts.map((p, i) => S('vA' + i, 'v', 'a' + i, RED)),
    ...bPts.map((p, i) => S('vB' + i, 'v', 'b' + i, BLUE)),
    S('kA01', 'a0', 'a1', Object.assign({ hidden: true }, RED)), S('kA12', 'a1', 'a2', Object.assign({ hidden: true }, RED)), S('kA02', 'a0', 'a2', Object.assign({ hidden: true }, RED)),
    S('kB01', 'b0', 'b1', Object.assign({ hidden: true }, BLUE)),
    P('v', vS, '$v$', { color: 'ink', size: 6, labelPos: 'w' }),
    ...aPts.map((p, i) => P('a' + i, p, '')),
    ...bPts.map((p, i) => P('b' + i, p, '')),
    T('lA', [2.75, 1.55], '$A$: 빨간 이웃', { hidden: true }), T('lB', [2.6, -0.6], '$B$: 파란 이웃', { hidden: true }),
    T('cA', [2.75, 1.05], '$|A|\\ge R(p-1,q)$?', { hidden: true }), T('cB', [2.6, -1.1], '$|B|\\ge R(p,q-1)$?', { hidden: true }),
  ],
  sets: {
    vA: aPts.map((_, i) => 'vA' + i), vB: bPts.map((_, i) => 'vB' + i), kA: ['kA01', 'kA12', 'kA02'],
    blobs: ['blobA', 'blobB'], names: ['lA', 'lB'], conds: ['cA', 'cB'],
  },
  frames: [
    { caption: R`다음과 같이 $N$을 정하고, complete graph $K_N$의 edge를 빨강과 파랑으로 칠하자. $$N=R(p-1,q)+R(p,q-1)$$ vertex 하나를 골라 $v$라고 하자.`, hide: ['vA', 'vB', 'blobs'] },
    { caption: R`$v$와 빨간 edge로 이어진 vertex들을 $A$에, 파란 edge로 이어진 vertex들을 $B$에 모은다. 그러면 $v$를 제외한 $N-1$개의 vertex가 두 집합에 나뉘어 들어간다.`, show: ['names'] },
    { caption: R`만약 $|A|<R(p-1,q)$이고 $|B|<R(p,q-1)$이라면, 두 집합의 vertex를 모두 합쳐도 많아야 $N-2$개다. 실제로는 $N-1$개이므로 다음 두 조건 중 적어도 하나가 성립한다. $$|A|\ge R(p-1,q)\quad\text{또는}\quad |B|\ge R(p,q-1).$$`, show: ['names', 'conds'] },
    { caption: R`먼저 $|A|\ge R(p-1,q)$인 경우를 보자. 귀납 가정에 따라 $A$ 안에는 빨간 $K_{p-1}$이나 파란 $K_q$가 있다. 파란 $K_q$를 찾았다면 이미 원하는 결론을 얻었다.`, show: ['names', 'kA'], highlight: { red: ['kA'] } },
    { caption: R`그림처럼 $p=4$라면 빨간 삼각형에 $v$를 더해 빨간 $K_4$를 만들 수 있다. 일반적으로도 $v$는 $A$의 모든 vertex와 빨간 edge로 이어져 있으므로, 빨간 $K_{p-1}$에 $v$를 더하면 **빨간 $K_p$**가 된다.`, show: ['names', 'kA'], highlight: { red: ['kA', 'vA0', 'vA1', 'vA2'] }, focus: ['kA', 'vA0', 'vA1', 'vA2', 'v'] },
    { caption: R`$|B|\ge R(p,q-1)$이면 $B$ 안에 빨간 $K_p$나 파란 $K_{q-1}$이 있다. 후자의 경우에는 $v$를 더하면 **파란 $K_q$**가 된다. 그림에서는 $q=3$이므로 파란 edge 하나와 $v$가 파란 삼각형을 이룬다.`, show: ['names', 'kB01'], highlight: { blue: ['kB01', 'vB0', 'vB1'] }, focus: ['kB01', 'vB0', 'vB1', 'v'] },
  ],
};

// 4. boundary values R(2,q)=q, shown for q=4
const qv = [0, 1, 2, 3].map(i => ({ id: 'q' + i, at: pol(1, 135 - 90 * i) }));
const qE = [];
for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) qE.push(gE('q' + i, 'q' + j, 'b'));
const figBase = {
  kind: 'graph', layout: 'given', vertexShape: 'dot', vertices: qv, edges: qE, compare: true,
  frames: [
    { caption: R`$K_3$의 edge를 모두 파랑으로 칠하면 빨간 $K_2$도 파란 $K_4$도 없다. 따라서 $R(2,4)>3$이다.`, hide: ['q3'] },
    { caption: R`$K_4$에 빨간 edge가 하나라도 있으면 그 edge의 양 끝점이 빨간 $K_2$를 이룬다.`, style: { 'q0-q1': { color: 'red', dash: false } }, highlight: { red: ['q0-q1'] } },
    { caption: R`빨간 edge가 없으면 $K_4$ 전체가 파란 $K_4$가 된다. 따라서 $R(2,4)=4$이다.`, highlight: { blue: qE.map(e => e.id) } },
  ],
};

// 5. pigeonhole step of the recurrence as a formula
const figPigeon = {
  kind: 'formula',
  parts: [{ id: 'L', tex: '|A|+|B|' }, { id: 'rel', tex: '=' }, { id: 'Rr', tex: 'N-1' }],
  frames: [
    { caption: R`$v$를 제외한 vertex는 모두 $A$와 $B$ 중 정확히 한 곳에 속한다.` },
    { caption: R`$N$을 풀어 쓴다.`, labels: { Rr: 'R(p-1,q)+R(p,q-1)-1' }, highlight: ['Rr'] },
    { caption: R`두 집합 모두 필요한 크기에 못 미친다고 가정하자. 즉 $|A|\le R(p-1,q)-1$이고 $|B|\le R(p,q-1)-1$이라고 하자.`, labels: { rel: R`\le`, Rr: R`\bigl(R(p-1,q)-1\bigr)+\bigl(R(p,q-1)-1\bigr)` }, highlight: ['rel', 'Rr'] },
    { caption: R`그러면 두 집합의 크기를 더해도 $N-2$ 이하이므로 $N-1$과 모순이다. 따라서 $|A|\ge R(p-1,q)$ 또는 $|B|\ge R(p,q-1)$이다.`, labels: { rel: R`\le`, Rr: 'N-2' }, highlight: ['rel', 'Rr'] },
  ],
};

// 6–7. concrete p=4, q=3: N = R(3,3)+R(4,2) = 6+4 = 10
const vC = [-1.9, -0.25];
const cA6 = [1.2, 0.95], cB3 = [1.2, -1.45];
const a6 = [0, 1, 2, 3, 4, 5].map(k => add(cA6, pol(0.72, 90 - 60 * k)));
const b3 = [0, 1, 2].map(k => add(cB3, pol(0.42, 150 - 120 * k)));
const a6map = { v: 'a0', v1: 'a1', v2: 'a2', v3: 'a3', v4: 'a4', v5: 'a5' };
const a6E = Object.entries(k6col).map(([k, c]) => { const [x, y] = k.split('-'); const a = a6map[x], b = a6map[y]; return S(`${a}${b}`, a, b, Object.assign({ hidden: true }, c === 'r' ? RED : BLUE, { width: 1.6 })); });
const figAcase = {
  kind: 'plane', view: [-2.45, 2.55, -2.15, 2.15], axes: false,
  elements: [
    F('blobA', ell(cA6, 1.02, 1.0), { color: 'red', opacity: 0.45 }),
    F('blobB', ell(cB3, 0.72, 0.62), { color: 'blue', opacity: 0.45 }),
    ...a6.map((p, i) => S('vA' + i, 'v', 'a' + i, Object.assign({}, RED, { width: 1.5 }))),
    ...b3.map((p, i) => S('vB' + i, 'v', 'b' + i, Object.assign({}, BLUE, { width: 1.5 }))),
    ...a6E,
    P('v', vC, '$v$', { color: 'ink', size: 6, labelPos: 'w' }),
    ...a6.map((p, i) => P('a' + i, p, `$a_${i}$`, { size: 4, labelPos: pol(1, 90 - 60 * i)[1] > 0.1 ? 'n' : (pol(1, 90 - 60 * i)[1] < -0.1 ? 's' : 'e') })),
    ...b3.map((p, i) => P('b' + i, p, '', { size: 4 })),
    T('lA', [1.2, 2.1], '$|A|=6$'), T('lB', [2.25, -1.45], '$|B|=3$'),
  ],
  sets: {
    inA: a6E.map(e => e.id), red3: ['a0a1', 'a1a2', 'a0a2'], blue3: ['a2a3', 'a2a5', 'a3a5'],
  },
  frames: [
    { caption: R`$p=4,q=3$인 경우에는 $N=R(3,3)+R(4,2)=6+4=10$이다. 그림에서 $v$의 빨간 이웃은 여섯 개이고 파란 이웃은 세 개다.` },
    { caption: R`$|A|=6\ge R(3,3)$이므로 예 9.2에 따라 $A$ 안에는 단색 삼각형이 있다.`, show: ['inA'] },
    { caption: R`여기서는 빨간 삼각형 $a_0a_1a_2$가 있다.`, show: ['inA'], highlight: { red: ['red3'] }, focus: ['red3'] },
    { caption: R`$v$에서 $a_0,a_1,a_2$로 가는 edge도 빨강이므로 넷이 **빨간 $K_4$**를 이룬다.`, show: ['inA'], highlight: { red: ['red3', 'vA0', 'vA1', 'vA2'] }, focus: ['red3', 'vA0', 'vA1', 'vA2', 'v'] },
    { caption: R`그림에는 파란 삼각형 $a_2a_3a_5$도 있다. 이 삼각형만으로도 파란 $K_3=K_q$를 찾은 셈이다.`, show: ['inA'], highlight: { blue: ['blue3'] }, focus: ['blue3'] },
  ],
};
const cA5 = [1.15, 1.0], cB4 = [1.15, -1.25];
const a5 = [0, 1, 2, 3, 4].map(k => add(cA5, pol(0.6, 90 - 72 * k)));
const b4 = [0, 1, 2, 3].map(k => add(cB4, pol(0.5, 135 - 90 * k)));
const bInt = [];
for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) bInt.push(S(`b${i}b${j}`, 'b' + i, 'b' + j, Object.assign({}, i === 0 && j === 1 ? BLUE : RED, { width: 1.8 })));
const figBcase = {
  kind: 'plane', view: [-2.45, 2.55, -2.1, 2.05], axes: false,
  elements: [
    F('blobA', ell(cA5, 0.9, 0.85), { color: 'red', opacity: 0.45 }),
    F('blobB', ell(cB4, 0.85, 0.78), { color: 'blue', opacity: 0.45 }),
    ...a5.map((p, i) => S('vA' + i, 'v', 'a' + i, Object.assign({}, RED, { width: 1.5 }))),
    ...b4.map((p, i) => S('vB' + i, 'v', 'b' + i, Object.assign({}, BLUE, { width: 1.5 }))),
    ...bInt.map(e => Object.assign(e, { hidden: true })),
    P('v', vC, '$v$', { color: 'ink', size: 6, labelPos: 'w' }),
    ...a5.map((p, i) => P('a' + i, p, '', { size: 4 })),
    ...b4.map((p, i) => P('b' + i, p, `$b_${i}$`, { size: 4, labelPos: ['nw', 'ne', 'se', 'sw'][i] })),
    T('lA', [2.3, 1.0], '$|A|=5$'), T('lB', [2.3, -1.25], '$|B|=4$'),
  ],
  sets: { inB: bInt.map(e => e.id), redB: bInt.map(e => e.id).filter(id => id !== 'b0b1') },
  frames: [
    { caption: R`이번엔 $|A|=5<R(3,3)$이므로 $|B|=4\ge R(4,2)=4$이다.`, highlight: { blue: ['blobB'] } },
    { caption: R`$B$ 안에 파란 edge $b_0b_1$이 있다면 두 끝점과 $v$가 **파란 삼각형**을 이룬다. 이것이 찾으려던 파란 $K_q$다.`, show: ['inB'], highlight: { blue: ['b0b1', 'vB0', 'vB1'] }, focus: ['b0b1', 'vB0', 'vB1', 'v'] },
    { caption: R`$B$ 안의 edge가 모두 빨간색이면 $B$ 자체가 **빨간 $K_4=K_p$**가 된다.`, show: ['inB'], style: { b0b1: { color: 'red', dash: false } }, highlight: { red: ['inB'] }, focus: ['inB'] },
  ],
};

// 8. Pascal table of the binomial bounds
const pq = [2, 3, 4, 5, 6];
const figPascal = {
  kind: 'matrix', grid: true,
  rows: pq.map(p => pq.map(q => binom(p + q - 2, p - 1))),
  rowLabels: pq.map(p => `p=${p}`), colLabels: pq.map(q => `q=${q}`),
  frames: [
    { caption: R`표의 각 칸 $(p,q)$에 Ramsey number의 상한 $\binom{p+q-2}{p-1}$을 적었다.` },
    { caption: R`첫 행과 첫 열에는 각각 정확한 값인 $R(2,q)=q$과 $R(p,2)=p$을 적는다.`, highlight: { accent: ['r1c1', 'r1c2', 'r1c3', 'r1c4', 'r1c5', 'r2c1', 'r3c1', 'r4c1', 'r5c1'] } },
    { caption: R`점화식 $R(p,q)\le R(p-1,q)+R(p,q-1)$에 따라 바로 위 칸과 왼쪽 칸을 더한다. $(3,3)$의 경우 상한은 $3+3=6$이고, 실제로 $R(3,3)=6$이다.`, highlight: { accent: ['r2c2'], blue: ['r1c2', 'r2c1'] } },
    { caption: R`$(4,4)$에서도 같은 방법으로 $10+10=20$을 얻는다. 파스칼 삼각형과 같은 규칙으로 더하므로 각 칸에 이항계수가 들어간다.`, highlight: { accent: ['r3c3'], blue: ['r2c3', 'r3c2'] } },
    { caption: R`대각선 $R(n,n)\le\binom{2n-2}{n-1}$에 적힌 값은 $2,6,20,70,252$이다. 이 값은 $4^n$보다 천천히 증가한다.`, highlight: { accent: ['r1c1', 'r2c2', 'r3c3', 'r4c4', 'r5c5'] } },
  ],
};
const figBinom = {
  kind: 'formula',
  parts: [{ id: 'L', tex: 'R(p,q)' }, { id: 'le', tex: R`\le` }, { id: 'a', tex: 'R(p-1,q)' }, '+', { id: 'b', tex: 'R(p,q-1)' }, { id: 'eq', tex: '' }, { id: 'c', tex: '' }],
  frames: [
    { caption: R`정리 9.3의 점화 부등식에서 출발한다.` },
    { caption: R`첫째 항에 귀납 가정을 적용하면 $(p-1)+q-2=p+q-3$이다.`, labels: { a: R`\binom{p+q-3}{p-2}` }, highlight: ['a'] },
    { caption: R`같은 귀납 가정을 둘째 항에도 적용한다.`, labels: { a: R`\binom{p+q-3}{p-2}`, b: R`\binom{p+q-3}{p-1}` }, highlight: ['b'] },
    { caption: R`파스칼 항등식으로 두 이항계수의 합을 하나의 이항계수로 나타낸다.`, labels: { a: R`\binom{p+q-3}{p-2}`, b: R`\binom{p+q-3}{p-1}`, eq: '=', c: R`\binom{p+q-2}{p-1}` }, highlight: ['c'] },
  ],
};
const figDiag = {
  kind: 'formula',
  parts: [{ id: 'L', tex: 'R(n,n)' }, { id: 'r1', tex: R`\le` }, { id: 'B', tex: R`\binom{2n-2}{n-1}` }, { id: 'r2', tex: R`\le` }, { id: 'S', tex: R`\sum_{k}\binom{2n-2}{k}` }, { id: 'r3', tex: '=' }, { id: 'P', tex: '2^{2n-2}' }, { id: 'r4', tex: '<' }, { id: 'Q', tex: '4^n' }],
  frames: [
    { caption: R`이제 $p=q=n$을 대입한다.`, highlight: ['L', 'B'] },
    { caption: R`이항계수 하나는 한 행 전체의 합보다 작거나 같다.`, highlight: ['S'] },
    { caption: R`그 합은 $2^{2n-2}$이고, 이것은 $4^n=2^{2n}$보다 작다.`, highlight: ['P', 'Q'] },
  ],
};

// 9. Chvátal lower bound: m=4, n=3 (two red triangles, blue K_{3,3})
const chvV = [];
const chvE = [];
['a', 'b'].forEach((s, side) => [90, 210, 330].forEach((g, k) => chvV.push({ id: s + (k + 1), at: add([side ? 1.7 : -1.7, 0], pol(0.85, g)), label: `$${s}_${k + 1}$` })));
[['a1', 'a2'], ['a2', 'a3'], ['a1', 'a3'], ['b1', 'b2'], ['b2', 'b3'], ['b1', 'b3']].forEach(([x, y]) => chvE.push(gE(x, y, 'r')));
['a1', 'a2', 'a3'].forEach(x => ['b1', 'b2', 'b3'].forEach(y => chvE.push(gE(x, y, 'b', { width: 1.4 }))));
const chvRed = chvE.filter(e => e.color === 'red').map(e => e.id), chvBlue = chvE.filter(e => e.color === 'blue').map(e => e.id);
const figChv = {
  kind: 'graph', layout: 'given', aspect: 1.9, vertices: chvV, edges: chvE,
  sets: { red: chvRed, blue: chvBlue },
  frames: [
    { caption: R`$m=4$, $n=3$인 경우를 보자. vertex $(m-1)(n-1)=6$개로 빨간 $K_3$ 두 개를 만들고 두 집합 사이의 edge는 모두 파랑으로 칠한다.` },
    { caption: R`빨간 connected component에는 vertex가 세 개씩만 있다. 앞에서 트리 $T$가 들어갈 수 없었던 것처럼, 길이가 4인 cycle도 들어갈 수 없다.`, hide: ['blue'] },
    { caption: R`파란 edge는 두 집합 사이에만 있으므로 파란 그래프는 bipartite graph다. 따라서 파란 삼각형이 없다.`, hide: ['red'] },
    { caption: R`세 vertex를 고르면 비둘기집 원리에 따라 적어도 둘은 같은 집합에 속한다. 그 둘을 잇는 edge는 빨간색이다.`, focus: ['a1-a2', 'a1-b1', 'a2-b1'], highlight: { red: ['a1-a2'], blue: ['a1-b1', 'a2-b1'] } },
    { caption: R`앞에서 $R(T,K_3)\ge7$임을 보일 때 쓴 색칠이 여기서도 통한다. vertex 여섯 개로는 빨간 4-cycle이나 파란 삼각형이 반드시 생기지는 않는다.` },
  ],
};
// 10. lower bound m=3, n=4: three red K2's, blue K_{2,2,2}
const lbV = [], lbE = [];
[90, 210, 330].forEach((g, k) => [1, -1].forEach((sgn, j) => lbV.push({ id: `c${k}${j}`, at: add(pol(1.15, g), pol(0.38 * sgn, g + 90)) })));
[0, 1, 2].forEach(k => lbE.push(gE(`c${k}0`, `c${k}1`, 'r')));
for (let k = 0; k < 3; k++) for (let l = k + 1; l < 3; l++) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) lbE.push(gE(`c${k}${i}`, `c${l}${j}`, 'b', { width: 1.4 }));
const lbRed = lbE.filter(e => e.color === 'red').map(e => e.id), lbBlue = lbE.filter(e => e.color === 'blue').map(e => e.id);
const fourSet = ['c00', 'c01', 'c10', 'c20'];
const fourEdges = lbE.filter(e => fourSet.includes(e.from) && fourSet.includes(e.to)).map(e => e.id);
const figChvLow = {
  kind: 'graph', layout: 'given', vertexShape: 'dot', aspect: 1.1, vertices: lbV, edges: lbE,
  sets: { red: lbRed, blue: lbBlue },
  frames: [
    { caption: R`일반적으로 $K_{m-1}$을 $n-1$개 만든다. 그림에서는 $m=3$, $n=4$이므로 빨간 $K_2$ 세 개를 만들고 나머지 edge는 파랑으로 칠했다.` },
    { caption: R`빨간 connected component마다 vertex가 두 개뿐이어서 vertex가 세 개인 트리가 들어갈 수 없다.`, hide: ['blue'] },
    { caption: R`파란 edge는 서로 다른 집합 사이에만 있으므로 파란 그래프는 $(n-1)$-subgraph다.`, hide: ['red'] },
    { caption: R`네 vertex를 세 집합에서 고르면 적어도 둘은 같은 집합에 속한다. 그 둘을 잇는 edge가 빨간색이므로 파란 $K_4$는 없다.`, focus: fourEdges, highlight: { red: ['c00-c01'], blue: fourEdges.filter(id => id !== 'c00-c01') } },
  ],
};

// 11. Chvátal upper bound, case 1: x has many blue neighbours (m=4, n=3, N=7)
const xC = [-1.9, 0];
const cY = [0.9, 0];
const yPts = [0, 1, 2, 3].map(k => add(cY, pol(0.62, 45 + 90 * k)));
const others = [[-0.5, 1.55], [-0.5, -1.55]];
const figCase1 = {
  kind: 'plane', view: [-2.45, 2.55, -2.0, 2.0], axes: false,
  elements: [
    F('blob', ell(cY, 1.05, 1.05), { color: 'blue', opacity: 0.45 }),
    ...yPts.map((p, i) => S('xy' + i, 'x', 'y' + i, BLUE)),
    S('yy', 'y1', 'y2', Object.assign({ hidden: true }, BLUE)),
    P('x', xC, '$x$', { color: 'ink', size: 6, labelPos: 'w' }),
    ...yPts.map((p, i) => P('y' + i, p, `$y_${i + 1}$`, { size: 4.5, labelPos: ['ne', 'nw', 'sw', 'se'][i] })),
    ...others.map((p, i) => P('o' + i, p, '', { color: 'gray', size: 4 })),
    T('lb', [0.9, 1.4], '파란 이웃 $\\ge (m-1)(n-2)+1=4$'),
  ],
  frames: [
    { caption: R`$m=4,n=3$, $N=7$인 경우에 어떤 vertex $x$의 파란 이웃이 $(m-1)(n-2)+1=4$개 이상이라고 하자.` },
    { caption: R`귀납 가정에 따라 $4=R(T,K_{n-1})=R(T,K_2)$이다. 따라서 이 이웃들 사이에는 빨간 $T$나 파란 $K_2$가 있다.`, highlight: { blue: ['blob'] } },
    { caption: R`파란 $K_{n-1}$에 $x$를 더하면 **파란 $K_n$**가 된다. 그림에서 처음 고른 파란 clique는 edge $y_2y_3$이다.`, show: ['yy'], highlight: { blue: ['yy', 'xy1', 'xy2'] }, focus: ['yy', 'xy1', 'xy2', 'x'] },
    { caption: R`빨간 $T$를 찾았다면 이미 결론을 얻었다. 이제 모든 vertex에서 파란 이웃의 수가 기준에 못 미치는 경우를 살펴보자.` },
  ],
};
const figRedDeg = {
  kind: 'formula',
  parts: [{ id: 'L', tex: R`\#\{\text{빨간 이웃}\}` }, { id: 'rel', tex: R`\ge` }, { id: 'Rr', tex: '(N-1)-(m-1)(n-2)' }],
  frames: [
    { caption: R`모든 점의 파란 이웃이 $(m-1)(n-2)$개 이하라면, 나머지 이웃은 빨강이다.` },
    { caption: R`$N-1=(m-1)(n-1)$.`, labels: { Rr: '(m-1)(n-1)-(m-1)(n-2)' }, highlight: ['Rr'] },
    { caption: R`곧 빨간 그래프의 minimum degree가 $m-1$ 이상이다.`, labels: { Rr: 'm-1' }, highlight: ['L', 'rel', 'Rr'] },
  ],
};
// 12. greedy embedding of a tree into a graph of minimum degree >= m-1 (m=4)
const hostAt = [0, 1, 2, 3, 4, 5, 6].map(k => add([1.0, 0], pol(1.25, 90 - k * 360 / 7)));
const hostEdges = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0], [0, 3], [1, 5], [2, 6], [4, 0]];
const deg = [0, 1, 2, 3, 4, 5, 6].map(k => hostEdges.filter(e => e.includes(k)).length);
assert(Math.min(...deg) >= 3 && deg[1] === 3, 'host graph degrees');
const tAt = { tc: [-2.3, 0], t1: [-1.5, 0.8], t2: [-1.5, 0], t3: [-1.5, -0.8] };
const figGreedy = {
  kind: 'graph', layout: 'given', vertexShape: 'dot', aspect: 1.6,
  vertices: [
    ...Object.entries(tAt).map(([id, at]) => ({ id, at, label: { tc: '$c$', t1: '$\\ell_1$', t2: '$\\ell_2$', t3: '$\\ell_3$' }[id], color: 'gray' })),
    ...hostAt.map((at, k) => ({ id: 'h' + k, at, label: '' })),
  ],
  edges: [
    ...['t1', 't2', 't3'].map(t => ({ id: 'tc-' + t, from: 'tc', to: t, color: 'gray' })),
    ...hostEdges.map(([a, b]) => Object.assign({ id: `h${a}-h${b}`, from: 'h' + a, to: 'h' + b }, RED)),
  ],
  frames: [
    { caption: R`왼쪽은 vertex가 $m=4$개인 트리 $T$이고, 오른쪽은 모든 vertex의 degree가 $m-1=3$ 이상인 빨간 그래프다.` },
    { caption: R`잎 $\ell_3,\ell_2,\ell_1$을 차례로 떼어 내면 $c$만 남는다. 이번에는 순서를 거슬러 올라가며 $c$를 그림 맨 위의 vertex에 먼저 배치한다.`, highlight: { accent: ['tc', 'h1'] }, labels: { h1: '$c$' } },
    { caption: R`$\ell_1$은 $c$이 놓인 vertex의 이웃 중 아직 쓰지 않은 곳에 놓는다. 이미 배치한 vertex 가운데 $c$와만 이웃하면 된다.`, highlight: { accent: ['tc-t1', 'h0-h1'] }, labels: { h1: '$c$', h0: '$\\ell_1$' } },
    { caption: R`$\ell_2$도 같은 방법으로 배치한다.`, highlight: { accent: ['tc-t2', 'h1-h2'] }, labels: { h1: '$c$', h0: '$\\ell_1$', h2: '$\\ell_2$' } },
    { caption: R`$\ell_3$을 놓을 차례다. $c$이 놓인 vertex의 이웃 세 곳 중 두 곳은 이미 썼다. 사용한 이웃은 $m-1$개보다 적으므로 **빈자리가 남는다**.`, highlight: { accent: ['tc-t3', 'h1-h5'] }, labels: { h1: '$c$', h0: '$\\ell_1$', h2: '$\\ell_2$', h5: '$\\ell_3$' } },
  ],
};

// 13. cycle–clique: the (3,3) exception and the general lower bound
const ex4 = [[-0.9, 0.55], [-0.9, -0.55], [0.9, 0.55], [0.9, -0.55]];
const figExcept = {
  kind: 'graph', layout: 'given', vertexShape: 'dot', aspect: 1.1, compare: true,
  vertices: [...ex4.map((at, i) => ({ id: 'e' + i, at, hidden: true })), ...k5.map(v => Object.assign({}, v, { label: '' }))],
  edges: [
    gE('e0', 'e1', 'r', { hidden: true }), gE('e2', 'e3', 'r', { hidden: true }),
    ...[['e0', 'e2'], ['e0', 'e3'], ['e1', 'e2'], ['e1', 'e3']].map(([a, b]) => gE(a, b, 'b', { hidden: true })),
    ...k5E,
  ],
  sets: { four: ['e0', 'e1', 'e2', 'e3', 'e0-e1', 'e2-e3', 'e0-e2', 'e0-e3', 'e1-e2', 'e1-e3'], five: [...k5.map(v => v.id)] },
  frames: [
    { caption: R`$m=n=3$에서 앞의 방법을 적용하면 빨간 $K_2$ 두 개를 만들고 그 사이를 파랑으로 칠한다. vertex가 네 개이므로 공식에 대입한 값은 5다.`, show: ['four'], hide: ['five'] },
    { caption: R`그런데 예 9.2의 오각형처럼 칠하면 vertex가 다섯 개여도 빨간 $C_3$과 파란 $K_3$을 모두 피할 수 있다. 실제로 $R(C_3,K_3)=6$이므로 공식의 예외가 된다.` },
  ],
};

// 14. hypergraph: derived coloring for r = 3
const xH = [0, 1.75];
const hp = [205, 240, 270, 300, 335].map(g => add([0, 0.35], pol(1.55, g)));
const hn = ['a', 'b', 'c', 'd', 'e'];
const hpt = Object.fromEntries(hn.map((n, i) => [n, hp[i]]));
const dcol = { ab: 'r', ac: 'r', bc: 'r', ad: 'b', ae: 'r', bd: 'r', be: 'b', cd: 'b', ce: 'b', de: 'r' };
const figDerived = {
  kind: 'plane', view: [-2.0, 2.0, -1.65, 2.15], axes: false,
  elements: [
    F('Tab', [xH, hpt.a, hpt.b], { color: 'red', opacity: 0.35, hidden: true }),
    F('Tcd', [xH, hpt.c, hpt.d], { color: 'blue', opacity: 0.35, hidden: true }),
    ...Object.entries(dcol).map(([k, c]) => S('d' + k, k[0], k[1], Object.assign({ hidden: true }, c === 'r' ? RED : BLUE))),
    P('x', xH, '$x$', { color: 'ink', size: 6, labelPos: 'n' }),
    ...hn.map((n, i) => P(n, hp[i], `$${n}$`, { labelPos: ['w', 'sw', 's', 'se', 'e'][i] })),
  ],
  sets: { allD: Object.keys(dcol).map(k => 'd' + k), U: ['dab', 'dac', 'dbc'] },
  frames: [
    { caption: R`$r=3$이면 세 점을 고를 때마다 그 세 점에 색이 하나씩 정해져 있다. 이 중 한 점 $x$를 고정하자.` },
    { caption: R`$\{x,a,b\}$가 빨강이면 쌍 $ab$를 빨강으로 칠한다.`, show: ['Tab', 'dab'], highlight: { red: ['dab'] } },
    { caption: R`마찬가지로 $\{x,c,d\}$가 파란색이면 $cd$도 파랑으로 칠한다.`, show: ['Tcd', 'dab', 'dcd'], highlight: { blue: ['dcd'] } },
    { caption: R`모든 쌍을 이렇게 칠하면 $S\setminus\{x\}$ 위의 **complete graph의 edge coloring**을 얻는다. 이 유도 색칠에서는 한 번에 고르는 점의 수 $r$이 하나 줄어든다.`, show: ['allD'] },
    { caption: R`$r-1$에 대한 귀납 가정을 적용해 유도 색칠에서 빨간 단색 집합 $U$이나 파란 단색 집합을 찾는다. 그림의 빨간 집합은 $\{a,b,c\}$이다. $r=2$이면 정리 9.3에서 이웃을 두 색으로 나누던 과정과 같다.`, show: ['allD'], highlight: { red: ['U'] }, focus: ['U'] },
  ],
};
const xE = [0, 1.75];
const uP = { u1: [-1.35, -0.45], u2: [-0.45, -1.05], u3: [0.55, -1.0], u4: [1.4, -0.35] };
const figExtend = {
  kind: 'plane', view: [-2.0, 2.0, -1.55, 2.15], axes: false,
  elements: [
    ...[['u1', 'u2'], ['u1', 'u3'], ['u2', 'u3']].map(([a, b]) => F(`T${a}${b}`, [xE, uP[a], uP[b]], { color: 'red', opacity: 0.22, hidden: true })),
    F('Tw', [uP.u1, uP.u2, uP.u3], { color: 'red', opacity: 0.5, hidden: true }),
    ...[['u1', 'u2'], ['u1', 'u3'], ['u1', 'u4'], ['u2', 'u3'], ['u2', 'u4'], ['u3', 'u4']].map(([a, b]) => S(`d${a}${b}`, a, b, RED)),
    P('x', xE, '$x$', { color: 'ink', size: 6, labelPos: 'n' }),
    ...Object.entries(uP).map(([id, at], i) => P(id, at, `$u_${i + 1}$`, { labelPos: ['w', 's', 's', 'e'][i] })),
    T('lU', [0, -1.4], '$U$: 유도 색칠에서 빨강'),
  ],
  sets: { withX: ['Tu1u2', 'Tu1u3', 'Tu2u3'] },
  frames: [
    { caption: R`유도 색칠에서 $U$의 모든 쌍이 빨간색이다. 원래 색칠에서는 $x$와 $U$의 두 점으로 이루어진 세 원소 집합이 모두 빨간색이라는 뜻이다.` },
    { caption: R`$|U|=R(p-1,q;3)$이다. $U$ 안에서 **원래 색칠**을 살펴보니 크기가 $(p-1)$인 빨간 단색 집합 $W$가 있다고 하자. 그림에서는 $\{u_1,u_2,u_3\}$이고 $p=4$이다.`, show: ['Tw'] },
    { caption: R`$W\cup\{x\}$에서 세 점을 고르자. $x$를 포함하면 유도 색칠의 정의에 따라 빨간색이고, 나머지 $u_1u_2u_3$은 $W$가 단색이므로 빨간색이다. 따라서 **크기가 $p$인 빨간 단색 집합**을 얻는다.`, show: ['Tw', 'withX'], focus: ['Tw', 'withX', 'x', 'u1', 'u2', 'u3'] },
    { caption: R`$U$ 안에서 크기가 $q$인 파란 단색 집합을 찾았다면 이미 결론을 얻었다. 유도 색칠에서 $U$가 파란색인 경우에는 두 색의 역할을 바꾸면 된다.` },
  ],
};
const figPigeon1 = {
  kind: 'plane', view: [-0.6, 4.6, -0.7, 0.9], axes: false,
  elements: [0, 1, 2, 3, 4].map(i => P('z' + i, [i, 0], '', { size: 8, color: ['red', 'blue', 'red', 'blue', 'gray'][i], hidden: i === 4 })),
  frames: [
    { caption: R`$r=1$이면 점에 직접 색을 칠한다. 네 점을 두 개씩 빨강과 파랑으로 나누어 칠하면 같은 색인 세 점을 고를 수 없다.` },
    { caption: R`다섯 번째 점을 빨강으로 칠하면 빨간 점이 세 개가 된다.`, show: ['z4'], style: { z4: { color: 'red' } }, highlight: { red: ['z0', 'z2', 'z4'] } },
    { caption: R`파랑으로 칠하면 파란 점이 세 개가 된다. 따라서 비둘기집 원리에 의해 $R(3,3;1)=5=p+q-1$이다.`, show: ['z4'], style: { z4: { color: 'blue' } }, highlight: { blue: ['z1', 'z3', 'z4'] } },
  ],
};
const figMulti = {
  kind: 'formula',
  parts: [{ id: 'L', tex: R`R(p_1,\dots,p_k;r)` }, { id: 'rel', tex: R`\le` }, { id: 'Rr', tex: R`R(p_1,M;r)` }, { id: 'w', tex: R`,\qquad M=R(p_2,\dots,p_k;r)` }],
  frames: [
    { caption: R`색 $2,\dots,k$를 모두 파랑으로 간주한다. $k$에 대한 귀납 가정에 따라 $M$이 존재한다.`, highlight: ['w'] },
    { caption: R`두 색에 대한 정리를 적용하면 크기가 $p_1$인 색 1의 단색 집합이나 크기가 $M$인 파란 단색 집합이 있다.`, highlight: ['Rr'] },
    { caption: R`크기가 $M$인 이 집합 안에서는 색 $2,\dots,k$만 쓰인다. 따라서 $M$의 정의에 따라 어떤 $i\ge2$에 대해 색 $i$만 나타나는 크기 $p_i$의 집합을 찾을 수 있다.`, highlight: ['L', 'rel', 'Rr'] },
  ],
};

// 15. Happy ending: 4 points can fail, 5 cannot
const A4 = [-1.3, -0.9], B4 = [1.3, -0.9], C4 = [0, 1.3], D4 = [0, -0.15];
const A = [-1.5, -1], B = [1.5, -1], Cc = [0, 1.6], p5 = [0.05, -0.05], q5 = [-0.4, -0.65];
assert(inTri(q5, A, B, p5), 'q inside ABp');
assert(inTri(p5, A, B, Cc) && inTri(q5, A, B, Cc), 'p, q inside ABC');
assert(segX(Cc, q5, A, p5) && !segX(Cc, q5, B, p5), 'Cq crosses Ap only');
const quad = [A, q5, p5, Cc]; // cyclic order: diagonals A–p and q–C
const figES4 = {
  kind: 'plane', view: [-1.85, 1.85, -1.35, 1.95], axes: false, compare: true,
  elements: [
    F('h4', [A4, B4, C4], { color: 'gray', opacity: 0.35, hidden: true }),
    ...[A4, B4, C4, D4].map((p, i) => P('f' + i, p, '', { hidden: true })),
    F('q5', quad, { color: 'green', opacity: 0.5, hidden: true }),
    ...[A, B, Cc, p5, q5].map((p, i) => P('g' + i, p, '', { hidden: true })),
  ],
  sets: { four: ['h4', 'f0', 'f1', 'f2', 'f3'], five: ['q5', 'g0', 'g1', 'g2', 'g3', 'g4'] },
  frames: [
    { caption: R`삼각형의 세 vertex와 그 안의 점 하나는 볼록 사각형을 이루지 않는다. 따라서 $ES(4)>4$이다.`, show: ['four'] },
    { caption: R`일반 위치의 다섯 점 중에는 그림에서 초록색으로 표시한 것처럼 볼록 사각형을 이루는 네 점이 반드시 있다. 따라서 $ES(4)=5=2^{4-2}+1$이다.`, show: ['five'] },
  ],
};
const c1 = [[-1.3, -0.9], [1.3, -1.0], [1.2, 1.0], [-1.1, 1.1], [0.1, 0.1]];
assert(inTri(c1[4], c1[0], c1[1], c1[2]) || inTri(c1[4], c1[0], c1[2], c1[3]), 'c1 interior point');
const figFive = {
  kind: 'plane', view: [-1.9, 1.9, -1.4, 1.95], axes: false,
  elements: [
    F('hull1', c1.slice(0, 4), { color: 'green', opacity: 0.45, hidden: true }),
    ...c1.map((p, i) => P('k' + i, p, '', { hidden: true })),
    F('ABp', [A, B, p5], { color: 'accent', opacity: 0.35, hidden: true }),
    F('quad', quad, { color: 'green', opacity: 0.5, hidden: true }),
    F('hull2', [A, B, Cc], { color: 'gray', opacity: 0.2, hidden: true }),
    S('pA', 'p', 'A', { hidden: true }), S('pB', 'p', 'B', { hidden: true }), S('pC', 'p', 'C', { hidden: true }),
    S('Cq', 'C', 'q', { hidden: true, color: 'accent', width: 2.4 }),
    ...[['A', A, 'sw'], ['B', B, 'se'], ['C', Cc, 'n'], ['p', p5, 'e'], ['q', q5, 's']].map(([id, at, lp]) => P(id, at, `$${id}$`, { labelPos: lp, hidden: true })),
  ],
  sets: {
    one: ['hull1', 'k0', 'k1', 'k2', 'k3', 'k4'],
    two: ['hull2', 'A', 'B', 'C', 'p', 'q'], spokes: ['pA', 'pB', 'pC'],
  },
  frames: [
    { caption: R`볼록 껍질의 vertex가 넷 이상이면, 그중 넷이 곧 볼록 사각형(초록)이다.`, show: ['one'] },
    { caption: R`아니면 껍질은 삼각형 $ABC$이고 안에 두 점 $p,q$가 있다.`, show: ['two'] },
    { caption: R`$p$에서 $A,B,C$로 선분을 그으면 삼각형이 세 부분으로 나뉜다. 그중 $q$가 들어 있는 삼각형을 $ABp$라 하자.`, show: ['two', 'spokes', 'ABp'] },
    { caption: R`$C$는 $ABp$ 밖에 있고 $q$는 그 안에 있다. 따라서 선분 $Cq$는 $Ap$나 $Bp$와 만난다. 그림에서는 $Ap$와 만난다.`, show: ['two', 'spokes', 'ABp', 'Cq'], highlight: { accent: ['Cq', 'pA'] } },
    { caption: R`서로 교차하는 두 선분을 대각선으로 하는 볼록 사각형이 생긴다. 따라서 네 점 $A,p,C,q$는 convex position에 있다.`, show: ['two', 'quad', 'Cq', 'pA'], highlight: { accent: ['Cq', 'pA'] } },
  ],
};
// 16. the interior point forces a non-convex 4-set
const Pq = [[-1.4, -0.9], [1.3, -1.1], [1.4, 0.9], [-1.0, 1.2]], zq = [0.6, -0.35];
assert(inTri(zq, Pq[0], Pq[1], Pq[2]) && !inTri(zq, Pq[0], Pq[2], Pq[3]), 'z inside P1P2P3');
const figTriang = {
  kind: 'plane', view: [-1.85, 1.85, -1.5, 1.6], axes: false,
  elements: [
    F('hullP', Pq, { color: 'gray', opacity: 0.25 }),
    F('tri', [Pq[0], Pq[1], Pq[2]], { color: 'blue', opacity: 0.5, hidden: true }),
    S('diag', 'P1', 'P3', { hidden: true, dash: true }),
    ...Pq.map((p, i) => P('P' + (i + 1), p, `$P_${i + 1}$`, { labelPos: ['sw', 'se', 'ne', 'nw'][i] })),
    P('z', zq, '$z$', { color: 'accent', size: 5.5, labelPos: 'n' }),
  ],
  frames: [
    { caption: R`빨강 단색인 $m$점(모든 4-집합이 convex position) 중 $z$가 나머지의 볼록 껍질 안에 있다고 하자.`, highlight: { accent: ['z'] } },
    { caption: R`껍질을 삼각형들로 나눈다.`, show: ['diag'] },
    { caption: R`$z$는 그중 한 삼각형 $P_1P_2P_3$ 안에 있다. 세 점이 한 직선 위에 없으니 변 위는 아니다.`, show: ['diag', 'tri'] },
    { caption: R`그러면 $\{P_1,P_2,P_3,z\}$는 convex position에 있지 않으므로 파란색으로 칠해야 한다. 이는 모든 네 점의 조합이 빨간색이라는 가정과 모순이다.`, show: ['diag', 'tri'], highlight: { blue: ['tri'], accent: ['z'] } },
  ],
};

/* ───────────────────────── pages ───────────────────────── */
const pages1 = [
  { id: 'p-ch9-r33', title: 'vertex가 여섯 개면 왜 단색 삼각형이 생길까?',
    goal: 'Ramsey number의 뜻을 알아보고 $R(3,3)=6$임을 보인다. vertex가 여섯 개일 때는 비둘기집 원리를 쓰고, 다섯 개일 때는 오각형의 변과 대각선을 서로 다른 색으로 칠해 본다.',
    takeaway: '$K_6$에서는 한 vertex에서 뻗은 edge 중 적어도 세 개가 같은 색이다. 그 세 이웃을 서로 잇는 edge를 살펴보면 단색 삼각형을 찾을 수 있다. 반면 $K_5$에서는 오각형의 변을 빨강으로, 대각선을 파랑으로 칠하면 단색 삼각형이 생기지 않는다. 따라서 $R(3,3)=6$이다.',
    about: ['def-9.1', 'ex-9.2'],
    blocks: [
      fig(figR33, R`$K_6$의 edge를 두 색으로 어떻게 칠해도 단색 삼각형이 생긴다. 한 vertex에서 같은 색의 edge 세 개를 고른 뒤, 반대편 세 끝점을 잇는 edge의 색을 살펴보자.`),
      st('def-9.1'),
      st('ex-9.2'),
      fig(figC5, R`vertex가 다섯 개일 때는 edge를 두 개의 5-cycle로 나누고 각각 다른 색으로 칠하면 단색 삼각형을 피할 수 있다.`, R`단색 삼각형이 반드시 생기는 최소 vertex 수는 6이다.`),
      pf('ex-9.2', { figs: { s1: sf(figR33), s3: sf(figC5) } }),
      tf(R`$R(3,3)=6$이므로 $K_5$의 edge를 두 색으로 어떻게 칠해도 단색 삼각형이 생기지 않는다.`, 'X', R`거짓이다. $R(3,3)=6$에서 알 수 있는 것은 $K_5$에서 단색 삼각형을 피하는 색칠이 **적어도 하나** 있다는 점이다. 예를 들어 오각형의 변과 대각선을 서로 다른 색으로 칠하면 된다. 반대로 $K_5$의 모든 edge를 빨강으로 칠하면 빨간 삼각형이 생긴다.`),
    ] },
  { id: 'p-ch9-recurrence', title: 'Ramsey number의 상한을 구할 때 왜 vertex 하나를 따로 떼어 놓을까?',
    goal: '한 vertex에서 뻗은 edge의 색에 따라 이웃을 두 집합으로 나눈다. 이 방법으로 Ramsey number가 존재함을 보이고, 더 작은 Ramsey number를 이용해 $R(p,q)$의 상한을 구한다.',
    takeaway: '두 집합의 크기를 각각의 Ramsey number와 비교하면 $|A|\\ge R(p-1,q)$이거나 $|B|\\ge R(p,q-1)$이다. 어느 경우든 빨간 $K_p$나 파란 $K_q$를 찾을 수 있으므로 $$R(p,q)\\le R(p-1,q)+R(p,q-1).$$',
    about: ['thm-9.3'],
    blocks: [
      fig(figSplit, R`빨간 $K_p$를 찾는다고 하자. vertex $v$와 빨간 edge로 이어진 이웃들 사이에서는 빨간 $K_{p-1}$만 찾아도 충분하다. 여기에 $v$를 더하면 빨간 $K_p$가 완성되기 때문이다.`),
      st('thm-9.3'),
      text(R`앞서 예 9.2에서 vertex 여섯 개로 시작한 이유도 여기서 알 수 있다. $p=q=3$을 대입하면 $N=R(2,3)+R(3,2)=3+3=6$이 된다.`),
      pf('thm-9.3', { figs: { s1: sf(figBase), s2: sf(figPigeon), s3: sf(figAcase), s4: sf(figBcase) } }),
      qn(R`위 부등식에 $p=3$, $q=4$를 대입하면 $R(3,4)$의 상한으로 어떤 값을 얻는가?`, R`$R(3,4)\le R(2,4)+R(3,3)=4+6=10$.`),
    ] },
  { id: 'p-ch9-binomial', title: '파스칼 항등식으로 Ramsey number의 상한 구하기',
    goal: '점화 부등식에 파스칼 항등식을 적용해 $R(p,q)\\le\\binom{p+q-2}{p-1}$임을 보인다. 특히 두 매개변수가 같을 때는 $R(n,n)<4^n$을 얻는다.',
    takeaway: '위 칸과 왼쪽 칸의 값을 더하는 규칙은 파스칼 삼각형의 덧셈과 같다. 따라서 이항계수로 Ramsey number의 상한을 나타낼 수 있다. $R(p,q)\\le\\binom{p+q-2}{p-1}$이고, 특히 $R(n,n)<4^n$이다.',
    about: ['cor-9.4', 'rem-ch9-diagonal'],
    blocks: [
      fig(figPascal, R`각 Ramsey number는 바로 위 칸과 왼쪽 칸의 상한을 더한 값 이하이다. 이 덧셈을 반복하면 파스칼 항등식에 따라 각 칸의 상한을 이항계수로 쓸 수 있다.`),
      st('cor-9.4'),
      pf('cor-9.4', { figs: { s2: sf(figBinom), s3: sf(figDiag) } }),
      st('rem-ch9-diagonal', { layer: 'example' }),
    ] },
];
const pages2 = [
  { id: 'p-ch9-tree-clique', title: '트리와 clique의 Ramsey number를 구하는 Chvátal 정리',
    goal: '$R(T,K_n)=(m-1)(n-1)+1$임을 보이기 위해 먼저 빨간 $K_{m-1}$ 여러 개로 하한을 구한다. 상한을 보일 때는 파란 이웃이 많은 vertex가 있는지에 따라 귀납법을 쓰거나 트리의 vertex를 하나씩 배치한다.',
    takeaway: '하한을 구할 때는 빨간 $K_{m-1}$을 $n-1$개 만들고 그 사이를 파랑으로 칠한다. 상한을 구할 때는 파란 이웃이 충분히 많은 vertex가 있으면 귀납법을 쓴다. 그런 vertex가 없으면 빨간 그래프의 minimum degree가 $m-1$ 이상이므로 트리를 차례로 매장할 수 있다.',
    about: ['def-9.5', 'thm-9.6'],
    blocks: [
      fig(figChv, R`빨간 $K_{m-1}$을 $n-1$개 만들고 서로 다른 집합 사이를 파랑으로 칠하면 빨간 $T$도 파란 $K_n$도 생기지 않는다. 따라서 vertex $(m-1)(n-1)$개로는 부족하다.`),
      st('def-9.5'),
      st('thm-9.6'),
      pf('thm-9.6', { figs: { s1: sf(figChvLow), s2: sf(figCase1), s3: sf(figRedDeg), s4: sf(figGreedy) } }),
      qn(R`$T$가 vertex가 $m$개인 별 $K_{1,m-1}$이고 $n=2$일 때 $R(T,K_2)$의 값을 구하고, 그 값이 맞는지 직접 확인하라.`, R`공식에 따르면 $(m-1)\cdot1+1=m$이다. $K_m$에 파란 edge가 있으면 파란 $K_2$가 있다. 없으면 $K_m$ 전체가 빨간색이므로 빨간 별이 있다. 한편 $K_{m-1}$을 모두 빨강으로 칠하면 둘 다 나타나지 않는다.`),
    ] },
  { id: 'p-ch9-cycle-clique', title: '[O] 트리에서 cycle로',
    goal: 'cycle과 clique의 Ramsey number에 관한 최근 결과를 살펴보고, 하한을 구하는 색칠과 $(3,3)$이 예외가 되는 이유를 알아본다.',
    takeaway: '$m\\ge n\\ge3$이고 $(m,n)\\ne(3,3)$이면 $R(C_m,K_n)=(m-1)(n-1)+1$이다. 하한은 트리의 경우와 같은 색칠로 얻는다. 예외인 $R(C_3,K_3)=6$은 오각형의 변과 대각선을 서로 다른 색으로 칠해 보면 이해할 수 있다.',
    about: ['rem-ch9-cycle-clique'],
    blocks: [
      fig(figExcept, R`$m=n=3$일 때 앞의 구성으로는 네 vertex만 칠했지만, 오각형을 이용하면 다섯 vertex에서도 단색 삼각형을 피할 수 있다. 이 때문에 $(3,3)$은 예외다.`),
      st('rem-ch9-cycle-clique'),
      Object.assign(fig(figChv, R`$R(C_4,K_3)\ge7$에서 빨간 cycle은 vertex가 세 개인 한 성분 안에 있으므로 $C_4$가 될 수 없다. 파란 삼각형도 없다.`), { layer: 'example' }),
      qn(R`하한을 구할 때 사용한 색칠에는 왜 파란 $K_n$이 없을까?`, R`파란 edge는 서로 다른 집합 사이에만 있다. vertex $n$개를 고르면 집합은 $n-1$개뿐이므로 적어도 두 vertex가 같은 집합에 속한다. 그 둘을 잇는 edge는 빨간색이다.`),
    ] },
];
const pages3 = [
  { id: 'p-ch9-hypergraph', title: 'hypergraph Ramsey theorem',
    goal: '원소가 $r$개인 부분집합을 색칠할 때의 Ramsey number를 정의한다. 이어 한 점 $x$를 고정해 $r$의 값을 1만큼 줄이는 램지의 증명을 살펴본다.',
    takeaway: R`$x$를 고정하고 각 $(r-1)$-집합 $A$에 $A\cup\{x\}$의 색을 칠한다. 이렇게 얻은 단색 집합 안에서 더 작은 문제를 푼 뒤 필요하면 $x$를 더한다. 색이 여러 개면 색 $2,\ldots,k$를 한 색으로 묶어 두 색인 경우로 돌아간다.`,
    about: ['def-9.7', 'thm-9.8'],
    blocks: [
      fig(figDerived, R`세 점 $\{x,a,b\}$의 색을 두 점 $ab$에 옮기면 $r=3$인 문제를 보통 그래프의 edge를 칠하는 $r=2$인 문제로 바꿀 수 있다.`),
      st('def-9.7'),
      st('thm-9.8'),
      pf('thm-9.8', { figs: { s1: sf(figPigeon1), s4: sf(figExtend), s5: sf(figMulti) } }),
      qn(R`$R(p,q;2)$는 무엇인가?`, R`2-집합은 edge이므로 $R(p,q;2)=R(p,q)$이다. 위 증명의 유도 색칠은 이때 $x$의 빨간 이웃·파란 이웃 나누기가 되어 정리 9.3의 증명과 같아진다.`),
    ] },
];
const pages4 = [
  { id: 'p-ch9-happy-ending', title: '행복한 결말 정리',
    goal: '일반 위치의 다섯 점 중 네 점이 볼록 사각형을 이룬다는 사실을 먼저 보인다. 이어 네 점씩 묶어 색을 칠하고 Ramsey theorem을 적용해 볼록 $m$각형을 찾는다.',
    takeaway: '네 점이 볼록 사각형을 이루면 빨강으로, 그렇지 않으면 파랑으로 칠한다. 일반 위치의 다섯 점에서는 모든 네 점의 조합이 파란색일 수 없다. 따라서 $N=R(m,5;4)$개의 점 중 크기가 $m$인 빨간 단색 집합이 있고, 이 $m$개의 점은 convex position에 있다.',
    about: ['def-ch9-convex', 'thm-9.9', 'rem-ch9-es-bounds'],
    blocks: [
      fig(figES4, R`일반 위치의 점이 네 개일 때는 볼록 사각형이 없을 수도 있지만, 다섯 개면 반드시 있다. 점이 충분히 많으면 더 큰 볼록 다각형도 찾을 수 있다.`),
      st('def-ch9-convex'),
      st('thm-9.9'),
      pf('thm-9.9', { figs: { s2: sf(figFive), s4: sf(figTriang) } }),
      st('rem-ch9-es-bounds', { layer: 'example' }),
      qn(R`이 증명에서 얻은 $N(4)$의 값과 실제 최솟값 $ES(4)$는 각각 얼마인가?`, R`이 증명에서는 $N=R(4,5;4)$을 택했다. 하지만 첫 단락에서 이미 다섯 점이면 볼록 사각형이 생긴다는 것을 보였다. 삼각형의 세 vertex와 그 안의 점 하나로는 볼록 사각형을 만들 수 없으므로 $ES(4)=5=2^{4-2}+1$이다.`),
    ] },
];

const unit = {
  schema: 'mq/unit@2', id: 'ch9', source: 'kim-gt', title: '9. Ramsey theory',
  summary: R`complete graph의 edge를 두 색으로 칠할 때, vertex가 얼마나 많아야 같은 색의 clique가 반드시 나타날까? $R(3,3)=6$인 이유를 살펴본 뒤, 한 vertex의 이웃을 edge 색에 따라 나누어 Ramsey number가 존재하고 $R(p,q)\le\binom{p+q-2}{p-1}$임을 보인다. 이어 트리와 clique에 관한 Chvátal의 정리와 cycle과 clique에 관한 최근 결과를 살펴본다. 마지막으로 원소가 $r$개인 집합에 색을 칠하는 경우로 Ramsey theorem을 확장하고, 이를 이용해 행복한 결말 정리를 증명한다.`,
  origin: { kind: 'manual', createdAt: '2026-12-11', engine: 'claude-opus-5-5', notes: 'pipeline/manual/kim-gt-ch9.mjs' },
  covers: [{ loc: '§9.1–§9.5', pages: [100, 103] }],
  entities: E,
  parts: [
    { id: 'pt-ch9-cliques', title: '9.1 clique의 Ramsey number', pages: pages1 },
    { id: 'pt-ch9-general', title: '9.2–9.3 일반 그래프의 Ramsey number', pages: pages2 },
    { id: 'pt-ch9-hyper', title: '9.4-uniform hypergraph의 Ramsey theorem', pages: pages3 },
    { id: 'pt-ch9-happy', title: '9.5 기하 응용: 행복한 결말 정리', pages: pages4 },
  ],
};
fs.writeFileSync(path.join(root, 'content/kim-gt/ch9.json'), JSON.stringify(unit, null, 1) + '\n');
console.log('wrote content/kim-gt/ch9.json —', E.length, 'entities,', [...pages1, ...pages2, ...pages3, ...pages4].length, 'pages');
