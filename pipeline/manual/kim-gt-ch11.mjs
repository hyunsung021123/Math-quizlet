// Hand-built unit: Kim, Introduction to Graph Theory, ch. 11 Extremal problems (§11.1–§11.5), figure-first style
// (same conventions as kim-gt-ch8.mjs). Coordinates and all numbers shown in captions are computed here.
//   node pipeline/manual/kim-gt-ch11.mjs   → writes content/kim-gt/ch11.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const R = String.raw;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const r3 = x => Math.round(x * 1000) / 1000;
const pol = (r, deg) => [r3(r * Math.cos(deg * Math.PI / 180)), r3(r * Math.sin(deg * Math.PI / 180))];
const add = (p, q) => [r3(p[0] + q[0]), r3(p[1] + q[1])];
const P = (id, at, label, o = {}) => Object.assign({ type: 'point', id, at, label, size: 4.5 }, o);
const S = (id, from, to, o = {}) => Object.assign({ type: 'segment', id, from, to }, o);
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
const sf = (viz, caption) => Object.assign({ viz }, caption ? { caption } : {});
const ex = (b) => Object.assign(b, { layer: 'example' });
const rg = (b) => Object.assign(b, { layer: 'rigor' });
function rng(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
const binom = (n, k) => { if (k < 0 || k > n) return 0; let r = 1; for (let i = 0; i < k; i++) r = r * (n - i) / (i + 1); return Math.round(r); };
const fx = (x, d = 2) => String(Math.round(x * 10 ** d) / 10 ** d);
function assert(c, m) { if (!c) throw new Error('assert: ' + m); }

/* ───────────────────────── entities ───────────────────────── */
const E = [];
const ent = (id, kind, label, name, statement, src, extra = {}) => E.push(Object.assign({ id, kind, label, ...(name ? { name } : {}), statement, source: src }, extra));
const steps = (...xs) => ({ steps: xs.map((x, i) => Object.assign({ id: 's' + (i + 1) }, typeof x === 'string' ? { md: x } : x)) });
const s1 = (page) => ({ loc: '§11.1', page });
const s2 = (page) => ({ loc: '§11.2', page });
const s3 = (page) => ({ loc: '§11.3', page });
const s4 = (page) => ({ loc: '§11.4', page });
const s5 = (page) => ({ loc: '§11.5', page });

// §11.1
ent('rem-ch11-mantel', 'remark', 'Remark', 'triangle-free graph의 edge 수',
  R`극값 그래프 이론은 그래프의 매개변수와 금지된 구조 사이의 양적 관계를 다룬다. 예컨대 Dirac 정리는 minimum degree와 Hamiltonian cycle의 존재를 잇는다.

가장 자연스러운 매개변수 하나는 edge 수다. $n$-vertex 그래프에 edge가 몇 개 있으면 삼각형이 보장되는가? 같은 말로, 삼각형이 없는 $n$-vertex 그래프의 edge 수의 최댓값은 얼마인가? $K_{\lceil n/2\rceil,\lfloor n/2\rfloor}$를 생각하면 이 최댓값은 적어도 $\lfloor n^2/4\rfloor$이다. 실제로 이것이 최댓값이다.`, s1(121));
ent('def-11.1', 'definition', 'Definition 11.1', 'extremal number, Turán 그래프',
  R`$\mathrm{ex}(n,F)$를 $F$를 subgraph로 갖지 않는 $n$-vertex 그래프의 edge 수의 최댓값이라 하자. 이 수를 $F$의 **extremal number** 또는 **Turán 수**라 한다. $T_r(n)$을 vertex가 $n$개인 균형 완전 $r$-분할 그래프, 곧 부분의 크기가 서로 많아야 1 차이 나는 완전 $r$-분할 그래프라 하고, $t_r(n)$을 그 edge 수라 하자. $T_r(n)$을 **Turán 그래프**라 한다.`, s1(121), {
  notes: R`$\mathrm{ex}(n,F)$는 $n$의 함수다. 정의에 의해 edge가 $\mathrm{ex}(n,F)$개보다 많은 $n$-vertex 그래프는 모두 $F$를 포함하고, edge가 정확히 $\mathrm{ex}(n,F)$개인 $F$-없는 $n$-vertex 그래프가 존재한다.` });
ent('thm-11.2', 'theorem', 'Theorem 11.2', 'Turán 정리',
  R`$n,r\ge1$이라 하자. $K_{r+1}$을 포함하지 않는 $n$-vertex 그래프의 edge는 많아야 $t_r(n)$개이고, 등호는 isomorphism 아래에서 $T_r(n)$일 때만 성립한다.`, s1(121), {
  uses: ['def-11.1', 'thm-11.4', 'prop-11.5'],
  proof: steps(
    R`$n\le r$이면 $T_r(n)=K_n$이므로 증명할 것이 없다. 모든 $n$-vertex 그래프는 $K_n$의 subgraph이고, edge가 $\binom n2=t_r(n)$개인 것은 $K_n$뿐이다. 이제 $n>r$이고 $n=qr+k$, $0\le k<r$이라 쓴다.`,
    { md: R`$T_r(n)$은 크기 $q+1$인 부분 $k$개와 크기 $q$인 부분 $r-k$개를 가진다. 그 complement는 각 부분을 클릭으로 만든 $kK_{q+1}\cup(r-k)K_q$이고, edge가 $k\binom{q+1}2+(r-k)\binom q2$개다.`, why: R`부분 크기의 합이 $k(q+1)+(r-k)q=qr+k=n$이고 크기 차이가 많아야 1이므로 이것이 균형 분할이다. 같은 부분의 두 점은 $T_r(n)$에서 이웃하지 않으므로 complement에서 이웃한다.` },
    { md: R`$G$를 $K_{r+1}$-없는 $n$-vertex 그래프라 하자. 그러면 $\alpha(\overline G)\le r$이므로, 정리 11.4(의 대우)에 의해 $e(\overline G)\ge k\binom{q+1}2+(r-k)\binom q2=e(\overline{T_r(n)})$이다. 곧 $e(G)=\binom n2-e(\overline G)\le\binom n2-e(\overline{T_r(n)})=t_r(n)$이다.`, why: R`$\overline G$의 independent set은 $G$의 클릭이다. $e(\overline G)<k\binom{q+1}2+(r-k)\binom q2$이면 정리 11.4가 $\alpha(\overline G)\ge r+1$, 곧 $G\supseteq K_{r+1}$을 준다.` },
    R`등호가 성립하면 $e(\overline G)=k\binom{q+1}2+(r-k)\binom q2$이고 $\alpha(\overline G)\le r$이므로, 명제 11.5를 $\overline G$에 적용하면 $\overline G\cong kK_{q+1}\cup(r-k)K_q=\overline{T_r(n)}$, 곧 $G\cong T_r(n)$이다.`,
  ) });
ent('ex-11.3', 'example', 'Example 11.3', '$n=10$에서의 Turán 정리',
  R`$\mathrm{ex}(10,K_4)$를 구해 보자. 균형 완전 3-분할 그래프 $T_3(10)$의 부분의 크기는 $4,3,3$이므로
$$t_3(10)=4\cdot3+4\cdot3+3\cdot3=33$$
이다. Turán 정리에 의해 $\mathrm{ex}(10,K_4)=33$이다. 따라서 vertex 10개, edge 34개 이상인 그래프는 모두 $K_4$를 포함하고, $T_3(10)$은 edge 33개인 $K_4$-없는 그래프다. complement로 계산해도 같은 수가 나온다:
$$\binom{10}2-\left(\binom42+\binom32+\binom32\right)=45-(6+3+3)=33.$$
등호 조건에 의해 $T_3(10)$은 isomorphism 아래에서 유일한 극값 그래프이기도 하다.`, s1(122), { uses: ['thm-11.2'] });
ent('thm-11.4', 'theorem', 'Theorem 11.4', 'Caro 1979, Wei 1981',
  R`$n,r\in\mathbb N$, $n\ge r$이고 $n=qr+k$, $0\le k<r$이라 하자. $e(G)<k\binom{q+1}2+(r-k)\binom q2$인 $n$-vertex 그래프 $G$는 $\alpha(G)\ge r+1$을 만족한다.`, s1(122), {
  proof: steps(
    { md: R`$m=e(G)$라 하자. $V(G)$의 순서 $\sigma=(v_1,\dots,v_n)$을 균등하게 무작위로 고르고, $U(\sigma)$를 자기의 모든 이웃보다 먼저 나오는 vertex의 집합이라 하자. 그러면 $U(\sigma)$는 independent set이다. $X(\sigma)=|U(\sigma)|$로 두면 $X=\sum_{v\in V(G)}I_v$이고, 여기서 $I_v(\sigma)$는 $v\in U(\sigma)$이면 1, 아니면 0이다.`, why: R`$U(\sigma)$의 두 점이 이웃이라면 둘 중 나중에 나오는 점은 자기보다 먼저 나온 이웃을 가지므로 $U(\sigma)$에 들 수 없다.` },
    { md: R`순서가 균등하게 무작위이므로 $v$가 자기의 모든 이웃보다 먼저 나올 확률은 $\Pr(I_v=1)=(d(v)+1)^{-1}$이다. linearity of expectation에 의해
$$\mathbb E[X]=\sum_{v}\mathbb E[I_v]=\sum_{v}\frac1{d(v)+1}.$$`, why: R`$\{v\}\cup N(v)$의 $d(v)+1$개 점의 상대 순서는 모두 같은 확률로 나타나고, 그중 $v$가 맨 앞인 것은 $1/(d(v)+1)$이다.` },
    { md: R`이 합을 아래로 누르기 위해, 정수 $T\ge n$에 대해 $g(T)$를 $\sum_v y_v=T$인 양의 정수 족 $(y_v)_{v\in V(G)}$ 전체에 걸친 $\sum_v1/y_v$의 최솟값이라 하자. $y_a\ge y_b+2$이면 $y_a,y_b$를 $y_a-1,y_b+1$로 바꾸어도 합 $T$는 그대로이고 $\sum_v1/y_v$는 순감소한다. 다음 부등식 때문이다.
$$\frac1{y_b}-\frac1{y_b+1}=\frac1{y_b(y_b+1)}>\frac1{(y_a-1)y_a}=\frac1{y_a-1}-\frac1{y_a}.$$`, why: R`$y_b+1\le y_a-1$이므로 $y_b(y_b+1)<(y_a-1)y_a$이다. 좌변은 $y_b$를 늘려 줄어드는 양, 우변은 $y_a$를 줄여 늘어나는 양이다.` },
    { md: R`따라서 $g(T)$는 원소끼리 많아야 1 차이 나는 족에서만 얻어진다. 또 $g$는 순감소한다. $T$에 대한 최소 족의 원소 하나에 1을 더하면 합이 $T+1$이고 역수 합이 더 작은 족이 되기 때문이다.`, why: R`족은 유한 개뿐이라 최솟값이 존재하고, 균형이 아닌 족은 위의 조작으로 더 작게 만들 수 있으므로 최소가 아니다. 합이 $T$인 균형 족은 순서를 빼면 유일하다.` },
    { md: R`이제
$$S:=2\left(k\binom{q+1}2+(r-k)\binom q2\right)+n=k(q+1)\cdot(q+1)+(r-k)q\cdot q$$
로 둔다. 곧 $S$는 $q+1$인 항 $k(q+1)$개와 $q$인 항 $(r-k)q$개, 모두 $n$개의 서로 많아야 1 차이 나는 항의 합이다. 따라서
$$g(S)=k(q+1)\cdot\frac1{q+1}+(r-k)q\cdot\frac1q=r.$$`, why: R`$n=qr+k=k(q+1)+(r-k)q$이므로 $2k\binom{q+1}2+k(q+1)=k(q+1)^2$이고 $2(r-k)\binom q2+(r-k)q=(r-k)q^2$이다.` },
    { md: R`수 $d(v)+1$들은 합이 $2m+n<S$인 양의 정수이므로
$$\mathbb E[X]\ge g(2m+n)>g(S)=r.\qquad(11.1)$$`, why: R`$\sum_v(d(v)+1)=2m+n$(handshake lemma)이고 가정 $m<k\binom{q+1}2+(r-k)\binom q2$에서 $2m+n<S$이다. 첫 부등식은 $g$의 정의, 둘째는 $g$의 순감소성이다.` },
    { md: R`따라서 $|U(\sigma)|\ge r+1$인 순서 $\sigma$가 존재하고, $G$는 크기 $r+1$인 independent set을 가진다.`, why: R`random variable은 적어도 한 번은 자기 expectation 이상의 값을 가진다. $X$는 정수이고 $X>r$인 값을 가지므로 $X\ge r+1$이다.` },
  ) });
ent('prop-11.5', 'proposition', 'Proposition 11.5', null,
  R`$n,r\in\mathbb N$, $n\ge r$이고 $n=qr+k$, $0\le k<r$이라 하자. $G$가 $e(G)=k\binom{q+1}2+(r-k)\binom q2$이고 $\alpha(G)\le r$인 $n$-vertex 그래프이면, $G$는 complete graph들의 서로소 합집합 $kK_{q+1}\cup(r-k)K_q$이다.`, s1(123), {
  uses: ['thm-11.4'],
  proof: steps(
    { md: R`정리 11.4의 증명의 기호를 쓴다. 이제 $\sum_v(d(v)+1)=S$이므로
$$\mathbb E[X]=\sum_v\mathbb E[I_v]=\sum_v\frac1{d(v)+1}\ge g(S)=r.\qquad(11.2)$$`, why: R`$2e(G)+n=2\bigl(k\binom{q+1}2+(r-k)\binom q2\bigr)+n=S$.` },
    { md: R`한편 $G$에는 크기 $r+1$인 independent set이 없으므로 $X\le r$, 곧 $\mathbb E[X]\le r$이고 따라서 $\mathbb E[X]=r$이다. 그러므로 (11.2)는 등호로 성립한다. 앞의 증명에 의해 수 $d(v)+1$들은 서로 많아야 1 차이 나므로, $k(q+1)$개 vertex의 degree는 $q$이고 $(r-k)q$개 vertex의 degree는 $q-1$이다. 또 $X$는 상수 random variable여야 한다.`, why: R`합이 $S$이고 역수 합이 $g(S)$인 족은 균형 족뿐이고, 그것은 $q+1$이 $k(q+1)$개, $q$가 $(r-k)q$개인 족이다. $X$가 상수가 아니면 $X(\sigma)>\mathbb E[X]=r$인 $\sigma$가 있어 $\alpha(G)\le r$에 모순이다.` },
    { md: R`$G$가 클릭들의 합집합이 아니라고 하자. 그러면 $xy,xz\in E(G)$이고 $yz\notin E(G)$인 $x,y,z\in V$가 있다.`, why: R`어떤 성분이 complete graph가 아니면 그 안에 이웃하지 않는 두 점이 있고, 그런 쌍 가운데 거리가 가장 짧은 $y,z$를 잡으면 거리는 2이다(최단 path의 처음 세 점 $y,x,w$에서 $y,w$가 이웃하지 않으면 더 짧은 쌍이 된다). 그 최단 path의 가운데 점이 $x$이다.` },
    { md: R`순서 $\sigma=(x,y,z,\dots)$와 $\sigma'=(y,z,x,\dots)$를 $V(G)\setminus\{x,y,z\}$ 위에서는 똑같이 잡는다. 그러면 $U(\sigma)$와 $U(\sigma')$는 $x\in U(\sigma)$, $y,z\notin U(\sigma)$이고 $x\notin U(\sigma')$, $y,z\in U(\sigma')$라는 점만 다르다. 따라서 $X(\sigma')=X(\sigma)+1$이라 $X$가 상수가 아니므로 모순이다. 그러므로 $G$는 클릭들의 서로소 합집합이다.`, why: R`$\sigma$에서 $x$는 맨 앞이고 $y,z$는 이웃 $x$ 뒤에 온다. $\sigma'$에서 $y$는 맨 앞, $z$ 앞에는 이웃이 아닌 $y$뿐이며, $x$는 이웃 $y$ 뒤에 온다. 나머지 vertex는 두 순서에서 자기 앞에 오는 vertex의 집합이 같으므로 소속이 같다.` },
    R`degree가 $q$인 vertex는 위수 $q+1$인 클릭에, degree가 $q-1$인 vertex는 위수 $q$인 클릭에 놓인다. vertex 수를 세면 $G$는 $K_{q+1}$ $k$개와 $K_q$ $r-k$개로 이루어진다.`,
  ) });
ent('thm-11.6', 'theorem', 'Theorem 11.6', 'Erdős–Stone 1946, Erdős–Simonovits 1966',
  R`$r\ge1$이고 $F$를 $\chi(F)=r+1$인 그래프라 하자. 주어진 $0<\gamma\le1/r$와 $F$에 대해, 모든 $n\ge n_0$에서 다음이 성립하는 $n_0\in\mathbb N$이 존재한다.
$$\mathrm{ex}(n,F)\le\left(1-\frac1r+\gamma\right)\frac{n^2}2.$$`, s1(124), {
  uses: ['lem-11.8', 'lem-11.9', 'ex-11.7'],
  proof: steps(
    R`$h=|V(F)|$로 두고, $G$를 $e(G)\ge\left(1-\frac1r+\gamma\right)\frac{n^2}2$인 $n$-vertex 그래프라 하자.`,
    R`보조정리 11.9에 의해 $G$는 위수 $m\ge\sqrt{\gamma/2}\,n$인 induced subgraph $H$를 가지고, 충분히 큰 모든 $n$에 대해 $\delta(H)\ge\left(1-\frac1r+\frac\gamma4\right)m$이다.`,
    { md: R`$m$도 $n$과 함께 무한대로 가므로 보조정리 11.8을 $\eta=\gamma/4$로 $H$에 적용할 수 있다. 그러면 $H$ 안에 $K_{r+1}(h)$가 있다. 예 11.7에 의해 이 완전 blow-up은 $F$를 포함한다. 따라서 $G$는 $F$를 포함하고, $\mathrm{ex}(n,F)$에 대한 주장된 상계가 증명된다.`, why: R`$m\ge\sqrt{\gamma/2}\,n\ge N(r,h,\gamma/4)$가 되도록 $n_0$을 크게 잡는다. 그러면 위 부등식을 만족하는 모든 $n$-vertex 그래프가 $F$를 포함하므로 $\mathrm{ex}(n,F)$는 그 값보다 작다.` },
  ) });
ent('rem-ch11-ess-limit', 'remark', 'Remark', '극한 밀도',
  R`$T_r(n)$은 $\chi(F)=r+1$인 subgraph $F$를 갖지 않는다. 정리 11.6은
$$\lim_{n\to\infty}\frac{\mathrm{ex}(n,F)}{\binom n2}=1-\frac1r$$
를 뜻한다. 여기서 $K_s(t)$는 각 부분에 vertex가 $t$개인 완전 $s$-분할 그래프를 나타낸다.`, s1(124), { uses: ['thm-11.6', 'def-11.1'],
  notes: R`$T_r(n)$은 $r$-색칠 가능하므로 색수 $r+1$인 subgraph를 가질 수 없다. 그래서 $\mathrm{ex}(n,F)\ge t_r(n)=\left(1-\frac1r-o(1)\right)\frac{n^2}2$이고, 정리 11.6의 상계와 합치면 극한이 나온다.` });
ent('ex-11.7', 'example', 'Example 11.7', '색칠된 그래프를 완전 blow-up에 매장하기',
  R`$h=|V(F)|$로 두고, $A_1,\dots,A_{r+1}$을 $K_{r+1}(h)$의 부분이라 하자. $F$의 적절한 $(r+1)$-색칠은 색 부류 $C_1,\dots,C_{r+1}$을 준다. 각 $C_i$를 $A_i$ 안으로 단사적으로 보낸다. $F$의 모든 edge의 두 끝은 색이 다르고, $K_{r+1}(h)$의 서로 다른 두 부분은 완전히 이어져 있다. 따라서 이 사상은 $F$를 $K_{r+1}(h)$의 subgraph로 매장한다. 복사본이 유도될 필요는 없으므로 nonedge에 대한 조건은 필요 없다.`, s1(124));
ent('lem-11.8', 'lemma', 'Lemma 11.8', '기본 blow-up 보조정리',
  R`모든 정수 $r,h\ge1$과 모든 $\eta>0$에 대해, 위수 $n\ge N$이고
$$\delta(G)\ge\left(1-\frac1r+\eta\right)n$$
인 모든 그래프 $G$가 $K_{r+1}(h)$를 포함하게 하는 정수 $N=N(r,h,\eta)$가 존재한다.`, s1(124), {
  proof: steps(
    { md: R`$r$에 대한 귀납법을 쓴다. $\eta\ge1/r$이면 위의 minimum degree 조건은 불가능하므로 $0<\eta<1/r$이라 가정해도 된다.`, why: R`그때 조건은 $\delta(G)\ge n$인데, 모든 vertex의 degree는 많아야 $n-1$이다.` },
    { md: R`먼저 $r=1$이라 하자(조건은 $\delta(G)\ge\eta n$). $v\in V(G)$이고 $S$가 $N(v)$의 $h$-부분집합인 쌍 $(v,S)$를 센다. 그 개수는 적어도
$$\sum_{v\in V(G)}\binom{d(v)}h\ge n\binom{\lfloor\eta n\rfloor}h$$
이다.`, why: R`각 $v$에 대해 $d(v)$는 $\eta n$ 이상인 정수이므로 $d(v)\ge\lfloor\eta n\rfloor$이다.` },
    { md: R`충분히 큰 모든 $n$에 대해
$$n\binom{\lfloor\eta n\rfloor}h>(h-1)\binom nh$$
이다.`, why: R`$n$이 충분히 크면 왼쪽 이항계수는 적어도 $(\eta n/2)^h/h!$이고(분자의 각 인수가 $\lfloor\eta n\rfloor-h+1\ge\eta n/2$), $\binom nh\le n^h/h!$이다. 따라서 $n(\eta/2)^h>h-1$이면 충분하다.` },
    R`$h$-집합은 $\binom nh$개뿐이므로, 비둘기집 원리에 의해 적어도 $h$개의 vertex의 이웃에 포함되는 $h$-집합 $S$가 있다. 그 vertex들 가운데 $h$개와 $S$는 $K_{h,h}=K_2(h)$를 이룬다.`,
    { md: R`이제 $r\ge2$이고 $r-1$에 대해 주장이 성립한다고 하자. 정수 $t\ge 4h/\eta$를 고정한다.
$$1-\frac1r+\eta\ge1-\frac1{r-1}+\eta$$
이므로, $n$이 충분히 크면 매개변수 $r-1,t,\eta$로 쓴 귀납 가정이 $K_r(t)$의 복사본을 준다. 그 부분을 $A_1,\dots,A_r$이라 하고 $U:=V(G)\setminus(A_1\cup\dots\cup A_r)$로 둔다.`, why: R`귀납 가정을 $h$ 대신 $t$로 쓴다. $n\ge N(r-1,t,\eta)$면 된다.` },
    { md: R`집합 $\mathcal W:=\{(u,v_1,\dots,v_r):u\in U,\ v_i\in A_i\cap N(u)\ (\text{모든 }i)\}$를 센다. 모든 $(v_1,\dots,v_r)\in A_1\times\dots\times A_r$에 대해 $U$ 안의 공통 이웃 수는
$$\Bigl|\bigcap_{i=1}^rN(v_i)\cap U\Bigr|\ge\sum_{i=1}^rd(v_i)-(r-1)n-rt\ge r\eta n-rt$$
이다. 따라서
$$|\mathcal W|\ge(r\eta n-rt)t^r.\qquad(11.3)$$`, why: R`$r$개 집합의 교집합 크기는 크기의 합에서 $(r-1)n$을 뺀 것 이상이고(포함배제), $U$ 밖의 점은 $rt$개다. $d(v_i)\ge(1-\frac1r+\eta)n$을 대입하면 $r(1-\frac1r+\eta)n-(r-1)n=r\eta n$이다.` },
    { md: R`어떤 $i$에 대해 $|N(u)\cap A_i|<h$인 $u\in U$를 **나쁘다**고 하자. 나쁜 vertex는 $\mathcal W$의 원소 $ht^{r-1}$개보다 적은 곳에 나타나고, 아무 vertex도 많아야 $t^r$개에 나타난다. 나쁘지 않은 vertex의 수를 $g$라 하면 $|\mathcal W|\le nht^{r-1}+gt^r$이다. (11.3)과 합치면
$$g\ge r\eta n-rt-\frac htn\ge\left(r-\frac14\right)\eta n-rt$$
이다. 따라서 충분히 큰 모든 $n$에 대해 $g\ge\eta n/2$이다.`, why: R`나쁜 $u$는 어떤 $i$에서 $v_i$의 선택지가 $h$개 미만이고 나머지는 많아야 $t$개씩이다. $t\ge4h/\eta$에서 $h/t\le\eta/4$이고, $r\ge2$이면 $(r-\frac14)\eta n-rt\ge\eta n/2$가 $n$이 크면 성립한다.` },
    { md: R`나쁘지 않은 각 $u$에 대해 모든 $i$에서 $h$-집합 $B_i(u)\subseteq N(u)\cap A_i$를 고른다. 가능한 순서쌍 $(B_1(u),\dots,B_r(u))$는 많아야 $\binom th^r$개다. $n$이 커서 $g>(h-1)\binom th^r$이면, 비둘기집 원리가 같은 순서쌍 $(B_1,\dots,B_r)$을 가진 서로 다른 vertex $u_1,\dots,u_h$를 준다. 집합
$$B_1,\dots,B_r,\{u_1,\dots,u_h\}$$
는 $K_{r+1}(h)$의 복사본의 부분이다. 이로써 귀납법이 끝난다.`, why: R`$B_i\subseteq A_i$이고 $A_i$들은 서로 완전히 이어져 있으며, 각 $u_j$는 모든 $B_i$의 모든 점과 이웃한다. $u_j\in U$이므로 $A_i$들과 서로소이다.` },
  ) });
ent('lem-11.9', 'lemma', 'Lemma 11.9', '조밀한 핵',
  R`$r\ge1$, $0<\gamma\le1/r$이라 하고 $c:=1-\frac1r+\frac\gamma2$로 두자. $n$-vertex 그래프 $G$가
$$e(G)\ge\left(1-\frac1r+\gamma\right)\frac{n^2}2$$
를 만족하면, $G$는 다음을 만족하는 위수 $m$인 induced subgraph $H$를 가진다.
$$m\ge\sqrt{\frac\gamma2}\,n\qquad\text{그리고}\qquad\delta(H)\ge c\left(m-\frac12\right).$$
특히 충분히 큰 모든 $n$에 대해 $\delta(H)\ge\left(1-\frac1r+\frac\gamma4\right)m$이다.`, s1(125), {
  proof: steps(
    R`$G$의 모든 induced subgraph $J$에 대해
$$\Phi(J):=e(J)-\frac c2|V(J)|^2$$
로 정의하고, $\Phi$를 최대로 하는 induced subgraph $H$를 고른다.`,
    { md: R`$\Phi(H)\ge\Phi(G)\ge\gamma n^2/4>0$이므로 $H$는 공그래프가 아니다. $m=|V(H)|$라 쓴다.`, why: R`$\Phi(G)\ge\left(1-\frac1r+\gamma\right)\frac{n^2}2-\frac c2n^2=\frac\gamma2\cdot\frac{n^2}2$. 공그래프의 $\Phi$는 0이다.` },
    { md: R`모든 $v\in V(H)$에 대해 $H$의 선택에 의해
$$0\le\Phi(H)-\Phi(H-v)=d_H(v)-c\left(m-\frac12\right)$$
이다. 이것이 minimum degree 주장이다.`, why: R`$H-v$도 $G$의 induced subgraph다. edge는 $d_H(v)$개 줄고, $\frac c2\bigl(m^2-(m-1)^2\bigr)=c\left(m-\frac12\right)$이다.` },
    { md: R`또
$$\frac{\gamma n^2}4\le\Phi(H)\le e(H)\le\frac{m^2}2$$
이므로 $m\ge\sqrt{\gamma/2}\,n$이다.`, why: R`$\Phi(H)\le e(H)$는 $\frac c2m^2\ge0$이기 때문이고, $e(H)\le\binom m2\le m^2/2$이다.` },
    { md: R`끝으로
$$c\left(m-\frac12\right)-\left(1-\frac1r+\frac\gamma4\right)m=\frac{\gamma m}4-\frac c2$$
이다. 우변은 $m\ge2c/\gamma$이면 음이 아니고, 앞의 선형 하계 $m\ge\sqrt{\gamma/2}\,n$에 의해 이것은 충분히 큰 모든 $n$에서 성립한다.`, why: R`$c-\left(1-\frac1r+\frac\gamma4\right)=\frac\gamma4$.` },
  ) });

// §11.2
ent('def-11.10', 'definition', 'Definition 11.10', '$\\varepsilon$-regular pair',
  R`서로소인 공집합이 아닌 vertex set $A,B$에 대해 그 edge 밀도를
$$d(A,B):=\frac{e(A,B)}{|A||B|}$$
로 쓴다. 서로소인 공집합이 아닌 vertex set의 쌍 $(A,B)$가 **$\varepsilon$-regular**($\varepsilon$-regular)이라는 것은, $|X|\ge\varepsilon|A|$, $|Y|\ge\varepsilon|B|$인 모든 $X\subseteq A$, $Y\subseteq B$에 대해
$$|d(X,Y)-d(A,B)|\le\varepsilon$$
이라는 것이다.`, s2(126));
ent('lem-11.11', 'lemma', 'Lemma 11.11', 'Szemerédi regularity lemma',
  R`모든 $\varepsilon>0$과 모든 정수 $m_0$에 대해, 위수가 충분히 큰 모든 그래프가 다음 분할을 가지게 하는 정수 $M=M(\varepsilon,m_0)$가 존재한다.
$$V(G)=V_0\mathbin{\dot\cup}V_1\mathbin{\dot\cup}\cdots\mathbin{\dot\cup}V_k,$$
$$m_0\le k\le M,\qquad|V_0|\le\varepsilon|V(G)|,\qquad|V_1|=\dots=|V_k|,$$
그리고 $1\le i<j\le k$인 쌍 $(V_i,V_j)$ 가운데 많아야 $\varepsilon k^2$개를 빼고 모두 $\varepsilon$-regular다.`, s2(127), {
  uses: ['def-11.10'],
  notes: R`regularity lemma의 증명은 생략한다. 이것이 Erdős–Stone–Simonovits 정리의 이 증명에서 진정으로 깊은 입력이다.` });
ent('lem-11.12', 'lemma', 'Lemma 11.12', '다분할 embedding 보조정리',
  R`$q,h\ge1$, $0<d\le1$이라 하자. $V_1,\dots,V_q$가 크기 $m$이 같은 쌍마다 서로소인 집합이고, 모든 쌍 $(V_i,V_j)$가 밀도 $d$ 이상인 $\varepsilon$-regular pair이라 하자.
$$\varepsilon\le\frac{(d/2)^{qh}}{4q}\qquad\text{그리고}\qquad m\ge4qh(d/2)^{-qh}$$
이면, 그래프는 각 $V_i$에 vertex가 $h$개씩인 완전 $q$-분할 그래프 $K_q(h)$의 복사본을 포함한다.`, s2(127), {
  uses: ['def-11.10'],
  proof: steps(
    { md: R`$qh$개의 vertex를 하나씩 고르면서, 아직 다 채우지 않은 각 부분 $V_j$에 대해 다른 부분에서 이미 고른 모든 vertex와 이웃한 $V_j$의 vertex들을 **후보 집합**으로 유지한다. 모든 후보 집합의 크기가 적어도
$$\zeta m,\qquad \zeta:=(d/2)^{qh}$$
임을 주장한다.`, why: R`처음에는 후보 집합이 $V_j$ 전체이므로 크기가 $m\ge\zeta m$이다.` },
    { md: R`실제로 $Y\subseteq V_j$를 현재 후보 집합이라 하자. $|Y|\ge\zeta m\ge\varepsilon m$이므로, regularity에 의해 다른 부분 $V_i$의 vertex 가운데 $Y$ 안의 이웃이 $(d-\varepsilon)|Y|\ge(d/2)|Y|$개보다 적은 것은 $\varepsilon m$개보다 적다.`, why: R`그런 vertex의 집합 $X$가 $|X|\ge\varepsilon m$이면 $d(X,Y)<d-\varepsilon\le d(V_i,V_j)-\varepsilon$이라 $\varepsilon$-regularity에 어긋난다. $\varepsilon\le\zeta/(4q)\le\zeta$이고 $\varepsilon\le d/2$이므로 $d-\varepsilon\ge d/2$이다.` },
    { md: R`어느 선택 단계에서든 앞으로의 후보 집합은 $q$개보다 적으므로, 그중 적어도 하나에 대해 나쁜 vertex는 $q\varepsilon m\le\zeta m/4$개보다 적다. 이미 고른 vertex는 많아야 $qh\le\zeta m/4$개의 선택지를 막는다. 따라서 유효한 새 vertex가 남는다.`, why: R`$\varepsilon\le\zeta/(4q)$와 $m\ge4qh\zeta^{-1}$을 쓴다. 현재 후보 집합의 크기는 $\zeta m$ 이상이고 $\zeta m-\zeta m/4-\zeta m/4>0$이다.` },
    { md: R`앞으로의 각 후보 집합을 새 vertex의 이웃과 교차시키면 그 집합의 적어도 $d/2$ 비율이 남는다. 후보 집합은 $qh$번보다 적게 줄어들므로 크기가 여전히 $(d/2)^{qh}m=\zeta m$ 이상이다. 이렇게 탐욕적으로 계속하면 원하는 $K_q(h)$를 얻는다.`, why: R`새 vertex는 나쁘지 않게 골랐으므로 각 후보 집합 $Y$ 안에 이웃이 $(d/2)|Y|$개 이상이다. 각 vertex는 자기 후보 집합에서 골랐으므로 다른 부분에서 먼저 고른 모든 vertex와 이웃한다.` },
  ) });
ent('rem-ch11-ess-regularity', 'remark', 'Proof of Theorem 11.6', 'regularity lemma를 쓴 다른 증명',
  R`정리 11.6(Erdős–Stone–Simonovits)의 상계는 regularity lemma(보조정리 11.11)와 다분할 embedding 보조정리(보조정리 11.12)로도 증명된다.`, s2(127), {
  uses: ['thm-11.6', 'lem-11.11', 'lem-11.12', 'thm-11.2', 'ex-11.7'],
  proof: steps(
    R`$q=r+1$, $h=|V(F)|$로 둔다. $F$의 적절한 $q$-색칠은 $F$를 $K_q(h)$에 매장하므로(예 11.7) 이 완전 다분할 그래프를 찾으면 충분하다.`,
    { md: R`매개변수를 고르는 명시적인 순서는 다음과 같다. $d:=\gamma/16$으로 두고,
$$0<\varepsilon<\min\left\{\frac\gamma{64},\frac{(d/2)^{qh}}{4q}\right\},\qquad m_0\ge\max\left\{q,\frac{16}\gamma,\frac1\varepsilon\right\}$$
을 고른다. $M=M(\varepsilon,m_0)$를 보조정리 11.11에서 받고, 마지막으로 $n\ge n_0$이면 모든 regularity 분할의 클러스터 크기가 $m\ge4qh(d/2)^{-qh}$이도록 $n_0$을 크게 잡는다. 위계 기호로는 $q,h$를 고정하고
$$\frac1{n_0}\ll\frac1M\ll\frac1{m_0}\ll\varepsilon\ll d\ll\gamma$$
의 순서다.`, why: R`클러스터 크기는 $m=(n-|V_0|)/k\ge(1-\varepsilon)n/M$이므로 $n$이 크면 원하는 만큼 크다.` },
    R`$e(G)\ge\left(1-\frac1r+\gamma\right)\frac{n^2}2$, $n\ge n_0$인 $n$-vertex 그래프 $G$에 regularity lemma를 적용한다. $[k]$ 위의 **축소 그래프** $R$을, $(V_i,V_j)$가 $\varepsilon$-regular이고 밀도가 $d$ 이상일 때 정확히 $ij\in E(R)$로 두어 만든다.`,
    { md: R`$V_0$에 닿는 모든 edge, 클러스터 내부의 모든 edge, regular가 아닌 쌍의 모든 edge, 밀도가 $d$ 미만인 regular pair의 모든 edge를 버린다. 네 손실은 각각 많아야
$$\varepsilon n^2,\qquad\frac{n^2}{2m_0},\qquad\varepsilon n^2,\qquad\frac{dn^2}2$$
이다. 매개변수의 선택에 의해 그 합은 $\gamma n^2/4$보다 작다.`, why: R`$V_0$의 각 점은 degree가 $n$ 미만이고 $|V_0|\le\varepsilon n$. 클러스터 내부는 $k\binom m2\le kmm/2\le nm/2\le n^2/(2k)\le n^2/(2m_0)$. regular 아닌 쌍은 $\varepsilon k^2$개 이하이고 쌍마다 $m^2$개 이하, $km\le n$. 밀도 $d$ 미만 쌍은 $\binom k2$개 이하이고 쌍마다 $dm^2$개 미만. 합은 $2\varepsilon n^2+\frac{n^2}{2m_0}+\frac{dn^2}2<\frac{\gamma}{32}n^2+\frac\gamma{32}n^2+\frac\gamma{32}n^2<\frac{\gamma n^2}4$.` },
    { md: R`남은 edge는 모두 $R$로 대표되는 쌍 안에 있고, 그런 쌍 하나에는 edge가 많아야 $m^2$개다. 따라서
$$e(R)m^2\ge\left(1-\frac1r+\gamma\right)\frac{n^2}2-\frac{\gamma n^2}4=\left(1-\frac1r+\frac\gamma2\right)\frac{n^2}2\ge\left(1-\frac1r+\frac\gamma2\right)\frac{k^2m^2}2$$
이다.`, why: R`$km=n-|V_0|\le n$이다.` },
    { md: R`결과적으로
$$e(R)>\left(1-\frac1r\right)\frac{k^2}2\ge t_r(k)$$
이다.`, why: R`$T_r(k)$의 부분 크기를 $a_1,\dots,a_r$이라 하면 코시–슈바르츠에 의해 $\sum a_i^2\ge k^2/r$이므로 $t_r(k)=\frac12\bigl(k^2-\sum a_i^2\bigr)\le\left(1-\frac1r\right)\frac{k^2}2$이다.` },
    R`Turán 정리가 $R$ 안의 $K_{r+1}=K_q$를 준다. 대응하는 $q$개의 클러스터는 보조정리 11.12의 가정을 만족하므로 $K_q(h)$를, 따라서 $F$의 복사본을 포함한다. 이로써 상계가 증명된다.`,
  ) });

// §11.3
ent('rem-ch11-degenerate', 'remark', 'Remark', '퇴화된 경우',
  R`Erdős–Stone–Simonovits 정리는 $\mathrm{ex}(n,H)$를 $o(n^2)$의 오차까지 정한다. edge가 하나 이상인 bipartite graph $H$에 대해서는 $1-1/(\chi(H)-1)=0$이므로 $\mathrm{ex}(n,H)=o(n^2)$이라는 것만 알려 준다. 다시 말해, 임의의 $\gamma>0$에 대해 $n\ge n_0$이면 edge가 $\gamma n^2$개 이상인 모든 $n$-vertex 그래프가 $H$를 subgraph로 포함하는 $n_0$이 있다. 그래서 bipartite graph는 극값 문제의 '퇴화된 경우'라고 한다. bipartite graph는 부류마다 다른 방법으로 다룬다.`, s3(128), { uses: ['thm-11.6'] });
ent('thm-11.13', 'theorem', 'Theorem 11.13', 'Kővári–Sós–Turán',
  R`$s,t\in\mathbb N$, $s\le t$라 하자. 그러면
$$\mathrm{ex}(n,K_{s,t})\le tn^{2-1/s}.$$`, s3(129), {
  proof: steps(
    { md: R`$G$를 edge가 적어도 $tn^{2-1/s}$개인 $n$-vertex 그래프라 하고 $V=V(G)$라 하자.
$$\sum_{v\in V}\binom{d(v)}s\ge n\binom{\lfloor2e(G)/n\rfloor}s\ge n\binom{\lfloor2tn^{1-1/s}\rfloor}s\ge\frac{(tn)^s}{s!}\ge t\binom ns.$$`, why: R`마지막 부등식은 $\binom ns\le n^s/s!$와 $t^s\ge t$에서 나온다.` },
    { md: R`첫 부등식은 정수 degree를 고르게 맞추는 데서 나온다. $\binom xs$의 연속한 차이가 감소하지 않기 때문이다.`, why: R`$\binom{x+1}s-\binom xs=\binom x{s-1}$은 $x$에 대해 감소하지 않는다. 그래서 $d(a)\ge d(b)+2$인 두 degree를 $d(a)-1,d(b)+1$로 바꾸면 합이 줄거나 같다. degree 합 $2e(G)$를 유지하며 고르게 맞추면 모든 값이 $\lfloor2e(G)/n\rfloor$ 이상이 된다.` },
    { md: R`끝에서 둘째 부등식에서 이항계수의 분자에 있는 $s$개 인수는 각각 적어도 $tn^{1-1/s}$이다. $tn^{1-1/s}\ge s$이기 때문이다.`, why: R`$x=tn^{1-1/s}$이라 하면 가장 작은 인수는 $\lfloor2x\rfloor-s+1\ge2x-s\ge x$이다. $x\ge s$인 이유: $tn^{2-1/s}\le e(G)\le n^2/2$이므로 $n^{1/s}\ge2t$, 곧 $n^{1-1/s}\ge(2t)^{s-1}$이고 $x\ge t(2t)^{s-1}\ge2^{s-1}\ge s$이다.` },
    { md: R`비둘기집 원리에 의해 어떤 $s$-집합 $S\subseteq V(G)$가 서로 다른 $t$개 이상의 vertex $v$의 $N(v)$에 들어 있다. 이 vertex들은 어느 것도 $S$에 있지 않으므로, 그중 $t$개와 $S$가 $K_{s,t}$의 복사본을 이룬다.`, why: R`쌍 $(v,S)$, $S\subseteq N(v)$, $|S|=s$의 개수는 $\sum_v\binom{d(v)}s\ge t\binom ns>(t-1)\binom ns$이고 $s$-집합은 $\binom ns$개다. $v\notin N(v)$이다.` },
  ) });
ent('rem-ch11-kst-sharp', 'remark', 'Remark', 'KST 상계는 얼마나 정확한가',
  R`모든 bipartite graph $H$는 어떤 $K_{s,t}$의 subgraph이므로, 이 정리는 모든 bipartite graph의 extremal number에 대한 상계를 준다. 다만 정확할 필요는 없다. 일반적인 고정된 $s\le t$에 대해 지수 $2-1/s$가 정확한지는 알려져 있지 않다. 그러나 $t$가 $s$에 비해 충분히 크면 상수배까지 이 상계와 맞는 구성이 있다. Kollár, Rónyai, Szabó는 1996년에 $t\ge s!+1$에 대해 이를 증명했다. Alon, Rónyai, Szabó는 조건을 $t\ge(s-1)!+1$로 개선했다. 이어서 Bukh는 절대상수 $C$에 대해 $t\ge C^s$를 얻었다 [Buk21]. 작은 $s,t$에 대해서는 $\mathrm{ex}(n,K_{2,2})=(\frac12+o(1))n^{3/2}$, $\mathrm{ex}(n,K_{3,3})=(\frac12+o(1))n^{5/3}$이 알려져 있다. 맞는 하계는 대수적 구성에서 나온다.`, s3(129), { uses: ['thm-11.13'] });
ent('thm-11.14', 'theorem', 'Theorem 11.14', null,
  R`$s\ge2$라 하자. 모든 $n\ge n_0$에 대해 다음이 성립하는 $n_0$이 존재한다: $e(G)\ge\frac15n^{2-2/(s+1)}$이고 $K_{s,s}$를 subgraph로 갖지 않는 $n$-vertex 그래프 $G$가 존재한다.`, s3(129), {
  notes: R`마찬가지로 probabilistic method로 임의의 $F$의 extremal number에 대한 하계를 증명할 수 있지만, 일반적으로 정확한 값을 주지는 않는다.`,
  proof: steps(
    { md: R`vertex set $[n]$ 위에서 각 쌍이 확률 $p=n^{-2/(s+1)}$로 (독립적으로) edge인 random graph $G$를 생각한다. $|A|=|B|=s$인 고정된 서로소 부분집합 $A,B\subseteq[n]$에 대해 $A$와 $B$ 사이의 모든 edge가 있을 확률은 $p^{s^2}$이다. 복사본이 유도될 필요가 없으므로 $A$나 $B$ 내부의 edge는 상관없다.`, why: R`$A$와 $B$ 사이의 쌍은 $s^2$개이고 서로 독립이다.` },
    { md: R`$X$를 $G$의 edge 수, $Y$를 $G$ 안의 서로 다른 $K_{s,s}$ 복사본의 수라 하자. linearity of expectation에 의해 충분히 큰 모든 $n$에 대해
$$\mathbb E[X-Y]=p\binom n2-\frac12\binom ns\binom{n-s}sp^{s^2}\ge\frac{n(n-1)}2p-\frac{n^{2s}p^{s^2}}{2(s!)^2}\ge\frac15n^{2s/(s+1)}$$
이다.`, why: R`$K_{s,s}$의 복사본은 순서 없는 쌍 $\{A,B\}$로 정해지고 그런 쌍은 $\frac12\binom ns\binom{n-s}s\le\frac{n^{2s}}{2(s!)^2}$개다. $pn^2=n^{2s/(s+1)}$이고 $n^{2s}p^{s^2}=n^{2s-2s^2/(s+1)}=n^{2s/(s+1)}$이므로 둘째 식은 $n^{2s/(s+1)}\bigl(\frac{n-1}{2n}-\frac1{2(s!)^2}\bigr)$이고, $s\ge2$면 괄호는 $n$이 클 때 $\frac12-\frac18-o(1)>\frac15$이다.` },
    { md: R`따라서 $X-Y\ge\frac15n^{2-2/(s+1)}$인 선택이 존재한다. 그런 그래프에서 $K_{s,s}$의 각 복사본마다 edge를 하나씩 지우면, edge가 적어도 $\frac15n^{2-2/(s+1)}$개이고 $K_{s,s}$의 복사본이 없는 그래프를 얻는다.`, why: R`$2s/(s+1)=2-2/(s+1)$. 지우는 edge는 많아야 $Y$개이고, 각 복사본은 edge를 하나 잃어 사라진다.` },
  ) });
ent('rem-ch11-c2k', 'remark', 'Remark', '대수적 구성',
  R`한편 대수적 구성은 아주 특정한 그래프에만 쓸 수 있지만 매우 좋은 하계를 줄 수 있다. 예를 들어 모든 $k\ge2$에 대해 $\mathrm{ex}(n,C_{2k})=O(n^{1+1/k})$임이 알려져 있다. 또 $k\in\{2,3,5\}$에 대해 $\mathrm{ex}(n,C_{2k})\ge cn^{1+1/k}$임도 알려져 있다. 이 하계들은 대수와 기하에서 오는 구성으로 증명된다. 아래에서 $C_4=K_{2,2}$에 대한 구성을 보이는데, 이것으로 대수적 구성이 어떤 것인지 짐작할 수 있다.`, s3(130));
ent('thm-11.15', 'theorem', 'Theorem 11.15', null,
  R`$\mathrm{ex}(n,K_{2,2})\ge\left(\frac12-o(1)\right)n^{3/2}.$`, s3(130), {
  proof: steps(
    R`$n$이 충분히 크면 $(1-o(1))\sqrt{n+1}$과 $\sqrt{n+1}$ 사이에 소수 $p$가 있다는 것이 알려져 있다. **polarity graph**라 불리는 다음 그래프 $G$를 생각한다.
$$V(G)=\mathbb F_p^2\setminus\{(0,0)\},\qquad E(G)=\{(a,b)(x,y):ax+by=1\}.$$
loop가 생기면 지운다.`,
    { md: R`서로 다른 두 vertex $u=(a,b)$, $v=(a',b')$에 대해 점 $(x,y)$가 둘 모두와 이웃하려면
$$ax+by=1\quad\text{그리고}\quad a'x+b'y=1$$
이어야 한다. 각 방정식을 만족하는 $\mathbb F_p^2$의 점들은 직선을 이룬다. $u,v$가 다르므로 두 직선은 다르고, 많아야 한 점에서 만난다. 따라서 $u$와 $v$의 공통 이웃은 많아야 하나이고, $G$는 $K_{2,2}$를 포함하지 않는다.`, why: R`$(a,b)\ne(0,0)$이므로 $ax+by=1$은 직선이다. 우변이 1로 고정되어 있으므로 $(a,b)$가 다르면 방정식이 정하는 직선도 다르다. $K_{2,2}$가 있다면 두 vertex가 공통 이웃을 둘 가진다.` },
    { md: R`또 모든 vertex의 degree는 $p$ 또는 $p-1$이다(loop가 지워진 vertex가 있으므로). 따라서 edge 수는 적어도 $\frac12(p-1)(p^2-1)\ge(\frac12-o(1))n^{3/2}$이다. isolated vertex를 더해 vertex를 $n$개로 만들면 끝난다.`, why: R`직선 $ax+by=1$은 점이 $p$개이고 원점을 지나지 않으므로 모두 vertex다. $(a,b)$ 자신이 그 위에 있으면(loop) 하나를 뺀다. $p^2-1\le n$이고 $p\ge(1-o(1))\sqrt{n+1}$이다.` },
  ) });
ent('rem-ch11-k33', 'remark', 'Remark', '$K_{3,3}$과 $K_{4,4}$',
  R`1966년 Brown은 $\mathrm{ex}(n,K_{3,3})\ge(\frac12-o(1))n^{5/3}$을, 1996년 Füredi는 $\mathrm{ex}(n,K_{3,3})\le(\frac12+o(1))n^{5/3}$을 증명했다. 이로써 $\mathrm{ex}(n,K_{3,3})$의 점근적 값이 정해진다. $K_{4,4}$에 대해서는 정확한 지수가 열린 문제다. 표준적인 상하계 사이에는 다음 틈이 남아 있다.
$$\Omega(n^{5/3})\le\mathrm{ex}(n,K_{4,4})\le O(n^{7/4}).$$
상계는 Kővári–Sós–Turán 상계이고, 하계는 알려진 $K_{3,3}$-없는 구성에서 나온다.`, s3(130), { uses: ['thm-11.13'] });

// §11.4
ent('rem-ch11-counting', 'remark', 'Remark', '복사본의 개수',
  R`Turán 문제는 $G$가 $F$를 포함하는지만 묻는다. $e(G)>\mathrm{ex}(n,F)$이면 $F$의 복사본이 몇 개 있어야 하는지 묻는 것이 자연스럽다. 복사본마다 edge를 하나씩 지우는 논증으로 적어도 $e(G)-\mathrm{ex}(n,F)$개의 복사본이 있음을 알 수 있지만, 흔히 훨씬 강한 하계가 성립한다. Turán 정리 때처럼 먼저 $K_3$을 생각하는 것이 자연스럽다. 다음 정리는 주어진 위수와 크기의 그래프 안의 삼각형 수에 대한 하계를 준다.`, s4(130), { uses: ['def-11.1'] });
ent('thm-11.16', 'theorem', 'Theorem 11.16', 'Moon–Moser, 1962',
  R`vertex가 $n$개, edge가 $m$개인 그래프 $G$는 적어도 $\frac m{3n}(4m-n^2)$개의 삼각형을 가진다.`, s4(130), {
  uses: ['lem-11.18'],
  proof: steps(
    { md: R`(11.5)를 $m'=e(\overline G)$, $d'(v)=n-1-d_G(v)$를 써서 $\overline G$에 대해 쓴다. 또 $k_3(\overline G)\le\sum\frac13\binom{d'(v)}2$이다. 이를 (11.5)에서 빼면
$$k_3(G)\ge\binom n3-(n-2)m'+\frac23\sum\binom{d'(v)}2$$
이다.`, why: R`(11.5)는 $G$와 $\overline G$에 대칭이므로 $k_3(G)+k_3(\overline G)=\binom n3-(n-2)m'+\sum_v\binom{d'(v)}2$. 이웃한 두 edge는 삼각형을 많아야 하나 만들고, 삼각형 하나에는 이웃한 edge 쌍이 vertex마다 하나씩 3개 있으므로 $3k_3(\overline G)\le\sum_v\binom{d'(v)}2$.` },
    { md: R`$\sum\binom{d'(v)}2$는 적어도 $n\binom{2m'/n}2$이고 $m'=\binom n2-m$이므로 $k_3(G)\ge\frac m{3n}(4m-n^2)$이다.`, why: R`$x\mapsto\binom x2=x(x-1)/2$는 볼록하고 $\sum_vd'(v)=2m'$이므로 Jensen 부등식. 대입하면 $\binom n3-(n-2)m'+\frac{2m'}3\left(\frac{2m'}n-1\right)=\binom n3-\left(n-\frac43\right)m'+\frac{4m'^2}{3n}$이고, $m'=\binom n2-m$을 넣어 전개하면 정확히 $\frac{m}{3n}(4m-n^2)$이다.` },
  ) });
ent('def-11.17', 'definition', 'Definition 11.17', null, R`$k_r(G)$를 $G$의 $r$-클릭의 개수라 하자.`, s4(131));
ent('rem-ch11-ramsey-mult', 'remark', 'Remark', 'Ramsey 정리의 세기 판',
  R`Moon–Moser 정리를 증명하기 전에 Ramsey 정리의 세기 판을 생각한다. $n\ge6$이면 $k_3(G)+k_3(\overline G)>0$임을 안다. 이 합은 얼마나 작을 수 있는가? uniform random graph에서 그 expectation은 $\frac14\binom n3$이다. 놀랍게도 이것이 점근적으로 최선이다.`, s4(131), { uses: ['def-11.17'] });
ent('lem-11.18', 'lemma', 'Lemma 11.18', null,
  R`그래프 $G$의 vertex가 $n$개, edge가 $m$개이면
$$k_3(G)+k_3(\overline G)=\binom n3-\frac12\sum_vd(v)(n-1-d(v))\qquad(11.4)$$
$$=\binom n3-(n-2)m+\sum_v\binom{d(v)}2.\qquad(11.5)$$`, s4(131), {
  uses: ['def-11.17'],
  proof: steps(
    R`$E(K_n)$의 2-색칠을 생각하고, $G$를 첫째 색의 edge로 이루어진 그래프라 하자. 단색 삼각형을 센다.`,
    { md: R`이웃한(vertex를 공유하는) 두 edge에 같은 색이면 무게 2, 다른 색이면 무게 $-1$을 준다. 단색 삼각형을 유도하는 vertex 삼중쌍은 전체 무게에 6을 기여하고, 다른 삼중쌍은 모두 0을 기여한다. 따라서 이웃한 edge 쌍 전체의 무게 합은 $6(k_3(G)+k_3(\overline G))$이다.`, why: R`이웃한 edge 쌍은 vertex 셋을 정확히 하나 정하고, 삼중쌍 하나에는 그런 쌍이 vertex마다 하나씩 3개 있다. 단색이면 $2+2+2=6$. 단색이 아니면 두 edge가 한 색, 나머지가 다른 색이라 같은 색 쌍 하나($+2$)와 다른 색 쌍 둘($-1-1$)로 0이다.` },
    { md: R`각 $v$에 대해 $v$에 닿는 edge 쌍들의 무게 합은
$$2\binom{d(v)}2+2\binom{n-1-d(v)}2-d(v)(n-1-d(v))$$
이다.`, why: R`$v$에는 $G$의 edge $d(v)$개와 $\overline G$의 edge $n-1-d(v)$개가 닿는다. 같은 색 쌍은 $\binom{d(v)}2+\binom{n-1-d(v)}2$개, 다른 색 쌍은 $d(v)(n-1-d(v))$개다.` },
    { md: R`$\binom y2+\binom{x-y}2=\binom x2-y(x-y)$이므로, $v$의 기여는 $2\binom{n-1}2-3d(v)(n-1-d(v))$이다. 모든 $v$에 대해 더하고 6으로 나누면 (11.4)를 얻는다. (11.4)를 전개하고 handshake lemma를 쓰면 (11.5)를 얻는다.`, why: R`$\frac n6\cdot2\binom{n-1}2=\binom n3$. 또 $\sum_vd(v)(n-1-d(v))=(n-1)2m-\sum_vd(v)^2$이고 $\sum_vd(v)^2=2\sum_v\binom{d(v)}2+2m$이므로 $\frac12\sum_vd(v)(n-1-d(v))=(n-2)m-\sum_v\binom{d(v)}2$.` },
  ) });
ent('thm-11.19', 'theorem', 'Theorem 11.19', 'Goodman, 1959',
  R`$n$-vertex 그래프와 그 complement는 합쳐서 적어도 $n(n-1)(n-5)/24$개의 삼각형을 가지고, $n\equiv1\pmod4$이면 이 하계는 정확하다.`, s4(131), {
  uses: ['lem-11.18'],
  proof: steps(
    { md: R`$d(v)(n-1-d(v))\le(n-1)^2/4$이므로 (11.4)는 적어도 $\binom n3-n(n-1)^2/8$이고, 이것이 주장된 하계다.`, why: R`산술–기하 평균 부등식. 그리고 $\binom n3-\frac{n(n-1)^2}8=n(n-1)\left(\frac{n-2}6-\frac{n-1}8\right)=\frac{n(n-1)(n-5)}{24}$.` },
    R`앞의 보조정리에 의해 $k_3(G)+k_3(\overline G)$는 vertex의 degree에만 의존한다. 그래서 등호는 모든 degree가 $(n-1)/2$일 때만 성립한다. 이것은 $n$이 홀수일 때만 가능하고, 그러면 handshake lemma에 의해 degree가 $(n-1)/2$인 vertex $n$개는 $(n-1)/2$가 짝수이게 한다. 곧 $n\equiv1\pmod4$이다.`,
    { md: R`$n=4q+1$이면 vertex에 $n$을 법으로 한 잉여류로 이름을 붙이고, 각 vertex를 순환 거리 $1,\dots,q$인 vertex들과 잇는다. 그 결과 그래프는 $2q=(n-1)/2$-regular이고 등호를 달성한다.`, why: R`각 vertex는 양쪽으로 거리 $1,\dots,q$인 $2q$개 점과 이웃한다. 모든 $v$에서 $d(v)=(n-1)/2$라 위의 부등식이 등호다.` },
  ) });
ent('rem-ch11-erdos-conj', 'remark', 'Remark', '$r>3$일 때',
  R`$r>3$일 때 $k_r(G)+k_r(\overline G)$의 최솟값은 얼마인가? Erdős는 random graph의 값이 점근적으로 최적이라고 추측했지만, Thomason이 1989년에 이미 $r=4$에서 이를 반증했다. 독립적으로 Sidorenko와 Thomason은, $K_r$ 대신 모든 고정된 그래프에 대해 같은 예측을 하는 더 일반적인 Burr–Rosta 추측도 반증했다. 이 문제는 이후 많은 연구를 이끌었다.`, s4(131), { uses: ['thm-11.19'] });
ent('rem-ch11-erdos-rademacher', 'remark', 'Remark', 'Erdős–Rademacher 문제',
  R`$r$이 $n$을 나누고 $m=t_r(n)$이면 균형 Turán 그래프 $T_r(n)$이 등호를 달성한다. 그러나 위 하계는 일반적으로 정확하지 않다. Erdős–Rademacher 문제는 $m$과 $n$에 대한 $k_r(G)$의 정확한 하계를 묻는다. Razborov는 플래그 대수(flag algebra)의 방법을 개발해 삼각형에 대한 점근적 답을 결정했다. Reiher는 모든 고정된 $r$에 대해 $k_r(G)$의 점근적으로 정확한 답을 결정했다. Liu, Pikhurko, Staden은 나중에, edge 밀도가 1에서 떨어져 있을 때 충분히 큰 모든 $n$에 대해 삼각형의 정확한 최소 개수를 결정했다.`, s4(132), { uses: ['thm-11.16'] });

// §11.5
ent('def-ch11-hom-density', 'definition', 'Definition', 'homomorphism density',
  R`$H$에서 $G$로의 **homomorphism**은 $H$의 모든 edge를 $G$의 edge로 보내는 사상 $f:V(H)\to V(G)$이다. 이 사상은 단사일 필요가 없다. $n=|V(G)|>0$에 대해
$$t(H,G)=\frac{\hom(H,G)}{n^{|V(H)|}},\qquad p=t(K_2,G)=\frac{2e(G)}{n^2}$$
로 정의한다. 그러면 $t(H,G)$는 균등 무작위 사상이 모든 edge를 보존할 확률이다. $p$의 분모가 $n(n-1)$이 아니라 $n^2$임에 주의하라.`, s5(132));
ent('conj-ch11-sidorenko', 'conjecture', 'Conjecture', 'Sidorenko 추측',
  R`모든 bipartite graph $H$와 공그래프가 아닌 모든 $G$에 대해
$$t(H,G)\ge p^{e(H)}.$$
비형식적으로, 이분 패턴은 적어도 random graph가 예측하는 만큼 자주 나타나야 한다.`, s5(132), { uses: ['def-ch11-hom-density'] });
ent('ex-ch11-sidorenko-p3', 'example', 'Example', '두 edge 길 $P_3$',
  R`두 edge 길 $P_3$에 대해 Sidorenko 추측은 익숙한 degree 제곱 부등식이다.
$$t(P_3,G)=\frac{\sum_{v\in V(G)}d(v)^2}{n^3}\ge\frac{\left(\sum_{v\in V(G)}d(v)\right)^2}{n^4}=p^2.$$
여기서 길의 두 끝은 같은 상을 가질 수 있으므로 $d(v)(d(v)-1)$이 아니라 $d(v)^2$이 나온다.`, s5(132), {
  uses: ['conj-ch11-sidorenko'],
  proof: steps(
    { md: R`$P_3=xyz$에서 가운데 $y$의 상 $v$를 먼저 정하면, $x$와 $z$의 상은 각각 $N(v)$에서 독립적으로 고른다. 따라서 $\hom(P_3,G)=\sum_vd(v)^2$이다.`, why: R`$x$와 $z$는 서로 이웃하지 않으므로 같은 점으로 가도 된다.` },
    { md: R`코시–슈바르츠 부등식 $\sum_vd(v)^2\ge\frac1n\left(\sum_vd(v)\right)^2$에서 위 부등식이 나오고, $\sum_vd(v)=2e(G)$이므로 우변은 $(2e(G)/n^2)^2=p^2=p^{e(P_3)}$이다.` },
  ) });
ent('rem-ch11-sidorenko-counterexample', 'remark', 'Remark', '보고된 반례',
  R`2026년 10월 OpenAI 발표는 반례를 보고한다: vertex 35개, edge 66개인 고정된 bipartite graph $H$와 공그래프가 아닌 그래프 $G$가
$$t(H,G)<t(K_2,G)^{66}$$
을 만족한다 [Ope26c]. 저장소는 이 유한 그래프 명제의 Lean 형식화를 보고한다. 8.9절의 프리프린트 상태 규약을 보라. 이 반례는 위의 기초적인 $P_3$ 계산을 바꾸지 않는다. 이것은 Sidorenko의 homomorphism density 추측이며, 이 장 앞에서 다룬 Burr–Rosta의 Ramsey 다중도 추측이 아니다.`, s5(132), { uses: ['conj-ch11-sidorenko', 'rem-ch11-erdos-conj'] });

/* ───────────────────────── figures ───────────────────────── */
const PARTC = ['accent', 'blue', 'teal', 'purple', 'green'];
// positions for a complete multipartite graph: parts around a circle, vertices spread perpendicular to the radius
function multiPos(sizes, Rr = 1.7, gap = 0.62, angs) {
  const r = sizes.length;
  const A = angs || (r === 2 ? [180, 0] : sizes.map((_, i) => 90 + 360 * i / r));
  const out = [];
  sizes.forEach((s, i) => {
    const c = pol(Rr, A[i]), th = A[i] * Math.PI / 180, perp = [-Math.sin(th), Math.cos(th)];
    for (let j = 0; j < s; j++) { const o = (j - (s - 1) / 2) * gap; out.push({ part: i, j, at: [r3(c[0] + o * perp[0]), r3(c[1] + o * perp[1])] }); }
  });
  return out;
}
const pn = ['a', 'b', 'c', 'd', 'e'];

// 1. K_{3,3} is triangle-free; one more edge makes a triangle
const figMantel = {
  kind: 'graph', layout: 'given', aspect: 1.1,
  vertices: [0, 1, 2].flatMap(i => [{ id: 'a' + (i + 1), at: [0, 1 - i], label: '', fill: 'accent' }, { id: 'b' + (i + 1), at: [2, 1 - i], label: '', fill: 'blue' }]),
  edges: [...[1, 2, 3].flatMap(i => [1, 2, 3].map(j => ({ id: `a${i}-b${j}`, from: 'a' + i, to: 'b' + j }))),
    { id: 'x', from: 'a1', to: 'a2', hidden: true, color: 'red', width: 3 }],
  vertexShape: 'dot',
  frames: [
    { caption: R`$K_{3,3}$에는 vertex가 여섯 개, edge가 $9=\lfloor 6^2/4\rfloor$개 있다. 모든 edge가 왼쪽과 오른쪽을 잇는다.` },
    { caption: R`cycle은 양쪽을 번갈아 다니므로 길이가 짝수다. 그래서 **삼각형이 없다**.`, highlight: { accent: ['a1-b1', 'a2-b1', 'a2-b2', 'a1-b2'] } },
    { caption: R`edge를 하나 더 넣으면 같은 쪽 두 점이 이어지고, 공통 이웃과 함께 삼각형이 생긴다.`, show: ['x'], highlight: { red: ['x', 'a1-b1', 'a2-b1'] } },
  ],
};

// 2. balanced vs unbalanced 3-partite on 7 vertices
function multiGraph(prefix, sizes, o = {}) {
  const pos = multiPos(sizes, o.Rr ?? 1.5, o.gap ?? 0.6);
  const vs = pos.map(p => ({ id: `${prefix}${pn[p.part]}${p.j + 1}`, at: p.at, label: '', fill: PARTC[p.part], part: p.part }));
  const es = [], intra = [];
  for (let i = 0; i < vs.length; i++) for (let j = i + 1; j < vs.length; j++) {
    const e = { id: `${vs[i].id}-${vs[j].id}`, from: vs[i].id, to: vs[j].id };
    if (vs[i].part !== vs[j].part) es.push(e); else intra.push(Object.assign(e, { id: 'i' + e.id, hidden: true, dash: true, color: 'gray' }));
  }
  return { vs: vs.map(({ part, ...v }) => v), es, intra, parts: vs };
}
const tb = multiGraph('p', [3, 2, 2]), ub = multiGraph('q', [4, 2, 1]);
const cnt = sz => { let s = 0; for (let i = 0; i < sz.length; i++) for (let j = i + 1; j < sz.length; j++) s += sz[i] * sz[j]; return s; };
assert(tb.es.length === cnt([3, 2, 2]) && ub.es.length === cnt([4, 2, 1]), 'T3(7) edges');
const figBalance = {
  kind: 'graph', layout: 'given', vertexShape: 'dot',
  vertices: [...tb.vs, ...ub.vs.map(v => Object.assign(v, { hidden: true }))],
  edges: [...tb.es, ...ub.es],
  sets: { T: tb.vs.map(v => v.id), U: ub.vs.map(v => v.id) },
  compare: true,
  frames: [
    { caption: R`$T_3(7)$에서는 세 부분의 크기가 $3,2,2$로 고르게 나뉜다. edge는 $3\cdot2+3\cdot2+2\cdot2=${cnt([3, 2, 2])}$개다.` },
    { caption: R`세 부분의 크기를 $4,2,1$로 바꾸면 edge가 $4\cdot2+4\cdot1+2\cdot1=${cnt([4, 2, 1])}$개로 줄어든다.`, hide: ['T'], show: ['U'] },
  ],
};

// 3. T_3(10) and its complement
const t10 = multiGraph('', [4, 3, 3], { Rr: 1.8, gap: 0.62 });
assert(t10.es.length === 33 && t10.intra.length === 12, 'T3(10)');
const intraStyle = Object.fromEntries(t10.intra.map(e => [e.id, { dash: false, color: 'ink' }]));
const makeT310 = (frames) => ({
  kind: 'graph', layout: 'given', vertexShape: 'dot', aspect: 1.1,
  vertices: t10.vs, edges: [...t10.es, ...t10.intra],
  sets: { cross: t10.es.map(e => e.id), intra: t10.intra.map(e => e.id), k4try: ['a1-b1', 'a1-c1', 'b1-c1', 'a2-b1', 'a2-c1'] },
  frames,
});
const figT310 = makeT310([
  { caption: R`$T_3(10)$의 세 부분을 주황색, 파란색, 청록색으로 표시했다. 각 부분의 크기는 $4,3,3$이다. 서로 다른 부분의 두 vertex는 모두 이웃하므로 $4\cdot3+4\cdot3+3\cdot3=33$이다.` },
  { caption: R`vertex 4개를 고르면 부분이 3개뿐이라 둘은 같은 부분에 있다. 그 둘은 이웃하지 않으므로 $K_4$가 없다.`, focus: ['a1', 'a2', 'b1', 'c1'], highlight: { accent: ['k4try'], red: ['ia1-a2'] }, show: ['ia1-a2'], style: { 'ia1-a2': { color: 'red', width: 2.5 } } },
  { caption: R`complement에서는 각 부분이 clique를 이루므로 $K_4\cup K_3\cup K_3$이 된다. complement의 edge 수는 $6+3+3=12$이고, 원래 그래프의 edge 수는 $45-12=33$이다.`, hide: ['cross'], show: ['intra'], style: intraStyle },
]);
const figT310c = makeT310([
  { caption: R`$T_r(n)$에서 $n=10$, $r=3$로 두면 $q=3$이고 $k=1$이다. 따라서 크기가 $q+1=4$인 부분 하나와 크기가 $q=3$인 부분 두 개가 생긴다.` },
  { caption: R`complement $\overline{T_3(10)}=K_4\cup K_3\cup K_3$의 edge 수는 $\binom42+2\binom32=12$이고 independence number는 $3=r$이다.`, hide: ['cross'], show: ['intra'], style: intraStyle },
]);

// 4. Caro–Wei: random ordering
const cw = { v: ['a', 'b', 'c', 'd', 'e', 'f', 'g'], at: {}, E: [['a', 'b'], ['a', 'c'], ['b', 'c'], ['c', 'd'], ['d', 'e'], ['d', 'g'], ['e', 'f'], ['f', 'g']] };
cw.v.forEach((v, i) => { cw.at[v] = pol(1.4, 90 + 360 * i / 7); });
const cwN = v => cw.E.filter(e => e.includes(v)).map(e => e[0] === v ? e[1] : e[0]);
const Uof = (order, Ed) => { const pos = Object.fromEntries(order.map((v, i) => [v, i])); return order.filter(v => Ed(v).every(w => pos[w] > pos[v])); };
const ord1 = ['d', 'a', 'f', 'b', 'g', 'c', 'e'], ord2 = ['b', 'g', 'e', 'a', 'd', 'c', 'f'];
const U1 = Uof(ord1, cwN), U2 = Uof(ord2, cwN);
const isInd = (U, Ed) => U.every(x => U.every(y => !Ed(x).includes(y)));
assert(isInd(U1, cwN) && isInd(U2, cwN), 'U independent');
const EX = cw.v.reduce((s, v) => s + 1 / (cwN(v).length + 1), 0);
const posLabels = order => Object.fromEntries(order.map((v, i) => [v, String(i + 1)]));
const cwEdges = cw.E.map(([a, b]) => ({ id: `${a}-${b}`, from: a, to: b }));
const figOrder = {
  kind: 'graph', layout: 'given',
  vertices: cw.v.map(v => ({ id: v, at: cw.at[v], label: `$${v}$` })),
  edges: cwEdges,
  frames: [
    { caption: R`그래프 $G$의 vertex를 무작위 순서 $1,2,\dots,7$로 배열해 보자.` },
    { caption: R`$\sigma$의 순서에서 모든 이웃보다 번호가 작은 vertex를 주황색으로 표시했다. 이렇게 고른 $U(\sigma)$의 vertex ${U1.length}개는 서로 이웃하지 않는다.`, labels: posLabels(ord1), highlight: { accent: U1 } },
    { caption: R`순서를 바꾸면 $U$의 원소가 달라진다. 이번에도 크기는 ${U2.length}이다. 순서를 어떻게 정하든 $U$는 independent set이다.`, labels: posLabels(ord2), highlight: { accent: U2 } },
    { caption: R`크기의 평균이 $\sum_v\frac1{d(v)+1}=${fx(EX)}>2$이므로 $|U(\sigma)|\ge3$인 순서가 적어도 하나 있다.`, labels: Object.fromEntries(cw.v.map(v => [v, `${cwN(v).length}`])) },
  ],
};
assert(EX > 2 && Math.max(U1.length, U2.length) >= 3, 'cw example');

// 5. probability 1/(d+1)
const stN = [90, 210, 330].map(g => pol(1, g));
const figProb = {
  kind: 'plane', view: [-1.6, 1.6, -0.95, 1.45], axes: false,
  elements: [
    ...stN.map((p, i) => S('e' + i, [0, 0], p, { color: 'gray' })),
    ...stN.map((p, i) => P('w' + i, p, `$w_${i + 1}$`, { labelPos: ['n', 'sw', 'se'][i] })),
    P('v', [0, 0], '$v$', { size: 6, color: 'accent', labelPos: 'e' }),
  ],
  frames: [
    { caption: R`$v$와 그 이웃 $d(v)=3$개, 이렇게 네 vertex의 상대적인 순서만 살펴보면 된다.` },
    { caption: R`$v$가 네 vertex 중 맨 앞에 오면 $v\in U(\sigma)$이다.`, labels: { v: '$v$: 1', w0: '2', w1: '4', w2: '3' }, highlight: { green: ['v'] } },
    { caption: R`이웃 중 하나가 먼저 나오면 $v\notin U(\sigma)$이다. 네 vertex가 각각 맨 앞에 올 확률은 같으므로 $\Pr(v\in U)=\frac1{d(v)+1}=\frac14$이다.`, labels: { v: '$v$: 3', w0: '1', w1: '2', w2: '4' }, highlight: { red: ['v'] } },
  ],
};

// 6. balancing bars
const fams = [[5, 1, 3], [4, 2, 3], [3, 3, 3]];
const barEls = [];
fams.forEach((fam, k) => fam.forEach((y, i) => {
  const x0 = i * 1.3;
  barEls.push(F(`b${k}${i}`, [[x0, 0], [x0 + 0.9, 0], [x0 + 0.9, y], [x0, y]], { color: ['accent', 'blue', 'teal'][i], hidden: k > 0 }));
  barEls.push(T(`l${k}${i}`, [x0 + 0.45, y + 0.35], `$${y}$`, { hidden: k > 0 }));
}));
const recip = fam => fam.reduce((s, y) => s + 1 / y, 0);
const setOf = k => fams[k].flatMap((_, i) => [`b${k}${i}`, `l${k}${i}`]);
const figBars = {
  kind: 'plane', view: [-0.4, 3.9, -0.9, 6.0], axes: false,
  sets: { F0: setOf(0), F1: setOf(1), F2: setOf(2) },
  elements: [S('base', [-0.2, 0], [3.7, 0], { color: 'gray' }), ...barEls, T('sum', [1.75, -0.5], '합 $T=9$')],
  frames: [
    { caption: R`$(5,1,3)$의 세 수를 더하면 9이고 역수의 합은 $\sum 1/y={${fx(recip(fams[0]), 3)}}$이다.` },
    { caption: R`큰 수를 1만큼 줄이고 작은 수를 1만큼 늘리면 $(4,2,3)$이 되고 $\sum 1/y={${fx(recip(fams[1]), 3)}}$이다. 작은 수의 역수가 줄어드는 폭이 큰 수의 역수가 늘어나는 폭보다 크다.`, hide: ['F0'], show: ['F1'] },
    { caption: R`$(3,3,3)$에서는 어느 두 수의 차이도 2 이상이 아니다. 이때 $\sum 1/y=1$이며, 이것이 최솟값 $g(9)$이다.`, hide: ['F0'], show: ['F2'] },
  ],
};
assert(recip(fams[0]) > recip(fams[1]) && recip(fams[1]) > recip(fams[2]), 'bars');

// 7. S and g(S) in the concrete case n=10, r=3
const figS = {
  kind: 'formula',
  parts: [{ id: 'S', tex: 'S' }, '=', { id: 'L', tex: R`2\Bigl(k\tbinom{q+1}{2}+(r-k)\tbinom{q}{2}\Bigr)+n` }, '=', { id: 'Rr', tex: R`k(q+1)\cdot(q+1)+(r-k)q\cdot q` }],
  frames: [
    { caption: R`edge 수가 문턱값과 같을 때의 $\sum(d(v)+1)$을 $S$라고 하자.`, highlight: ['L'] },
    { caption: R`$n=k(q+1)+(r-k)q$을 대입하면 크기가 $q+1$인 수 $k(q+1)$개와 크기가 $q$인 수 $(r-k)q$개의 합이 된다. 두 값의 차이가 1이므로 **균형 족**이다.`, highlight: ['Rr'] },
    { caption: R`예를 들어 $n=10,r=3$이면 $q=3,k=1$이고 $S=2(6+3+3)+10=34=4\cdot4+6\cdot3$이다.`, labels: { L: R`2(6+3+3)+10`, Rr: R`4+4+4+4+3+3+3+3+3+3` } },
    { caption: R`이 예에서는 $g(S)=4\cdot\frac14+6\cdot\frac13=3=r$이다. 같은 계산을 일반화하면 $g(S)=k(q+1)\frac1{q+1}+(r-k)q\frac1q=r$을 얻는다.`, labels: { S: 'g(S)', L: R`4\cdot\tfrac14+6\cdot\tfrac13`, Rr: '3=r' }, highlight: ['Rr'] },
  ],
};
const figCWchain = {
  kind: 'formula',
  parts: [{ id: 'EX', tex: R`\mathbb E[X]` }, '=', { id: 'sum', tex: R`\sum_v \frac{1}{d(v)+1}` }, { id: 'ge', tex: R`\ge` }, { id: 'g1', tex: 'g(2m+n)' }, { id: 'gt', tex: '>' }, { id: 'g2', tex: 'g(S)' }, '=', { id: 'r', tex: 'r' }],
  frames: [
    { caption: R`$d(v)+1$들은 합이 $2m+n$인 양의 정수들이다. 이 조건에서 역수의 합이 가질 수 있는 가장 작은 값이 $g$다.`, highlight: ['sum', 'ge', 'g1'] },
    { caption: R`$m$이 문턱값보다 작으므로 $2m+n<S$이고, $g$는 순감소한다.`, highlight: ['g1', 'gt', 'g2'] },
    { caption: R`평균이 $r$보다 크므로 어떤 순서에서 $|U(\sigma)|\ge r+1$이다.`, highlight: ['EX', 'r'] },
  ],
};

// 8. Prop 11.5: the swap x,y,z
const sw = { x: [0, 1], y: [-1.1, 0], z: [1.1, 0], w: [1.1, -1.2], u: [-1.1, -1.2] };
const swE = [['x', 'y'], ['x', 'z'], ['z', 'w'], ['y', 'u'], ['u', 'w']];
const swN = v => swE.filter(e => e.includes(v)).map(e => e[0] === v ? e[1] : e[0]);
const sg1 = ['x', 'y', 'z', 'w', 'u'], sg2 = ['y', 'z', 'x', 'w', 'u'];
const SU1 = Uof(sg1, swN), SU2 = Uof(sg2, swN);
assert(SU2.length === SU1.length + 1, 'swap +1');
const figSwap = {
  kind: 'graph', layout: 'given', aspect: 1.3,
  vertices: Object.entries(sw).map(([id, at]) => ({ id, at, label: `$${id}$` })),
  edges: swE.map(([a, b]) => ({ id: `${a}-${b}`, from: a, to: b })),
  frames: [
    { caption: R`서로소인 clique들의 합집합이 아닌 그래프에서는 $xy,xz$는 edge이고 $yz$는 edge가 아닌 세 vertex를 찾을 수 있다.`, highlight: { blue: ['x-y', 'x-z'] } },
    { caption: R`순서를 $\sigma=(x,y,z,\dots)$로 정하면 주황색으로 표시한 $U(\sigma)=\{${SU1.join(',')}\}$을 얻는다.`, labels: posLabels(sg1), highlight: { accent: SU1, blue: ['x-y', 'x-z'] } },
    { caption: R`처음 세 자리만 $(y,z,x)$로 바꾸면 $U(\sigma')=\{${SU2.join(',')}\}$이 된다. 나머지 vertex는 자신보다 앞선 vertex의 집합이 그대로이므로 선택 여부가 바뀌지 않는다. 따라서 independent set의 크기가 **하나 늘어난다**.`, labels: posLabels(sg2), highlight: { accent: SU2, blue: ['x-y', 'x-z'] } },
  ],
};
const figInduced = {
  kind: 'graph', layout: 'given', aspect: 1.4,
  vertices: [['1', [0, 0]], ['2', [1, 0.6]], ['3', [2, 0]], ['4', [1, -0.6]], ['5', [3, 0]]].map(([id, at]) => ({ id, at })),
  edges: [['1', '2'], ['1', '4'], ['2', '4'], ['2', '3'], ['4', '3'], ['3', '5']].map(([a, b]) => ({ id: `${a}-${b}`, from: a, to: b })),
  showIds: true,
  frames: [
    { caption: R`complete graph가 아닌 connected component에서는 $1,5$처럼 서로 이웃하지 않는 두 vertex를 찾을 수 있다.` },
    { caption: R`이웃하지 않는 쌍 중 거리가 가장 짧은 $y=1$과 $z=3$의 거리는 2다. 중간 vertex를 $x=2$라 하면 $xy,xz\in E$이고 $yz\notin E$이다.`, highlight: { blue: ['1-2', '2-3'] }, labels: { '1': '$y$', '2': '$x$', '3': '$z$' } },
  ],
};

// 9. density ladder (ESS)
const lad = [[2, 0, R`이분 ($C_4$, 트리)`], [3, 1 / 2, R`$K_3$, $C_5$`], [4, 2 / 3, R`$K_4$`], [5, 3 / 4, R`$K_5$`]];
const figLadder = {
  kind: 'plane', view: [1.3, 5.9, -0.18, 1.18], equal: false, axes: { x: R`$\chi(F)$`, y: '극한 밀도' }, ticks: true,
  elements: [
    { type: 'line', id: 'one', point: [0, 1], dir: [1, 0], color: 'gray', dash: true },
    T('onel', [2.3, 1.07], R`밀도 1`, { color: 'gray' }),
    ...lad.map(([c, y, lb], i) => P('L' + i, [c, r3(y)], lb, { size: 6, color: PARTC[i], labelPos: i === 0 ? 'ne' : 'nw' })),
  ],
  frames: [
    { caption: R`$\mathrm{ex}(n,F)/\binom n2\to1-\frac1{\chi(F)-1}$이다. 극한 밀도를 결정하는 것은 금지한 그래프의 **색수**다.` },
    { caption: R`bipartite graph는 $\chi=2$이므로 극한 밀도가 0이다. 즉 extremal number는 $o(n^2)$이다. 11.3절에서는 이 경우에 edge 수가 실제로 얼마나 빠르게 증가하는지 따로 살핀다.`, highlight: { accent: ['L0'] } },
    { caption: R`$K_3$과 $C_5$는 모양이 다르지만 둘 다 $\chi=3$이므로 극한 밀도는 $\frac12$로 같다.`, highlight: { blue: ['L1'] } },
  ],
};

// 10. Example 11.7: C5 into K_3(2)
const c5 = [0, 1, 2, 3, 4].map(i => add([-3.2, 0], pol(1.1, 90 + 72 * i)));
const c5cls = [0, 1, 0, 1, 2];
const kb = multiPos([2, 2, 2], 1.25, 0.7).map(p => ({ id: `${pn[p.part]}${p.j + 1}`, at: add([1.6, -0.1], p.at), part: p.part }));
const c5map = ['a1', 'b1', 'a2', 'b2', 'c1'];
const kbE = [];
for (let i = 0; i < kb.length; i++) for (let j = i + 1; j < kb.length; j++) if (kb[i].part !== kb[j].part) kbE.push({ id: `${kb[i].id}-${kb[j].id}`, from: kb[i].id, to: kb[j].id });
const embedIds = [0, 1, 2, 3, 4].map(i => { const a = c5map[i], b = c5map[(i + 1) % 5]; const e = kbE.find(e => (e.from === a && e.to === b) || (e.from === b && e.to === a)); assert(e, 'embed edge'); return e.id; });
const figEmbed = {
  kind: 'graph', layout: 'given', aspect: 1.9,
  vertices: [...c5.map((at, i) => ({ id: 'f' + (i + 1), at, label: `${i + 1}`, fill: PARTC[c5cls[i]] })),
    ...kb.map(v => ({ id: v.id, at: v.at, label: `${c5map.indexOf(v.id) + 1 || ''}`, fill: PARTC[v.part] }))],
  edges: [...[0, 1, 2, 3, 4].map(i => ({ id: `F${i}`, from: 'f' + (i + 1), to: 'f' + ((i + 1) % 5 + 1) })), ...kbE.map(e => Object.assign(e, { color: 'light' }))],
  sets: { emb: embedIds, Fe: ['F0', 'F1', 'F2', 'F3', 'F4'] },
  frames: [
    { caption: R`$F=C_5$이면 $\chi(F)=3$이다. 그림의 3색칠에서 같은 색을 가진 vertex들을 모으면 $C_1=\{1,3\}$, $C_2=\{2,4\}$, $C_3=\{5\}$가 된다.`, highlight: { ink: ['Fe'] } },
    { caption: R`완전 blow-up $K_3(2)$의 각 부분 $A_1,A_2,A_3$을 색으로 구분했다. 서로 다른 부분에 속한 두 vertex는 모두 이웃한다.`, focus: kb.map(v => v.id) },
    { caption: R`색 부류 $C_i$를 $A_i$에 넣자. $F$의 각 edge는 양 끝점의 색이 다르므로 $K_3(2)$의 edge로 옮겨진다. subgraph를 찾는 것이므로 원래 이웃하지 않는 두 점이 옮긴 뒤 이웃해도 괜찮다.`, highlight: { accent: ['emb'], ink: ['Fe'] } },
  ],
};

// 11. Lemma 11.8 induction step (r=2, t=4, h=2)
const A1 = [0, 1, 2, 3].map(j => [r3(-2.6 + j * 0.55), 1.4]);
const A2 = [0, 1, 2, 3].map(j => [r3(0.95 + j * 0.55), 1.4]);
const Uu = [0, 1, 2, 3, 4].map(j => [r3(-1.9 + j * 0.95), -0.9]);
const nbr = { u1: [['a1', 'a2', 'a3'], ['b1', 'b2']], u2: [['a1', 'a2'], ['b1', 'b2', 'b4']], u3: [['a4'], ['b3', 'b4']], u4: [['a2', 'a3', 'a4'], ['b2', 'b3']], u5: [['a2', 'a3'], ['b1', 'b4']] };
const Bsel = { u1: [['a1', 'a2'], ['b1', 'b2']], u2: [['a1', 'a2'], ['b1', 'b2']], u4: [['a3', 'a4'], ['b2', 'b3']], u5: [['a2', 'a3'], ['b1', 'b4']] };
const blEls = [
  F('boxA1', [[-2.85, 1.12], [-0.8, 1.12], [-0.8, 1.68], [-2.85, 1.68]], { color: 'accent', opacity: 0.25 }),
  F('boxA2', [[0.7, 1.12], [2.75, 1.12], [2.75, 1.68], [0.7, 1.68]], { color: 'blue', opacity: 0.25 }),
  T('lA1', [-1.82, 2.0], '$A_1$'), T('lA2', [1.72, 2.0], '$A_2$'), T('lU', [-2.6, -0.9], '$U$'),
];
for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) blEls.push(S(`k${i}${j}`, 'a' + (i + 1), 'b' + (j + 1), { color: 'light', width: 1 }));
const uEdge = [];
for (const [u, [na, nb2]] of Object.entries(nbr)) for (const w of [...na, ...nb2]) { const id = `${u}${w}`; uEdge.push(id); blEls.push(S(id, u, w, { color: 'gray', width: 1.2, hidden: true })); }
A1.forEach((p, j) => blEls.push(P('a' + (j + 1), p, `$a_${j + 1}$`, { color: 'accent', labelPos: 'n' })));
A2.forEach((p, j) => blEls.push(P('b' + (j + 1), p, `$b_${j + 1}$`, { color: 'blue', labelPos: 'n' })));
Uu.forEach((p, j) => blEls.push(P('u' + (j + 1), p, `$u_${j + 1}$`, { color: 'ink', labelPos: 's' })));
const common = Object.keys(nbr).filter(u => nbr[u][0].includes('a2') && nbr[u][1].includes('b2'));
const selIds = Object.entries(Bsel).flatMap(([u, [x, y]]) => [...x, ...y].map(w => u + w));
const kIds = ['u1', 'u2'].flatMap(u => ['a1', 'a2', 'b1', 'b2'].map(w => u + w)).concat(['k00', 'k01', 'k10', 'k11']);
const figBlowStep = {
  kind: 'plane', view: [-3.0, 3.0, -1.45, 2.25], axes: false,
  sets: { uE: uEdge, sel: selIds, Kh: kIds },
  elements: blEls,
  frames: [
    { caption: R`귀납 가정으로 $K_r(t)$을 찾았다. 그림에서는 $r=2$, $t=4$이다. $A_1$과 $A_2$ 사이의 모든 edge를 연한 선으로 그렸다. 나머지 vertex의 집합은 $U$다.` },
    { caption: R`minimum degree가 크므로 $(a_2,b_2)$처럼 고른 쌍에는 $U$ 안에 공통 이웃이 많다. 그림에서는 $${common.map(u => u.replace('u', 'u_')).join(',')}$가 공통 이웃이다. 이런 $(u,v_1,v_2)$를 모두 모은 집합이 $\mathcal W$다.`, show: common.flatMap(u => [u + 'a2', u + 'b2']), highlight: { accent: common.flatMap(u => [u + 'a2', u + 'b2']) } },
    { caption: R`$U$에서 나가는 edge를 회색으로 표시했다. $u_3$은 $A_1$에 있는 이웃 수가 $h=2$보다 적어 **나쁜 vertex**로 분류한다. 이런 vertex 하나가 $\mathcal W$에 기여하는 항은 적으므로 전체 개수를 채우려면 좋은 vertex가 많이 필요하다.`, show: ['uE'], highlight: { red: ['u3', 'u3a4'] } },
    { caption: R`좋은 vertex $u$마다 이웃 중에서 크기가 $h$인 두 집합 $B_1(u)\subseteq N(u)\cap A_1$과 $B_2(u)\subseteq N(u)\cap A_2$를 고른다.`, show: ['sel'] },
    { caption: R`가능한 $(B_1,B_2)$는 많아야 $\binom th^2$가지다. 비둘기집 원리에 따라 같은 조합을 고른 vertex를 찾을 수 있다. 그림에서는 $u_1,u_2$가 똑같이 $(\{a_1,a_2\},\{b_1,b_2\})$를 고르므로 $K_3(2)$를 얻는다.`, show: ['Kh'], highlight: { accent: ['Kh', 'u1', 'u2', 'a1', 'a2', 'b1', 'b2'] } },
  ],
};

