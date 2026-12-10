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

ent('def-9.1', 'definition', 'Definition 9.1', '램지 수 $R(p,q)$',
  R`양의 정수 $p,q$에 대해 **램지 수**(Ramsey number) $R(p,q)$는 $K_N$의 모서리를 빨강–파랑으로 어떻게 칠해도 빨간 $K_p$ 또는 파란 $K_q$가 생기는 가장 작은 $N$이다.`, sec('§9.1', 100), {
  notes: R`램지 이론은 "충분히 큰 계는 조직된 부분계를 품는다"는 원리를 정밀하게 만든다. 그래프로 말하면, 큰 완전그래프의 모서리를 빨강–파랑으로 칠하면 큰 단색 클리크가 반드시 생긴다.` });
ent('ex-9.2', 'example', 'Example 9.2', '$R(3,3)=6$', R`$R(3,3)=6$이다.`, sec('§9.1', 100), {
  uses: ['def-9.1'],
  proof: steps(
    { md: R`$K_6$의 모서리를 빨강–파랑으로 칠하자. 비둘기집 원리에 의해 어떤 꼭짓점 $v$는 한 색의 모서리를 적어도 셋 가진다. $vv_1,vv_2,vv_3$이 빨강이라 하자.`, why: R`$v$에는 모서리가 5개 있다. 두 색 모두 2개 이하라면 합이 4 이하가 된다. 파랑이 셋이면 색 이름을 바꿔 같은 논증을 한다.` },
    R`어떤 $v_iv_j$가 빨강이면 그것은 $v$와 함께 빨간 삼각형을 이룬다. 그렇지 않으면 $v_1,v_2,v_3$ 사이의 세 모서리가 모두 파랑이므로 파란 삼각형이다. 따라서 $R(3,3)\le6$이다.`,
    { md: R`하한: $K_5$에서 5-사이클 하나를 빨강으로, 그 여그래프인 5-사이클을 파랑으로 칠한다. 어느 색에도 삼각형이 없다. 따라서 $R(3,3)>5$이고, $R(3,3)=6$이다.`, why: R`$K_5$에서 5-사이클의 여그래프는 다시 5-사이클(오각별)이고, 5-사이클에는 삼각형이 없다.` },
  ),
  notes: R`이 예는 그래프 램지 정리(정리 9.3)의 귀납 단계 전체를 담고 있다.` });
ent('thm-9.3', 'theorem', 'Theorem 9.3', '그래프 램지 정리',
  R`$p,q\ge2$이면 수 $R(p,q)$가 존재하고 $$R(p,q)\le R(p-1,q)+R(p,q-1)$$이다.`, sec('§9.1', 100), {
  uses: ['def-9.1', 'ex-9.2'],
  proof: steps(
    { md: R`$p+q$에 대한 귀납법을 쓴다. 경계값은 $R(1,q)=R(p,1)=1$, $R(2,q)=q$, $R(p,2)=p$이다.`, why: R`점 하나는 그 자체로 빨간 $K_1$이다. $K_q$에 빨간 모서리가 있으면 그것이 빨간 $K_2$이고, 없으면 $K_q$ 전체가 파랑이다. 모두 파랑인 $K_{q-1}$에는 둘 다 없으므로 $q$가 최소다. $R(p,2)=p$는 색을 바꾼 대칭이다. 이 값들은 $p=2$나 $q=2$일 때의 부등식도 준다: $R(2,q)=q=1+(q-1)=R(1,q)+R(2,q-1)$.` },
    { md: R`$p,q\ge3$이면 $$N=R(p-1,q)+R(p,q-1)$$로 두고(두 수는 귀납 가정으로 존재한다) $K_N$의 모서리를 칠한다. 꼭짓점 $v$를 하나 고정하고 나머지 꼭짓점을 $v$의 빨간 이웃 $A$와 파란 이웃 $B$로 나눈다. 그러면 $$|A|\ge R(p-1,q)\quad\text{또는}\quad|B|\ge R(p,q-1)$$이다.`, why: R`$|A|+|B|=N-1$이다. 두 부등식이 모두 거짓이면 $|A|+|B|\le N-2$가 된다.` },
    { md: R`첫째 경우, $A$ 안의 칠하기는 빨간 $K_{p-1}$을 담거나 파란 $K_q$를 담는다. 빨간 $K_{p-1}$은 $v$와 합쳐 빨간 $K_p$가 된다.`, why: R`$v$에서 $A$로 가는 모서리는 정의에 의해 모두 빨강이다.` },
    R`둘째 경우는 대칭이다. $B$ 안의 칠하기는 빨간 $K_p$를 담거나, 파란 $K_{q-1}$을 담아 $v$와 합쳐 파란 $K_q$가 된다.`,
    R`따라서 $K_N$의 모든 칠하기가 원하는 클리크를 가진다. 곧 $R(p,q)$가 존재하고 $R(p,q)\le N$이다. 귀납법이 존재성과 점화 부등식을 함께 증명한다.`,
  ) });
ent('cor-9.4', 'corollary', 'Corollary 9.4', 'Erdős–Szekeres, 1935',
  R`모든 $p,q\ge2$에 대해 $$R(p,q)\le\binom{p+q-2}{p-1}.$$ 특히 $R(n,n)<4^n$이다.`, sec('§9.1', 101), {
  uses: ['thm-9.3'],
  proof: steps(
    { md: R`$p+q$에 대한 귀납법을 쓴다. $p=2$이면 $R(2,q)=q=\binom{q}{1}$이고, $q=2$이면 대칭으로 $R(p,2)=p=\binom{p}{p-1}$이다.`, why: R`정리 9.3의 증명에 나온 경계값이다.` },
    { md: R`$p,q\ge3$이면 점화식(정리 9.3)과 파스칼 항등식을 합친다: $$R(p,q)\le\binom{p+q-3}{p-2}+\binom{p+q-3}{p-1}=\binom{p+q-2}{p-1}.$$`, why: R`첫 항은 귀납 가정을 $R(p-1,q)$에, 둘째 항은 $R(p,q-1)$에 쓴 것이다.` },
    { md: R`대각 추정은 $\binom{2n-2}{n-1}<2^{2n}=4^n$에서 나온다.`, why: R`이항계수 하나는 전체 합 $\sum_k\binom{2n-2}{k}=2^{2n-2}$을 넘지 못한다.` },
  ) });