// 12. incidence picture (pairs inside neighbourhoods) — Lemma 11.8 r=1 and KST with s=t=2
const ig = { v: ['1', '2', '3', '4', '5'], E: [['1', '2'], ['2', '3'], ['3', '4'], ['4', '5'], ['5', '1'], ['1', '3'], ['2', '4']] };
const igN = v => ig.E.filter(e => e.includes(v)).map(e => e[0] === v ? e[1] : e[0]).sort();
const inc = [];
for (const v of ig.v) { const N = igN(v); for (let i = 0; i < N.length; i++) for (let j = i + 1; j < N.length; j++) inc.push([v, N[i] + N[j]]); }
const pairs = [...new Set(inc.map(x => x[1]))].sort();
const pcount = Object.fromEntries(pairs.map(p => [p, inc.filter(x => x[1] === p).length]));
const sumC = ig.v.reduce((s, v) => s + binom(igN(v).length, 2), 0);
const hot = pairs.find(p => pcount[p] >= 2);
const hotV = inc.filter(x => x[1] === hot).map(x => x[0]);
assert(sumC > binom(5, 2) && hot, 'incidence pigeonhole');
const igAt = Object.fromEntries(ig.v.map((v, i) => [v, add([-3.1, 0], pol(1.0, 90 - 72 * i))]));
const midAt = Object.fromEntries(ig.v.map((v, i) => [v, [0, r3(1.8 - 0.9 * i)]]));
const prAt = Object.fromEntries(pairs.map((p, i) => [p, [2.4, r3(1.93 - 3.86 * i / (pairs.length - 1))]]));
const incEls = [
  ...ig.E.map(([a, b]) => S(`g${a < b ? a + b : b + a}`, `G${a}`, `G${b}`, { color: 'primary' })),
  ...ig.v.map(v => P('G' + v, igAt[v], `$${v}$`, { labelPos: ['n', 'e', 'se', 'sw', 'w'][+v - 1] })),
  ...inc.map(([v, p]) => S(`i${v}_${p}`, `M${v}`, `Q${p}`, { color: 'gray', width: 1.2, hidden: true })),
  ...ig.v.map(v => P('M' + v, midAt[v], `$${v}$`, { labelPos: 'w', color: 'ink' })),
  ...pairs.map(p => P('Q' + p, prAt[p], `$\\{${p[0]},${p[1]}\\}$`, { labelPos: 'e', color: 'teal' })),
  T('h1', [-3.1, 2.15], '$G$'), T('h2', [0, 2.35], 'vertex $v$'), T('h3', [2.3, 2.35], '$N(v)$ 안의 2-집합'),
];
const v1inc = inc.filter(x => x[0] === '1').map(([v, p]) => `i${v}_${p}`);
const hotInc = hotV.map(v => `i${v}_${hot}`);
const hotG = hotV.slice(0, 2).flatMap(v => [...hot].map(w => { const a = v < w ? v : w, b = v < w ? w : v; return `g${a}${b}`; }));
const figIncidence = {
  kind: 'plane', view: [-4.4, 3.9, -2.2, 2.6], axes: false,
  sets: { inc: inc.map(([v, p]) => `i${v}_${p}`) },
  elements: incEls,
  frames: [
    { caption: R`$G$에는 vertex가 다섯 개 있고 degree는 차례로 $${ig.v.map(v => igN(v).length).join(',')}$이다. $S\subseteq N(v)$이고 $|S|=2$인 쌍 $(v,S)$를 세어 보자.` },
    { caption: R`$v=1$의 이웃 집합 $\{${igN('1').join(',')}\}$에는 두 원소를 고르는 방법이 $\binom{${igN('1').length}}2=${binom(igN('1').length, 2)}$가지다. 그림에서 $v$에서 나가는 선 ${binom(igN('1').length, 2)}개가 각각 한 가지 선택을 나타낸다.`, show: v1inc, highlight: { accent: v1inc } },
    { caption: R`선은 모두 $\sum_v\binom{d(v)}2=${sumC}$개인데 오른쪽의 두 원소 집합은 많아야 $\binom52=10$개다. 따라서 적어도 두 선이 같은 집합에 닿는다.`, show: ['inc'] },
    { caption: R`$S=\{${hot[0]},${hot[1]}\}$은 ${hotV.map(v => '$N(' + v + ')$').join(', ')}에 모두 포함된다. 그중 두 vertex $${hotV[0]},${hotV[1]}$을 택하면 이들과 $S$의 두 vertex가 $K_{2,2}$를 이룬다.`, show: ['inc'], highlight: { accent: [...hotInc, ...hotG] } },
  ],
};

// 13. Lemma 11.8 bad-vertex count chain
const figBadChain = {
  kind: 'formula',
  parts: [{ id: 'lo', tex: R`(r\eta n-rt)\,t^r` }, { id: 'le1', tex: R`\le` }, { id: 'W', tex: R`|\mathcal W|` }, { id: 'le2', tex: R`\le` }, { id: 'bad', tex: R`n\,h\,t^{r-1}` }, '+', { id: 'good', tex: 'g\\,t^r' }],
  frames: [
    { caption: R`하한을 구하려면 각 순서쌍 $(v_1,\dots,v_r)$이 $U$ 안에 공통 이웃을 $r\eta n-rt$개 이상 가진다는 사실을 이용한다.`, highlight: ['lo', 'le1'] },
    { caption: R`상한을 구할 때는 나쁜 vertex $u$가 등장하는 항은 $ht^{r-1}$개 미만이고 좋은 vertex $u$가 등장하는 항은 $t^r$개 이하임을 이용한다.`, highlight: ['bad', 'good'] },
    { caption: R`양변을 $t^r$로 나누고 $h/t\le\eta/4$를 적용하면 $g\ge(r-\frac14)\eta n-rt\ge\eta n/2$를 얻는다.`, labels: { lo: 'g', le1: R`\ge`, W: R`r\eta n-rt-\tfrac{h}{t}n`, le2: R`\ge`, bad: R`\bigl(r-\tfrac14\bigr)\eta n-rt`, good: '' }, highlight: ['lo'] },
  ],
};