ent('rem-ch9-diagonal', 'remark', 'Remark', '대각 램지 수의 최근 결과',
  R`Campos, Griffiths, Morris, Sahasrabudhe는 이 1935년의 대각 상한을 처음으로 지수적으로 개선했다 [CGMS26]. 이어서 Gupta, Ndiaye, Norin, Wei가 그 방법을 최적화해 $$R(n,n)\le 3.8^{\,n+o(n)}$$을 증명했다 [GNNW24]. 다음 장의 확률적 방법은 다항식 인자를 무시하면 $2^{n/2}$ 차수의 하한을 준다.`, sec('§9.1', 101), { uses: ['cor-9.4'] });
ent('def-9.5', 'definition', 'Definition 9.5', '그래프의 램지 수 $R(G,H)$',
  R`그래프 $G$와 $H$에 대해 램지 수 $R(G,H)$는 $E(K_N)$을 빨강–파랑으로 어떻게 칠해도 $G$의 빨간 복사본이나 $H$의 파란 복사본이 생기는 가장 작은 $N$이다.`, sec('§9.2', 101), {
  uses: ['def-9.1'], notes: R`램지 수는 클리크가 아닌 그래프도 찾을 수 있다. $R(K_p,K_q)=R(p,q)$이다.` });
ent('thm-9.6', 'theorem', 'Theorem 9.6', 'Chvátal, 1977',
  R`$T$가 꼭짓점 $m$개인 나무이면 $$R(T,K_n)=(m-1)(n-1)+1.$$`, sec('§9.2', 101), {
  uses: ['def-9.5'],
  proof: steps(
    { md: R`하한: 빨간 그래프를 $K_{m-1}$의 서로소인 복사본 $n-1$개의 합으로 둔다. 여기에는 빨간 $T$가 없고, 파란 여그래프는 $(n-1)$-부분 그래프라 $K_n$을 담지 않는다. 따라서 $(m-1)(n-1)$개의 꼭짓점으로는 부족하다.`, why: R`$T$는 연결이고 꼭짓점이 $m$개인데, 빨간 연결 성분은 꼭짓점이 $m-1$개뿐이다. 꼭짓점 $n$개 중 둘은 같은 복사본에 들어가고(비둘기집), 그 둘 사이 모서리는 빨강이다.` },
    { md: R`상한: $n$에 대한 귀납법을 쓴다. $n=1$은 바로 나온다. $N=(m-1)(n-1)+1$로 두고 $K_N$을 칠한다. 어떤 꼭짓점 $x$가 파란 이웃을 적어도 $(m-1)(n-2)+1$개 가지면, 그 이웃 집합 안에서 귀납 가정이 빨간 $T$ 또는 파란 $K_{n-1}$을 준다. 뒤의 경우 $x$를 더하면 파란 $K_n$이다.`, why: R`$n=1$이면 점 하나가 파란 $K_1$이다. 귀납 가정은 $R(T,K_{n-1})=(m-1)(n-2)+1$이고, $x$에서 그 이웃들로 가는 모서리는 모두 파랑이다.` },
    { md: R`그렇지 않으면 모든 꼭짓점이 빨간 이웃을 적어도 $m-1$개 가진다.`, why: R`각 꼭짓점의 이웃은 $N-1=(m-1)(n-1)$개이고 그중 파랑은 많아야 $(m-1)(n-2)$개이므로, 빨강은 적어도 $(m-1)(n-1)-(m-1)(n-2)=m-1$개다.` },
    { md: R`최소 차수가 $m-1$ 이상인 그래프는 꼭짓점이 $m$개인 모든 나무를 담는다. 잎을 하나씩 떼어 내는 순서의 역순으로 꼭짓점을 탐욕적으로 매장하면 된다. 각 단계에서 새 잎은 이미 매장된 이웃 하나만 존중하면 되고, 그 밖에 이미 쓰인 꼭짓점은 $m-1$개보다 적다. 따라서 빨간 그래프가 $T$를 담는다.`, why: R`새 잎 $t$의 이웃 $s$가 $u$에 매장되어 있다고 하자. $u$의 빨간 이웃은 $m-1$개 이상인데, $t$보다 먼저 쓰인 꼭짓점은 많아야 $m-1$개이고 그중 하나는 $u$ 자신이다. 그러니 $u$의 이웃 가운데 비어 있는 것이 남는다.` },
  ) });