// 14. dense core Φ
const cc = { c1: pol(1, 90), c2: pol(1, 162), c3: pol(1, 234), c4: pol(1, 306), c5: pol(1, 18) };
const coreV = Object.assign({}, cc, { p1: [1.75, 1.15], p2: [-1.95, 0.95], p3: [-2.6, -0.2] });
const coreE = [];
const ck = Object.keys(cc);
for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) coreE.push([ck[i], ck[j]]);
coreE.push(['c1', 'p1'], ['c2', 'p2'], ['p2', 'p3']);
const cC = 0.6;
const Phi = vs => coreE.filter(([a, b]) => vs.includes(a) && vs.includes(b)).length - cC / 2 * vs.length ** 2;
const seq = [Object.keys(coreV)];
for (const rm of ['p3', 'p1', 'p2']) seq.push(seq[seq.length - 1].filter(v => v !== rm));
const phis = seq.map(Phi);
assert(phis[0] < phis[1] && phis[1] < phis[2] && phis[2] < phis[3] && Phi(ck.slice(0, 4)) < phis[3], 'Phi increasing');
const degIn = (v, vs) => coreE.filter(e => e.includes(v) && vs.includes(e[0]) && vs.includes(e[1])).length;
const figCore = {
  kind: 'graph', layout: 'given', aspect: 1.5,
  vertices: Object.entries(coreV).map(([id, at]) => ({ id, at, label: '', fill: id[0] === 'c' ? 'accent' : 'light' })),
  edges: coreE.map(([a, b]) => ({ id: `${a}-${b}`, from: a, to: b })),
  vertexShape: 'dot',
  frames: [
    { caption: R`$c=0.6$로 두고 퍼텐셜 $\Phi(J)=e(J)-\frac c2|J|^2$을 계산해 보자. 전체 그래프에서는 $\Phi=${coreE.length}-0.3\cdot 8^2=${fx(phis[0])}$이다.` },
    { caption: R`degree가 $c(m-\frac12)$보다 작은 vertex를 빼면 $\Phi$가 커진다. 그림에서 $p_3$를 제거하면 $\Phi=${fx(phis[1])}$이므로 퍼텐셜이 $c(m-\frac12)-d(v)=4.5-1$만큼 증가한다.`, hide: ['p3'], highlight: { red: ['p2-p3'] } },
    { caption: R`같은 방법으로 degree가 작은 vertex를 계속 제거하면 퍼텐셜이 $\Phi=${fx(phis[2])}$으로 바뀌고 그다음에는 $${fx(phis[3])}$이 된다.`, hide: ['p3', 'p1'] },
    { caption: R`$\Phi$가 최대가 되는 그래프는 $H=K_5$이다. 모든 vertex의 degree가 $4\ge c(m-\frac12)=2.7$을 만족하므로 이 subgraph가 조밀한 핵이다.`, hide: ['p3', 'p1', 'p2'], highlight: { accent: coreE.filter(e => e[1][0] === 'c').map(([a, b]) => `${a}-${b}`) } },
  ],
};
const figPhiStep = {
  kind: 'formula',
  parts: [{ id: 'a', tex: R`\Phi(H)-\Phi(H-v)` }, '=', { id: 'b', tex: 'd_H(v)' }, '-', { id: 'c', tex: R`\tfrac c2\bigl(m^2-(m-1)^2\bigr)` }],
  frames: [
    { caption: R`$v$를 빼면 edge가 $d_H(v)$개 사라진다.`, highlight: ['b'] },
    { caption: R`한편 벌점 항은 $\frac c2(2m-1)$만큼 줄어든다.`, highlight: ['c'] },
    { caption: R`$H$에서 퍼텐셜이 최대이므로 두 퍼텐셜의 차는 $0$ 이상이다. 정리하면 $d_H(v)\ge c(m-\frac12)$를 얻는다.`, labels: { c: R`c\bigl(m-\tfrac12\bigr)\ \ge 0` }, highlight: ['b', 'c'] },
  ],
};

// 15. roadmap for the proof of 11.6
const figRoad = {
  kind: 'cd', spacing: [150, 80],
  nodes: [
    { id: 'G', at: [0, 0], label: R`G:\ e(G)\ge(1-\tfrac1r+\gamma)\tfrac{n^2}{2}` },
    { id: 'H', at: [1, 0], label: R`H:\ \delta(H)\ge(1-\tfrac1r+\tfrac\gamma4)m` },
    { id: 'K', at: [1, 1], label: R`K_{r+1}(h)\subseteq H` },
    { id: 'F', at: [0, 1], label: R`F\subseteq G` },
  ],
  arrows: [
    { id: 'gh', from: 'G', to: 'H', label: R`\text{11.9}` },
    { id: 'hk', from: 'H', to: 'K', label: R`\text{11.8},\ \eta=\gamma/4` },
    { id: 'kf', from: 'K', to: 'F', label: R`\text{11.7}` },
  ],
  frames: [
    { caption: R`edge가 충분히 많으면 vertex가 많이 남으면서 minimum degree도 큰 induced subgraph를 찾을 수 있다. 이를 조밀한 핵이라 부른다.`, highlight: ['gh'] },
    { caption: R`minimum degree가 크면 완전 blow-up이 있다.`, highlight: ['hk'] },
    { caption: R`색칠 덕분에 blow-up 안에 $F$가 들어간다.`, highlight: ['kf'] },
  ],
};