ent('rem-ch9-cycle-clique', 'remark', 'Remark', '[O] 사이클–클리크 램지 수',
  R`정리 9.6의 나무 $T$를 사이클로 바꾸면 훨씬 어려운 문제가 된다. 2026년 10월 OpenAI 발표는 사이클–클리크 램지 추측의 증명을 보고한다 [Ope26f]: $$R(C_m,K_n)=(m-1)(n-1)+1\qquad(m\ge n\ge3,\ (m,n)\ne(3,3)).$$ 예외값은 $R(C_3,K_3)=6$이며 5가 아니다. 나무 때처럼 하한은 바로 나온다. $K_{m-1}$의 서로소인 빨간 복사본 $n-1$개를 잡고 그 사이의 모서리를 모두 파랑으로 칠한다. 빨간 사이클은 한 조각 안에 갇히는데 그 조각은 $C_m$을 담기에 너무 작고, 파란 클리크는 각 조각에 많아야 한 점을 가진다. 어려운 주장은 이 범위에서 점 하나를 더하면 항상 충분하다는 것이다. 예컨대 공식은 $R(C_4,K_3)=7$을 준다.

저장소는 위 전체 범위의 Lean 형식화를 보고한다. 이 결과는 8.9절의 검증 관례에 따라 최근의 프리프린트 결과로 기록하며, 그 증명은 이 과목에 필요하지 않다. 제한 $m\ge n$은 명제의 일부이므로 빼면 안 된다.`, sec('§9.3', 102), { uses: ['thm-9.6', 'ex-9.2'] });
ent('def-9.7', 'definition', 'Definition 9.7', '하이퍼그래프 램지 수',
  R`**$r$-균일 하이퍼그래프**는 모서리가 꼭짓점 $r$개짜리 집합인 하이퍼그래프이다. 양의 정수 $p_1,\dots,p_k$에 대해 $R(p_1,\dots,p_k;r)$은 $\binom{[N]}{r}$의 모든 $k$-색칠이, 어떤 $i$에 대해 그 $r$-부분집합이 모두 색 $i$인 꼭짓점 $p_i$개의 집합을 담는 가장 작은 $N$이다.`, sec('§9.4', 102), {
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
ent('def-ch9-convex', 'definition', 'Definition', '볼록 위치',
  R`평면의 점 집합이 **볼록 위치**(convex position)에 있다는 것은 모든 점이 그 볼록 껍질의 꼭짓점이라는 뜻이다.`, sec('§9.5', 103));
ent('thm-9.9', 'theorem', 'Theorem 9.9', 'Erdős–Szekeres, 1935 (행복한 결말 정리)',
  R`모든 $m$에 대해 $N(m)$이 있어서, 세 점이 한 직선 위에 있지 않은 평면의 점 $N(m)$개는 볼록 위치에 있는 점 $m$개를 담는다.`, sec('§9.5', 103), {
  uses: ['def-ch9-convex', 'thm-9.8'],
  proof: steps(
    { md: R`임의의 다섯 점 가운데 넷은 볼록 사각형을 이룬다. 볼록 껍질의 꼭짓점이 넷 이상이면 그중 넷을 고른다.`, why: R`볼록 다각형의 꼭짓점들은 볼록 위치에 있다.` },
    { md: R`그렇지 않으면 껍질은 삼각형 $ABC$이고 안에 점 $p,q$가 있다. $p$에서 $A,B,C$로 가는 세 선분이 삼각형을 나누므로, $q$가 $ABp$ 안에 놓이도록 이름을 붙인다. 선분 $Cq$는 $Ap$나 $Bp$를 건너 이 작은 삼각형으로 들어간다. 이렇게 엇갈리는 두 선분은 볼록 사각형의 대각선이고, 꼭짓점은 각각 $A,p,C,q$ 또는 $B,p,C,q$이다.`, why: R`$C$는 삼각형 $ABp$ 밖에, $q$는 안에 있으므로 $Cq$는 그 경계를 건넌다. $AB$는 껍질의 변이라 $C$와 $q$가 같은 쪽에 있으므로 $AB$는 건너지 않는다. 두 선분이 서로의 내부에서 엇갈리면 네 끝점은 볼록 위치에 있다.` },
    R`$m\le3$인 경우는 자명하다. $m\ge4$이면 각 4-집합을 볼록 위치에 있으면 빨강, 아니면 파랑으로 칠한다. $N=R(m,5;4)$로 둔다. 앞의 관찰에 의해 파랑 단색인 5-집합은 없으므로 빨강 단색인 $m$-집합이 있다.`,
    { md: R`이 $m$개 점 중 하나가 나머지의 볼록 껍질 안에 있다면, 그 껍질을 삼각분할한 한 삼각형 안에 놓여 볼록 위치가 아닌 4-집합을 만든다. 따라서 $m$개 점은 모두 볼록 위치에 있다.`, why: R`세 점이 한 직선 위에 있지 않으므로 그 점은 삼각형의 변 위에 있지 않고 안쪽에 있다. 그러면 삼각형의 세 꼭짓점과 그 점은 볼록 위치가 아니다(파랑).` },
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
    { caption: R`$K_6$의 모서리 15개를 빨강(실선)과 파랑(점선)으로 칠했다. 단색 삼각형을 찾아보자.` },
    { caption: R`$v$의 모서리는 5개다. 두 색이면 한 색이 적어도 3개다(비둘기집). 여기선 빨강 $vv_1,vv_2,vv_3$.`, focus: ['star'], highlight: { red: ['red3'] } },
    { caption: R`이제 $v_1,v_2,v_3$ 사이의 세 모서리만 보면 된다.`, focus: ['red3', 'inner'], highlight: { red: ['red3'] } },
    { caption: R`하나라도 빨강이면($v_1v_2$) $v$와 함께 **빨간 삼각형**이다.`, focus: ['red3', 'inner'], highlight: { red: ['v-v1', 'v-v2', 'v1-v2'] } },
    { caption: R`셋 다 파랑이었다면? 그러면 $v_1v_2v_3$ 자체가 **파란 삼각형**이다. 어느 쪽이든 단색 삼각형이 생긴다.`, focus: ['red3', 'inner'], style: { 'v1-v2': { color: 'blue', dash: true } }, highlight: { blue: ['inner'] } },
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
    { caption: R`$K_5$: 바깥 5-사이클은 빨강, 안쪽 오각별은 파랑.` },
    { caption: R`빨강만 보면 5-사이클. 삼각형이 없다.`, hide: ['blue'] },
    { caption: R`파랑만 보면 별 모양의 5-사이클. 역시 삼각형이 없다.`, hide: ['red'] },
    { caption: R`세 점 $1,2,3$을 골라 보면 빨강 둘, 파랑 하나. 어떤 세 점을 골라도 두 색이 섞인다.`, focus: ['w0-w1', 'w1-w2', 'w0-w2'], highlight: { red: ['w0-w1', 'w1-w2'], blue: ['w0-w2'] } },
    { caption: R`그러니 점 5개로는 부족하다: $R(3,3)>5$. 앞의 논증과 합치면 $R(3,3)=6$.` },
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
    { caption: R`$K_N$, $N=R(p-1,q)+R(p,q-1)$. 꼭짓점 $v$ 하나에 주목한다.`, hide: ['vA', 'vB', 'blobs'] },
    { caption: R`$v$의 모서리 색으로 나머지 $N-1$개 점을 **빨간 이웃 $A$**와 **파란 이웃 $B$**로 나눈다.`, show: ['names'] },
    { caption: R`$|A|+|B|=N-1$이므로 둘 중 하나는 커야 한다: $|A|\ge R(p-1,q)$ 또는 $|B|\ge R(p,q-1)$.`, show: ['names', 'conds'] },
    { caption: R`$|A|\ge R(p-1,q)$라 하자. 귀납 가정으로 $A$ 안에 빨간 $K_{p-1}$(그림은 $p=4$)이 있거나 파란 $K_q$가 있다. 파란 $K_q$면 끝.`, show: ['names', 'kA'], highlight: { red: ['kA'] } },
    { caption: R`빨간 $K_{p-1}$에 $v$를 붙이면 $v$에서 가는 모서리도 모두 빨강이므로 **빨간 $K_p$**.`, show: ['names', 'kA'], highlight: { red: ['kA', 'vA0', 'vA1', 'vA2'] }, focus: ['kA', 'vA0', 'vA1', 'vA2', 'v'] },
    { caption: R`$B$ 쪽도 대칭: 파란 $K_{q-1}$(그림은 $q=3$)에 $v$를 붙이면 **파란 $K_q$**.`, show: ['names', 'kB01'], highlight: { blue: ['kB01', 'vB0', 'vB1'] }, focus: ['kB01', 'vB0', 'vB1', 'v'] },
  ],
};

// 4. boundary values R(2,q)=q, shown for q=4
const qv = [0, 1, 2, 3].map(i => ({ id: 'q' + i, at: pol(1, 135 - 90 * i) }));
const qE = [];
for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) qE.push(gE('q' + i, 'q' + j, 'b'));
const figBase = {
  kind: 'graph', layout: 'given', vertexShape: 'dot', vertices: qv, edges: qE, compare: true,
  frames: [
    { caption: R`$K_3$를 모두 파랑: 빨간 $K_2$도 파란 $K_4$도 없다. 그래서 $R(2,4)>3$.`, hide: ['q3'] },
    { caption: R`$K_4$에 빨간 모서리가 하나라도 있으면 그것이 빨간 $K_2$.`, style: { 'q0-q1': { color: 'red', dash: false } }, highlight: { red: ['q0-q1'] } },
    { caption: R`하나도 없으면 $K_4$ 전체가 파란 $K_4$. 그래서 $R(2,4)=4$.`, highlight: { blue: qE.map(e => e.id) } },
  ],
};

// 5. pigeonhole step of the recurrence as a formula
const figPigeon = {
  kind: 'formula',
  parts: [{ id: 'L', tex: '|A|+|B|' }, { id: 'rel', tex: '=' }, { id: 'Rr', tex: 'N-1' }],
  frames: [
    { caption: R`$v$를 뺀 점은 모두 $A$ 아니면 $B$에 들어간다.` },
    { caption: R`$N$을 풀어 쓴다.`, labels: { Rr: 'R(p-1,q)+R(p,q-1)-1' }, highlight: ['Rr'] },
    { caption: R`둘 다 모자라면, 곧 $|A|\le R(p-1,q)-1$이고 $|B|\le R(p,q-1)-1$이면…`, labels: { rel: R`\le`, Rr: R`\bigl(R(p-1,q)-1\bigr)+\bigl(R(p,q-1)-1\bigr)` }, highlight: ['rel', 'Rr'] },
    { caption: R`…합이 $N-2$ 이하가 되어 $N-1$과 모순. 그러니 $|A|\ge R(p-1,q)$ 또는 $|B|\ge R(p,q-1)$.`, labels: { rel: R`\le`, Rr: 'N-2' }, highlight: ['rel', 'Rr'] },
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
    { caption: R`$p=4,q=3$: $N=R(3,3)+R(4,2)=6+4=10$. $v$의 빨간 이웃 6개, 파란 이웃 3개.` },
    { caption: R`$|A|=6\ge R(3,3)$이므로 $A$ 안의 칠하기(예 9.2)에는 단색 삼각형이 있다.`, show: ['inA'] },
    { caption: R`여기서는 빨간 삼각형 $a_0a_1a_2$가 있다.`, show: ['inA'], highlight: { red: ['red3'] }, focus: ['red3'] },
    { caption: R`$v$에서 $a_0,a_1,a_2$로 가는 모서리도 빨강이므로 넷이 **빨간 $K_4$**를 이룬다.`, show: ['inA'], highlight: { red: ['red3', 'vA0', 'vA1', 'vA2'] }, focus: ['red3', 'vA0', 'vA1', 'vA2', 'v'] },
    { caption: R`(파란 삼각형 $a_2a_3a_5$도 있다. 그것은 그 자체로 파란 $K_3=K_q$이다.)`, show: ['inA'], highlight: { blue: ['blue3'] }, focus: ['blue3'] },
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
    { caption: R`$B$ 안에 파란 모서리 $b_0b_1$이 있으면, $v$와 함께 **파란 삼각형** $=$ 파란 $K_q$.`, show: ['inB'], highlight: { blue: ['b0b1', 'vB0', 'vB1'] }, focus: ['b0b1', 'vB0', 'vB1', 'v'] },
    { caption: R`$B$ 안이 모두 빨강이라면 $B$ 자체가 **빨간 $K_4=K_p$**.`, show: ['inB'], style: { b0b1: { color: 'red', dash: false } }, highlight: { red: ['inB'] }, focus: ['inB'] },
  ],
};

// 8. Pascal table of the binomial bounds
const pq = [2, 3, 4, 5, 6];
const figPascal = {
  kind: 'matrix', grid: true,
  rows: pq.map(p => pq.map(q => binom(p + q - 2, p - 1))),
  rowLabels: pq.map(p => `p=${p}`), colLabels: pq.map(q => `q=${q}`),
  frames: [
    { caption: R`칸 $(p,q)$에 상한 $\binom{p+q-2}{p-1}$을 적은 표.` },
    { caption: R`첫 행과 첫 열은 정확한 값 $R(2,q)=q$, $R(p,2)=p$.`, highlight: { accent: ['r1c1', 'r1c2', 'r1c3', 'r1c4', 'r1c5', 'r2c1', 'r3c1', 'r4c1', 'r5c1'] } },
    { caption: R`점화식 $R(p,q)\le R(p-1,q)+R(p,q-1)$: 위 칸 + 왼쪽 칸. $(3,3)$: $3+3=6$, 실제로 $R(3,3)=6$.`, highlight: { accent: ['r2c2'], blue: ['r1c2', 'r2c1'] } },
    { caption: R`$(4,4)$: $10+10=20$. 파스칼 삼각형과 같은 덧셈이라 표 전체가 이항계수가 된다.`, highlight: { accent: ['r3c3'], blue: ['r2c3', 'r3c2'] } },
    { caption: R`대각선 $R(n,n)\le\binom{2n-2}{n-1}$: $2,6,20,70,252$. $4^n$보다 느리게 큰다.`, highlight: { accent: ['r1c1', 'r2c2', 'r3c3', 'r4c4', 'r5c5'] } },
  ],
};
const figBinom = {
  kind: 'formula',
  parts: [{ id: 'L', tex: 'R(p,q)' }, { id: 'le', tex: R`\le` }, { id: 'a', tex: 'R(p-1,q)' }, '+', { id: 'b', tex: 'R(p,q-1)' }, { id: 'eq', tex: '' }, { id: 'c', tex: '' }],
  frames: [
    { caption: R`정리 9.3의 점화 부등식에서 출발한다.` },
    { caption: R`귀납 가정을 첫 항에 쓴다: $(p-1)+q-2=p+q-3$.`, labels: { a: R`\binom{p+q-3}{p-2}` }, highlight: ['a'] },
    { caption: R`둘째 항에도 쓴다.`, labels: { a: R`\binom{p+q-3}{p-2}`, b: R`\binom{p+q-3}{p-1}` }, highlight: ['b'] },
    { caption: R`파스칼 항등식으로 합친다.`, labels: { a: R`\binom{p+q-3}{p-2}`, b: R`\binom{p+q-3}{p-1}`, eq: '=', c: R`\binom{p+q-2}{p-1}` }, highlight: ['c'] },
  ],
};
const figDiag = {
  kind: 'formula',
  parts: [{ id: 'L', tex: 'R(n,n)' }, { id: 'r1', tex: R`\le` }, { id: 'B', tex: R`\binom{2n-2}{n-1}` }, { id: 'r2', tex: R`\le` }, { id: 'S', tex: R`\sum_{k}\binom{2n-2}{k}` }, { id: 'r3', tex: '=' }, { id: 'P', tex: '2^{2n-2}' }, { id: 'r4', tex: '<' }, { id: 'Q', tex: '4^n' }],
  frames: [
    { caption: R`$p=q=n$을 넣는다.`, highlight: ['L', 'B'] },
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
    { caption: R`$m=4$, $n=3$: 꼭짓점 $(m-1)(n-1)=6$개. 빨간 $K_3$ 두 개, 그 사이는 모두 파랑.` },
    { caption: R`빨강만 보면 3점짜리 덩어리 둘. 꼭짓점 4개인 나무 $T$는 연결이라 한 덩어리에 들어가야 하는데 자리가 없다.`, hide: ['blue'] },
    { caption: R`파랑만 보면 두 덩어리 사이 모서리뿐(이분 그래프). 파란 삼각형이 없다.`, hide: ['red'] },
    { caption: R`세 점을 고르면 둘은 같은 덩어리에 있고(비둘기집), 그 사이는 빨강이다.`, focus: ['a1-a2', 'a1-b1', 'a2-b1'], highlight: { red: ['a1-a2'], blue: ['a1-b1', 'a2-b1'] } },
    { caption: R`그래서 6점으로는 부족: $R(T,K_3)\ge7$. 정리 9.6은 7점이면 **충분하다**고 말한다.` },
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
    { caption: R`일반형: $K_{m-1}$을 $n-1$개. 여기선 $m=3$, $n=4$: 빨간 $K_2$ 세 개, 나머지는 파랑.` },
    { caption: R`빨간 덩어리는 2점뿐이라 꼭짓점 3개인 나무가 들어가지 않는다.`, hide: ['blue'] },
    { caption: R`파랑은 덩어리 사이에만 있다: $(n-1)$-부분 그래프.`, hide: ['red'] },
    { caption: R`네 점을 고르면 덩어리는 셋뿐이라 둘이 같은 덩어리에 들어간다. 그 사이가 빨강이니 파란 $K_4$는 없다.`, focus: fourEdges, highlight: { red: ['c00-c01'], blue: fourEdges.filter(id => id !== 'c00-c01') } },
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
    { caption: R`$m=4,n=3$, $N=7$. 어떤 $x$의 파란 이웃이 $(m-1)(n-2)+1=4$개 이상이라 하자.` },
    { caption: R`$4=R(T,K_{n-1})=R(T,K_2)$ (귀납 가정). 그러니 이 이웃들 안에 빨간 $T$나 파란 $K_2$가 있다.`, highlight: { blue: ['blob'] } },
    { caption: R`파란 $K_{n-1}$(여기선 모서리 $y_2y_3$)에 $x$를 붙이면 **파란 $K_n$**.`, show: ['yy'], highlight: { blue: ['yy', 'xy1', 'xy2'] }, focus: ['yy', 'xy1', 'xy2', 'x'] },
    { caption: R`빨간 $T$가 나오면 그것으로 끝. 남은 경우는 모든 점의 파란 이웃이 적은 경우다.` },
  ],
};
const figRedDeg = {
  kind: 'formula',
  parts: [{ id: 'L', tex: R`\#\{\text{빨간 이웃}\}` }, { id: 'rel', tex: R`\ge` }, { id: 'Rr', tex: '(N-1)-(m-1)(n-2)' }],
  frames: [
    { caption: R`모든 점의 파란 이웃이 $(m-1)(n-2)$개 이하라면, 나머지 이웃은 빨강이다.` },
    { caption: R`$N-1=(m-1)(n-1)$.`, labels: { Rr: '(m-1)(n-1)-(m-1)(n-2)' }, highlight: ['Rr'] },
    { caption: R`곧 빨간 그래프의 최소 차수가 $m-1$ 이상이다.`, labels: { Rr: 'm-1' }, highlight: ['L', 'rel', 'Rr'] },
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
    { caption: R`왼쪽: 꼭짓점 $m=4$개인 나무 $T$. 오른쪽: 모든 점의 차수가 $m-1=3$ 이상인 빨간 그래프.` },
    { caption: R`잎 $\ell_3,\ell_2,\ell_1$을 차례로 떼면 $c$만 남는다. 거꾸로 $c$부터 놓는다: $c\mapsto$ 위쪽 점.`, highlight: { accent: ['tc', 'h1'] }, labels: { h1: '$c$' } },
    { caption: R`$\ell_1$은 $c$의 상의 이웃 중 빈 곳에. 지켜야 할 것은 이미 놓인 이웃 $c$ 하나뿐이다.`, highlight: { accent: ['tc-t1', 'h0-h1'] }, labels: { h1: '$c$', h0: '$\\ell_1$' } },
    { caption: R`$\ell_2$도 같은 방식으로.`, highlight: { accent: ['tc-t2', 'h1-h2'] }, labels: { h1: '$c$', h0: '$\\ell_1$', h2: '$\\ell_2$' } },
    { caption: R`$\ell_3$: $c$의 상은 이웃이 3개인데 둘이 찼다. 쓰인 점은 $m-1$개보다 적으니 빈 이웃이 **반드시** 남는다.`, highlight: { accent: ['tc-t3', 'h1-h5'] }, labels: { h1: '$c$', h0: '$\\ell_1$', h2: '$\\ell_2$', h5: '$\\ell_3$' } },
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
    { caption: R`$m=n=3$에서 공식의 구성: 빨간 $K_2$ 두 개, 사이는 파랑. 4점이므로 공식값은 5.`, show: ['four'], hide: ['five'] },
    { caption: R`그런데 5점짜리 오각형 칠하기(예 9.2)도 빨간 $C_3$, 파란 $K_3$를 피한다. 그래서 $R(C_3,K_3)=6$: 예외.` },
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
    { caption: R`$r=3$: 세 점 집합마다 색이 있다. 점 $x$를 하나 고른다.` },
    { caption: R`$\{x,a,b\}$가 빨강이면 쌍 $ab$를 빨강으로 칠한다.`, show: ['Tab', 'dab'], highlight: { red: ['dab'] } },
    { caption: R`$\{x,c,d\}$가 파랑이면 쌍 $cd$를 파랑으로.`, show: ['Tcd', 'dab', 'dcd'], highlight: { blue: ['dcd'] } },
    { caption: R`모든 쌍을 이렇게 칠하면 $S\setminus\{x\}$ 위의 **보통 그래프 칠하기**(유도 색칠)가 된다. $r$이 하나 내려갔다.`, show: ['allD'] },
    { caption: R`$r-1$에 대한 귀납: 유도 색칠에서 빨간 집합 $U$(여기선 $\{a,b,c\}$)나 파란 집합을 찾는다. $r=2$였다면 이것이 정리 9.3의 빨간 이웃/파란 이웃 나누기다.`, show: ['allD'], highlight: { red: ['U'] }, focus: ['U'] },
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
    { caption: R`$U$의 모든 쌍이 유도 색칠에서 빨강: 곧 $x$와 $U$의 두 점으로 된 삼중쌍은 모두 빨강이다.` },
    { caption: R`$|U|=R(p-1,q;3)$. $U$ 안의 **원래** 색칠에서 빨간 단색 $(p-1)$-집합 $W$(여기선 $\{u_1,u_2,u_3\}$, $p=4$)를 찾았다고 하자.`, show: ['Tw'] },
    { caption: R`$W\cup\{x\}$의 삼중쌍: $x$를 포함하는 셋은 유도 색칠 때문에 빨강, $u_1u_2u_3$은 $W$가 단색이라 빨강. **빨간 단색 $p$-집합**.`, show: ['Tw', 'withX'], focus: ['Tw', 'withX', 'x', 'u1', 'u2', 'u3'] },
    { caption: R`$U$ 안에 파란 단색 $q$-집합이 나오면 그것으로 끝. 파란 $U$ 쪽은 대칭이다.` },
  ],
};
const figPigeon1 = {
  kind: 'plane', view: [-0.6, 4.6, -0.7, 0.9], axes: false,
  elements: [0, 1, 2, 3, 4].map(i => P('z' + i, [i, 0], '', { size: 8, color: ['red', 'blue', 'red', 'blue', 'gray'][i], hidden: i === 4 })),
  frames: [
    { caption: R`$r=1$: 점 자체를 칠한다. 4점을 빨강 2, 파랑 2로 칠하면 같은 색 3점이 없다.` },
    { caption: R`5번째 점이 빨강이면 빨강 3점.`, show: ['z4'], style: { z4: { color: 'red' } }, highlight: { red: ['z0', 'z2', 'z4'] } },
    { caption: R`파랑이면 파랑 3점. 그래서 $R(3,3;1)=5=p+q-1$. 비둘기집 원리 그 자체다.`, show: ['z4'], style: { z4: { color: 'blue' } }, highlight: { blue: ['z1', 'z3', 'z4'] } },
  ],
};
const figMulti = {
  kind: 'formula',
  parts: [{ id: 'L', tex: R`R(p_1,\dots,p_k;r)` }, { id: 'rel', tex: R`\le` }, { id: 'Rr', tex: R`R(p_1,M;r)` }, { id: 'w', tex: R`,\qquad M=R(p_2,\dots,p_k;r)` }],
  frames: [
    { caption: R`색 $2,\dots,k$를 하나의 "파랑"으로 합친다. $M$은 $k$에 대한 귀납으로 존재한다.`, highlight: ['w'] },
    { caption: R`두 색 정리: 색 1 단색 $p_1$-집합, 또는 "파랑" 단색 $M$-집합.`, highlight: ['Rr'] },
    { caption: R`그 $M$-집합 안에서는 색 $2,\dots,k$만 쓰이므로, $M$의 정의에 의해 어떤 $i\ge2$에 대해 색 $i$ 단색 $p_i$-집합이 있다.`, highlight: ['L', 'rel', 'Rr'] },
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
    { caption: R`4점: 삼각형과 그 안의 점. 넷이 볼록 위치가 아니다. 그래서 $ES(4)>4$.`, show: ['four'] },
    { caption: R`5점이면 언제나 넷이 볼록 사각형을 이룬다(초록). 그래서 $ES(4)=5=2^{4-2}+1$.`, show: ['five'] },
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
    { caption: R`볼록 껍질의 꼭짓점이 넷 이상이면, 그중 넷이 곧 볼록 사각형(초록)이다.`, show: ['one'] },
    { caption: R`아니면 껍질은 삼각형 $ABC$이고 안에 두 점 $p,q$가 있다.`, show: ['two'] },
    { caption: R`$p$에서 $A,B,C$로 선분을 그으면 삼각형이 세 조각. $q$가 든 조각을 $ABp$라 부르자.`, show: ['two', 'spokes', 'ABp'] },
    { caption: R`$C$는 $ABp$ 밖, $q$는 안. 그러니 선분 $Cq$는 $Ap$나 $Bp$를 건넌다(여기선 $Ap$).`, show: ['two', 'spokes', 'ABp', 'Cq'], highlight: { accent: ['Cq', 'pA'] } },
    { caption: R`엇갈리는 두 선분은 볼록 사각형의 대각선이다: 네 점 $A,p,C,q$가 볼록 위치.`, show: ['two', 'quad', 'Cq', 'pA'], highlight: { accent: ['Cq', 'pA'] } },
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
    { caption: R`빨강 단색인 $m$점(모든 4-집합이 볼록 위치) 중 $z$가 나머지의 볼록 껍질 안에 있다고 하자.`, highlight: { accent: ['z'] } },
    { caption: R`껍질을 삼각형들로 나눈다.`, show: ['diag'] },
    { caption: R`$z$는 그중 한 삼각형 $P_1P_2P_3$ 안에 있다. 세 점이 한 직선 위에 없으니 변 위는 아니다.`, show: ['diag', 'tri'] },
    { caption: R`그러면 $\{P_1,P_2,P_3,z\}$는 볼록 위치가 아니다: 파랑인 4-집합. 빨강 단색이라는 데 모순.`, show: ['diag', 'tri'], highlight: { blue: ['tri'], accent: ['z'] } },
  ],
};

/* ───────────────────────── pages ───────────────────────── */
const pages1 = [
  { id: 'p-ch9-r33', title: '여섯 점이면 단색 삼각형',
    goal: '램지 수의 정의를 잡고, $R(3,3)=6$을 "한 점의 모서리 → 비둘기집 → 이웃 셋" 논증과 오각형 칠하기로 이해한다.',
    takeaway: '$K_6$: 한 점에서 같은 색 모서리 셋 → 그 세 이웃 사이가 결정한다. $K_5$: 빨간 오각형 + 파란 오각별은 단색 삼각형이 없다. 그래서 $R(3,3)=6$.',
    about: ['def-9.1', 'ex-9.2'],
    blocks: [
      fig(figR33, R`$K_6$을 어떻게 칠해도 단색 삼각형이 생긴다: 한 점에서 같은 색 모서리 셋을 잡고, 그 끝점들 사이를 본다.`),
      st('def-9.1'),
      st('ex-9.2'),
      fig(figC5, R`점이 5개뿐이면 단색 삼각형을 피할 수 있다. 빨간 5-사이클과 파란 5-사이클로 나누면 된다.`, R`그래서 6은 가장 작은 값이다.`),
      pf('ex-9.2', { figs: { s1: sf(figR33), s3: sf(figC5) } }),
      tf(R`$R(3,3)=6$이므로 $K_5$의 모든 2-색칠에는 단색 삼각형이 없다.`, 'X', R`거짓. $R(3,3)=6$은 단색 삼각형이 **없는** $K_5$ 칠하기가 하나 **있다**는 뜻이다(오각형 칠하기). $K_5$를 모두 빨강으로 칠하면 물론 빨간 삼각형이 있다.`),
    ] },
  { id: 'p-ch9-recurrence', title: '한 점으로 쪼개기: $R(p,q)\\le R(p-1,q)+R(p,q-1)$',
    goal: '한 꼭짓점의 빨간 이웃·파란 이웃 나누기로 램지 수의 존재와 점화 부등식을 증명한다.',
    takeaway: '$v$의 빨간 이웃 $A$ 또는 파란 이웃 $B$ 중 하나는 충분히 크다. 큰 쪽 안에서 귀납 가정을 쓰고, 필요하면 $v$를 붙인다.',
    about: ['thm-9.3'],
    blocks: [
      fig(figSplit, R`한 점 $v$의 모서리 색이 나머지를 $A$(빨강)와 $B$(파랑)로 나눈다. 큰 쪽 안에서 한 단계 작은 문제를 풀고 $v$를 붙인다.`),
      st('thm-9.3'),
      text(R`예 9.2는 이 논증의 $p=q=3$ 경우다: $N=R(2,3)+R(3,2)=3+3=6$.`),
      pf('thm-9.3', { figs: { s1: sf(figBase), s2: sf(figPigeon), s3: sf(figAcase), s4: sf(figBcase) } }),
      qn(R`이 증명으로 $R(3,4)$의 상한을 구하라.`, R`$R(3,4)\le R(2,4)+R(3,3)=4+6=10$.`),
    ] },
  { id: 'p-ch9-binomial', title: '파스칼 표로 위에서 누르기',
    goal: '점화 부등식을 파스칼 항등식과 맞물려 $R(p,q)\\le\\binom{p+q-2}{p-1}$, 특히 $R(n,n)<4^n$을 얻는다.',
    takeaway: '점화식이 파스칼 덧셈과 같으니 상한은 이항계수: $R(p,q)\\le\\binom{p+q-2}{p-1}$, $R(n,n)<4^n$.',
    about: ['cor-9.4', 'rem-ch9-diagonal'],
    blocks: [
      fig(figPascal, R`각 칸은 위 칸과 왼쪽 칸의 합 이하다. 파스칼 삼각형과 같은 덧셈이라 상한이 이항계수가 된다.`),
      st('cor-9.4'),
      pf('cor-9.4', { figs: { s2: sf(figBinom), s3: sf(figDiag) } }),
      st('rem-ch9-diagonal', { layer: 'example' }),
    ] },
];
const pages2 = [
  { id: 'p-ch9-tree-clique', title: '나무 대 클리크: Chvátal 정리',
    goal: '$R(T,K_n)=(m-1)(n-1)+1$을 하한 구성(빨간 $K_{m-1}$ 조각들)과 상한 논증(파란 이웃이 많으면 귀납, 적으면 탐욕 매장)으로 이해한다.',
    takeaway: '하한: $K_{m-1}$ 조각 $n-1$개. 상한: 파란 이웃이 많은 점이 있으면 귀납, 없으면 빨간 최소 차수 $\\ge m-1$이라 나무를 탐욕적으로 넣는다.',
    about: ['def-9.5', 'thm-9.6'],
    blocks: [
      fig(figChv, R`빨간 $K_{m-1}$ 조각 $n-1$개에는 빨간 $T$도 파란 $K_n$도 없다. 그래서 $(m-1)(n-1)$점은 부족하다.`),
      st('def-9.5'),
      st('thm-9.6'),
      pf('thm-9.6', { figs: { s1: sf(figChvLow), s2: sf(figCase1), s3: sf(figRedDeg), s4: sf(figGreedy) } }),
      qn(R`$T$가 꼭짓점 $m$개인 별 $K_{1,m-1}$이고 $n=2$이면 $R(T,K_2)$는? 직접 확인하라.`, R`공식은 $(m-1)\cdot1+1=m$. $K_m$에 파란 모서리가 있으면 파란 $K_2$, 없으면 $K_m$ 전체가 빨강이라 빨간 별이 있다. $K_{m-1}$을 모두 빨강으로 칠하면 둘 다 없다.`),
    ] },
  { id: 'p-ch9-cycle-clique', title: '[O] 나무에서 사이클로',
    goal: '사이클–클리크 램지 수의 최근 결과와 그 하한 구성, 그리고 예외 $(3,3)$을 본다.',
    takeaway: '$R(C_m,K_n)=(m-1)(n-1)+1$ ($m\\ge n\\ge3$, $(m,n)\\ne(3,3)$). 하한은 나무와 같은 구성. 예외 $R(C_3,K_3)=6$은 오각형 칠하기 때문.',
    about: ['rem-ch9-cycle-clique'],
    blocks: [
      fig(figExcept, R`$m=n=3$이면 공식의 구성(4점)보다 오각형 칠하기(5점)가 더 크다. 그래서 $(3,3)$은 예외다.`),
      st('rem-ch9-cycle-clique'),
      Object.assign(fig(figChv, R`$R(C_4,K_3)\ge7$: 빨간 사이클은 한 조각(3점) 안에 갇혀 $C_4$가 못 되고, 파란 삼각형은 없다.`), { layer: 'example' }),
      qn(R`하한 구성에서 파란 $K_n$이 없는 이유는?`, R`파란 모서리는 서로 다른 조각 사이에만 있다. $n$개 점을 고르면 조각은 $n-1$개뿐이라 두 점이 같은 조각에 들어가고, 그 사이 모서리는 빨강이다.`),
    ] },
];
const pages3 = [
  { id: 'p-ch9-hypergraph', title: '하이퍼그래프 램지 정리',
    goal: '$r$-집합을 칠하는 램지 수를 정의하고, 한 점 $x$로 만든 유도 색칠로 $r$을 하나 낮추는 Ramsey의 증명을 따라간다.',
    takeaway: '$x$를 고르고 $(r-1)$-집합 $A$를 $A\cup\{x\}$의 색으로 칠한다. 유도 색칠의 단색 집합 안에서 한 단계 작은 문제를 풀고 $x$를 붙인다. 색이 많으면 색 $2..k$를 하나로 합친다.',
    about: ['def-9.7', 'thm-9.8'],
    blocks: [
      fig(figDerived, R`삼중쌍 $\{x,a,b\}$의 색을 쌍 $ab$에 옮기면 $r=3$ 문제가 $r=2$ 문제(보통 그래프 칠하기)로 내려간다.`),
      st('def-9.7'),
      st('thm-9.8'),
      pf('thm-9.8', { figs: { s1: sf(figPigeon1), s4: sf(figExtend), s5: sf(figMulti) } }),
      qn(R`$R(p,q;2)$는 무엇인가?`, R`2-집합은 모서리이므로 $R(p,q;2)=R(p,q)$이다. 위 증명의 유도 색칠은 이때 $x$의 빨간 이웃·파란 이웃 나누기가 되어 정리 9.3의 증명과 같아진다.`),
    ] },
];
const pages4 = [
  { id: 'p-ch9-happy-ending', title: '행복한 결말 정리',
    goal: '"다섯 점 중 넷은 볼록"이라는 관찰과 4-집합 색칠의 램지 정리로, 충분히 많은 점에는 볼록 $m$-각형이 있음을 보인다.',
    takeaway: '4-집합을 볼록이면 빨강, 아니면 파랑. 다섯 점이면 파랑 단색이 불가능하므로 $N=R(m,5;4)$점에는 빨강 단색 $m$-집합 = 볼록 위치의 $m$점이 있다.',
    about: ['def-ch9-convex', 'thm-9.9', 'rem-ch9-es-bounds'],
    blocks: [
      fig(figES4, R`4점은 볼록 사각형을 피할 수 있지만 5점은 못 피한다. 점이 많아지면 더 큰 볼록 다각형도 피할 수 없다.`),
      st('def-ch9-convex'),
      st('thm-9.9'),
      pf('thm-9.9', { figs: { s2: sf(figFive), s4: sf(figTriang) } }),
      st('rem-ch9-es-bounds', { layer: 'example' }),
      qn(R`위 증명은 $N(4)$로 어떤 값을 주며, 실제 최솟값 $ES(4)$는?`, R`증명의 $N=R(4,5;4)$는 매우 크다. 그러나 증명 첫 단락이 바로 "5점이면 볼록 사각형"이고, 삼각형과 그 안의 점(4점)은 볼록 사각형이 없으므로 $ES(4)=5=2^{4-2}+1$이다.`),
    ] },
];

const unit = {
  schema: 'mq/unit@2', id: 'ch9', source: 'kim-gt', title: '9. Ramsey theory',
  summary: R`충분히 큰 계는 질서 있는 부분을 품는다. $R(3,3)=6$에서 출발해, 한 점의 빨간 이웃·파란 이웃 나누기로 램지 수의 존재와 상한 $R(p,q)\le\binom{p+q-2}{p-1}$을 얻는다. 나무 대 클리크의 정확한 값(Chvátal), 사이클–클리크의 최근 결과, $r$-집합을 칠하는 하이퍼그래프 램지 정리를 거쳐, 볼록 다각형에 관한 행복한 결말 정리로 응용한다.`,
  origin: { kind: 'manual', createdAt: '2026-12-11', engine: 'claude-opus-5-5', notes: 'pipeline/manual/kim-gt-ch9.mjs' },
  covers: [{ loc: '§9.1–§9.5', pages: [100, 103] }],
  entities: E,
  parts: [
    { id: 'pt-ch9-cliques', title: '9.1 클리크의 램지 수', pages: pages1 },
    { id: 'pt-ch9-general', title: '9.2–9.3 일반 그래프의 램지 수', pages: pages2 },
    { id: 'pt-ch9-hyper', title: '9.4 균일 하이퍼그래프의 램지 정리', pages: pages3 },
    { id: 'pt-ch9-happy', title: '9.5 기하 응용: 행복한 결말 정리', pages: pages4 },
  ],
};
fs.writeFileSync(path.join(root, 'content/kim-gt/ch9.json'), JSON.stringify(unit, null, 1) + '\n');
console.log('wrote content/kim-gt/ch9.json —', E.length, 'entities,', [...pages1, ...pages2, ...pages3, ...pages4].length, 'pages');