// 16. regular pair
const rnd = rng(7);
const rA = [0, 1, 2, 3, 4, 5].map(j => [0, r3(2.5 - j * 0.6)]), rB = [0, 1, 2, 3, 4, 5].map(j => [3, r3(2.5 - j * 0.6)]);
const rE = [];
for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if (rnd() < 0.5) rE.push([i, j]);
const dens = (X, Y) => rE.filter(([i, j]) => X.includes(i) && Y.includes(j)).length / (X.length * Y.length);
const dAB = dens([0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5]);
const subs3 = []; for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) for (let c = b + 1; c < 6; c++) subs3.push([a, b, c]);
let best = null, worst = null;
for (const X of subs3) for (const Y of subs3) { const dd = Math.abs(dens(X, Y) - dAB); if (!best || dd < best.dd) best = { X, Y, dd }; if (!worst || dd > worst.dd) worst = { X, Y, dd }; }
const edgeIn = (X, Y) => rE.filter(([i, j]) => X.includes(i) && Y.includes(j)).map(([i, j]) => `r${i}${j}`);
const figRegPair = {
  kind: 'plane', view: [-0.9, 3.9, -1.05, 3.25], axes: false,
  elements: [
    ...rE.map(([i, j]) => S(`r${i}${j}`, `A${i}`, `B${j}`, { color: 'gray', width: 1.1 })),
    ...rA.map((p, i) => P('A' + i, p, '', { color: 'accent' })), ...rB.map((p, i) => P('B' + i, p, '', { color: 'blue' })),
    T('la', [0, 3.0], '$A$'), T('lb', [3, 3.0], '$B$'),
  ],
  frames: [
    { caption: R`두 집합 $(A,B)$ 사이의 edge는 ${rE.length}개이고 밀도는 $d(A,B)=${fx(dAB)}$이다.` },
    { caption: R`큰 부분집합 $X\subseteq A$과 $Y\subseteq B$ 사이의 밀도는 $d(X,Y)=${fx(dens(best.X, best.Y))}$로 전체 밀도와 비슷하다. regular pair이라면 **모든** 충분히 큰 $X,Y$에 대해 이런 조건이 성립한다.`, focus: [...best.X.map(i => 'A' + i), ...best.Y.map(j => 'B' + j), ...edgeIn(best.X, best.Y)], highlight: { accent: edgeIn(best.X, best.Y) } },
    { caption: R`반면 여기서 고른 $X,Y$에서는 $d(X,Y)=${fx(dens(worst.X, worst.Y))}$이다. $\varepsilon$이 $|X|=|Y|=3\ge\varepsilon\cdot6$를 만족하면서 밀도 차이 $|d(X,Y)-d(A,B)|=${fx(worst.dd)}$가 $\varepsilon$보다 크면 이 쌍은 $\varepsilon$-regular가 아니다.`, focus: [...worst.X.map(i => 'A' + i), ...worst.Y.map(j => 'B' + j), ...edgeIn(worst.X, worst.Y)], highlight: { red: edgeIn(worst.X, worst.Y) } },
  ],
};

// 17. regularity partition / reduced graph
const kC = 6, clAt = [0, 1, 2, 3, 4, 5].map(i => pol(1.6, 90 - 60 * i));
const regE = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 2], [2, 4], [0, 4], [1, 4]]; // dense regular
const irrE = [[1, 3]], sparseE = [[3, 5], [1, 5], [2, 5], [0, 3]];
const clEls = [
  ...regE.map(([a, b]) => S(`R${a}${b}`, clAt[a], clAt[b], { color: 'primary', width: 2.5, hidden: true })),
  ...irrE.map(([a, b]) => S(`I${a}${b}`, clAt[a], clAt[b], { color: 'red', width: 2, dash: true, hidden: true })),
  ...sparseE.map(([a, b]) => S(`Z${a}${b}`, clAt[a], clAt[b], { color: 'gray', width: 1.2, dash: 'dot', hidden: true })),
  ...clAt.map((c, i) => ({ type: 'circle', id: 'C' + i, center: c, r: 0.42, color: PARTC[i % 5], fill: 'light' })),
  ...clAt.map((c, i) => T('CL' + i, c, `$V_${i + 1}$`)),
  { type: 'circle', id: 'V0', center: [2.35, -1.95], r: 0.22, color: 'gray', fill: 'light' }, T('V0l', [2.35, -2.42], '$V_0$'),
];
const regIds = regE.map(([a, b]) => `R${a}${b}`), irrIds = irrE.map(([a, b]) => `I${a}${b}`), spIds = sparseE.map(([a, b]) => `Z${a}${b}`);
const tri = ['R02', 'R24', 'R04'].filter(id => regIds.includes(id));
const figPartition = {
  kind: 'plane', view: [-2.5, 2.8, -2.7, 2.35], axes: false,
  sets: { reg: regIds, irr: irrIds, sp: spIds },
  elements: clEls,
  frames: [
    { caption: R`regularity lemma를 적용해 작은 예외 집합 $V_0$과 크기가 같은 클러스터 $V_1,\dots,V_k$로 나눴다. 예외 집합은 $|V_0|\le\varepsilon n$을 만족한다.` },
    { caption: R`실선과 점선으로 표시한 클러스터 쌍은 모두 $\varepsilon$-regular다. 빨간색으로 표시한 regular가 아닌 쌍은 많아야 $\varepsilon k^2$개다.`, show: ['reg', 'irr', 'sp'] },
    { caption: R`regular이고 밀도 $\ge d$인 쌍만 남기면 **축소 그래프** $R$이 된다.`, show: ['reg'] },
  ],
};
const figReduced = {
  kind: 'plane', view: [-2.5, 2.8, -2.7, 2.35], axes: false,
  sets: { reg: regIds, irr: irrIds, sp: spIds },
  elements: clEls,
  frames: [
    { caption: R`$V_0$에 닿는 edge, 클러스터 내부의 edge, regular가 아닌 쌍의 edge와 밀도가 $d$ 미만인 쌍의 edge를 제외한다. 모두 합쳐도 $\gamma n^2/4$개 미만이다.`, show: ['irr', 'sp'], highlight: { red: ['irr', 'V0'] } },
    { caption: R`남은 edge는 모두 $R$의 edge에 대응하는 쌍 안에 있다. 한 쌍의 edge 수는 $m^2$ 이하이므로 $e(R)>(1-\frac1r)\frac{k^2}2\ge t_r(k)$이다.`, show: ['reg'] },
    { caption: R`Turán 정리에 따라 $R$ 안에 $K_{r+1}$이 있다. 그림에서는 $r=2$이고 $V_1V_3V_5$가 그 삼각형이다. 이 세 클러스터에 보조정리 11.12를 적용하면 $K_3(h)\supseteq F$를 얻는다.`, show: ['reg'], highlight: { accent: [...tri, 'C0', 'C2', 'C4'] } },
  ],
};
assert(tri.length === 3, 'triangle in R');

// 18. greedy embedding (Lemma 11.12, q=3, h=1)
const gr = rng(11);
const gV = [0, 1, 2].map(i => [0, 1, 2, 3, 4, 5].map(j => [r3(-2 + 2 * i), r3(1.5 - 0.6 * j)]));
const gAdj = new Set();
for (let a = 0; a < 3; a++) for (let b = a + 1; b < 3; b++) for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if (gr() < 0.6) gAdj.add(`${a}${i}-${b}${j}`);
const adj = (a, i, b, j) => a < b ? gAdj.has(`${a}${i}-${b}${j}`) : gAdj.has(`${b}${j}-${a}${i}`);
const x1 = 0;
const C2 = [0, 1, 2, 3, 4, 5].filter(j => adj(0, x1, 1, j)), C3a = [0, 1, 2, 3, 4, 5].filter(j => adj(0, x1, 2, j));
const x2 = C2.reduce((b, j) => (C3a.filter(k => adj(1, j, 2, k)).length > C3a.filter(k => adj(1, b, 2, k)).length ? j : b), C2[0]);
const C3 = C3a.filter(k => adj(1, x2, 2, k));
const x3 = C3[0];
assert(C2.length >= 2 && C3.length >= 1, 'greedy');
const gEls = [
  ...C2.map(j => S(`s1_${j}`, 'V0_' + x1, 'V1_' + j, { color: 'accent', width: 1.5, hidden: true })),
  ...C3a.map(k => S(`s2_${k}`, 'V0_' + x1, 'V2_' + k, { color: 'accent', width: 1.5, hidden: true })),
  ...C3.map(k => S(`s3_${k}`, 'V1_' + x2, 'V2_' + k, { color: 'blue', width: 1.5, hidden: true })),
  S('t12', 'V0_' + x1, 'V1_' + x2, { color: 'green', width: 3, hidden: true }), S('t13', 'V0_' + x1, 'V2_' + x3, { color: 'green', width: 3, hidden: true }), S('t23', 'V1_' + x2, 'V2_' + x3, { color: 'green', width: 3, hidden: true }),
  ...gV.flatMap((col, i) => col.map((p, j) => P(`V${i}_${j}`, p, '', { color: ['accent', 'blue', 'teal'][i] }))),
  ...[0, 1, 2].map(i => T('gl' + i, [r3(-2 + 2 * i), 2.05], `$V_${i + 1}$`)),
];
const figGreedy = {
  kind: 'plane', view: [-2.8, 2.8, -1.85, 2.35], axes: false,
  sets: { S1: [...C2.map(j => `s1_${j}`), ...C3a.map(k => `s2_${k}`)], S2: C3.map(k => `s3_${k}`), tri: ['t12', 't13', 't23'] },
  elements: gEls,
  frames: [
    { caption: R`세 부분 $V_1,V_2,V_3$의 크기는 각각 $m=6$이다. 어느 두 부분도 regular pair를 이루고 밀도는 $d$ 이상이다. 처음에는 각 부분의 모든 vertex를 후보로 둔다.` },
    { caption: R`$V_1$에서 vertex 하나를 고르면 다른 부분에서는 그 이웃만 후보로 남는다. $V_2$에는 ${C2.length}개, $V_3$에는 ${C3a.length}개가 남는다. 각각 처음의 약 $d$에 해당한다.`, show: ['S1'], highlight: { accent: ['V0_' + x1] } },
    { caption: R`$V_2$에서 다른 부분의 후보들과 충분히 많이 이웃하는 vertex를 고르면 $V_3$의 후보가 ${C3.length}개로 줄어든다. regularity 덕분에 이런 선택을 방해하는 vertex는 드물다.`, show: ['S2'], highlight: { accent: ['V0_' + x1, 'V1_' + x2] } },
    { caption: R`$V_3$에 남은 후보 중 하나를 고르면 $K_3(1)$이 완성된다. 매 단계에서 후보가 적어도 $d/2$의 비율로 남으므로 $qh$번 선택한 뒤에도 후보 수는 $(d/2)^{qh}m$ 이상이다.`, show: ['tri'], highlight: { green: ['tri'] } },
  ],
};

// 19. KST inequality chain
const figKST = {
  kind: 'formula',
  parts: [{ id: 'a', tex: R`\sum_v\binom{d(v)}{s}` }, { id: 'g1', tex: R`\ge` }, { id: 'b', tex: R`n\binom{\lfloor 2e/n\rfloor}{s}` }, { id: 'g2', tex: R`\ge` }, { id: 'c', tex: R`\frac{(tn)^s}{s!}` }, { id: 'g3', tex: R`\ge` }, { id: 'd', tex: R`t\binom ns` }],
  frames: [
    { caption: R`왼쪽 식은 $S\subseteq N(v)$이고 $|S|=s$인 쌍 $(v,S)$의 수를 나타낸다.`, highlight: ['a'] },
    { caption: R`$\binom xs$은 볼록하므로 degree를 고르게 하면 합이 줄어든다. 여기서 average degree는 $2e/n\ge2tn^{1-1/s}$이다.`, highlight: ['g1', 'b'] },
    { caption: R`분자에 있는 $s$개의 인수가 각각 $tn^{1-1/s}$ 이상이므로 $n\cdot(tn^{1-1/s})^s/s!=(tn)^s/s!$이다.`, highlight: ['g2', 'c'] },
    { caption: R`$\binom ns\le n^s/s!$이다. 따라서 각 $s$-집합을 포함하는 이웃 집합의 수는 평균 $t$개 이상이다. 이 중 하나를 고르면 $K_{s,t}$를 얻는다.`, highlight: ['g3', 'd'] },
  ],
};

// 20. deletion method
let dG = null;
for (let seed = 1; seed < 400 && !dG; seed++) {
  const rr = rng(seed), E2 = [];
  for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) if (rr() < 0.38) E2.push([i, j]);
  const has = (a, b) => E2.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  const c4 = [];
  for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) for (let c = 0; c < 8; c++) for (let d = c + 1; d < 8; d++) {
    if (new Set([a, b, c, d]).size < 4 || a > c) continue; // {a,b} vs {c,d}, unordered pair of pairs
    if (has(a, c) && has(a, d) && has(b, c) && has(b, d)) c4.push([[a, b], [c, d]]);
  }
  if (E2.length >= 11 && c4.length >= 2 && c4.length <= 3) dG = { E2, c4, seed };
}
assert(dG, 'deletion graph');
const eid = (a, b) => `d${Math.min(a, b)}${Math.max(a, b)}`;
const delIds = [];
for (const [[a, b], [c, d]] of dG.c4) { const cand = [eid(a, c), eid(a, d), eid(b, c), eid(b, d)]; if (!cand.some(x => delIds.includes(x))) delIds.push(cand[0]); }
const c4Ids = dG.c4.flatMap(([[a, b], [c, d]]) => [eid(a, c), eid(a, d), eid(b, c), eid(b, d)]);
const figDeletion = {
  kind: 'graph', layout: 'given', vertexShape: 'dot',
  vertices: [0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ id: 'v' + i, at: pol(1.5, 90 + 45 * i), label: '' })),
  edges: dG.E2.map(([a, b]) => ({ id: eid(a, b), from: 'v' + a, to: 'v' + b })),
  sets: { del: delIds, c4: c4Ids },
  frames: [
    { caption: R`각 vertex 쌍을 독립적으로 확률 $p$로 잇는다. 그림에서 얻은 edge는 $X=${dG.E2.length}$개다.` },
    { caption: R`주황색으로 표시한 $K_{2,2}$($=C_4$)의 개수는 $Y=${dG.c4.length}$이다. $p$가 작으면 복사본 수의 expectation $\mathbb E[Y]$는 edge 수의 expectation $\mathbb E[X]$보다 훨씬 작다.`, highlight: { accent: ['c4'] } },
    { caption: R`복사본마다 edge 하나(빨강)를 지운다.`, highlight: { accent: ['c4'], red: ['del'] } },
    { caption: R`남은 그래프에는 $K_{2,2}$가 없다. edge는 적어도 $X-Y$개가 남으며 그림에서는 ${dG.E2.length - delIds.length}개다.`, hide: ['del'] },
  ],
};
const figExpect = {
  kind: 'formula',
  parts: [{ id: 'a', tex: R`\mathbb E[X-Y]` }, '=', { id: 'b', tex: R`p\binom n2` }, '-', { id: 'c', tex: R`\tfrac12\binom ns\binom{n-s}{s}p^{s^2}` }, { id: 'ge', tex: R`\ge` }, { id: 'd', tex: R`\tfrac15 n^{2s/(s+1)}` }],
  frames: [
    { caption: R`$\mathbb E[X]=p\binom n2\approx\frac12 n^{2s/(s+1)}$ ($p=n^{-2/(s+1)}$).`, highlight: ['b'] },
    { caption: R`$s\ge2$일 때 $\mathbb E[Y]\le\frac{n^{2s}p^{s^2}}{2(s!)^2}=\frac{n^{2s/(s+1)}}{2(s!)^2}\le\frac18n^{2s/(s+1)}$이다. 두 expectation의 degree는 같지만 복사본 수의 상한에 붙는 계수가 더 작다.`, highlight: ['c'] },
    { caption: R`$\frac12-\frac18>\frac15$. $p$는 바로 이 두 항의 degree를 맞추도록 고른 값이다.`, highlight: ['d'] },
  ],
};

// 21. polarity graph: lines in F_5^2
const pp = 5;
const onLine = ([a, b]) => { const out = []; for (let x = 0; x < pp; x++) for (let y = 0; y < pp; y++) if ((a * x + b * y) % pp === 1) out.push([x, y]); return out; };
const uu = [1, 2], vv = [2, 1];
const Lu = onLine(uu), Lv = onLine(vv);
const commonUV = Lu.filter(p => Lv.some(q => q[0] === p[0] && q[1] === p[1]));
assert(Lu.length === 5 && commonUV.length === 1, 'polarity lines');
const gid = ([x, y]) => `g${x}${y}`;
const gridEls = [];
for (let x = 0; x < pp; x++) for (let y = 0; y < pp; y++) {
  if (x === 0 && y === 0) gridEls.push(P('g00', [0, 0], '$(0,0)$', { hollow: true, color: 'gray', labelPos: 'sw' }));
  else gridEls.push(P(gid([x, y]), [x, y], '', { color: 'ink', size: 4 }));
}
gridEls.push(T('ul', [r3(uu[0] + 0.05), r3(uu[1] + 0.32)], '$u$'), T('vl', [r3(vv[0] + 0.05), r3(vv[1] + 0.32)], '$v$'));
const figPolLines = {
  kind: 'plane', view: [-0.8, 4.6, -0.75, 4.55], axes: false,
  elements: gridEls,
  frames: [
    { caption: R`원점을 제외한 $\mathbb F_5^2$의 24개 점을 vertex로 삼는다. 서로 다른 두 점은 $ax+by=1$을 만족할 때, 그리고 그때에만 이웃한다. 즉 $(a,b)\sim(x,y)\iff ax+by=1$이다.` },
    { caption: R`보라색 vertex $u=(1,2)$의 이웃은 직선 $x+2y=1$ 위에 있는 다섯 점이다. 그림에서는 주황색으로 표시했다.`, highlight: { accent: Lu.map(gid), purple: [gid(uu)] } },
    { caption: R`이번에는 보라색 vertex $v=(2,1)$의 이웃을 파란색으로 표시했다. 다섯 점 모두 직선 $2x+y=1$ 위에 있다.`, highlight: { blue: Lv.map(gid), purple: [gid(vv)] } },
    { caption: R`두 직선은 많아야 한 점에서 만난다. 그림에서 공통 이웃은 $(${commonUV[0].join(',')})$ 하나뿐이다. 어느 두 vertex도 공통 이웃을 두 개 가질 수 없으므로 $K_{2,2}$가 없다.`, highlight: { accent: Lu.map(gid), blue: Lv.map(gid), red: commonUV.map(gid) } },
  ],
};
// p = 3 polarity graph itself
const p3 = 3, p3V = [];
for (let a = 0; a < p3; a++) for (let b = 0; b < p3; b++) if (a || b) p3V.push([a, b]);
const p3E = [];
for (let i = 0; i < p3V.length; i++) for (let j = i + 1; j < p3V.length; j++) { const [a, b] = p3V[i], [x, y] = p3V[j]; if ((a * x + b * y) % p3 === 1) p3E.push([i, j]); }
const p3loop = p3V.map(([a, b]) => (a * a + b * b) % p3 === 1);
const p3deg = p3V.map((_, i) => p3E.filter(e => e.includes(i)).length);
assert(p3deg.every((d, i) => d === (p3loop[i] ? p3 - 1 : p3)), 'polarity degrees');
const figPolGraph = {
  kind: 'graph', layout: 'given', vertexShape: 'dot',
  vertices: p3V.map(([a, b], i) => ({ id: `w${a}${b}`, at: pol(1.4, 90 - 45 * i), label: `$(${a},${b})$`, fill: p3loop[i] ? 'light' : 'primary' })),
  edges: p3E.map(([i, j]) => ({ id: `w${p3V[i].join('')}-w${p3V[j].join('')}`, from: `w${p3V[i].join('')}`, to: `w${p3V[j].join('')}` })),
  frames: [
    { caption: R`$p=3$인 polarity graph에는 vertex가 여덟 개, edge가 ${p3E.length}개 있다. degree는 $3$ 또는 $2$이다. 옅은 색의 점은 $a^2+b^2=1$을 만족해 loop $(a,b)\sim(a,b)$를 제거한 곳이다.` },
    { caption: R`두 vertex의 공통 이웃이 많아야 하나이므로 $C_4$가 없다. edge 수는 대략 $\frac12p^3\approx\frac12 n^{3/2}$이다.` },
  ],
};

// 22. Goodman weights
const tL = [[-2.6, -0.7], [-1.0, -0.7], [-1.8, 0.75]], tR = [[1.0, -0.7], [2.6, -0.7], [1.8, 0.75]];
const inner = (tri, k) => { const c = [(tri[0][0] + tri[1][0] + tri[2][0]) / 3, (tri[0][1] + tri[1][1] + tri[2][1]) / 3]; return [r3(tri[k][0] + 0.32 * (c[0] - tri[k][0])), r3(tri[k][1] + 0.32 * (c[1] - tri[k][1]))]; };
const figWeights = {
  kind: 'plane', view: [-3.1, 3.1, -1.25, 1.3], axes: false,
  elements: [
    S('L01', tL[0], tL[1], { color: 'red', width: 3 }), S('L12', tL[1], tL[2], { color: 'red', width: 3 }), S('L20', tL[2], tL[0], { color: 'red', width: 3 }),
    S('R01', tR[0], tR[1], { color: 'blue', width: 3 }), S('R12', tR[1], tR[2], { color: 'red', width: 3 }), S('R20', tR[2], tR[0], { color: 'red', width: 3 }),
    ...[0, 1, 2].map(k => T('wl' + k, inner(tL, k), '$+2$', { hidden: true, color: 'green' })),
    T('wr0', inner(tR, 0), '$-1$', { hidden: true, color: 'red' }), T('wr1', inner(tR, 1), '$-1$', { hidden: true, color: 'red' }), T('wr2', inner(tR, 2), '$+2$', { hidden: true, color: 'green' }),
    T('sl', [-1.8, -1.1], '합 $6$', { hidden: true }), T('sr', [1.8, -1.1], '합 $0$', { hidden: true }),
    ...tL.map((p, k) => P('pl' + k, p, '')), ...tR.map((p, k) => P('pr' + k, p, '')),
  ],
  sets: { WL: ['wl0', 'wl1', 'wl2', 'sl'], WR: ['wr0', 'wr1', 'wr2', 'sr'] },
  frames: [
    { caption: R`$K_n$에서 $G$의 edge는 빨강으로, $\overline G$의 edge는 파랑으로 칠한다. 한 vertex에서 만나는 edge 쌍을 각이라 부르고, 두 색이 같으면 $+2$, 다르면 $-1$의 가중치를 준다.` },
    { caption: R`단색 삼각형에서는 세 각 모두 같은 색의 두 edge로 이루어지므로 $2+2+2=6$이다.`, show: ['WL'] },
    { caption: R`단색이 아닌 삼각형에서는 한 각만 두 edge의 색이 같고 나머지 두 각에서는 색이 다르므로 $2-1-1=0$이다. 따라서 모든 각의 가중치를 합하면 $6\,(k_3(G)+k_3(\overline G))$이다.`, show: ['WL', 'WR'] },
  ],
};
const stAng = [90, 150, 210, 270, 330];
const figStar = {
  kind: 'plane', view: [-1.6, 1.6, -1.35, 1.4], axes: false,
  elements: [
    ...stAng.map((g, i) => S('se' + i, [0, 0], pol(1.1, g), { color: i < 3 ? 'red' : 'blue', width: 3 })),
    ...stAng.map((g, i) => P('sp' + i, pol(1.1, g), '')),
    P('sv', [0, 0], '$v$', { size: 6, labelPos: 'e' }),
  ],
  frames: [
    { caption: R`$n=6$일 때 vertex $v$에 닿는 빨간 edge는 $G$에서 온 $d=3$개이고 파란 edge는 $\overline G$에서 온 $n-1-d=2$개다.` },
    { caption: R`같은 색끼리 이루는 각은 $\binom32+\binom22=4$개로 가중치의 합이 $+8$이다. 서로 다른 색이 이루는 각은 $3\cdot2=6$개로 합이 $-6$이다. 둘을 더하면 $2$가 된다.`, highlight: { red: ['se0', 'se1', 'se2'], blue: ['se3', 'se4'] } },
    { caption: R`공식은 $2\binom{n-1}2-3d(n-1-d)=20-18=2$이다. 이 식에서 vertex $v$에 해당하는 항은 **degree만으로** 정해진다.` },
  ],
};
// circulant C9(1,2)
const nC = 9, qC = 2;
const cdist = (i, j) => Math.min((i - j + nC) % nC, (j - i + nC) % nC);
const tri3 = (adjf) => { let c = 0; for (let a = 0; a < nC; a++) for (let b = a + 1; b < nC; b++) for (let d = b + 1; d < nC; d++) if (adjf(a, b) && adjf(a, d) && adjf(b, d)) c++; return c; };
const inG = (i, j) => cdist(i, j) <= qC;
const kG = tri3(inG), kGc = tri3((i, j) => !inG(i, j));
assert(kG + kGc === nC * (nC - 1) * (nC - 5) / 24, 'Goodman equality');
const cEd = [], cEdc = [];
for (let i = 0; i < nC; i++) for (let j = i + 1; j < nC; j++) (inG(i, j) ? cEd : cEdc).push({ id: `c${i}-${j}`, from: 'n' + i, to: 'n' + j });
cEdc.forEach(e => Object.assign(e, { hidden: true, color: 'blue' }));
const figCirc = {
  kind: 'graph', layout: 'given',
  vertices: [...Array(nC).keys()].map(i => ({ id: 'n' + i, at: pol(1.5, 90 - 40 * i), label: String(i) })),
  edges: [...cEd, ...cEdc],
  sets: { G: cEd.map(e => e.id), Gc: cEdc.map(e => e.id) },
  frames: [
    { caption: R`$n=9=4\cdot2+1$일 때 순환 거리가 $1,2$인 vertex끼리 잇는다. 모든 vertex의 degree가 $4=(n-1)/2$이다.` },
    { caption: R`$G$에는 $\{i,i+1,i+2\}$ 꼴의 삼각형이 ${kG}개 있다.`, highlight: { accent: ['c0-1', 'c1-2', 'c0-2'] } },
    { caption: R`거리 $3,4$인 점을 이은 $\overline G$에는 $\{i,i+3,i+6\}$ 꼴의 삼각형이 ${kGc}개 있다. 두 그래프의 삼각형을 합하면 $${kG + kGc}=\frac{9\cdot8\cdot4}{24}$로 하한과 정확히 일치한다.`, hide: ['G'], show: ['Gc'], highlight: { accent: ['c0-3', 'c3-6', 'c0-6'] } },
  ],
};

// 23. Moon–Moser bound vs Turán graphs (n=10)
const nM = 10;
const tur = sizes => { const m = cnt(sizes); let t = 0; for (let a = 0; a < sizes.length; a++) for (let b = a + 1; b < sizes.length; b++) for (let c = b + 1; c < sizes.length; c++) t += sizes[a] * sizes[b] * sizes[c]; return { m, t }; };
const bound = m => m / (3 * nM) * (4 * m - nM * nM);
const turPts = [[[5, 5], 'T_2'], [[4, 3, 3], 'T_3'], [[3, 3, 2, 2], 'T_4'], [[2, 2, 2, 2, 2], 'T_5'], [[1, 1, 1, 1, 1, 1, 1, 1, 1, 1], 'K_{10}']].map(([s, nm]) => Object.assign(tur(s), { nm, tight: nM % s.length === 0 }));
turPts.forEach(o => assert(o.t >= bound(o.m) - 1e-9, 'MM bound holds'));
// numerical check of the algebra in the proof of 11.16
for (const [n, m] of [[7, 12], [10, 33], [12, 50]]) { const mp = n * (n - 1) / 2 - m; const lhs = binom(n, 3) - (n - 2) * mp + (2 * mp / 3) * (2 * mp / n - 1); assert(Math.abs(lhs - m / (3 * n) * (4 * m - n * n)) < 1e-9, 'MM algebra'); }
const figMM = {
  kind: 'plane', view: [22, 47.5, -12, 132], equal: false, axes: { x: 'edge 수 $m$', y: '삼각형 수' }, ticks: true,
  elements: [
    { type: 'fn', id: 'bd', y: `x/${3 * nM}*(4*x-${nM * nM})`, domain: [25, 45], color: 'accent', width: 2.5, label: R`$\frac{m}{3n}(4m-n^2)$` },
    ...turPts.map((o, i) => P('tp' + i, [o.m, o.t], `$${o.nm}(10)$`.replace('$K_{10}(10)$', '$K_{10}$'), { color: o.tight ? 'green' : 'blue', size: 5.5, labelPos: i === 0 ? 'ne' : 'nw' })),
  ],
  frames: [
    { caption: R`$n=10$인 경우를 보자. 주황색으로 표시한 Moon–Moser 하한은 Mantel 정리의 문턱값 $m=n^2/4=25$에서 0이고 그 뒤로 증가한다.` },
    { caption: R`$r$이 $n$의 약수이면 $T_r(n)$에서 등호가 성립한다. 초록색 점 $T_2,T_5,K_{10}$이 그 예다.`, highlight: { green: ['tp0', 'tp3', 'tp4'] } },
    { caption: R`$T_3(10)$의 삼각형은 $${turPts[1].t}$개로 하한 $${fx(bound(turPts[1].m), 1)}$보다 많다. 이처럼 하한이 항상 정확한 최솟값을 주지는 않는다. 정확한 최솟값을 묻는 것이 Erdős–Rademacher 문제다.`, highlight: { blue: ['tp1', 'tp2'] } },
  ],
};
const figMMchain = {
  kind: 'formula',
  parts: [{ id: 'a', tex: 'k_3(G)' }, { id: 'ge', tex: R`\ge` }, { id: 'b', tex: R`\binom n3-(n-2)m'` }, '+', { id: 'c', tex: R`\tfrac23\sum_v\binom{d'(v)}2` }],
  frames: [
    { caption: R`(11.5)를 $\overline G$에 쓰고, $k_3(\overline G)\le\frac13\sum\binom{d'(v)}2$를 뺀다.`, highlight: ['c'] },
    { caption: R`Jensen 부등식을 적용하면 $\sum\binom{d'(v)}2\ge n\binom{2m'/n}2$이다.`, labels: { c: R`\tfrac23\, n\binom{2m'/n}{2}` }, highlight: ['c'] },
    { caption: R`$m'=\binom n2-m$을 대입하고 식을 정리하면 Moon–Moser 하한을 얻는다.`, labels: { b: R`\frac{m}{3n}(4m-n^2)`, c: '' }, highlight: ['b'] },
  ],
};

// 24. homomorphism P3 -> G
const hG = { a: [1.2, 1.0], b: [2.6, 1.0], c: [1.9, -0.1], d: [1.9, -1.3] };
const hP = { X: [-1.6, 1.1], Y: [-1.6, 0], Z: [-1.6, -1.1] };
const arr = (id, from, to, o = {}) => S(id, from, to, Object.assign({ arrow: true, dash: true, color: 'gray', width: 1.4, hidden: true }, o));
const figHom = {
  kind: 'plane', view: [-2.4, 3.3, -1.75, 1.6], axes: false,
  sets: { m1: ['m1x', 'm1y', 'm1z'], m2: ['m2x', 'm2y', 'm2z'] },
  elements: [
    S('pxy', 'X', 'Y', { color: 'accent', width: 3 }), S('pyz', 'Y', 'Z', { color: 'accent', width: 3 }),
    S('gab', 'a', 'b'), S('gbc', 'b', 'c'), S('gac', 'a', 'c'), S('gcd', 'c', 'd'),
    arr('m1x', [-1.45, 1.1], [1.05, 1.0]), arr('m1y', [-1.45, 0], [1.75, -0.05]), arr('m1z', [-1.45, -1.1], [2.45, 0.9]),
    arr('m2x', [-1.45, 1.1], [1.05, 1.0]), arr('m2y', [-1.45, 0], [1.75, -0.1]), arr('m2z', [-1.45, -1.1], [1.1, 0.88]),
    ...Object.entries(hP).map(([id, at]) => P(id, at, `$${id.toLowerCase()}$`, { labelPos: 'w', color: 'accent' })),
    ...Object.entries(hG).map(([id, at]) => P(id, at, `$${id}$`, { labelPos: id === 'd' ? 's' : 'n' })),
    T('hl', [-1.6, 1.5], '$P_3$'), T('gl', [1.9, 1.5], '$G$'),
  ],
  frames: [
    { caption: R`$P_3=xyz$에서 $G$로 가는 homomorphism은 이웃한 두 vertex를 이웃한 두 vertex로 보내는 사상이다.` },
    { caption: R`$x\mapsto a$, $y\mapsto c$, $z\mapsto b$로 정하면 두 edge $xy,yz$가 각각 $ac,cb$로 옮겨진다.`, show: ['m1'], highlight: { accent: ['gac', 'gbc'] } },
    { caption: R`homomorphism은 단사일 필요가 없으므로 $x,z\mapsto a$, $y\mapsto c$로 정해도 된다. 이를 포함해 모든 경우를 세면 $\hom(P_3,G)=\sum_v d(v)^2$이고, 이 그림에서는 $4+4+9+1=18$이다.`, show: ['m2'], highlight: { accent: ['gac'] } },
  ],
};
const figSid = {
  kind: 'formula',
  parts: [{ id: 'a', tex: 't(P_3,G)' }, '=', { id: 'b', tex: R`\frac{\sum_v d(v)^2}{n^3}` }, { id: 'ge', tex: R`\ge` }, { id: 'c', tex: R`\frac{(\sum_v d(v))^2}{n^4}` }, '=', { id: 'd', tex: 'p^2' }],
  frames: [
    { caption: R`가운데 vertex의 상 $v$를 정하면 양 끝점의 상은 각각 $N(v)$에서 독립적으로 고를 수 있다. 가능한 방법은 $d(v)^2$가지다.`, highlight: ['b'] },
    { caption: R`코시–슈바르츠 부등식을 적용하면 $\sum d(v)^2\ge\frac1n(\sum d(v))^2$이다.`, highlight: ['ge', 'c'] },
    { caption: R`$\sum d(v)=2e(G)=pn^2$이다. 그림의 그래프 $G$에 대입하면 $\frac{18}{64}\ge\frac{16}{64}=(\frac12)^2$가 된다.`, highlight: ['d'] },
  ],
};

/* ───────────────────────── pages ───────────────────────── */
const pagesA = [
  { id: 'p-ch11-turan-graph', title: '삼각형이나 $K_{r+1}$을 피하면서 edge를 몇 개까지 넣을 수 있을까?',
    goal: '특정 subgraph를 금지했을 때 edge 수의 최댓값 $\\mathrm{ex}(n,F)$을 구하는 문제를 살펴본다. clique를 금지한 경우에는 왜 vertex를 고르게 나눈 완전 다분할 그래프가 유리한지 그림으로 확인한다.',
    takeaway: '$K_{r+1}$을 포함하지 않는 그래프 중 edge가 가장 많은 그래프는 vertex를 최대한 고르게 나눈 완전 $r$-분할 그래프 $T_r(n)$다. 따라서 $\\mathrm{ex}(n,K_{r+1})=t_r(n)$이다.',
    about: ['rem-ch11-mantel', 'def-11.1', 'thm-11.2', 'ex-11.3'],
    blocks: [
      fig(figMantel, R`complete bipartite graph는 삼각형이 없으면서 edge가 $\lfloor n^2/4\rfloor$개다. 같은 쪽에 edge를 더하면 곧바로 삼각형이 생긴다.`),
      st('rem-ch11-mantel'),
      st('def-11.1'),
      fig(figBalance, R`부분의 수가 같을 때는 vertex를 고르게 나눌수록 edge가 많아진다. 그래서 먼저 **균형** 완전 다분할 그래프를 살펴본다.`),
      st('thm-11.2'),
      fig(figT310, R`$T_3(10)$에서 네 vertex를 고르면 적어도 둘이 같은 부분에 속하므로 $K_4$가 없다. complement에서 각 부분이 clique가 된다는 점을 이용하면 원래 edge 수가 33임을 확인할 수 있다.`),
      ex(st('ex-11.3')),
      tf(R`vertex가 열 개이고 $K_4$를 포함하지 않는 그래프의 edge는 많아야 33개다. 이 최댓값을 달성하는 그래프는 isomorphism을 제외하면 $T_3(10)$뿐이다.`, 'O', R`Turán 정리의 등호 조건을 예 11.3에 적용하면 최댓값을 달성하는 그래프가 유일하다는 사실까지 알 수 있다.`),
    ] },
  { id: 'p-ch11-caro-wei', title: 'vertex를 무작위로 배열해 independent set 찾기',
    goal: 'complement에서 Turán 정리는 edge가 충분히 적으면 큰 independent set이 존재한다는 뜻이 된다. vertex를 무작위로 배열해 이런 independent set을 찾는 Caro–Wei의 논증을 살펴본다.',
    takeaway: '모든 이웃보다 먼저 나온 vertex들을 모으면 independent set이 된다. 이 집합의 평균 크기 $\\sum 1/(d(v)+1)$은 degree가 최대한 고를 때 가장 작다. edge 수가 문턱값일 때 이 최솟값은 $r$이다.',
    about: ['thm-11.4'],
    blocks: [
      box('idea', R`$G$에 $K_{r+1}$이 없다는 것은 $\overline G$에 크기가 $r+1$인 independent set이 없다는 뜻이다. 따라서 edge가 충분히 많으면 $K_{r+1}$이 생긴다는 명제를 complement로 옮기면 edge가 충분히 적으면 큰 independent set이 생긴다는 명제가 된다.`),
      fig(figOrder, R`무작위 순서에서 자기 이웃보다 먼저 나온 점들은 independent set을 이룬다. 그 평균 크기가 $\sum_v 1/(d(v)+1)$이다.`),
      st('thm-11.4'),
      pf('thm-11.4', { figs: { s2: sf(figProb), s3: sf(figBars), s5: sf(figS), s6: sf(figCWchain) } }),
      qn(R`정리 11.4에서 $r=1$인 경우 결론은 무엇인가?`, R`$n=q$이고 $k=0$이므로 문턱값은 $\binom n2$이다. edge 수가 $\binom n2$보다 적은 그래프, 즉 $K_n$이 아닌 그래프에는 이웃하지 않는 두 vertex가 있다는 뜻이다.`),
    ] },
  { id: 'p-ch11-turan-proof', title: 'Turán 정리의 증명과 등호가 성립하는 조건',
    goal: 'edge 수가 문턱값이고 independence number가 $r$이면 그래프가 서로소인 clique들의 합집합임을 세 vertex의 순서를 바꿔 보며 증명한다. complement로 돌아가면 Turán 정리와 극값 그래프의 유일성을 얻는다.',
    takeaway: '그래프가 서로소인 clique들의 합집합이 아니라면 세 vertex $y\\,x\\,z$의 순서를 바꿔 $|U|$를 1만큼 늘릴 수 있어 모순이다. complement로 옮기면 $e(G)\\le t_r(n)$이고 등호는 $T_r(n)$에서만 성립한다.',
    about: ['prop-11.5', 'thm-11.2'],
    blocks: [
      fig(figSwap, R`$xy,xz\in E$, $yz\notin E$이면 앞 세 자리를 $(x,y,z)$에서 $(y,z,x)$로 바꿀 때 $U$가 정확히 하나 커진다. 그래서 $X$가 상수일 수 없다.`),
      st('prop-11.5'),
      pf('prop-11.5', { figs: { s3: sf(figInduced) } }),
      text(R`이제 complement로 돌아가면 Turán 정리가 바로 나온다.`),
      pf('thm-11.2', { layer: 'core', figs: { s2: sf(figT310c) } }),
    ] },
  { id: 'p-ch11-ess', title: '금지한 그래프의 색수가 극한 밀도를 결정하는 이유',
    goal: '임의의 그래프 $F$에 대해 $\\mathrm{ex}(n,F)$의 주된 항이 $\\chi(F)$만으로 정해진다는 Erdős–Stone–Simonovits 정리를 세 단계로 나누어 증명한다.',
    takeaway: '$\\mathrm{ex}(n,F)=(1-\\frac1{\\chi(F)-1}+o(1))\\frac{n^2}2$이다. 하한은 $T_r(n)$로 얻는다. 상한은 조밀한 subgraph에서 완전 다분할 그래프를 찾고 그 안에 $F$가 들어감을 보여 얻는다.',
    about: ['thm-11.6', 'rem-ch11-ess-limit', 'ex-11.7'],
    blocks: [
      fig(figLadder, R`극한 밀도 $\mathrm{ex}(n,F)/\binom n2$는 $1-\frac1{\chi(F)-1}$이다. bipartite graph는 밀도 0이라 따로 다뤄야 한다.`),
      st('thm-11.6'),
      st('rem-ch11-ess-limit'),
      fig(figEmbed, R`$F$에서 같은 색을 가진 vertex들을 blow-up의 한 부분에 배치한다. $F$의 모든 edge는 서로 다른 부분을 잇게 되므로 $K_{r+1}(h)$가 있으면 그 안에 $F$를 subgraph로 넣을 수 있다.`),
      st('ex-11.7'),
      fig(figRoad, R`정리 11.6을 세 단계로 증명한다. 먼저 $G$에서 minimum degree가 큰 $H$를 찾는다(11.9). 다음으로 $H$ 안에서 완전 blow-up을 찾고(11.8), 그 안에 $F$를 매장한다(11.7).`),
    ] },
  { id: 'p-ch11-blowup', title: 'minimum degree가 크면 완전 blow-up이 있다',
    goal: '보조정리 11.8을 $r$에 대한 귀납법으로 증명한다. 먼저 각 vertex의 이웃에 포함된 $h$-집합을 세어 비둘기집 원리를 적용한다. 이어 공통 이웃을 세어 부분을 하나씩 늘린다.',
    takeaway: '$r=1$일 때 $\\sum\\binom{d(v)}h$가 $(h-1)\\binom nh$보다 크면 $K_{h,h}$가 존재한다. 귀납 단계에서는 $K_r(t)$ 밖에서 각 부분에 이웃이 $h$개 이상인 vertex를 충분히 많이 찾는다. 이 중 같은 $(B_1,\\dots,B_r)$을 고른 $h$개의 vertex가 새 부분을 이룬다.',
    about: ['lem-11.8'],
    blocks: [
      fig(figBlowStep, R`$K_r(t)$ 밖에서 각 부분에 이웃이 $h$개 이상인 vertex를 충분히 많이 찾는다. 각 부분에서 고를 수 있는 $h$-집합의 조합 수가 제한되어 있으므로 같은 조합을 선택한 $h$개의 vertex로 새 부분을 만들 수 있다.`),
      st('lem-11.8'),
      pf('lem-11.8', { figs: { s4: sf(figIncidence), s7: sf(figBadChain) } }),
    ] },
  { id: 'p-ch11-dense-core', title: '조밀한 subgraph를 찾아 정리 11.6 증명하기',
    goal: '퍼텐셜 $\\Phi$를 최대로 하는 induced subgraph를 고르면 vertex가 충분히 많이 남고 minimum degree도 커진다. 이 사실로 정리 11.6의 증명을 마무리한다.',
    takeaway: '$\\Phi(J)=e(J)-\\frac c2|J|^2$를 최대로 하는 $H$에서는 어떤 vertex를 빼도 $\\Phi$가 늘지 않는다. 이로부터 $\\delta(H)\\ge c(m-\\frac12)$을 얻는다. 또한 원래 그래프에서 얻은 퍼텐셜의 하한과 $\\Phi(H)>0$을 이용하면 $H$의 vertex 수가 충분히 크다는 것을 알 수 있다.',
    about: ['lem-11.9', 'thm-11.6'],
    blocks: [
      fig(figCore, R`degree가 작은 점을 빼면 $\Phi$가 커진다. $\Phi$가 최대인 induced subgraph에서는 그런 점이 없으므로 minimum degree가 크다.`),
      st('lem-11.9'),
      pf('lem-11.9', { figs: { s3: sf(figPhiStep) } }),
      pf('thm-11.6', { layer: 'core', figs: { s1: sf(figRoad) } }),
    ] },
];
const pagesB = [
  { id: 'p-ch11-regularity', title: 'regular pair와 regularity lemma', layer: 'rigor',
    goal: '충분히 큰 부분집합을 골라도 밀도가 거의 달라지지 않는 $\\varepsilon$-regular pair를 정의한다. 이어 regularity lemma로 그래프를 분할하고, embedding 보조정리를 이용해 $K_q(h)$를 한 vertex씩 찾아간다.',
    takeaway: 'regular pair에서는 충분히 큰 부분집합 $X,Y$를 골라도 밀도가 거의 달라지지 않는다. regularity lemma에 따르면 작은 예외 집합을 제외하고 vertex를 크기가 같은 집합들로 나누어 거의 모든 쌍이 regular가 되게 할 수 있다. 매장할 때는 매 단계마다 후보가 적어도 $d/2$의 비율로 남는다.',
    about: ['def-11.10', 'lem-11.11', 'lem-11.12'],
    blocks: [
      fig(figRegPair, R`$\varepsilon$-regular pair는 큰 부분집합 쌍마다 밀도가 전체 밀도와 $\varepsilon$ 이내다. 밀도가 크게 다른 큰 부분집합 쌍이 하나라도 있으면 regular가 아니다.`),
      st('def-11.10'),
      fig(figPartition, R`regularity lemma는 vertex를 작은 예외 집합과 크기가 같은 $k$개 클러스터로 나누어, regular가 아닌 쌍이 $\varepsilon k^2$개 이하가 되게 한다. regular이고 조밀한 쌍들이 축소 그래프를 이룬다.`),
      st('lem-11.11'),
      st('lem-11.12'),
      pf('lem-11.12', { figs: { s1: sf(figGreedy) } }),
    ] },
  { id: 'p-ch11-regularity-proof', title: '축소 그래프에 Turán 정리 적용하기', layer: 'rigor',
    goal: 'regularity lemma로 얻은 축소 그래프가 Turán 문턱값을 넘는다는 것을 보이고, 그 안의 $K_{r+1}$에 embedding 보조정리를 써서 정리 11.6을 다시 증명한다.',
    takeaway: '제거한 edge 수가 $\\gamma n^2/4$ 미만이므로 $e(R)>t_r(k)$이다. Turán 정리에 따라 $R\\supseteq K_{r+1}$이고, 해당 클러스터들에 embedding 보조정리를 적용하면 $K_q(h)\\supseteq F$을 얻는다.',
    about: ['rem-ch11-ess-regularity'],
    blocks: [
      fig(figReduced, R`regular가 아니거나 밀도가 낮은 쌍을 제외해도 충분히 많은 edge가 남는다. 따라서 축소 그래프 $R$의 edge 수가 Turán 정리의 문턱값을 넘어 $K_{r+1}$이 존재한다. 해당 클러스터 안에서 $F$를 찾을 수 있다.`),
      st('rem-ch11-ess-regularity'),
      pf('rem-ch11-ess-regularity', { figs: { s7: sf(figGreedy) } }),
    ] },
];
const pagesC = [
  { id: 'p-ch11-kst', title: '이웃 집합을 두 가지로 세어 Kővári–Sós–Turán 상한 구하기',
    goal: 'bipartite graph를 금지하면 극한 밀도가 0이 된다. $K_{s,t}$의 경우에는 각 이웃 집합에 들어 있는 $s$-집합을 두 가지 방법으로 세어 $n^{2-1/s}$이라는 상한을 얻는다.',
    takeaway: '$S\\subseteq N(v)$인 쌍 $(v,S)$의 수는 $\\sum\\binom{d(v)}s$이다. 이 수가 $(t-1)\\binom ns$보다 크면 어떤 $S$가 적어도 $t$개의 vertex에 공통으로 이웃하므로 $K_{s,t}$가 생긴다.',
    about: ['rem-ch11-degenerate', 'thm-11.13', 'rem-ch11-kst-sharp'],
    blocks: [
      fig(figIncidence, R`각 vertex $v$에서 $N(v)$ 안에 있는 모든 $s$-집합으로 선을 긋는다. 선의 수가 전체 $s$-집합 수의 $t-1$배보다 많으면 어떤 $s$-집합에는 적어도 $t$개의 선이 닿는다. 이 집합과 선의 출발점들이 $K_{s,t}$를 이룬다.`),
      st('rem-ch11-degenerate'),
      st('thm-11.13'),
      pf('thm-11.13', { figs: { s1: sf(figKST) } }),
      ex(st('rem-ch11-kst-sharp')),
    ] },
  { id: 'p-ch11-random-lower', title: 'random graph에서 edge를 지워 하한 구하기',
    goal: 'random graph에 나타난 $K_{s,s}$의 복사본마다 edge를 하나씩 지운다. 남은 edge의 수를 세어 $n^{2-2/(s+1)}$이라는 하한을 얻는다.',
    takeaway: '$p=n^{-2/(s+1)}$으로 두면 $\\mathbb E[\\#\\text{edge}]-\\mathbb E[\\#K_{s,s}]\\ge\\frac15n^{2-2/(s+1)}$이다. 각 복사본에서 edge를 하나씩 지워도 이 차이만큼의 edge가 남는 그래프를 찾을 수 있다.',
    about: ['thm-11.14'],
    blocks: [
      fig(figDeletion, R`무작위로 고른 그래프에서 $K_{s,s}$의 복사본 수가 edge 수보다 충분히 적도록 한다. 그러면 복사본마다 edge를 하나씩 지워도 edge 대부분을 남기면서 $K_{s,s}$을 모두 없앨 수 있다.`),
      st('thm-11.14'),
      pf('thm-11.14', { figs: { s2: sf(figExpect) } }),
    ] },
  { id: 'p-ch11-polarity', title: 'polarity graph로 하한 구하기',
    goal: '유한체 위의 평면에서 점과 직선을 이용해 $C_4$를 포함하지 않는 그래프를 만든다. 이로부터 $\\mathrm{ex}(n,K_{2,2})$의 정확한 증가 degree $n^{3/2}$를 구한다.',
    takeaway: '인접 관계를 $(a,b)\\sim(x,y)\\iff ax+by=1$로 정하면 각 vertex의 이웃이 한 직선 위에 놓인다. 서로 다른 두 직선은 많아야 한 점에서 만나므로 $C_4$가 없고 각 vertex의 degree는 $\\approx\\sqrt n$이다.',
    about: ['thm-11.15', 'rem-ch11-c2k', 'rem-ch11-k33'],
    blocks: [
      fig(figPolLines, R`polarity graph에서는 각 vertex의 이웃이 유한체 평면의 한 직선 위에 놓인다. 서로 다른 두 직선이 공유하는 점은 많아야 하나이므로 공통 이웃 두 개가 필요한 $C_4$는 생길 수 없다.`),
      st('rem-ch11-c2k'),
      st('thm-11.15'),
      pf('thm-11.15', { figs: { s3: sf(figPolGraph) } }),
      ex(st('rem-ch11-k33')),
      qn(R`$p=5$일 때 polarity graph의 vertex 수를 구하고 edge 수를 추정해 보자. 이 값을 Kővári–Sós–Turán 상한과 비교하면 어떤가?`, R`vertex는 $p^2-1=24$개이고 degree는 5 또는 4다. 모두 degree 5라면 edge가 $\frac12\cdot24\cdot5$개이지만 loop를 제외해야 하므로 대략 $55$개에서 $60$개 사이다. Kővári–Sós–Turán 상한 $2n^{3/2}=2\cdot24^{3/2}\approx235$와 비교하면 상수는 달라도 증가 degree는 $n^{3/2}$로 같다.`),
    ] },
];
const pagesD = [
  { id: 'p-ch11-goodman', title: '삼각형 세기: Goodman의 공식', layer: 'rigor',
    goal: '한 vertex에서 만나는 두 edge에 색에 따라 가중치를 주고 두 가지로 센다. 이 방법으로 $k_3(G)+k_3(\\overline G)$가 degree만으로 정해짐을 보이고 Goodman의 하한을 구한다.',
    takeaway: '두 edge의 색이 같으면 $+2$, 다르면 $-1$을 부여한다. 삼각형마다 세 값을 더하면 단색일 때만 6이고 나머지는 0이므로 $k_3(G)+k_3(\\overline G)=\\binom n3-\\frac12\\sum d(n-1-d)\\ge\\frac{n(n-1)(n-5)}{24}$이다.',
    about: ['rem-ch11-counting', 'def-11.17', 'rem-ch11-ramsey-mult', 'lem-11.18', 'thm-11.19', 'rem-ch11-erdos-conj'],
    blocks: [
      fig(figWeights, R`한 vertex에서 만나는 두 edge의 색이 같으면 $+2$, 다르면 $-1$을 부여한다. 삼각형의 세 각에 붙인 값을 더하면 단색 삼각형에서는 6, 나머지에서는 0이 된다.`),
      st('rem-ch11-counting'),
      st('def-11.17'),
      st('rem-ch11-ramsey-mult'),
      st('lem-11.18'),
      pf('lem-11.18', { figs: { s3: sf(figStar) } }),
      st('thm-11.19'),
      pf('thm-11.19', { figs: { s3: sf(figCirc) } }),
      ex(st('rem-ch11-erdos-conj')),
    ] },
  { id: 'p-ch11-moon-moser', title: 'Moon–Moser: edge가 많으면 삼각형도 많다', layer: 'rigor',
    goal: 'complement에 Goodman의 공식을 적용하고 볼록성을 이용해 edge 수로부터 삼각형 수의 하한을 구한다. 이것이 Moon–Moser의 부등식이다.',
    takeaway: '$k_3(G)\\ge\\frac m{3n}(4m-n^2)$이다. edge 수가 Mantel 정리의 문턱값 $n^2/4$를 넘으면 이 하한이 양수가 된다. $r\\mid n$이면 $T_r(n)$에서 등호가 성립한다.',
    about: ['thm-11.16', 'rem-ch11-erdos-rademacher'],
    blocks: [
      fig(figMM, R`Moon–Moser 하한은 $m=n^2/4$에서 0이고 그 뒤로는 이차함수로 증가한다. $r$이 $n$의 약수일 때는 Turán 그래프에서 등호가 성립한다. 그 밖의 경우에는 실제 최솟값과 차이가 날 수 있다.`),
      st('thm-11.16'),
      pf('thm-11.16', { figs: { s2: sf(figMMchain) } }),
      ex(st('rem-ch11-erdos-rademacher')),
    ] },
];
const pagesE = [
  { id: 'p-ch11-sidorenko', title: 'homomorphism density와 Sidorenko 추측', layer: 'example',
    goal: 'homomorphism density $t(H,G)$를 정의한다. bipartite graph의 homomorphism density가 같은 edge 밀도의 random graph에서 기대하는 값 이상이라는 Sidorenko 추측을 $P_3$의 경우에 확인한다.',
    takeaway: 'Sidorenko 추측은 $t(H,G)\\ge p^{e(H)}$이라는 부등식으로 표현된다. $P_3$에서는 degree의 제곱합에 코시–슈바르츠 부등식을 적용하면 된다. 강의 노트는 2026년 10월에 반례가 보고되었다고 소개한다.',
    about: ['def-ch11-hom-density', 'conj-ch11-sidorenko', 'ex-ch11-sidorenko-p3', 'rem-ch11-sidorenko-counterexample'],
    blocks: [
      fig(figHom, R`homomorphism은 edge를 edge로 보내는 사상이고 단사일 필요가 없다. 그래서 $P_3$의 homomorphism 수는 $\sum_v d(v)^2$이다.`),
      st('def-ch11-hom-density'),
      st('conj-ch11-sidorenko'),
      st('ex-ch11-sidorenko-p3'),
      pf('ex-ch11-sidorenko-p3', { figs: { s2: sf(figSid) } }),
      st('rem-ch11-sidorenko-counterexample'),
    ] },
];

const unit = {
  schema: 'mq/unit@2', id: 'ch11', source: 'kim-gt', title: '11. Extremal problems',
  summary: R`특정 subgraph를 포함하지 않으면서 edge를 최대 몇 개까지 그릴 수 있을까? 이 최댓값을 $\mathrm{ex}(n,F)$로 나타낸다. 먼저 무작위 순서로 independent set을 찾는 Caro–Wei 논증을 이용해 $K_{r+1}$을 금지하면 균형 완전 다분할 그래프 $T_r(n)$가 최댓값을 달성한다는 Turán 정리를 증명한다. 일반적인 $F$에 대해서는 극한 밀도가 $\chi(F)$로 정해진다는 Erdős–Stone–Simonovits 정리를 두 가지 방법으로 증명한다. 하나는 조밀한 subgraph를 찾는 방법이고 다른 하나는 regularity lemma를 쓰는 방법이다. 이어 bipartite graph의 경우 Kővári–Sós–Turán 상한과 확률적·대수적 방법으로 구한 하한을 비교한다. 마지막으로 삼각형의 개수에 관한 Goodman과 Moon–Moser의 결과, 그리고 Sidorenko 추측을 살펴본다.`,
  origin: { kind: 'manual', createdAt: '2026-12-11', engine: 'claude-opus-5-5', notes: 'pipeline/manual/kim-gt-ch11.mjs' },
  covers: [{ loc: '§11.1–§11.5', pages: [121, 132] }],
  entities: E,
  parts: [
    { id: 'pt-ch11-turan', title: '11.1 extremal number', pages: pagesA },
    { id: 'pt-ch11-regularity', title: '11.2 [A] regularity를 이용한 Erdős–Stone–Simonovits 정리의 또 다른 증명', pages: pagesB },
    { id: 'pt-ch11-degenerate', title: '11.3 퇴화된 extremal number', pages: pagesC },
    { id: 'pt-ch11-triangles', title: '11.4 [A] 삼각형 세기', pages: pagesD },
    { id: 'pt-ch11-sidorenko', title: '11.5 [O] 이분 homomorphism 수와 Sidorenko 추측', pages: pagesE },
  ],
};
fs.writeFileSync(path.join(root, 'content/kim-gt/ch11.json'), JSON.stringify(unit, null, 1) + '\n');
console.log('wrote content/kim-gt/ch11.json —', E.length, 'entities,', [...pagesA, ...pagesB, ...pagesC, ...pagesD, ...pagesE].length, 'pages');
