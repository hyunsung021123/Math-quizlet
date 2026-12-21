// Hand-built unit: Kim, Introduction to Graph Theory, ch. 12 Spectrum of graphs (§12.1–§12.12, pp. 133–151).
// Figure-first style of kim-gt-ch8.mjs: every matrix next to its graph, eigenvectors as values on vertices,
// proofs with stepped figures. Numbers shown in figures are computed here (Jacobi eigen-solver, walk enumeration).
//   node pipeline/manual/kim-gt-ch12.mjs   → writes content/kim-gt/ch12.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const R = String.raw;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const r3 = x => Math.round(x * 1000) / 1000;
const pol = (r, deg) => [r3(r * Math.cos(deg * Math.PI / 180)), r3(r * Math.sin(deg * Math.PI / 180))];
const add = (p, q) => [r3(p[0] + q[0]), r3(p[1] + q[1])];
const lerp = (p, q, t) => [r3(p[0] + (q[0] - p[0]) * t), r3(p[1] + (q[1] - p[1]) * t)];
function bez2(A, P, B, k = 12) {
  const out = [];
  for (let i = 0; i <= k; i++) { const t = i / k, s = 1 - t; out.push([r3(s * s * A[0] + 2 * s * t * P[0] + t * t * B[0]), r3(s * s * A[1] + 2 * s * t * P[1] + t * t * B[1])]); }
  return out;
}
const P = (id, at, label, o = {}) => Object.assign({ type: 'point', id, at, label, size: 4.5 }, o);
const S = (id, from, to, o = {}) => Object.assign({ type: 'segment', id, from, to }, o);
const L = (id, points, o = {}) => Object.assign({ type: 'polyline', id, points }, o);
const T = (id, at, text, o = {}) => Object.assign({ type: 'label', id, at, text }, o);
let bn = 0;
const fig = (viz, explains, caption) => Object.assign({ type: 'figure', id: 'f' + (++bn), viz, explains }, caption ? { caption } : {});
const efig = (viz, explains) => Object.assign(fig(viz, explains), { layer: 'example' });
const text = (md, o = {}) => Object.assign({ type: 'text', id: 't' + (++bn), md }, o);
const box = (tone, md, o = {}) => Object.assign({ type: 'box', id: 'x' + (++bn), tone, md }, o);
const st = (ref, o = {}) => Object.assign({ type: 'statement', id: 's' + (++bn), ref }, o);
const pf = (ref, o = {}) => Object.assign({ type: 'proof', id: 'p' + (++bn), ref, layer: 'rigor' }, o);
const qn = (prompt, answer, o = {}) => Object.assign({ type: 'question', id: 'q' + (++bn), kind: 'open', prompt, answer }, o);
const tf = (prompt, key, answer) => ({ type: 'question', id: 'q' + (++bn), kind: 'truefalse', prompt, key, answer });
const table = (head, rows, o = {}) => Object.assign({ type: 'table', id: 'tb' + (++bn), head, rows }, o);
const sf = (viz, caption) => Object.assign({ viz }, caption ? { caption } : {});

/* ───────────────────────── small linear algebra (for the numbers shown) ───────────────────────── */
function jacobi(M) { // symmetric eigen-decomposition: returns [{val, vec}] sorted by val descending
  const n = M.length, a = M.map(r => r.slice()), V = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => +(i === j)));
  for (let sweep = 0; sweep < 100; sweep++) {
    let off = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] * a[i][j];
    if (off < 1e-22) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(a[p][q]) < 1e-15) continue;
      const th = (a[q][q] - a[p][p]) / (2 * a[p][q]);
      const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { const x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
      for (let k = 0; k < n; k++) { const x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; }
      for (let k = 0; k < n; k++) { const x = V[k][p], y = V[k][q]; V[k][p] = c * x - s * y; V[k][q] = s * x + c * y; }
    }
  }
  return a.map((r, i) => ({ val: r[i], vec: V.map(row => row[i]) })).sort((x, y) => y.val - x.val);
}
const adj = (n, E) => { const A = Array.from({ length: n }, () => Array(n).fill(0)); for (const [u, v] of E) { A[u - 1][v - 1] = 1; A[v - 1][u - 1] = 1; } return A; };
const lap = A => A.map((r, i) => r.map((x, j) => (i === j ? r.reduce((s, y) => s + y, 0) : 0) - x));
const mul = (X, Y) => X.map(r => Y[0].map((_, j) => r.reduce((s, x, k) => s + x * Y[k][j], 0)));
const f2 = x => (Math.abs(x) < 5e-3 ? '0' : x.toFixed(2));
const texRow = r => r.map(x => (x < 0 ? '-' + -x : String(x)));

/* ───────────────────────── the running graph G: triangle 123 + pendant 34 ───────────────────────── */
const GV = { 1: [0, 0.75], 2: [0, -0.75], 3: [1.25, 0], 4: [2.5, 0] };
const GE = [[1, 2], [1, 3], [2, 3], [3, 4]];
const GA = adj(4, GE), GL = lap(GA), GD = GA.map((r, i) => r.map((_, j) => (i === j ? r.reduce((s, y) => s + y, 0) : 0)));
const Geig = jacobi(GA);
const Gmu1 = Geig[0].val;
const Gperron = (() => { const v = Geig[0].vec, m = Math.max(...v.map(Math.abs)); const sg = v[2] < 0 ? -1 : 1; return v.map(x => sg * x / m); })();
const Gv2 = (() => { const v = Geig[1].vec; return v; })();

// graph + matrix in one plane figure, so a single stepper drives both (vertex/edge ↔ row/column/entry)
function pairEls({ V, E, M, x0, y0, dx = 0.5, dy = 0.5, rowLab, colLab, arrows = false, vLabel = k => `$${k}$`, vPos = {}, eLabel = null, zeroGray = true }) {
  const els = [];
  E.forEach(([u, v], k) => els.push(S(`e${k + 1}`, `v${u}`, `v${v}`, Object.assign({ width: 2 }, arrows ? { arrow: true } : {}, eLabel ? { label: eLabel(k), labelPos: eLabel.pos ? eLabel.pos(k) : 'n' } : {}))));
  for (const [k, p] of Object.entries(V)) els.push(P(`v${k}`, p, vLabel(k), { size: 5.5, labelPos: vPos[k] || 'n' }));
  const m = M.length, n = M[0].length;
  const sets = {};
  for (let i = 1; i <= m; i++) sets['R' + i] = [];
  for (let j = 1; j <= n; j++) sets['K' + j] = [];
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) {
    const val = M[i - 1][j - 1], id = `m${i}_${j}`;
    els.push(T(id, [r3(x0 + (j - 1) * dx), r3(y0 - (i - 1) * dy)], `$${typeof val === 'number' && val < 0 ? '-' + -val : val}$`, zeroGray && (val === 0 || val === '0') ? { color: 'gray' } : {}));
    sets['R' + i].push(id); sets['K' + j].push(id);
  }
  if (rowLab) rowLab.forEach((t, i) => { els.push(T(`rl${i + 1}`, [r3(x0 - 0.75 * dx - 0.12), r3(y0 - i * dy)], t, { color: 'gray' })); sets['R' + (i + 1)].push(`rl${i + 1}`); });
  if (colLab) colLab.forEach((t, j) => { els.push(T(`cl${j + 1}`, [r3(x0 + j * dx), r3(y0 + 0.62 * dy + 0.05)], t, { color: 'gray' })); sets['K' + (j + 1)].push(`cl${j + 1}`); });
  const top = y0 + 0.42 * dy, bot = y0 - (m - 1) * dy - 0.42 * dy, mid = (top + bot) / 2;
  const xl = x0 - 0.45 * dx, xr = x0 + (n - 1) * dx + 0.45 * dx;
  els.push(L('brl', bez2([xl, top], [xl - 0.3 * dx, mid], [xl, bot]), { color: 'ink', width: 1.4 }));
  els.push(L('brr', bez2([xr, top], [xr + 0.3 * dx, mid], [xr, bot]), { color: 'ink', width: 1.4 }));
  return { els, sets };
}
const Gpos = { 1: 'n', 2: 's', 3: 'n', 4: 'n' };

/* ───────────────────────── entities ───────────────────────── */
const E = [];
const ent = (id, kind, label, name, statement, src, extra = {}) => E.push(Object.assign({ id, kind, label, ...(name ? { name } : {}), statement, source: src }, extra));
const steps = (...xs) => ({ steps: xs.map((x, i) => Object.assign({ id: 's' + (i + 1) }, typeof x === 'string' ? { md: x } : x)) });
const sec = (k) => (page) => ({ loc: '§12.' + k, page });
const s1 = sec(1), s2 = sec(2), s3 = sec(3), s4 = sec(4), s5 = sec(5), s6 = sec(6), s7 = sec(7), s8 = sec(8), s9 = sec(9), s10 = sec(10), s11 = sec(11), s12 = sec(12);

// §12.1
ent('def-12.1', 'definition', 'Definition 12.1', 'adjacency matrix',
  R`이 장에서 $G$는 따로 말하지 않으면 vertex set이 $[n]$인 simple graph다. 그래프 $G$의 **adjacency matrix** $A=A_G$는 성분이
$$A_{i,j}=\begin{cases}1 & ij\in E(G)\text{이면}\\ 0 & \text{그 밖}\end{cases}$$
인 $n\times n$ 행렬이다.`, s1(133));
ent('def-12.2', 'definition', 'Definition 12.2', 'signed incidence matrix',
  R`$G$의 각 edge에 임의로 방향을 준다. 이 방향에 대한 $G$의 **signed incidence matrix** $\widetilde B=\widetilde B_G$는 열이 $E(G)$로 첨자 붙은 $n\times e(G)$ 행렬로, 성분이
$$\widetilde B_{i,e}=\begin{cases}-1 & e\text{가 }i\text{에서 나가면},\\ +1 & e\text{가 }i\text{로 들어오면},\\ 0 & \text{그 밖}\end{cases}$$
이다.`, s1(133));
ent('def-12.3', 'definition', 'Definition 12.3', 'degree matrix',
  R`그래프 $G$의 **degree matrix** $D=D_G$는 성분이
$$D_{i,j}=\begin{cases}d_G(i) & i=j\text{이면}\\ 0 & \text{그 밖}\end{cases}$$
인 $n\times n$ 행렬이다.`, s1(133));
ent('def-12.4', 'definition', 'Definition 12.4', 'Laplacian matrix',
  R`그래프 $G$의 **Laplacian matrix** $L_G$는 $n\times n$ 행렬 $D_G-A_G$이다.`, s1(133), {
  notes: R`문맥에서 $G$가 분명하면 아래첨자를 빼고 $A,\widetilde B,D,L$로 쓴다. adjacency matrix와 Laplacian matrix는 실대칭행렬이다.` });
ent('thm-12.5', 'theorem', 'Theorem 12.5', 'spectral theorem',
  R`$M$이 $n\times n$ 실대칭행렬이면 $M$은 실수 eigenvalue $\mu_1\ge\cdots\ge\mu_n$과 서로 직교하는 단위 eigenvector $\mathbf u^1,\dots,\mathbf u^n$을 가져 $M\mathbf u^i=\mu_i\mathbf u^i$이다.`, s1(133), {
  notes: R`선형대수의 표준 정리로 원문은 증명하지 않는다. eigenvalue는 characteristic polynomial $\det(xI-M)$의 근이다. 실대칭행렬에서 중복된 eigenvalue의 고유공간 차원은 대수적 중복도와 같으므로, 그 고유공간 안에서 정규직교 고유기저를 고르는 방법은 유일하지 않을 수 있다.` });
ent('rem-ch12-spectra', 'notation', 'Notation', 'adjacency spectrum과 Laplacian spectrum',
  R`$A_{i,j}$는 $A_G$의 $(i,j)$ 성분이다. eigenvector는 위첨자로 번호를 붙이고 아래첨자는 좌표에 쓴다: $\mathbf u^1_i$는 $\mathbf u^1$의 $i$번째 좌표이다. $\mu_1\ge\cdots\ge\mu_n$을 $A_G$의 eigenvalue, $\mathbf u^1,\dots,\mathbf u^n$을 대응하는 eigenvector라 하고, $\lambda_1\le\cdots\le\lambda_n$을 $L_G$의 eigenvalue, $\mathbf v^1,\dots,\mathbf v^n$을 대응하는 eigenvector라 하자. $L_G\mathbf 1=0$이므로 0은 Laplacian matrix의 eigenvalue이다. 아래의 quadratic form 항등식은 Laplacian eigenvalue가 모두 음이 아님을 보여 주므로 $0=\lambda_1\le\cdots\le\lambda_n$으로 쓴다. $G$가 $d$-regular라면 $L=dI-A$이고 그 eigenvalue는 $d-\mu_1\le\cdots\le d-\mu_n$이다. 목록 $\mu_1\ge\cdots\ge\mu_n$과 $0=\lambda_1\le\cdots\le\lambda_n$을 각각 $G$의 **adjacency spectrum**과 **Laplacian spectrum**이라 한다.`, s1(134), { uses: ['def-12.1', 'def-12.4', 'thm-12.5'] });
ent('ex-12.6', 'example', 'Example 12.6', '세 vertex 길의 행렬과 eigenvector',
  R`vertex 순서가 $1,2,3$인 길 $P_3$을 보자. adjacency matrix와 Laplacian matrix는
$$A=\begin{pmatrix}0&1&0\\1&0&1\\0&1&0\end{pmatrix},\qquad L=\begin{pmatrix}1&-1&0\\-1&2&-1\\0&-1&1\end{pmatrix}$$
이다. 벡터 $\mathbf x=(x_1,x_2,x_3)^T$에 대해 좌표 $(A\mathbf x)_i$는 $i$의 이웃들에서의 좌표의 합이다. 예컨대
$$A\begin{pmatrix}1\\\sqrt2\\1\end{pmatrix}=\begin{pmatrix}\sqrt2\\2\\\sqrt2\end{pmatrix}=\sqrt2\begin{pmatrix}1\\\sqrt2\\1\end{pmatrix}.$$
따라서 $\sqrt2$는 인접 eigenvalue이다: 위 벡터는 $A$를 곱해도 방향이 유지된다. 마찬가지로
$$L\begin{pmatrix}1\\0\\-1\end{pmatrix}=\begin{pmatrix}1\\0\\-1\end{pmatrix},\qquad L\begin{pmatrix}1\\1\\1\end{pmatrix}=\mathbf 0$$
이므로 1과 0은 Laplacian eigenvalue이다. 직접 계산하면 $\det(tI-A)=t(t^2-2)$, $\det(tI-L)=t(t-1)(t-3)$이다. 따라서 adjacency spectrum은 $\{\sqrt2,0,-\sqrt2\}$이고 Laplacian spectrum은 $\{0,1,3\}$이다.`, s1(134), { uses: ['def-12.1', 'def-12.4'] });
ent('ex-12.7', 'example', 'Example 12.7', '네 가지 표본 스펙트럼',
  R`비교용으로 쓸 스펙트럼들. 반복되는 값은 표시된 첨자 범위 안에서 그대로 두며, $a^{(m)}$은 eigenvalue $a$의 중복도가 $m$임을 뜻한다. $P_n,K_n$은 $n\ge2$, $C_n$은 $n\ge3$, $a,b\ge1$이다.
- $P_n$: 인접 $\{2\cos(\frac{j\pi}{n+1}):1\le j\le n\}$, Laplacian $\{2-2\cos(\frac{j\pi}{n}):0\le j\le n-1\}$.
- $C_n$: 인접 $\{2\cos(\frac{2\pi j}{n}):0\le j\le n-1\}$, Laplacian $\{2-2\cos(\frac{2\pi j}{n}):0\le j\le n-1\}$.
- $K_n$: 인접 $\{n-1,(-1)^{(n-1)}\}$, Laplacian $\{0,n^{(n-1)}\}$.
- $K_{a,b}$: 인접 $\{\sqrt{ab},-\sqrt{ab},0^{(a+b-2)}\}$, Laplacian $\{0,a+b,b^{(a-1)},a^{(b-1)}\}$.

**출처.** $P_n$에서 $k$번째 좌표가 $x_k=\sin(\frac{jk\pi}{n+1})$인 벡터는 경계 조건 $x_0=x_{n+1}=0$ 아래에서 $x_{k-1}+x_{k+1}=2\cos(j\pi/(n+1))x_k$를 만족한다. 이것이 $n$개의 인접 eigenvalue를 모두 준다. 같은 점화식에 Laplacian matrix의 끝점 조건을 쓰면 표의 Laplacian spectrum이 나온다.

$C_n$에서는 $\omega=e^{2\pi i/n}$으로 둔다. 푸리에 벡터 $(1,\omega^j,\dots,\omega^{(n-1)j})^T$는 인접 eigenvalue $\omega^j+\omega^{-j}=2\cos(2\pi j/n)$을 가진다. $C_n$은 2-regular이므로 이 값들을 2에서 빼면 Laplacian spectrum이다. 복소 벡터를 쓰면 계산이 짧고, 실수부와 허수부가 실수 eigenvector를 준다.

끝으로 $A_{K_n}=J-I$이다. 여기서 $J$(또는 $J_{p\times q}$)는 해당 크기의 모든 성분이 1인 행렬이다. 모든 성분이 1인 벡터는 eigenvalue $n-1$을, 그 직교여공간은 eigenvalue $-1$을 가진다. $K_{a,b}$의 두 부분을 차례로 놓으면
$$A_{K_{a,b}}=\begin{pmatrix}0&J_{a\times b}\\J_{b\times a}&0\end{pmatrix}$$
이다. 한 부분 안에서 좌표의 합이 0인 벡터들이 eigenvalue 0을 준다. 각 부분에서 상수인 벡터에서는 eigenvalue 방정식이 $\mu x=by$, $\mu y=ax$가 되어 $\mu=\pm\sqrt{ab}$이다. Laplacian 계산도 비슷한데, 첫 부분의 degree는 $b$, 둘째 부분의 degree는 $a$이다.`, s1(134), { uses: ['def-12.1', 'def-12.4', 'rem-ch12-spectra'] });
ent('prop-12.8', 'proposition', 'Proposition 12.8', null,
  R`$G$의 모든 방향 주기에 대해 signed incidence matrix는 $\widetilde B\widetilde B^T=L_G$를 만족한다.`, s1(135), {
  uses: ['def-12.2', 'def-12.4'],
  proof: steps(
    R`$\widetilde B\widetilde B^T$의 $(i,j)$ 성분은 $\sum_e\widetilde B_{i,e}\widetilde B_{j,e}$이다.`,
    { md: R`$i=j$이면 $i$에 붙은 모든 edge가 $(\pm1)^2=1$을 기여하고 다른 edge는 0을 기여하므로 합은 $d_G(i)$이다.`, why: R`$\widetilde B_{i,e}\neq0$인 것은 $e$가 $i$에 붙어 있을 때뿐이다.` },
    { md: R`$i\ne j$이면 $i$와 $j$를 잇는 edge만 기여할 수 있다. 그 edge는 둘 중 하나에서 나가 다른 하나로 들어가므로 $(-1)(+1)=-1$을 기여한다. 따라서 $(i,j)$ 성분은 $ij\in E(G)$일 때 $-1$, 아니면 0이다.`, why: R`simple graph이므로 $i$와 $j$를 잇는 edge는 많아야 하나다.` },
    R`그러므로 $\widetilde B\widetilde B^T=D_G-A_G=L_G$이다.`,
  ) });
ent('rem-ch12-psd', 'remark', 'Remark', 'Laplacian quadratic form',
  R`따라서 $L_G$는 양의 준정부호이다: 모든 $\mathbf x\in\mathbb R^n$에 대해
$$\mathbf x^TL_G\mathbf x=\|\widetilde B^T\mathbf x\|^2=\sum_{ij\in E(G)}(\mathbf x_i-\mathbf x_j)^2\ge0$$
이다. edge $ij$에서 $\widetilde B^T\mathbf x$의 좌표가 $\pm(\mathbf x_i-\mathbf x_j)$이기 때문이다. 특히 $L_G$의 eigenvalue는 모두 음이 아니다.`, s1(135), { uses: ['prop-12.8'] });
ent('not-ch12-charvec', 'notation', 'Notation', 'characteristic vector와 $e_G(S,T)$',
  R`$S\subseteq[n]$에 대해 $\mathbf 1_S$를 $S$의 characteristic vector라 한다. $S,T\subseteq V(G)$에 대해 $e_G(S,T)$는 $S$와 $T$ 사이의 edge 수인데, $S\cap T$ 안의 edge는 두 번 센다.`, s1(135));
ent('prop-12.9', 'proposition', 'Proposition 12.9', null,
  R`모든 벡터 $\mathbf x,\mathbf y\in\mathbb R^n$에 대해 $\mathbf x^TA_G\mathbf y=\sum_{\{i,j\}\in E(G)}(\mathbf x_i\mathbf y_j+\mathbf x_j\mathbf y_i)$이다. 특히 집합 $S_1,S_2\subseteq[n]$에 대해
$$e_G(S_1,S_2)=\mathbf 1_{S_1}^TA_G\mathbf 1_{S_2}$$
이다.`, s1(136), {
  uses: ['def-12.1', 'not-ch12-charvec'],
  proof: steps(
    R`$\mathbf x^TA_G\mathbf y=\sum_{i,j}\mathbf x_iA_{i,j}\mathbf y_j$이고 $A_{i,j}=1$인 것은 $ij\in E(G)$일 때뿐이다. edge $\{i,j\}$ 하나는 순서쌍 $(i,j)$와 $(j,i)$로 두 번 나타나 $\mathbf x_i\mathbf y_j+\mathbf x_j\mathbf y_i$를 기여한다.`,
    { md: R`$\mathbf x=\mathbf 1_{S_1}$, $\mathbf y=\mathbf 1_{S_2}$로 두면 edge $\{i,j\}$의 기여는 $[i\in S_1,j\in S_2]+[j\in S_1,i\in S_2]$이다. 한 끝이 $S_1$에, 다른 끝이 $S_2$에 있으면 1 이상이고, 두 끝이 모두 $S_1\cap S_2$에 있으면 정확히 2이다. 합은 $e_G(S_1,S_2)$이다.`, why: R`$e_G$의 정의에서 $S_1\cap S_2$ 안의 edge를 두 번 세는 것이 바로 이 2이다.` },
  ), notes: R`원문은 증명을 적지 않는다. 위 단계는 정의를 펼친 것이다.` });
ent('def-12.10', 'definition', 'Definition 12.10', 'Rayleigh quotient',
  R`영이 아닌 벡터 $\mathbf x$의 행렬 $M$에 대한 **Rayleigh quotient**은 $$\frac{\mathbf x^TM\mathbf x}{\mathbf x^T\mathbf x}$$이다.`, s1(136), {
  notes: R`$\mathbf x^TM\mathbf x$는 quadratic form이다. characteristic vector에서는 induced subgraph의 edge 수와 관련된다. 각 행렬은 $\mathbb R^n$ 위의 선형 연산자이기도 하며, Rayleigh quotient은 주어진 방향에서 그 작용을 잰다.` });
ent('thm-12.11', 'theorem', 'Theorem 12.11', 'Courant–Fischer 정리',
  R`$M$을 eigenvalue가 $\alpha_1\ge\cdots\ge\alpha_n$인 실대칭행렬이라 하자. 그러면
$$\alpha_k=\max_{\substack{S\subseteq\mathbb R^n\\\dim(S)=k}}\ \min_{\mathbf x\in S\setminus\{0\}}\frac{\mathbf x^TM\mathbf x}{\mathbf x^T\mathbf x}=\min_{\substack{S\subseteq\mathbb R^n\\\dim(S)=n-k+1}}\ \max_{\mathbf x\in S\setminus\{0\}}\frac{\mathbf x^TM\mathbf x}{\mathbf x^T\mathbf x}$$
이다. 여기서 최대·최소는 표시된 $\mathbb R^n$의 부분공간들 위에서 취한다.`, s1(136), {
  uses: ['thm-12.5', 'def-12.10'],
  proof: steps(
    R`첫 등식만 증명한다(둘째는 $-M$에 적용하면 같은 방식으로 나온다). 벡터에 영이 아닌 스칼라를 곱해도 Rayleigh quotient은 변하지 않으므로 단위벡터만 보면 충분하다.`,
    R`spectral theorem으로 얻은 $\alpha_1\ge\cdots\ge\alpha_n$의 정규직교 eigenvector를 $\mathbf p^1,\dots,\mathbf p^n$이라 하고, $V_k$를 $\mathbf p^1,\dots,\mathbf p^k$가 생성하는 $k$차원 공간이라 하자. $\|\mathbf x\|^2=\sum_ia_i^2=1$인 임의의 $\mathbf x=\sum_{i\in[k]}a_i\mathbf p^i$에 대해
$$\frac{\mathbf x^TM\mathbf x}{\mathbf x^T\mathbf x}=\sum_{i,j}a_ia_j(\mathbf p^i)^TM\mathbf p^j=\sum_{i,j}a_ia_j\alpha_j(\mathbf p^i)^T\mathbf p^j=\sum_{i\in[k]}\alpha_ia_i^2\ge\alpha_k\sum_{i\in[k]}a_i^2=\alpha_k$$
이다. 따라서 $S=V_k$에서 최소값이 $\alpha_k$ 이상이므로 $\alpha_k\le\max_{\dim S=k}\min_{\mathbf x\in S\setminus\{0\}}\frac{\mathbf x^TM\mathbf x}{\mathbf x^T\mathbf x}$이다.`,
    { md: R`거꾸로 $V$를 임의의 $k$차원 부분공간, $S$를 $\mathbf p^k,\dots,\mathbf p^n$의 생성공간이라 하자. $S$의 차원은 $n-k+1$이고 $V$의 차원은 $k$이므로 둘은 영이 아닌 단위벡터 $\mathbf x=\sum_{i=k}^na_i\mathbf p^i$를 공유한다. 앞의 계산과 같이
$$\frac{\mathbf x^TM\mathbf x}{\mathbf x^T\mathbf x}=\sum_{i=k}^n\alpha_ia_i^2\le\alpha_k\sum_ia_i^2=\alpha_k$$
이므로 $V$ 위의 최소값은 $\alpha_k$ 이하이다. 이것이 반대 방향의 부등식이다.`, why: R`$\dim V+\dim S=n+1>n$이므로 $V\cap S\ne\{0\}$이다.` },
  ) });

// §12.2
ent('rem-ch12-spectral-radius', 'remark', 'Remark', 'spectral radius와 average degree',
  R`$\mu$가 단위 eigenvector $\mathbf x$를 가지는 인접 eigenvalue이면, $A_G$의 성분이 음이 아니라는 것과 레일리 상한에서
$$|\mu|=|\mathbf x^TA_G\mathbf x|\le|\mathbf x|^TA_G|\mathbf x|\le\mu_1$$
이다. 따라서 $\mu_1=\max_i|\mu_i|$이고 이것을 $G$의 **spectral radius**이라 한다. 가장 큰 eigenvalue $\mu_1$은 대략 그래프가 얼마나 조밀한지를 잰다. 공집합이 아닌 vertex set $X$에 대해 $\mathbf 1_X$의 Rayleigh quotient은 $2e(G[X])/|X|$, 곧 induced subgraph $G[X]$의 average degree다. $G$의 average degree를 $d_{\mathrm{av}}(G):=\frac{2e(G)}{|V(G)|}$로 쓴다.`, s2(137), { uses: ['thm-12.11', 'prop-12.9'] });
ent('lem-12.12', 'lemma', 'Lemma 12.12', null, R`$d_{\mathrm{av}}(G)\le\mu_1\le\Delta(G)$.`, s2(137), {
  uses: ['thm-12.11', 'rem-ch12-spectral-radius'],
  proof: steps(
    R`하한은 $\mathbf 1=\mathbf 1_{[n]}$의 Rayleigh quotient에서 나온다:
$$\mu_1=\max_{\mathbf x\ne0}\frac{\mathbf x^TA_G\mathbf x}{\mathbf x^T\mathbf x}\ge\frac{\mathbf 1^TA_G\mathbf 1}{\mathbf 1^T\mathbf 1}=\frac{\sum_id(i)}{n}=d_{\mathrm{av}}(G).$$`,
    { md: R`상한을 위해 $\mu_1$의 eigenvector $\mathbf u^1$을 잡는다. $|\mathbf u^1_i|=\max_j|\mathbf u^1_j|$인 $i$를 고르고, 필요하면 $\mathbf u^1$을 $-\mathbf u^1$로 바꿔 $\mathbf u^1_i>0$이 되게 한다. 그러면
$$\mu_1=\frac{(A_G\mathbf u^1)_i}{\mathbf u^1_i}=\frac{\sum_{j\in N_G(i)}\mathbf u^1_j}{\mathbf u^1_i}\le|N_G(i)|=d(i)\le\Delta(G).\qquad(12.1)$$`, why: R`각 $\mathbf u^1_j\le|\mathbf u^1_j|\le\mathbf u^1_i$이다.` },
  ) });
ent('lem-12.13', 'lemma', 'Lemma 12.13', null, R`$G$가 connected이고 $\mu_1=\Delta(G)$이면 $G$는 regular graph이다.`, s2(137), {
  uses: ['lem-12.12'],
  proof: steps(
    R`(12.1)에서 등호가 성립하면 모든 $j\in N(i)$에 대해 $\mathbf u^1_j=\mathbf u^1_i$이고 $d(i)=\Delta(G)$이다.`,
    { md: R`그러면 각 $j\in N(i)$도 최대 좌표를 가지므로 같은 논증을 $j$에 적용해 $d(j)=\Delta(G)$를 얻는다. 그래프가 connected이므로 이것을 되풀이하면 모든 vertex의 degree가 $\Delta(G)$이다.`, why: R`(12.1)의 사슬에서 $\mu_1=\Delta$이면 각 부등식이 등식이어야 하고, 첫 부등식의 등식은 모든 이웃 좌표가 $\mathbf u^1_i$와 같다는 뜻이다.` },
  ) });

// §12.3
ent('thm-12.14', 'theorem', 'Theorem 12.14', 'Cauchy interlacing theorem',
  R`$A$를 $n\times n$ 실대칭행렬, $B$를 차원 $n-1$인 $A$의 주부분행렬(곧 $A$에서 같은 번호의 행과 열을 지워 얻은 행렬)이라 하자. 그러면
$$\alpha_1\ge\beta_1\ge\alpha_2\ge\beta_2\ge\cdots\ge\beta_{n-1}\ge\alpha_n$$
이다. 여기서 $\alpha_1\ge\cdots\ge\alpha_n$과 $\beta_1\ge\cdots\ge\beta_{n-1}$은 각각 $A$와 $B$의 eigenvalue이다.`, s3(137), {
  uses: ['thm-12.11'],
  proof: steps(
    R`일반성을 잃지 않고 $B$가 $A$에서 첫 행과 첫 열을 지워 얻은 것이라 하자. Courant–Fischer 정리에 의해 $\alpha_k=\max_{S\subseteq\mathbb R^n,\dim(S)=k}\min_{\mathbf x\in S\setminus\{0\}}\frac{\mathbf x^TA\mathbf x}{\mathbf x^T\mathbf x}$이다.`,
    { md: R`그러면
$$\beta_k=\max_{\substack{S\subseteq\mathbb R^{n-1}\\\dim(S)=k}}\min_{\mathbf x\in S\setminus\{0\}}\frac{\mathbf x^TB\mathbf x}{\mathbf x^T\mathbf x}=\max_{\substack{S\subseteq\mathbb R^{n-1}\\\dim(S)=k}}\min_{\mathbf x\in S\setminus\{0\}}\frac{\binom{0}{\mathbf x}^TA\binom{0}{\mathbf x}}{\mathbf x^T\mathbf x}\le\alpha_k$$
이다. 마지막 부등식은 첫 좌표가 0인 $k$차원 부분공간이라는 더 제한된 부분공간족 위에서 최대를 취하기 때문이다. 따라서 $\alpha_k\ge\beta_k$이다.`, why: R`$\binom0{\mathbf x}$의 Rayleigh quotient은 $A$에 대해서나 $B$에 대해서나 같고, $\{\binom0{\mathbf x}:\mathbf x\in S\}$는 $\mathbb R^n$의 $k$차원 부분공간이다.` },
    { md: R`$-A$와 $-B$를 대신 생각하면 $\beta_k\ge\alpha_{k+1}$도 증명된다.`, why: R`$-A$의 eigenvalue는 $-\alpha_n\ge\cdots\ge-\alpha_1$, $-B$의 것은 $-\beta_{n-1}\ge\cdots\ge-\beta_1$이므로, 앞 단계를 적용하면 $-\alpha_{k+1}\ge-\beta_k$이다(첨자 $n-k$에 적용).` },
  ) });
ent('rem-ch12-interlace-dav', 'remark', 'Remark', '가장 큰 eigenvalue는 vertex를 지워도 커지지 않는다',
  R`interlacing theorem은 가장 큰 eigenvalue가 average degree와 다르게 행동함을 말한다. 그래프에서 vertex를 지우면 average degree는 커질 수 있지만, 가장 큰 eigenvalue는 결코 커지지 않는다. 실제로 모든 $S\subseteq V(G)$에 대해 $d_{\mathrm{av}}(G[S])\le\mu_1(G[S])\le\mu_1(G)$이고, 이것이 가장 큰 eigenvalue의 하한을 준다. 탐욕적 색칠에서 $\chi(G)\le\Delta(G)+1$은 쉽지만 $\chi(G)\le d_{\mathrm{av}}(G)+1$은 average degree에 대해 성립하지 않는다.`, s3(138), { uses: ['thm-12.14', 'lem-12.12'] });
ent('thm-12.15', 'theorem', 'Theorem 12.15', 'Wilf, 1967', R`$\chi(G)\le\lfloor\mu_1\rfloor+1$.`, s3(138), {
  uses: ['lem-12.12', 'thm-12.14'],
  proof: steps(
    R`vertex 수에 대한 귀납법을 쓴다. basis(vertex 하나)는 쉽다. 모든 $(n-1)$-vertex 그래프에서 정리가 성립한다고 하자.`,
    { md: R`$d_{\mathrm{av}}(G)\le\mu_1$이므로 $G$에는 $d(i)\le\lfloor\mu_1\rfloor$인 vertex $i$가 있다. $S=V-\{i\}$라 하자. Cauchy interlacing theorem에 의해 $G[S]$의 가장 큰 eigenvalue는 $\mu_1$ 이하이므로, 귀납 가정에 의해 $G[S]$는 $(\lfloor\mu_1\rfloor+1)$-색칠 가능하다.`, why: R`minimum degree는 average degree 이하이고 degree는 정수이다. $A_{G[S]}$는 $A_G$에서 $i$번째 행과 열을 지운 주부분행렬이다.` },
    R`그런 색칠을 잡아 $i$에 $\{1,\dots,\lfloor\mu_1\rfloor+1\}$ 중 이웃이 쓰지 않은 색을 준다. $i$의 이웃은 많아야 $\lfloor\mu_1\rfloor$개이므로 그런 색이 있다. 따라서 $\chi(G)\le\lfloor\mu_1\rfloor+1$이다.`,
  ) });
ent('thm-12.16', 'theorem', 'Theorem 12.16', 'Perron–Frobenius 정리',
  R`$G$를 vertex가 둘 이상인 connected graph, $A_G$를 그 adjacency matrix, $\mu_1\ge\cdots\ge\mu_n$을 그 eigenvalue이라 하자. 그러면 eigenvalue $\mu_1$은 모든 좌표가 양수인 eigenvector를 가진다. 또한 $\mu_1\ge-\mu_n$이고 $\mu_1>\mu_2$이다.`, s3(138), {
  notes: R`원문은 증명을 생략한다. $G$가 connected $d$-regular라면 $d$가 가장 큰 eigenvalue이고 상수 벡터가 그 eigenvector이다. 일반적으로 eigenvector가 상수일 필요는 없지만, connected graph에서는 항상 순양수로 고를 수 있다는 것이 이 정리이다.` });
ent('rem-ch12-pf-converse', 'remark', 'Remark', 'Perron–Frobenius의 역은 거짓',
  R`특히 connected graph는 $\mu_1>\mu_2$를 가진다. 역은 거짓이다: 크기가 다른 두 complete graph의 서로소 합집합 $K_n\cup K_m$도 가장 큰 eigenvalue가 단순하다.`, s3(138), { uses: ['thm-12.16', 'ex-12.7'] });

// §12.4–12.5
ent('lem-12.17', 'lemma', 'Lemma 12.17', null,
  R`$0=\lambda_1\le\lambda_2\le\cdots\le\lambda_n$을 $n\ge2$개 vertex 그래프 $G$의 Laplacian matrix $L_G$의 eigenvalue이라 하자. 그러면 $\lambda_2>0$일 필요충분조건은 $G$가 connected인 것이다.`, s4(139), {
  uses: ['rem-ch12-psd'],
  proof: steps(
    R`$G$가 disconnected라면 한 성분이 먼저 오도록 vertex 번호를 다시 붙여, 공집합이 아닌 그래프 $G_1,G_2$에 대해
$$L=\begin{pmatrix}L_{G_1}&0\\0&L_{G_2}\end{pmatrix}$$
로 쓸 수 있다. 그러면 $\binom{\mathbf 1}{0}$과 $\binom{0}{\mathbf 1}$이 eigenvalue 0의 일차독립인 eigenvector이므로 $\lambda_2=0$이다.`,
    { md: R`거꾸로 $G$가 connected이고 $\mathbf x$가 eigenvalue 0의 $L$의 eigenvector라 하자. 그러면
$$\mathbf x^TL\mathbf x=\sum_{ij\in E(G)}(\mathbf x_i-\mathbf x_j)^2=0$$
이므로 모든 $ij\in E(G)$에 대해 $\mathbf x_i=\mathbf x_j$이다. $G$가 connected이므로 $\mathbf x$는 상수 벡터이고, eigenvalue 0의 고유공간은 1차원이다. 따라서 $\lambda_2>0$이다.`, why: R`음이 아닌 항들의 합이 0이면 각 항이 0이다. 두 vertex를 잇는 길을 따라 좌표가 같다.` },
  ) });
ent('def-ch12-algebraic-connectivity', 'definition', 'Definition', 'algebraic connectivity',
  R`이 정리 때문에 $\lambda_2$를 $G$의 **algebraic connectivity**라 부른다.`, s4(139), { uses: ['lem-12.17'] });
ent('rem-ch12-lambda2-min', 'remark', 'Remark', '$\\lambda_2$의 변분 공식',
  R`조건 $\lambda_2>0$은 connected graph와 disconnected graph를 구별하고, 그 크기는 더 많은 정보를 준다. vertex가 $n\ge2$개인 그래프에 대해 spectral theorem은
$$\lambda_2=\min_{\substack{\mathbf x\ne0\\\mathbf x\perp\mathbf 1}}\frac{\sum_{uv\in E(G)}(x_u-x_v)^2}{\sum_vx_v^2}$$
를 준다. 이것은 최소값이 0인 disconnected graph에서도 성립한다. 실제로 $\mathbf 1/\sqrt n$에서 시작하는 정규직교 고유기저를 고르고 그 직교여공간 위에서 최소화하면 된다.`, s5(139), { uses: ['thm-12.11', 'rem-ch12-psd'] });
ent('ex-12.18', 'example', 'Example 12.18', '한 edge로 이어진 두 조밀한 부분',
  R`$r\ge2$일 때 $K_r$의 서로소인 두 사본을 잡고, 첫째의 한 vertex와 둘째의 한 vertex를 잇는다. 첫 complete graph의 모든 vertex에 좌표 1을, 둘째의 모든 vertex에 좌표 $-1$을 준다. 이 벡터는 좌표 합이 0이고 노름의 제곱이 $2r$이다. Laplacian quadratic form에 기여하는 것은 잇는 edge뿐이고, 그 기여는 $(1-(-1))^2=4$이다. 따라서
$$0<\lambda_2\le\frac{4}{2r}=\frac2r$$
이다. 각 부분은 아주 조밀하지만 그래프는 두 부분 사이에 좁은 연결을 가진다. 작은 Rayleigh quotient이 eigenvalue를 정확히 계산하지 않고도 이 연결을 잡아낸다. 비교하자면 $K_{2r}$ 하나의 둘째 Laplacian eigenvalue는 $2r$이다.`, s5(139), { uses: ['rem-ch12-lambda2-min', 'lem-12.17'] });
ent('rem-ch12-cut-bound', 'remark', 'Remark', '성긴 절단은 작은 $\\lambda_2$를 강제한다',
  R`같은 계산이 공집합도 전체도 아닌 모든 vertex set $S$에 대해 된다. $s=|S|$, $t=n-s$로 두고 $S$ 위에는 좌표 $t$를, $S$ 밖에는 $-s$를 준다. 좌표 합은 0이고
$$\lambda_2\le\frac{e_G(S,V(G)\setminus S)\,n^2}{st^2+ts^2}=\frac{n\,e_G(S,V(G)\setminus S)}{st}$$
이다. 따라서 두 쪽의 크기에 비해 edge가 적은 절단은 작은 eigenvalue를 강제한다. eigenvector를 거꾸로 성긴 절단으로 바꾸는 것은 더 깊은 방향으로, 스펙트럼 그래프 이론의 Cheeger 부등식으로 발전한다.`, s5(140), { uses: ['rem-ch12-lambda2-min', 'not-ch12-charvec'] });

// §12.6
ent('prop-12.19', 'proposition', 'Proposition 12.19', null,
  R`$A$가 $G$의 adjacency matrix이면 $(A^k)_{i,j}$는 $i$에서 $j$로 가는 길이 $k$인 walk의 수이다.`, s6(140), {
  uses: ['def-12.1'],
  proof: steps(
    R`$k=0$인 경우는 $A^0=I$에서 따른다(길이 0인 walk는 $i=j$일 때 하나뿐이다).`,
    { md: R`귀납 단계: 항등식 $(A^{k+1})_{i,j}=\sum_v(A^k)_{i,v}A_{v,j}$는 길이 $k+1$인 walk를 처음 $k$개 edge(이것이 $i$에서 $v$로 가는 길이 $k$ walk)와 마지막 edge $vj$로 나누어 센다.`, why: R`$A_{v,j}=1$인 것은 $vj$가 edge일 때뿐이므로, 합은 마지막에서 둘째 vertex $v$별로 walk를 분류한 것이다.` },
  ) });
ent('prop-12.20', 'proposition', 'Proposition 12.20', null,
  R`$i,j\in[n]$에 대해, 모든 $k\ge1$에서 $$A^k_{i,j}=\sum_{\ell=1}^nc_\ell\mu_\ell^k$$를 만족하는 $c_1,\dots,c_n\in\mathbb R$가 존재한다.`, s6(140), {
  uses: ['thm-12.5', 'prop-12.19'],
  proof: steps(
    R`spectral theorem에 의해 열이 $A$의 단위 eigenvector인 직교행렬 $U$를 고른다. 그러면 $A^k=U\operatorname{diag}(\mu_1^k,\dots,\mu_n^k)U^T$이므로
$$(A^k)_{i,j}=\sum_{\ell=1}^nU_{i,\ell}U_{j,\ell}\mu_\ell^k$$
이다. 따라서 $c_\ell=U_{i,\ell}U_{j,\ell}$로 잡으면 된다.`,
  ) });
ent('rem-ch12-closed-walks', 'remark', 'Remark', 'closed walk와 trace',
  R`특히 시작 vertex를 지정한 길이 $k$인 closed walk의 수는
$$\sum_{i\in[n]}(A^k)_{i,i}=\operatorname{tr}(A^k)=\sum_{i\in[n]}\mu_i^k$$
이다.`, s6(140), { uses: ['prop-12.19', 'prop-12.20'] });
ent('thm-12.21', 'theorem', 'Theorem 12.21', null,
  R`그래프 $G$가 bipartite graph일 필요충분조건은 그 스펙트럼 $\mu_1\ge\cdots\ge\mu_n$이 0에 대해 대칭인 것이다.`, s6(141), {
  uses: ['rem-ch12-closed-walks'],
  proof: steps(
    R`$G$가 분할 $S\cup T$를 가진 bipartite graph라 하고 $S=[s]$, $T=[n]\setminus[s]$로 두자. 그러면
$$A=\begin{pmatrix}0&W\\W^T&0\end{pmatrix}$$
이다.`,
    R`$\binom{\mathbf x}{\mathbf y}$가 eigenvalue $\mu$의 eigenvector이면
$$\mu\begin{pmatrix}\mathbf x\\\mathbf y\end{pmatrix}=A\begin{pmatrix}\mathbf x\\\mathbf y\end{pmatrix}=\begin{pmatrix}W\mathbf y\\W^T\mathbf x\end{pmatrix}$$
이다. 따라서
$$A\begin{pmatrix}\mathbf x\\-\mathbf y\end{pmatrix}=\begin{pmatrix}-W\mathbf y\\W^T\mathbf x\end{pmatrix}=-\mu\begin{pmatrix}\mathbf x\\-\mathbf y\end{pmatrix}$$
이다.`,
    R`사상 $(\mathbf x,\mathbf y)\mapsto(\mathbf x,-\mathbf y)$는 $\mu$와 $-\mu$의 고유공간 사이의 가역 선형사상이다. 따라서 두 eigenvalue의 중복도가 같고 스펙트럼은 대칭이다.`,
    { md: R`거꾸로 스펙트럼이 대칭이라 하자. 그러면 모든 홀수 $k$에 대해 $\sum_{i\in[n]}\mu_i^k=0$이다. 따라서 홀수 길이의 closed walk가 없고, 특히 홀수 길이의 cycle이 없다. 그러므로 그래프는 bipartite graph다.`, why: R`$\mu$와 $-\mu$가 같은 중복도로 나타나므로 홀수 거듭제곱이 짝지어 상쇄된다. closed walk의 수는 $\operatorname{tr}(A^k)=\sum\mu_i^k$이고, odd cycle이 없는 그래프는 bipartite graph다.` },
  ) });

// §12.7
ent('thm-12.22', 'theorem', 'Theorem 12.22', 'Motzkin–Straus, 1965',
  R`$G$를 클릭 수가 $\omega(G)=r$인 그래프라 하자.
$$Q_G(\mathbf x)=\sum_{\{i,j\}\in E(G)}x_ix_j$$
에 대해 $$\max_{\substack{x_i\ge0\\\sum_ix_i=1}}Q_G(\mathbf x)=\frac12\Big(1-\frac1r\Big)$$이다.`, s7(141), {
  proof: steps(
    R`$U$가 $r$-클릭의 vertex set이면 벡터 $\mathbf x=r^{-1}\mathbf 1_U$는 $Q_G(\mathbf x)=\binom r2\frac1{r^2}=\frac12(1-\frac1r)$을 준다. 따라서 최대값은 적어도 이만큼이다.`,
    { md: R`반대 부등식을 위해 임의의 가능한 벡터 $\mathbf x$를 잡자. 그 지지집합이 클릭이 아니라고 하고 지지집합 안의 이웃하지 않는 vertex $i,j$를 고른다. $a_i=\sum_{\ell\in N(i)}x_\ell$, $a_j=\sum_{\ell\in N(j)}x_\ell$로 둔다. $a_i\ge a_j$이면 $j$의 모든 질량을 $i$로 옮긴다: $x'_i=x_i+x_j$, $x'_j=0$으로 두고 다른 좌표는 그대로 둔다. $ij\notin E(G)$이므로
$$Q_G(\mathbf x')-Q_G(\mathbf x)=x_j(a_i-a_j)\ge0$$
이다. $a_j>a_i$이면 반대 방향으로 질량을 옮긴다.`, why: R`$Q_G$에서 $x_i$가 들어간 항은 $x_ia_i$, $x_j$가 들어간 항은 $x_ja_j$이고, $ij$가 edge가 아니므로 $x_ix_j$ 항은 없다. 옮긴 뒤에는 $(x_i+x_j)a_i$가 되고 $a_i,a_j$는 $x_i,x_j$에 의존하지 않는다.` },
    { md: R`이 조작을 되풀이하면 결국 지지집합이 클릭이고 $Q_G(\mathbf y)\ge Q_G(\mathbf x)$인 가능한 벡터 $\mathbf y$를 얻는다.`, why: R`각 조작은 지지집합의 크기를 하나 줄이므로 유한 번 안에 끝난다.` },
    { md: R`$s=|\operatorname{supp}(\mathbf y)|\le r$이라 하자. 그러면
$$Q_G(\mathbf y)=\frac12\Big[\Big(\sum_iy_i\Big)^2-\sum_iy_i^2\Big]\le\frac12\Big(1-\frac1s\Big)\le\frac12\Big(1-\frac1r\Big)$$
이다. 첫 부등식은 Cauchy–Schwarz에서 나온다.`, why: R`지지집합이 클릭이므로 $Q_G(\mathbf y)=\sum_{i<j}y_iy_j$이다. Cauchy–Schwarz에서 $\sum_iy_i^2\ge(\sum_iy_i)^2/s=1/s$이다.` },
  ) });
ent('rem-ch12-ms-turan', 'remark', 'Remark', 'Motzkin–Straus에서 Turán 상한으로',
  R`다음 정리는 Turán 정리의 약한 형태 $e(G)\le(1-1/\omega(G))n^2/2$를 함의한다. 정확한 값 $t_r(n)$이나 극값 그래프는 주지 않는다.

$G$에 edge가 없으면 아래 상한들은 자명하다. 그렇지 않으면 spectral radius가 $\mu_1$인 connected component를 고른다. Perron–Frobenius 정리는 이 성분에 지지된 음이 아닌 eigenvector $\mathbf u$를 준다. $\sum_iu_i=1$이 되게 정규화한다. $\mathbf u^TA\mathbf u=2Q_G(\mathbf u)$이므로 Motzkin–Straus 정리에서
$$\mu_1\|\mathbf u\|^2=\mathbf u^TA\mathbf u\le1-\frac1{\omega(G)}$$
이다. Cauchy–Schwarz에 의해 $\|\mathbf u\|^2\ge1/n$이므로
$$\mu_1\le n\Big(1-\frac1{\omega(G)}\Big),\qquad\omega(G)\ge\frac n{n-\mu_1}$$
이다. $\mu_1\ge2e(G)/n$과 합치면 Turán 상한 $e(G)\le(1-\frac1{\omega(G)})\frac{n^2}2$를 얻는다.`, s7(141), { uses: ['thm-12.22', 'thm-12.16', 'lem-12.12'] });

// §12.8
ent('thm-12.23', 'theorem', 'Theorem 12.23', 'Hoffman 상한',
  R`$G$를 $d>0$인 $d$-regular graph, $\mu_n$을 $A_G$의 가장 작은 eigenvalue이라 하자. 그러면
$$\alpha(G)\le\frac{-\mu_nn}{d-\mu_n}$$
이다.`, s8(142), {
  uses: ['thm-12.25', 'rem-ch12-spectra'],
  proof: steps(
    { md: R`$S$를 크기 $\alpha(G)$인 independent set이라 하자. $G$는 $d>0$이므로 edge를 가진다. $d$-regular graph에서는 $\bar d(S)=d$이고 $L=dI-A$이므로 $\lambda_n=d-\mu_n$이다.`, why: R`원문: "이 일반화는 Hoffman 상한도 증명한다: $d$-regular graph에서 $\bar d(S)=d$이고 $\lambda_n=d-\mu_n$이다."` },
    R`정리 12.25에 넣으면 $$\alpha(G)=|S|\le n\Big(1-\frac d{d-\mu_n}\Big)=\frac{-\mu_nn}{d-\mu_n}.$$`,
  ) });
ent('ex-12.24', 'example', 'Example 12.24', '$C_5$에서의 Hoffman 상한',
  R`cycle $C_5$는 2-regular다. cycle의 스펙트럼에서
$$\mu_{\min}(C_5)=2\cos\Big(\frac{4\pi}5\Big)=-\frac{1+\sqrt5}2$$
이다. 따라서 Hoffman 상한은
$$\alpha(C_5)\le\frac{5(1+\sqrt5)/2}{2+(1+\sqrt5)/2}=\sqrt5$$
를 준다. independence number는 정수이므로 $\alpha(C_5)\le2$이다. 거리가 2인 두 vertex가 independent set을 이루므로 실제로 $\alpha(C_5)=2$이다. 따라서
$$\chi(C_5)\ge\Big\lceil\frac5{\alpha(C_5)}\Big\rceil=3$$
이고, 흔한 3-색칠이 $\chi(C_5)=3$을 보여 준다.`, s8(143), { uses: ['thm-12.23', 'ex-12.7'] });
ent('not-ch12-dbar', 'notation', 'Notation', '집합의 average degree $\\bar d(S)$',
  R`공집합이 아닌 vertex set $S$에 대해 $$\bar d(S):=\frac1{|S|}\sum_{v\in S}d_G(v)$$로 $S$의 vertex들의 $G$에서의 average degree를 쓴다. (이것은 induced subgraph의 average degree $d_{\mathrm{av}}(G[S])$가 아니다. 그것은 $S$가 독립이면 0이다.) 다음의 irregular graph로의 일반화가 Hoffman 상한도 증명한다: $d$-regular graph에서 $\bar d(S)=d$이고 $\lambda_n=d-\mu_n$이다.`, s8(143));
ent('thm-12.25', 'theorem', 'Theorem 12.25', 'Godsil–Newman, 2008',
  R`$G$가 edge를 적어도 하나 가지고 $S$가 $G$의 공집합이 아닌 independent set이면
$$|S|\le n\Big(1-\frac{\bar d(S)}{\lambda_n}\Big)$$
이다.`, s8(143), {
  uses: ['thm-12.11', 'not-ch12-dbar', 'rem-ch12-psd'],
  proof: steps(
    R`Courant–Fischer 정리에 의해 $\lambda_n=\max_{\mathbf x\ne0}\frac{\mathbf x^TL\mathbf x}{\mathbf x^T\mathbf x}$이다. $S$를 independent set, $d(S)=\sum_{v\in S}d(v)$라 하고 벡터 $$\mathbf x=\mathbf 1_S-\frac{|S|}n\mathbf 1$$을 생각한다. $G$에 edge가 있고 $S$가 독립이므로 $S\ne V(G)$이고, 따라서 $\mathbf x\ne0$이다.`,
    { md: R`$S$가 independent set이고 $L\mathbf 1=0$이므로
$$\mathbf x^TL\mathbf x=\mathbf 1_S^TL\mathbf 1_S=\sum_{ij\in E}((\mathbf 1_S)_i-(\mathbf 1_S)_j)^2=d(S)=\bar d(S)|S|$$
이다.`, why: R`항 $((\mathbf 1_S)_i-(\mathbf 1_S)_j)^2$은 한 끝만 $S$에 있는 edge에서 1이고, 독립이므로 $S$에 붙은 모든 edge가 그렇다. 그 수가 $d(S)$이다.` },
    R`$s=|S|/n$으로 두면 $$\mathbf x^T\mathbf x=|S|(1-s)^2+(n-|S|)s^2=|S|(1-s)^2+|S|s-|S|s^2=|S|(1-s)=n(s-s^2)$$이다.`,
    R`따라서 $$\lambda_n\ge\frac{\bar d(S)|S|}{n(s-s^2)}=\frac{\bar d(S)}{1-s}$$이고, 이것을 정리하면 $1-\frac{\bar d(S)}{\lambda_n}\ge s=\frac{|S|}n$, 곧 원하는 부등식이다.`,
  ) });
ent('thm-12.26', 'theorem', 'Theorem 12.26', 'Hoffman, 1970',
  R`$G$가 edge를 적어도 하나 가지면 $$\chi(G)\ge1+\frac{\mu_1}{-\mu_n}$$이다.`, s8(144), {
  uses: ['lem-12.28'],
  notes: R`앞에서 $\lfloor\mu_1\rfloor+1$이 chromatic number의 상한임을 보였다. regular graph에서는 Hoffman 상한이 $\chi(G)\ge n/\alpha(G)$를 통해 chromatic number의 하한을 준다. 이 정리는 irregular graph에서의 하한이며, 어떤 의미에서 "bipartite graph이면 $\mu_1=-\mu_n$"의 일반화이다.`,
  proof: steps(
    R`$k=\chi(G)\ge2$로 두고 적절한 $k$-색칠을 고정한다. 모든 색 부류는 공집합이 아니다. vertex 순서를 바꿔 $A_G$를
$$\begin{pmatrix}0&M_{1,2}&\cdots&M_{1,k}\\M_{1,2}^T&0&\cdots&M_{2,k}\\\cdots&\cdots&\cdots&\cdots\\M_{1,k}^T&M_{2,k}^T&\cdots&0\end{pmatrix}$$
로 쓸 수 있다. 각 block은 각 색 부류에 대응한다.`,
    { md: R`앞의 보조정리에 의해 $(k-1)\mu_n+\mu_1\le0$이다.`, why: R`대각 block이 영행렬이므로 $\lambda_{\max}(M_{i,i})=0$이다.` },
    { md: R`$G$에 edge가 있으므로 $A_G\ne0$이고 trace가 0이므로 $\mu_n<0$이다. 따라서 $1+\frac{\mu_1}{-\mu_n}\le k=\chi(G)$이다.`, why: R`eigenvalue의 합이 trace 0이고 $A_G\ne0$이면 eigenvalue가 모두 0일 수 없으므로 음의 eigenvalue가 있다.` },
  ) });
ent('prop-12.27', 'proposition', 'Proposition 12.27', null,
  R`$A=\begin{pmatrix}B&C\\C^T&D\end{pmatrix}$가 대칭행렬이면 $\lambda_{\min}(A)+\lambda_{\max}(A)\le\lambda_{\max}(B)+\lambda_{\max}(D)$이다. 여기서 $\lambda_{\min}(M)$, $\lambda_{\max}(M)$은 $M$의 가장 작은·가장 큰 eigenvalue이다.`, s8(144), {
  uses: ['thm-12.11'],
  proof: steps(
    { md: R`$\mathbf x$를 eigenvalue $\lambda_{\max}(A)$의 $A$의 단위 eigenvector라 하고 $\mathbf x=\binom{\mathbf w}{\mathbf z}$로 쓴다. $\mathbf z=0$이면 $\lambda_{\max}(A)\le\lambda_{\max}(B)$이고, 다른 block에 지지된 단위벡터가 $\lambda_{\min}(A)\le\lambda_{\max}(D)$를 준다. $\mathbf w=0$인 경우도 마찬가지다. 그러므로 두 노름이 모두 양수라고 하자.`, why: R`$\mathbf z=0$이면 $\lambda_{\max}(A)=\mathbf w^TB\mathbf w\le\lambda_{\max}(B)$. 둘째 block의 단위 eigenvector $\mathbf v$로 $\binom0{\mathbf v}$를 잡으면 Rayleigh quotient이 $\lambda_{\max}(D)$이고 이것은 $\lambda_{\min}(A)$ 이상이다.` },
    R`$$\mathbf y=\begin{pmatrix}\frac{\|\mathbf z\|}{\|\mathbf w\|}\mathbf w\\-\frac{\|\mathbf w\|}{\|\mathbf z\|}\mathbf z\end{pmatrix}$$로 두자. 이것은 단위벡터이고 Rayleigh quotient이 $\mathbf y^TA\mathbf y\ge\lambda_{\min}(A)$를 만족한다.`,
    { md: R`따라서
$$\begin{aligned}\lambda_{\max}(A)+\lambda_{\min}(A)&\le\mathbf x^TA\mathbf x+\mathbf y^TA\mathbf y\\&=\mathbf w^TB\mathbf w+\mathbf w^TC\mathbf z+\mathbf z^TC^T\mathbf w+\mathbf z^TD\mathbf z+\tfrac{\|\mathbf z\|^2}{\|\mathbf w\|^2}\mathbf w^TB\mathbf w-\mathbf w^TC\mathbf z-\mathbf z^TC^T\mathbf w+\tfrac{\|\mathbf w\|^2}{\|\mathbf z\|^2}\mathbf z^TD\mathbf z\\&=\Big(1+\tfrac{\|\mathbf z\|^2}{\|\mathbf w\|^2}\Big)\mathbf w^TB\mathbf w+\Big(1+\tfrac{\|\mathbf w\|^2}{\|\mathbf z\|^2}\Big)\mathbf z^TD\mathbf z\\&\le\lambda_{\max}(B)(\|\mathbf w\|^2+\|\mathbf z\|^2)+\lambda_{\max}(D)(\|\mathbf w\|^2+\|\mathbf z\|^2)\le\lambda_{\max}(B)+\lambda_{\max}(D)\end{aligned}$$
이다.`, why: R`$\mathbf y$의 교차항은 부호가 반대라 상쇄된다. $(1+\frac{\|\mathbf z\|^2}{\|\mathbf w\|^2})\mathbf w^TB\mathbf w=\frac{\|\mathbf w\|^2+\|\mathbf z\|^2}{\|\mathbf w\|^2}\mathbf w^TB\mathbf w\le(\|\mathbf w\|^2+\|\mathbf z\|^2)\lambda_{\max}(B)$이고 $\|\mathbf w\|^2+\|\mathbf z\|^2=1$이다. 마지막 부등식은 $\lambda_{\max}(B)+\lambda_{\max}(D)$가 음일 때도 이 등식으로 성립한다.` },
  ) });
ent('lem-12.28', 'lemma', 'Lemma 12.28', null,
  R`$M=\begin{pmatrix}M_{1,1}&M_{1,2}&\cdots&M_{1,k}\\M_{1,2}^T&M_{2,2}&\cdots&M_{2,k}\\\cdots&\cdots&\cdots&\cdots\\M_{1,k}^T&M_{2,k}^T&\cdots&M_{k,k}\end{pmatrix}$이 block으로 나뉜 대칭행렬이고 $k\ge2$이면
$$(k-1)\lambda_{\min}(M)+\lambda_{\max}(M)\le\sum_i\lambda_{\max}(M_{i,i})$$
이다.`, s8(145), {
  uses: ['prop-12.27', 'thm-12.14'],
  proof: steps(
    R`$k=2$이면 명제 12.27이 바로 이 보조정리이다. $k$에 대한 귀납법을 쓴다. $M$의 처음 $k-1$개 block 행·열로 이루어진 행렬을 $B$라 하자:
$$B=\begin{pmatrix}M_{1,1}&\cdots&M_{1,k-1}\\\cdots&\cdots&\cdots\\M_{1,k-1}^T&\cdots&M_{k-1,k-1}\end{pmatrix}.$$`,
    { md: R`Cauchy interlacing theorem은 $\lambda_{\min}(B)\ge\lambda_{\min}(M)$을 함의한다.`, why: R`$B$는 $M$의 주부분행렬이고, 행과 열을 하나씩 지울 때마다 가장 작은 eigenvalue는 줄지 않는다($\beta_{n-1}\ge\alpha_n$).` },
    { md: R`두 block 명제와 귀납 가정에 의해
$$\begin{aligned}\lambda_{\min}(M)+\lambda_{\max}(M)&\le\lambda_{\max}(B)+\lambda_{\max}(M_{k,k})\\&\le-(k-2)\lambda_{\min}(B)+\sum_{i\le k-1}\lambda_{\max}(M_{i,i})+\lambda_{\max}(M_{k,k})\\&\le-(k-2)\lambda_{\min}(M)+\sum_{i\le k}\lambda_{\max}(M_{i,i})\end{aligned}$$
이다. 정리하면 보조정리가 된다.`, why: R`첫 줄은 $M$을 $B$와 $M_{k,k}$의 두 block으로 보고 명제 12.27을 쓴 것, 둘째 줄은 $B$에 대한 귀납 가정, 셋째 줄은 앞 단계 $-\lambda_{\min}(B)\le-\lambda_{\min}(M)$이다($k\ge2$).` },
  ) });

// §12.9
ent('ex-12.29', 'example', 'Example 12.29', '정사각형의 네 spanning tree',
  R`$G=C_4$이고 edge가 $12,23,34,41$이라 하자. spanning tree는 edge가 셋이므로 cycle에서 edge 하나를 지워 얻어야 한다. 네 선택 각각이 길을 남기므로 spanning tree를 준다. 따라서 $\tau(C_4)=4$이고, 그중 정확히 셋이 edge $12$를 포함한다. 이 마지막 관찰은 electric circuit을 도입한 뒤 다시 다룬다.`, s9(145));
ent('rem-12.30', 'remark', 'Remark 12.30', '선형대수의 두 사실',
  R`$G$를 vertex set이 $[n]$인 그래프라 하고, $L_i(G)$를 $L_G$에서 $i$번째 행과 $i$번째 열을 지워 얻은 행렬이라 하자. 두 표준 행렬식 항등식을 쓴다.
1. (Cauchy–Binet 공식) $P$가 $m\times N$, $Q$가 $N\times m$ 행렬이고 $N\ge m$이면
$$\det(PQ)=\sum_{\substack{S\subseteq[N]\\|S|=m}}\det(P[:,S])\det(Q[S,:])$$
이다. 여기서 $P[:,S]$는 $S$로 첨자 붙은 $P$의 열만, $Q[S,:]$는 $S$로 첨자 붙은 $Q$의 행만 남긴 것이다. 특히 $\det(PP^T)=\sum_{|S|=m}\det(P[:,S])^2$이다.
2. (주소행렬식) $n\times n$ 행렬 $M$에 대해
$$\det(M+tI)=\sum_{k=0}^nt^{n-k}\sum_{\substack{J\subseteq[n]\\|J|=k}}\det M[J,J]$$
이다. 여기서 $M[J,J]$는 행과 열이 $J$인 주부분행렬이고, 빈 소행렬식은 1이다. $M+tI$의 각 열을 $M$의 열에 단위벡터의 $t$배를 더한 것으로 쓰고 다중선형으로 전개하면 나온다. 특히 $t$의 계수는 크기 $n-1$인 $n$개 주소행렬식의 합이다.`, s9(146));
ent('thm-12.31', 'theorem', 'Theorem 12.31', 'Matrix–Tree theorem',
  R`$G$를 $[n]$ 위의 connected graph라 하고 $0=\lambda_1\le\lambda_2\le\cdots\le\lambda_n$을 그 Laplacian matrix의 eigenvalue이라 하자. 모든 $i\in[n]$에 대해 spanning tree의 수 $\tau(G)$는
$$\tau(G)=\det L_i(G)=\frac1n\prod_{j=2}^n\lambda_j$$
를 만족한다.`, s9(146), {
  uses: ['prop-12.8', 'rem-12.30'],
  proof: steps(
    R`$G$의 edge에 임의로 방향을 주고 $\widetilde B$를 signed incidence matrix이라 하자. 명제 12.8에 의해 $\widetilde B\widetilde B^T=L$이다. $\widetilde B$에서 $i$번째 행을 지운 것을 $\widetilde B_i$라 하면 $\widetilde B_i\widetilde B_i^T=L_i$이다. Remark 12.30의 Cauchy–Binet 공식에 의해
$$\det L_i=\sum_{\substack{S\subseteq E(G)\\|S|=n-1}}\det(\widetilde B_i[:,S])^2$$
이다.`,
    { md: R`$S$가 spanning tree가 아니면 $|S|=n-1$이므로 $S$는 cycle을 포함하고, 대응하는 열들은 일차종속이다. 따라서 그 항은 0이다.`, why: R`vertex $n$개, edge $n-1$개인 acyclic 그래프는 트리이다. cycle을 따라 돌며 방향에 맞춰 $\pm1$을 곱해 열을 더하면 영벡터가 된다.` },
    { md: R`$S$가 spanning tree이면 $i$를 뿌리로 하고, 나머지 vertex를 각 vertex가 그 부모보다 앞에 오도록 늘어놓는다. 각 트리 edge를 그 자식 vertex의 순서로 늘어놓으면 $\widetilde B_i[:,S]$는 대각 성분이 $\pm1$인 삼각행렬이다. 따라서 그 항은 정확히 spanning tree일 때 1이고 아니면 0이므로 $\det L_i=\tau(G)$이다.`, why: R`자식 $v$의 edge 열은 행 $v$와 부모 행에만 영이 아닌 성분을 가지며, 부모는 $v$보다 뒤에 있거나 지워진 뿌리 $i$이다. 그래서 행 $v$보다 위쪽 성분은 모두 0이다.` },
    R`끝으로 $$\det(L+tI)=t\prod_{j=2}^n(\lambda_j+t)$$이다. 오른쪽에서 $t$의 계수는 $\prod_{j=2}^n\lambda_j$이다. 한편 Remark 12.30에 의해 $\det(L+tI)$에서 $t$의 계수는 크기 $n-1$인 주소행렬식의 합, 곧 $\sum_{i=1}^n\det L_i=n\tau(G)$이다. 따라서 $\tau(G)=n^{-1}\prod_{j=2}^n\lambda_j$이다.`,
  ) });
ent('rem-ch12-cayley', 'remark', 'Remark', 'Cayley 공식과 $C_4$의 확인',
  R`$K_n$의 Laplacian matrix는 eigenvalue $0,n,n,\dots,n$을 가진다. 따라서 Matrix–Tree theorem은 Cayley 공식을 준다: vertex set $[n]$ 위의 vertex에 이름 붙은 트리는 $n^{n-2}$개이다.

예 12.29의 정사각형에서 행과 열 4를 지우면
$$L_4(C_4)=\begin{pmatrix}2&-1&0\\-1&2&-1\\0&-1&2\end{pmatrix},\qquad\det L_4(C_4)=4$$
이다. 같은 말로, 영이 아닌 Laplacian eigenvalue는 $2,2,4$이고 $\tau(C_4)=2\cdot2\cdot4/4=4$이다.`, s9(147), { uses: ['thm-12.31', 'ex-12.29', 'ex-12.7'] });

// §12.10
ent('def-ch12-weighted', 'definition', 'Definition', 'weighted Laplacian matrix와 weighted tree count',
  R`각 edge $e$에 양의 가중치 $c_e$를 준다. $c_e$를 **conductance**라 부른다(전기적 의미는 다음 절에서 설명한다). **weighted Laplacian matrix** $L=L(G;c)$는
$$(L\mathbf x)_v=\sum_{u:uv\in E(G)}c_{uv}(x_v-x_u)$$
로 정의한다. spanning tree $T$에 대해 $w(T)=\prod_{e\in T}c_e$로 두고
$$\tau(G;c)=\sum_{T\text{ spanning tree}}w(T)$$
라 하자. 모든 $c_e=1$이면 이 정의들은 보통의 Laplacian matrix와 spanning tree의 수가 된다.`, s10(147));
ent('thm-12.32', 'theorem', 'Theorem 12.32', 'weighted Matrix–Tree theorem',
  R`$G$가 양의 edge conductance를 가진 connected graph이고 $L_r$이 weighted Laplacian matrix에서 행과 열 $r$을 지워 얻은 것이면 $$\tau(G;c)=\det L_r$$이다.`, s10(147), {
  uses: ['def-ch12-weighted', 'thm-12.31', 'rem-12.30'],
  proof: steps(
    R`signed incidence matrix의 열 $e$에 $\sqrt{c_e}$를 곱한다. 결과 행렬과 그 전치의 곱이 weighted Laplacian matrix다.`,
    R`앞의 증명처럼 행 $r$을 지운 뒤 Cauchy–Binet 공식을 쓴다. $n-1$개 edge의 집합은 spanning tree $T$일 때만 0이 아닌 값을 기여하고, 그때 그 행렬식의 제곱은 $\prod_{e\in T}c_e$이다.`,
  ) });
ent('ex-ch12-c4-weighted', 'example', 'Example', '가중 정사각형',
  R`$C_4$의 edge $12,23,34,41$에 각각 conductance $c_1,c_2,c_3,c_4$를 준다. 예 12.29의 네 트리에서
$$\tau(C_4;c)=c_2c_3c_4+c_1c_3c_4+c_1c_2c_4+c_1c_2c_3$$
이다. electric circuit이 개별 edge의 이 합에 대한 기여가 weighted Laplacian matrix와 어떻게 관련되는지 설명할 것이다.`, s10(147), { uses: ['ex-12.29', 'thm-12.32'] });

// §12.11
ent('def-ch12-electrical', 'definition', 'Definition', 'electric circuit: 저항, 오옴의 법칙, unit flow',
  R`$G$를 앞 절처럼 양의 conductance $c_e$를 가진 connected graph라 하자. edge $e$의 **저항**은 $r_e=1/c_e$이다. 전위 $\phi:V(G)\to\mathbb R$가 주어지면 오옴의 법칙은 방향 edge $uv$에 전류
$$i(uv)=c_{uv}(\phi(u)-\phi(v))$$
를 준다. 키르히호프의 node 법칙은 공급점과 배출점이 아닌 모든 vertex에서 알짜 전류가 0이라는 것이다. weighted Laplacian matrix는 이제 직접적인 해석을 가진다:
$$(L\phi)(v)=\sum_{u:uv\in E(G)}c_{uv}(\phi(v)-\phi(u)).$$
곧 $(L\phi)(v)$는 $v$를 떠나는 알짜 전류이다. 고정된 방향에 대해 읽는 edge 위의 함수 $i$에 대해, $v$에서의 알짜 유출을 $i^*(v)$로 쓴다. **단위 $s,t$-흐름**은 $i^*(s)=1$, $i^*(t)=-1$, 다른 곳에서 $i^*(v)=0$인 함수이다. 전류는 고정된 방향에 대해 음일 수도 있다. 다음 장의 흐름과 달리 공급점과 배출점을 가진다.`, s11(148), { uses: ['def-ch12-weighted'] });
ent('def-12.33', 'definition', 'Definition 12.33', 'effective resistance',
  R`서로 다른 vertex $s,t$에 대해 $s$에 전류 1단위를 넣고 $t$에서 빼낸다. 그 결과로 생기는 전압 강하가 **effective resistance**
$$R_{\mathrm{eff}}(s,t)=\phi(s)-\phi(t)$$
이다. 이것은 모든 전위에 상수를 더해도 변하지 않는다. 같은 말로, $\mathbf b_{st}=\mathbf e_s-\mathbf e_t$이고 $L$이 weighted Laplacian matrix이면
$$R_{\mathrm{eff}}(s,t)=\mathbf b_{st}^TL^+\mathbf b_{st}$$
이다. 여기서 $\mathbf e_v$는 $v$의 좌표 단위벡터이고, $L^+$는 Moore–Penrose 역행렬로 상수 벡터에서 0이고 $\mathbf 1^\perp$ 위에서 $L$의 역과 같다.`, s11(148), { uses: ['def-ch12-electrical'] });
ent('ex-12.34', 'example', 'Example 12.34', '직렬, 병렬, 그리고 cycle',
  R`회로가 양 끝이 $s$와 $t$인 길이면 단위 전류가 모든 edge를 지나므로 저항이 더해진다: $$R_{\mathrm{eff}}(s,t)=\sum_er_e.$$
회로가 전체 저항이 $R_1,\dots,R_k$인 내부적으로 서로소인 $s,t$-길 $P_1,\dots,P_k$로 이루어지면, 전압 강하는 모두에 공통이고 전류가 더해지므로 conductance가 더해진다: $$R_{\mathrm{eff}}(s,t)=\Big(\sum_{j=1}^k\frac1{R_j}\Big)^{-1}.$$
단위 저항 cycle의 두 vertex는 cycle을 길이 $a$와 $b$인 두 길로 나눈다. 이 길들은 병렬이므로 $$R_{\mathrm{eff}}=\Big(\frac1a+\frac1b\Big)^{-1}=\frac{ab}{a+b}$$이다. 특히 $C_n$의 이웃한 vertex의 effective resistance는 $(n-1)/n$이다.`, s11(148), { uses: ['def-12.33'] });
ent('ex-12.35', 'example', 'Example 12.35', '정사각형을 지나는 단위 전류',
  R`예 12.29의 정사각형에서 모든 edge의 저항을 1로 준다. 병렬인 길 $12$와 $1432$에서 $$R_{\mathrm{eff}}(1,2)=\Big(1+\frac13\Big)^{-1}=\frac34$$이다. 전위 $\phi(1)=\frac34$, $\phi(2)=0$, $\phi(3)=\frac14$, $\phi(4)=\frac12$가 화살표에 적힌 전류를 준다: $12$에 $3/4$, $1432$를 따라 $1/4$. 전류는 $3,4$에서 보존되고, $1$에서의 알짜 유출은 $3/4+1/4=1$이다. 전압 강하는 요구대로 $3/4$이다.`, s11(149), { uses: ['ex-12.29', 'ex-12.34', 'def-12.33'] });
ent('def-ch12-energy', 'definition', 'Definition', '전위와 흐름의 에너지',
  R`전위의 에너지와 흐름의 에너지는 $$\mathcal E(\phi)=\sum_{uv\in E(G)}c_{uv}(\phi(u)-\phi(v))^2,\qquad\mathcal E(i)=\sum_{e\in E(G)}\frac{i(e)^2}{c_e}$$이다.`, s11(149));
ent('thm-12.36', 'theorem', 'Theorem 12.36', 'Dirichlet 원리와 Thomson 원리',
  R`서로 다른 vertex $s,t$에 대해
$$\frac1{R_{\mathrm{eff}}(s,t)}=\min\{\mathcal E(\phi):\phi(s)=1,\ \phi(t)=0\},\qquad R_{\mathrm{eff}}(s,t)=\min\{\mathcal E(i):i\text{는 단위 }s,t\text{-흐름}\}$$
이다. 최소화하는 것은 전기적 전위와 전류이다.`, s11(149), {
  uses: ['def-ch12-energy', 'def-12.33', 'def-ch12-electrical'],
  proof: steps(
    R`$\phi_*$를 조화 전위, 곧 $s,t$ 밖에서 $(L\phi_*)(v)=0$이고 경계값이 $s$에서 1, $t$에서 0인 전위라 하자. 이 전위는 그 경계값을 가진 양의 이차 에너지를 최소화하여 유일하게 존재한다.`,
    { md: R`$\phi=\phi_*+h$가 같은 경계값을 가지면 이차 에너지를 전개한다. 교차항은 $$2\sum_vh(v)(L\phi_*)(v)=0$$이다. $h$는 단자에서 0이고 $L\phi_*$는 그 밖에서 0이기 때문이다. 따라서 $\mathcal E(\phi)=\mathcal E(\phi_*)+\mathcal E(h)$이고, 첫 최소가 증명된다.`, why: R`$\mathcal E(\phi)=\phi^TL\phi$이므로 $\mathcal E(\phi_*+h)=\mathcal E(\phi_*)+2h^TL\phi_*+\mathcal E(h)$이고 $\mathcal E(h)\ge0$이다.` },
    { md: R`전압 1에서 $s$를 떠나는 전체 전류는 유효 conductance $1/R_{\mathrm{eff}}$이고, 부분합(summation by parts)이 $\mathcal E(\phi_*)$에 같은 값을 준다.`, why: R`$\mathcal E(\phi_*)=\phi_*^TL\phi_*=\sum_v\phi_*(v)(L\phi_*)(v)=\phi_*(s)(L\phi_*)(s)=(L\phi_*)(s)$이고, 전위를 $R_{\mathrm{eff}}$배하면 단위 전류가 되므로 $(L\phi_*)(s)=1/R_{\mathrm{eff}}$이다.` },
    R`dual 명제를 위해 $\psi_*=R_{\mathrm{eff}}(s,t)\phi_*$로 두면 그 전류 $i_*$는 unit flow이다. 다른 unit flow를 $i_*+z$로 쓰면 모든 vertex에서 $z^*(v)=0$이다. 에너지의 교차항은
$$2\sum_{uv\in E(G)}(\psi_*(u)-\psi_*(v))z(uv)=2\sum_v\psi_*(v)z^*(v)=0$$
이다. 여기서 각 edge $uv$는 고정된 방향으로 $u$에서 $v$로 읽는다.`,
    { md: R`따라서 $\mathcal E(i_*+z)=\mathcal E(i_*)+\mathcal E(z)$이고 $\mathcal E(i_*)=R_{\mathrm{eff}}(s,t)$이다.`, why: R`$i_*(uv)=c_{uv}(\psi_*(u)-\psi_*(v))$이므로 $i_*(e)z(e)/c_e$의 합이 위 교차항의 절반이다. $\mathcal E(i_*)=\mathcal E(\psi_*)=R_{\mathrm{eff}}^2\mathcal E(\phi_*)=R_{\mathrm{eff}}$.` },
  ) });
ent('thm-12.37', 'theorem', 'Theorem 12.37', 'commute time 항등식',
  R`**단순 무작위 walk**에서는 매 걸음마다 현재 vertex의 이웃 중 하나로 균등하게 옮긴다. 가중치 없는 connected graph 위의 이 walk에서 $s$에서 출발해 $t$에 처음 닿는 데 걸리는 기대 시간을 $H_{st}$라 하자. $G$의 edge가 $m$개이면 $$H_{st}+H_{ts}=2mR_{\mathrm{eff}}(s,t)$$이다.`, s11(150), {
  uses: ['def-12.33', 'ex-12.34'],
  notes: R`원문은 이 항등식을 응용으로 기록할 뿐 증명하지 않는다. 확률적 유도는 Doyle–Snell [DS84]에 있다. $C_n$의 이웃한 vertex에서는 위의 전기 계산이 commute time $2n(n-1)/n=2(n-1)$을 준다.` });

// §12.12
ent('def-ch12-random-tree', 'definition', 'Definition', 'weighted random spanning tree',
  R`양의 conductance $c_e$가 있을 때 random spanning tree $T$를
$$\Pr(T)=\frac{w(T)}{\tau(G;c)},\qquad w(T)=\prod_{e\in T}c_e$$
로 고른다. 정리 12.32는 분모를 $\det L_r$로 나타낸다. 모든 conductance가 1이면 모든 spanning tree가 같은 확률을 가진다.`, s12(150), { uses: ['def-ch12-weighted', 'thm-12.32'] });
ent('ex-12.38', 'example', 'Example 12.38', '정사각형',
  R`예 12.29에서 $C_4$의 네 spanning tree 중 셋이 edge $12$를 포함한다. 예 12.35는 그 두 끝 사이의 effective resistance를 계산했다. 둘을 합치면 $$\Pr(12\in T)=\frac34=R_{\mathrm{eff}}(1,2)$$이다. 다음 정리가 두 계산이 일치하는 이유를 설명한다.`, s12(150), { uses: ['ex-12.29', 'ex-12.35', 'def-ch12-random-tree'] });
ent('thm-12.39', 'theorem', 'Theorem 12.39', 'Kirchhoff의 effective resistance 공식',
  R`가중 connected graph의 edge $e=uv$에 대해 $$\Pr(e\in T)=c_eR_{\mathrm{eff}}(u,v)$$이다.`, s12(150), {
  uses: ['thm-12.32', 'def-12.33', 'def-ch12-random-tree'],
  proof: steps(
    R`가중 트리 열거식을 두 가지로 미분한다. 정의에서 $$c_e\frac{\partial}{\partial c_e}\log\tau(G;c)=\frac{\sum_{T\ni e}\prod_{a\in T}c_a}{\sum_T\prod_{a\in T}c_a}=\Pr(e\in T)$$이다.`,
    { md: R`한편 각 edge $a$에 방향을 주고 $\mathbf b_a$를 signed incidence matrix의 그 열이라 하되 $\mathbf b_e=\mathbf e_u-\mathbf e_v$가 되게 방향을 준다. 축소 Laplacian matrix를 $L_r=\sum_ac_a\mathbf b'_a\mathbf b'^T_a$로 쓴다. 여기서 $\mathbf b'_a$는 $\mathbf b_a$에서 뿌리 좌표를 지운 것이다. 정리 12.32에 의해 $\det L_r=\tau(G;c)>0$이므로 $L_r$은 가역이다.`, why: R`$c_e\frac{\partial}{\partial c_e}\prod_{a\in T}c_a$는 $e\in T$이면 $\prod_{a\in T}c_a$, 아니면 0이다.` },
    R`**Jacobi 공식**: $M(x)$가 성분이 $x$에 대해 미분 가능한 가역행렬이면 $$\frac d{dx}\log\det M(x)=\operatorname{tr}\big(M(x)^{-1}M'(x)\big)$$이다. $\partial L_r/\partial c_e=\mathbf b'_e\mathbf b'^T_e$이므로 $$\frac{\partial}{\partial c_e}\log\det L_r=\operatorname{tr}\big(L_r^{-1}\mathbf b'_e\mathbf b'^T_e\big)=\mathbf b'^T_eL_r^{-1}\mathbf b'_e$$이다.`,
    { md: R`이 quadratic form을 확인하는 일이 남았다. $\boldsymbol\psi'=L_r^{-1}\mathbf b'_e$로 두고 $\psi(r)=0$으로 $V(G)$ 위의 전위 $\psi$로 늘린다. $r$이 아닌 모든 vertex $w$에서 $L\psi$의 $w$번째 좌표는 $L_r\boldsymbol\psi'$의 것과 같으므로 $(L\psi)(w)=\mathbf b_e(w)$이다. $\mathbf 1^TL=\mathbf 0$이므로 $L\psi$의 좌표 합은 0이고 $\mathbf b_e$의 좌표 합도 0이다. 따라서 $r$에서도 $L\psi=\mathbf b_e$이다.`, why: R`$\psi(r)=0$이므로 $L\psi$의 $w$번째 좌표에서 $r$ 열은 기여하지 않는다.` },
    R`따라서 $\psi$는 $u$로 들어가 $v$로 나가는 단위 전류의 전위이고 $$\mathbf b'^T_eL_r^{-1}\mathbf b'_e=\mathbf b_e^T\psi=\psi(u)-\psi(v)=R_{\mathrm{eff}}(u,v)$$이다. 첫 등식은 $\psi(r)=0$을 쓴다. $c_e$를 곱하면 공식이 증명된다.`,
  ) });
ent('rem-ch12-foster', 'remark', 'Remark', '모든 edge에 대한 합',
  R`항등식을 모든 edge에 대해 더하면 유용한 확인식을 얻는다:
$$\sum_{e\in E(G)}c_eR_{\mathrm{eff}}(e)=\sum_e\Pr(e\in T)=|V(G)|-1.$$
따라서 $c_eR_{\mathrm{eff}}(e)$는 edge가 random spanning tree에 얼마나 자주 나타나는지를 잰다. 다리(bridge)의 포함 확률은 1이다. 고정된 $c_e$에서 effective resistance가 작을수록 포함 확률이 작다.`, s12(151), { uses: ['thm-12.39'] });

/* ───────────────────────── figures ───────────────────────── */
const COL = { pos: 'red', neg: 'blue' };

// F1: adjacency — G next to A, a vertex lights its row
const adjPair = pairEls({ V: GV, E: GE, M: GA, x0: 3.7, y0: 0.75, rowLab: ['1', '2', '3', '4'].map(k => `$${k}$`), colLab: ['1', '2', '3', '4'].map(k => `$${k}$`), vPos: Gpos });
const figAdj = {
  kind: 'plane', view: [-0.5, 5.75, -1.3, 1.45], axes: false, sets: adjPair.sets,
  elements: adjPair.els,
  frames: [
    { caption: R`그래프 $G$의 adjacency matrix $A$에서 각 행과 열은 vertex 하나에 대응한다.` },
    { caption: R`vertex $3$에 해당하는 행에서 이웃 $1,2,4$에 해당하는 칸에만 1이 있다.`, highlight: { accent: ['v3', 'R3'], blue: ['e2', 'e3', 'e4'] } },
    { caption: R`edge $34$ 하나가 두 성분 $A_{3,4}=A_{4,3}=1$에 함께 표시된다. 따라서 $A$는 대칭행렬이다.`, highlight: { accent: ['e4', 'm3_4', 'm4_3'] } },
    { caption: R`$ij$는 edge가 아니므로 대응하는 성분은 0이다. 즉 $A_{1,4}=0$이다.`, highlight: { red: ['m1_4', 'm4_1', 'v1', 'v4'] } },
  ],
};
// F2: signed incidence
const GEdir = [[1, 2], [1, 3], [2, 3], [3, 4]];
const Binc = [[-1, -1, 0, 0], [1, 0, -1, 0], [0, 1, 1, -1], [0, 0, 0, 1]];
const incPair = pairEls({ V: GV, E: GEdir, M: Binc, x0: 3.75, y0: 0.75, dx: 0.55, rowLab: ['1', '2', '3', '4'].map(k => `$${k}$`), colLab: ['$e_1$', '$e_2$', '$e_3$', '$e_4$'], arrows: true, vPos: Gpos,
  eLabel: Object.assign(k => `$e_${k + 1}$`, { pos: k => ['w', 'n', 's', 'n'][k] }) });
const figInc = {
  kind: 'plane', view: [-0.6, 6.05, -1.3, 1.45], axes: false, sets: incPair.sets,
  elements: incPair.els,
  frames: [
    { caption: R`그래프 $G$의 edge에 방향을 정했다. signed incidence matrix $\widetilde B$에서는 각 열이 edge 하나에 대응한다.` },
    { caption: R`edge $e_3: 2\to3$의 열을 보자. 출발점 $2$의 행에는 $-1$을, 도착점 $3$의 행에는 $+1$을 적는다.`, highlight: { accent: ['e3', 'K3'], blue: ['v2', 'v3'] } },
    { caption: R`vertex $3$의 행에서는 이 vertex에 닿는 edge $e_2,e_3,e_4$에만 $\pm1$이 적힌다. 0이 아닌 성분이 세 개이므로 degree는 3이다.`, highlight: { accent: ['v3', 'R3'], blue: ['e2', 'e3', 'e4'] } },
  ],
};
// F3: L = D - A (matrix kind)
const figLap = {
  kind: 'matrix', rowLabels: ['1', '2', '3', '4'], colLabels: ['1', '2', '3', '4'], rows: GD.map(texRow),
  frames: [
    { caption: R`degree matrix $D$의 대각선에는 각 vertex의 degree $2,2,3,1$을 적는다.`, highlight: ['r1c1', 'r2c2', 'r3c3', 'r4c4'] },
    { caption: R`여기서 adjacency matrix $A$를 빼 보자.`, rows: GA.map(texRow) },
    { caption: R`$L=D-A$에서 대각성분은 각 vertex의 degree이고, 서로 이웃하는 두 vertex에 해당하는 성분은 $-1$이다. 따라서 각 행의 합은 0이다.`, rows: GL.map(texRow), highlight: { accent: ['r3'] } },
  ],
};

// F4: P3 eigenvector as values on vertices
const P3 = { 1: [0, 0], 2: [1, 0], 3: [2, 0] };
const p3graph = (extra) => Object.assign({ kind: 'graph', layout: 'given', aspect: 3,
  vertices: Object.entries(P3).map(([id, at]) => ({ id, at, label: `$${id}$` })),
  edges: [{ id: 'a', from: '1', to: '2' }, { id: 'b', from: '2', to: '3' }] }, extra);
const figP3 = p3graph({
  frames: [
    { caption: R`$P_3$의 vertex에 벡터 $\mathbf x=(1,\sqrt2,1)$의 성분을 하나씩 적는다.`, labels: { 1: '$1$', 2: R`$\sqrt2$`, 3: '$1$' } },
    { caption: R`$A\mathbf x$를 구하려면 각 vertex에 **이웃들의 값을 더한 결과**를 적는다. 예를 들어 $2$에서 이웃 값의 합은 $1+1=2$이다.`, labels: { 1: R`$\sqrt2$`, 2: '$2$', 3: R`$\sqrt2$` }, highlight: { accent: ['2'], blue: ['a', 'b'] } },
    { caption: R`새 값이 모든 vertex에서 원래 값의 $\sqrt2$배가 된다. 따라서 $\sqrt2$는 eigenvalue이고 $\mathbf x$는 그에 대응하는 eigenvector다.`, labels: { 1: R`$\sqrt2\cdot1$`, 2: R`$\sqrt2\cdot\sqrt2$`, 3: R`$\sqrt2\cdot1$` } },
    { caption: R`Laplacian matrix를 곱하면 $(L\mathbf x)_i=\sum_{j\sim i}(x_i-x_j)$이다. $\mathbf x=(1,0,-1)$이면 $L\mathbf x=\mathbf x$이므로 eigenvalue가 1이다.`, labels: { 1: '$1$', 2: '$0$', 3: '$-1$' }, style: { 1: { fill: 'red' }, 3: { fill: 'blue' } } },
    { caption: R`상수 벡터 $(1,1,1)$에서는 이웃과의 차가 모두 0이다. 따라서 $L\mathbf 1=\mathbf 0$이고 eigenvalue는 0이다.`, labels: { 1: '$1$', 2: '$1$', 3: '$1$' } },
  ],
});
const figP3mat = {
  kind: 'matrix', rows: [[0, 1, 0], [1, 0, 1], [0, 1, 0]], rowLabels: ['1', '2', '3'], colLabels: ['1', '2', '3'], left: 'A=', right: R`\begin{pmatrix}1\\\sqrt2\\1\end{pmatrix}=\begin{pmatrix}\sqrt2\\2\\\sqrt2\end{pmatrix}`,
  frames: [
    { caption: R`$2$행에는 이웃 $1,3$에 해당하는 칸에만 1이 있으므로 $(A\mathbf x)_2=x_1+x_3=2$이다.`, highlight: ['r2'] },
    { caption: R`$L=D-A$로 바꾸면 $2$행은 $(-1,2,-1)$가 된다. 따라서 $(L\mathbf x)_2=2x_2-x_1-x_3$이다.`, rows: [['1', '-1', '0'], ['-1', '2', '-1'], ['0', '-1', '1']], highlight: ['r2'] },
  ],
};

// F5: C8 Fourier eigenvector with slider j
const N8 = 8;
const c8 = Array.from({ length: N8 }, (_, k) => pol(1, 90 - 360 * k / N8));
const figCn = {
  kind: 'plane', view: [-1.75, 1.75, -1.85, 1.75], axes: false, params: { j: 1 },
  controls: [{ type: 'slider', param: 'j', min: 0, max: 7, step: 1, value: 1, label: '진동수 $j$' }],
  elements: [
    ...c8.map((p, k) => S(`c${k}`, `v${k}`, `v${(k + 1) % N8}`, { color: 'gray', width: 1.6 })),
    ...c8.map((p, k) => S(`b${k}`, p, [`${p[0]}+${r3(0.42 * p[0])}*cos(2*pi*j*${k}/${N8})`, `${p[1]}+${r3(0.42 * p[1])}*cos(2*pi*j*${k}/${N8})`], { color: 'accent', width: 4 })),
    ...c8.map((p, k) => P(`v${k}`, p, '', { size: 5 })),
    ...c8.map((p, k) => T(`l${k}`, [r3(p[0] * 1.62), r3(p[1] * 1.55)], `{{cos(2*pi*j*${k}/${N8})}}`, { color: 'gray' })),
    T('mu', [0, 0], R`$\mu=2\cos\frac{2\pi j}{8}=$ {{2*cos(2*pi*j/8)}}`),
  ],
  frames: [
    { caption: R`$j=0$이면 상수 벡터가 된다. 두 이웃의 값을 더하면 자기 값의 두 배이므로 가장 큰 eigenvalue는 $\mu=2$이다.`, params: { j: 0 } },
    { caption: R`$j=1$이면 한 바퀴에 한 주기를 이루는 파동 $x_k=\cos(2\pi k/8)$을 얻는다. 두 이웃의 합은 자기 값의 $2\cos(2\pi/8)\approx1.41$배다.`, params: { j: 1 } },
    { caption: R`$j=2$이면 파동이 한 바퀴에 두 주기를 이룬다. 이웃한 값의 차이가 커지면서 eigenvalue $\mu$가 작아져 $\mu=0$이 된다.`, params: { j: 2 } },
    { caption: R`$j=4$이면 이웃한 vertex의 부호가 $(+,-,+,\dots)$처럼 번갈아 나타나므로 $\mu=-2$이다. even cycle이 bipartite graph라는 사실과도 연결된다.`, params: { j: 4 } },
  ],
};
// F6: P5 standing waves with boundary zeros
const figPn = {
  kind: 'plane', view: [-0.5, 6.5, -1.25, 1.35], axes: false, params: { j: 1 },
  controls: [{ type: 'slider', param: 'j', min: 1, max: 5, step: 1, value: 1, label: '$j$' }],
  elements: [
    S('axis', [0, 0], [6, 0], { color: 'light', width: 1, dash: true }),
    ...[1, 2, 3, 4].map(k => S(`p${k}`, `v${k}`, `v${k + 1}`, { color: 'gray', width: 1.6 })),
    ...[1, 2, 3, 4, 5].map(k => S(`b${k}`, [k, 0], [k, `0.9*sin(j*${k}*pi/6)`], { color: 'accent', width: 5 })),
    ...[1, 2, 3, 4, 5].map(k => P(`v${k}`, [k, 0], '', { size: 5 })),
    P('v0', [0, 0], '$x_0=0$', { hollow: true, color: 'gray', labelPos: 's' }), P('v6', [6, 0], '$x_6=0$', { hollow: true, color: 'gray', labelPos: 's' }),
    T('mu', [3, 1.2], R`$\mu=2\cos\frac{j\pi}{6}=$ {{2*cos(j*pi/6)}}`),
  ],
  frames: [
    { caption: R`$P_5$에서 $x_k=\sin(jk\pi/6)$을 생각하자. 양 끝 바로 바깥에 값이 0인 점을 하나씩 더 두면 원래의 모든 vertex에서 $x_{k-1}+x_{k+1}=\mu x_k$가 성립한다.`, params: { j: 1 } },
    { caption: R`$j=2$이면 중간에 node가 하나 생긴다. 양 끝이 고정된 줄에서 볼 수 있는 정상파와 같은 모양이다.`, params: { j: 2 } },
    { caption: R`$j=5$이면 이웃한 값의 부호가 번갈아 나타나고 $\mu=-\sqrt3$이다. 이 그래프의 스펙트럼은 0을 중심으로 대칭이다.`, params: { j: 5 } },
  ],
};
// F7: K_{2,3}
const figKab = {
  kind: 'graph', layout: 'given', aspect: 1.5,
  vertices: [{ id: 'a1', at: [-0.5, 1] }, { id: 'a2', at: [0.5, 1] }, { id: 'b1', at: [-1, -0.2] }, { id: 'b2', at: [0, -0.2] }, { id: 'b3', at: [1, -0.2] }].map(v => Object.assign(v, { label: '' })),
  edges: ['a1', 'a2'].flatMap(a => ['b1', 'b2', 'b3'].map(b => ({ id: `${a}${b}`, from: a, to: b }))),
  vertexShape: 'dot',
  frames: [
    { caption: R`$K_{2,3}$의 위쪽 두 vertex에는 $x$을, 아래쪽 세 vertex에는 $y$를 적는다. 위쪽에서는 이웃들의 합이 $3y$이고 아래쪽에서는 $2x$이다.`, labels: { a1: '$x$', a2: '$x$', b1: '$y$', b2: '$y$', b3: '$y$' } },
    { caption: R`$\mu x=3y,\ \mu y=2x$을 연립하면 $\mu^2=6$을 얻는다. $x=\sqrt3,\ y=\sqrt2$로 잡으면 $\mu=\sqrt6$이다.`, labels: { a1: R`$\sqrt3$`, a2: R`$\sqrt3$`, b1: R`$\sqrt2$`, b2: R`$\sqrt2$`, b3: R`$\sqrt2$` }, style: { a1: { fill: 'red' }, a2: { fill: 'red' }, b1: { fill: 'red' }, b2: { fill: 'red' }, b3: { fill: 'red' } } },
    { caption: R`아래쪽 부호를 뒤집으면 $\mu=-\sqrt6$.`, labels: { a1: R`$\sqrt3$`, a2: R`$\sqrt3$`, b1: R`$-\sqrt2$`, b2: R`$-\sqrt2$`, b3: R`$-\sqrt2$` }, style: { a1: { fill: 'red' }, a2: { fill: 'red' }, b1: { fill: 'blue' }, b2: { fill: 'blue' }, b3: { fill: 'blue' } } },
    { caption: R`위쪽 두 값은 $1,-1$로, 아래쪽은 모두 0으로 두자. 각 부분의 합이 0이므로 모든 vertex에서 이웃 값의 합도 0이다. eigenvalue 0에 대응하는 일차독립인 eigenvector를 $a+b-2=3$개 찾을 수 있다.`, labels: { a1: '$1$', a2: '$-1$', b1: '$0$', b2: '$0$', b3: '$0$' }, style: { a1: { fill: 'red' }, a2: { fill: 'blue' } } },
  ],
};

// F8: quadratic form on G
const xq = [2, 0, 1, -1];
const gGraph = (extra) => Object.assign({ kind: 'graph', layout: 'given', aspect: 2.2,
  vertices: Object.entries(GV).map(([id, at]) => ({ id, at, label: `$${id}$` })),
  edges: GE.map(([u, v]) => ({ id: `${u}${v}`, from: String(u), to: String(v) })) }, extra);
const qLabels = Object.fromEntries(Object.keys(GV).map((k, i) => [k, `$${xq[i]}$`]));
const qEdge = Object.fromEntries(GE.map(([u, v]) => [`${u}${v}`, `$${(xq[u - 1] - xq[v - 1]) ** 2}$`]));
const figQuad = gGraph({
  vertexShape: 'circle',
  frames: [
    { caption: R`vertex마다 값 $\mathbf x=(2,0,1,-1)$을 적는다.`, labels: qLabels },
    { caption: R`각 edge에 양 끝점의 값의 차를 제곱한 $(x_i-x_j)^2$를 적는다.`, labels: Object.assign({}, qLabels, qEdge), highlight: { accent: Object.keys(qEdge) } },
    { caption: R`이를 모두 더하면 $4+1+1+4=10=\mathbf x^TL\mathbf x$이다. 제곱의 합이므로 항상 $0$ 이상이고, 따라서 $L$은 양의 준정부호 행렬이다.`, labels: Object.assign({}, qLabels, qEdge) },
    { caption: R`모든 edge에서 양 끝의 값이 같으면 합은 0이다. 값의 차이가 커질수록 에너지도 커진다.`, labels: { 1: '$1$', 2: '$1$', 3: '$1$', 4: '$1$', 12: '$0$', 13: '$0$', 23: '$0$', 34: '$0$' } },
  ],
});
// F9: B B^T entry
const BBT = mul(Binc, Binc[0].map((_, j) => Binc.map(r => r[j])));
const figBBT = {
  kind: 'matrix', rows: Binc.map(texRow), rowLabels: ['1', '2', '3', '4'], colLabels: ['e_1', 'e_2', 'e_3', 'e_4'], left: R`\widetilde B=`,
  frames: [
    { caption: R`$(\widetilde B\widetilde B^T)_{3,3}$은 $3$행을 자기 자신과 내적한 값이므로 $1+1+1=3=d(3)$이다.`, highlight: { accent: ['r3'] } },
    { caption: R`$(\widetilde B\widetilde B^T)_{2,3}$은 $2$행과 $3$행의 내적이다. 두 행에서 모두 0이 아닌 열은 두 vertex를 잇는 $e_3$뿐이므로 $(-1)(+1)=-1$이다.`, highlight: { accent: ['r2', 'r3'], blue: ['r2c3', 'r3c3'] } },
    { caption: R`곱한 결과는 정확히 $L=D-A$이다.`, rows: BBT.map(texRow), highlight: { accent: ['r2c3', 'r3c3'] } },
  ],
};
// F10: e(S1,S2)
const figES = gGraph({
  vertexShape: 'circle',
  frames: [
    { caption: R`빨간색은 $S_1=\{1,2,3\}$, 파란색 테두리는 $S_2=\{2,3,4\}$을 나타낸다. 두 집합의 교집합은 $\{2,3\}$이다.`, style: { 1: { fill: 'red' }, 2: { fill: 'purple' }, 3: { fill: 'purple' }, 4: { fill: 'blue' } } },
    { caption: R`한 끝점이 $S_1$에, 다른 끝점이 $S_2$에 있는 edge를 센다. $12,13,34$는 한 번씩 세지만 두 끝점이 모두 교집합에 있는 $23$은 두 번 센다.`, style: { 1: { fill: 'red' }, 2: { fill: 'purple' }, 3: { fill: 'purple' }, 4: { fill: 'blue' } }, labels: { 12: '$1$', 13: '$1$', 23: '$2$', 34: '$1$' }, highlight: { accent: ['12', '13', '34'], purple: ['23'] } },
    { caption: R`합은 $e_G(S_1,S_2)=5=\mathbf 1_{S_1}^TA\mathbf 1_{S_2}$이다. 이는 행을 $1,2,3$에서, 열을 $2,3,4$에서 골랐을 때 해당 부분에 나타나는 1의 개수다.`, style: { 1: { fill: 'red' }, 2: { fill: 'purple' }, 3: { fill: 'purple' }, 4: { fill: 'blue' } }, labels: { 12: '$1$', 13: '$1$', 23: '$2$', 34: '$1$' } },
  ],
});
const figESmat = {
  kind: 'matrix', rows: GA.map(texRow), rowLabels: ['1', '2', '3', '4'], colLabels: ['1', '2', '3', '4'], left: 'A=',
  blocks: [{ id: 'blk', rows: [1, 3], cols: [2, 4], color: 'accent' }],
  frames: [{ caption: R`행 $S_1$과 열 $S_2$로 이루어진 block의 성분을 더하면 $1+1+1+1+1=5$이다.`, highlight: { accent: ['blk', 'r1c2', 'r1c3', 'r2c3', 'r3c2', 'r3c4'] } }],
};

// F11: Rayleigh quotient on K2
const figRay = {
  kind: 'plane', view: [-1.35, 4.85, -1.45, 1.55], axes: false, params: { th: 0.3 },
  controls: [{ type: 'slider', param: 'th', min: 0, max: 3.14, step: 0.02, value: 0.3, label: '방향 $\\theta$' }],
  elements: [
    { type: 'circle', id: 'uc', center: [0, 0], r: 1, color: 'light' },
    S('ax1', [-1.2, 0], [1.2, 0], { color: 'light', width: 1 }), S('ax2', [0, -1.2], [0, 1.2], { color: 'light', width: 1 }),
    S('e1', [0, 0], [0.707, 0.707], { color: 'red', dash: true, width: 1.5 }), S('e2', [0, 0], [-0.707, 0.707], { color: 'blue', dash: true, width: 1.5 }),
    { type: 'vector', id: 'x', from: [0, 0], to: ['cos(th)', 'sin(th)'], color: 'accent', width: 2.5, label: '$\\mathbf x$' },
    S('base', [1.6, 0], [4.45, 0], { color: 'light', width: 1 }),
    { type: 'parametric', id: 'R', x: '1.6+0.9*t', y: 'sin(2*t)', t: [0, 3.1416], color: 'primary', width: 2 },
    P('max', [r3(1.6 + 0.9 * Math.PI / 4), 1], '$\\mu_1=1$', { color: 'red', labelPos: 'n' }),
    P('min', [r3(1.6 + 0.9 * 3 * Math.PI / 4), -1], '$\\mu_2=-1$', { color: 'blue', labelPos: 's' }),
    P('cur', ['1.6+0.9*th', 'sin(2*th)'], '', { color: 'accent', size: 6 }),
    T('val', [3.0, 1.38], R`$\frac{\mathbf x^TA\mathbf x}{\mathbf x^T\mathbf x}=2x_1x_2=$ {{sin(2*th)}}`),
  ],
  frames: [
    { caption: R`$K_2$의 $A=\begin{pmatrix}0&1\\1&0\end{pmatrix}$을 보자. 단위벡터 $\mathbf x=(\cos\theta,\sin\theta)$의 방향을 바꾸면서 Rayleigh quotient을 계산한다.`, params: { th: 0.3 } },
    { caption: R`빨간색으로 표시한 eigenvector $(1,1)/\sqrt2$ 방향에서 Rayleigh quotient이 최대가 된다. 그 값은 가장 큰 eigenvalue $1$이다.`, params: { th: 0.785 }, highlight: { red: ['e1', 'max'] } },
    { caption: R`파란색으로 표시한 $(1,-1)/\sqrt2$ 방향에서는 Rayleigh quotient이 최소가 된다. 그 값은 가장 작은 eigenvalue $-1$이다.`, params: { th: 2.356 }, highlight: { blue: ['e2', 'min'] } },
  ],
};
const figCF = {
  kind: 'formula',
  parts: [{ id: 'q', tex: R`\frac{\mathbf x^TM\mathbf x}{\mathbf x^T\mathbf x}` }, '=', { id: 's', tex: R`\sum_{i}\alpha_ia_i^2` }, { id: 'r', tex: R`\ge` }, { id: 'b', tex: R`\alpha_k\sum_ia_i^2=\alpha_k` }],
  frames: [
    { caption: R`$\mathbf x=\sum a_i\mathbf p^i$를 eigenvector로 풀면 Rayleigh quotient은 eigenvalue의 **가중평균**이다(가중치 $a_i^2$, 합 1).`, highlight: ['q', 's'] },
    { caption: R`$\mathbf x\in V_k=\langle\mathbf p^1,\dots,\mathbf p^k\rangle$이면 가중평균에 쓰이는 eigenvalue가 모두 $\alpha_k$ 이상이므로 평균도 $\alpha_k$ 이상이다.`, labels: { s: R`\sum_{i\le k}\alpha_ia_i^2` }, highlight: ['r', 'b'] },
    { caption: R`$\mathbf x\in\langle\mathbf p^k,\dots,\mathbf p^n\rangle$이면 사용한 eigenvalue가 모두 $\alpha_k$ 이하이므로 평균도 $\alpha_k$ 이하이다. 두 공간의 차원을 더한 값이 $k+(n-k+1)>n$이므로 어떤 $k$차원 부분공간 $V$도 이 공간과 영벡터 이외의 벡터를 공유한다.`, labels: { s: R`\sum_{i\ge k}\alpha_ia_i^2`, r: R`\le` }, highlight: ['r', 'b'] },
  ],
};

// F12: lemma 12.12 on G
const pv = Gperron.map(f2);
const figMu1 = gGraph({
  vertexShape: 'dot',
  frames: [
    { caption: R`$G$의 degree는 $2,2,3,1$이므로 $d_{\mathrm{av}}=2$이고 $\Delta=3$이다. 직접 계산한 가장 큰 eigenvalue $\mu_1\approx${f2(Gmu1)}$은 두 값 사이에 있다.`, labels: { 1: '$d=2$', 2: '$d=2$', 3: '$d=3$', 4: '$d=1$' } },
    { caption: R`$\mu_1$에 대응하는 eigenvector의 최대 좌표를 1로 맞췄다. 그림에서는 모든 좌표가 양수이고 degree가 큰 vertex에서 값도 크다.`, labels: Object.fromEntries(pv.map((v, i) => [String(i + 1), `$${v}$`])), style: { 1: { fill: 'red' }, 2: { fill: 'red' }, 3: { fill: 'red' }, 4: { fill: 'red' } } },
    { caption: R`좌표가 가장 큰 vertex $3$에서는 각 이웃의 값이 $u_3$ 이하이므로 $\mu_1\cdot u_3=u_1+u_2+u_4\le3\cdot u_3$이다. 따라서 $\mu_1\le d(3)\le\Delta$이다.`, labels: Object.fromEntries(pv.map((v, i) => [String(i + 1), `$${v}$`])), highlight: { accent: ['3'], blue: ['13', '23', '34'] } },
  ],
});
// F13: lemma 12.13 propagation on C5 ... use a 3-regular graph: K4
const figReg = {
  kind: 'graph', generator: { name: 'cycle', n: 6 }, vertexShape: 'dot',
  frames: [
    { caption: R`$\mu_1=\Delta$이면 식 (12.1)에서 등호가 성립한다. 최대 좌표를 갖는 vertex의 degree는 $\Delta$이고 그 이웃들도 모두 같은 최댓값을 갖는다.`, highlight: ['1'], labels: { 1: '$1$' } },
    { caption: R`그 이웃들에도 같은 논증을 쓴다.`, highlight: ['1', '2', '6', '1-2', '6-1'], labels: { 1: '$1$', 2: '$1$', 6: '$1$' } },
    { caption: R`그래프가 연결되어 있으므로 같은 논증을 모든 vertex에 적용할 수 있다. eigenvector는 상수 벡터이고 모든 vertex의 degree는 $\Delta$이므로 regular graph다.`, highlight: ['1', '2', '3', '4', '5', '6'], labels: { 1: '$1$', 2: '$1$', 3: '$1$', 4: '$1$', 5: '$1$', 6: '$1$' } },
  ],
};

// F14: interlacing P4 vs P3
const al = [1, 2, 3, 4].map(j => 2 * Math.cos(j * Math.PI / 5)), be = [1, 2, 3].map(j => 2 * Math.cos(j * Math.PI / 4));
const figInter = {
  kind: 'plane', view: [-2.3, 2.3, -0.75, 1.75], axes: false,
  elements: [
    S('la', [-2.1, 1], [2.1, 1], { color: 'light', width: 1.2 }), S('lb', [-2.1, 0], [2.1, 0], { color: 'light', width: 1.2 }),
    T('ta', [-2.15, 1.35], '$A=A(P_4)$', { labelPos: 'e', color: 'gray' }), T('tb', [-2.15, -0.45], '$B=A(P_3)$', { labelPos: 'e', color: 'gray' }),
    ...al.map((a, i) => S(`ga${i}`, [r3(a), 1], [r3(a), 0], { color: 'light', dash: true, width: 1, hidden: true })),
    ...al.map((a, i) => P(`a${i}`, [r3(a), 1], `$\\alpha_${i + 1}$`, { color: 'red', labelPos: 'n', size: 5.5 })),
    ...be.map((b, i) => P(`b${i}`, [r3(b), 0], `$\\beta_${i + 1}$`, { color: 'blue', labelPos: 's', size: 5.5, hidden: true })),
  ],
  sets: { G: ['ga0', 'ga1', 'ga2', 'ga3'], B: ['b0', 'b1', 'b2'] },
  frames: [
    { caption: R`$P_4$의 eigenvalue는 $\alpha_k=2\cos(k\pi/5)$이다. 크기순으로 나열하면 약 $1.62,\ 0.62,\ -0.62,\ -1.62$이다.` },
    { caption: R`끝 vertex를 하나 지우면 $P_3$이 되고 eigenvalue는 $\beta_k=\sqrt2,0,-\sqrt2$로 바뀐다.`, show: ['B'] },
    { caption: R`점선으로 구분한 구간마다 $\beta$가 하나씩 들어간다. 즉 $\alpha_1\ge\beta_1\ge\alpha_2\ge\beta_2\ge\cdots\ge\alpha_4$이다.`, show: ['B', 'G'], highlight: { blue: ['b0', 'b1', 'b2'] } },
  ],
};
const figInterMat = {
  kind: 'matrix', rows: [[0, 1, 0, 0], [1, 0, 1, 0], [0, 1, 0, 1], [0, 0, 1, 0]], rowLabels: ['1', '2', '3', '4'], colLabels: ['1', '2', '3', '4'], left: 'A(P_4)=',
  blocks: [{ id: 'B', rows: [2, 4], cols: [2, 4], label: 'B', color: 'blue' }],
  frames: [
    { caption: R`vertex $1$을 지우면 adjacency matrix에서 $1$행과 $1$열을 지우게 된다.`, dim: ['r1', 'c1'] },
    { caption: R`남은 주부분행렬 $B$가 $P_3$(vertex $2,3,4$)의 adjacency matrix다.`, dim: ['r1', 'c1'], highlight: { blue: ['B'] } },
  ],
};
const figInterPf = {
  kind: 'formula',
  parts: [{ id: 'b', tex: R`\beta_k` }, '=', { id: 'mx', tex: R`\max_{S\subseteq\mathbb R^{n-1}}\min_{\mathbf x\in S}\frac{\binom0{\mathbf x}^TA\binom0{\mathbf x}}{\mathbf x^T\mathbf x}` }, { id: 'le', tex: R`\le` }, { id: 'a', tex: R`\alpha_k` }],
  frames: [
    { caption: R`$B$의 Rayleigh quotient은 벡터의 첫 좌표에 0을 덧붙여 계산한 $A$의 Rayleigh quotient과 같다.`, highlight: ['b', 'mx'] },
    { caption: R`첫 좌표가 0인 벡터로만 이루어진 $k$차원 부분공간은 $\mathbb R^n$의 모든 $k$차원 부분공간 중 일부다. 따라서 이들만 고려해 구한 최댓값은 전체에서 구한 최댓값 $\alpha_k$을 넘지 않는다.`, highlight: ['le', 'a'] },
  ],
};

// F15: Wilf on K4 + 3 leaves at vertex 1
const wE = [[1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4], [1, 5], [1, 6], [1, 7]];
const wmu = jacobi(adj(7, wE))[0].val;
const wAt = { 1: [0, 0], 2: [1, 0.6], 3: [1, -0.6], 4: [1.9, 0], 5: [-1, 0.8], 6: [-1.2, 0], 7: [-1, -0.8] };
const wCol = { 1: 'red', 2: 'blue', 3: 'green', 4: 'purple', 5: 'blue', 6: 'blue', 7: 'blue' };
const wStyle = ks => Object.fromEntries(ks.map(k => [String(k), { fill: wCol[k] }]));
const figWilf = {
  kind: 'graph', layout: 'given', aspect: 1.7,
  vertices: Object.entries(wAt).map(([id, at]) => ({ id, at, label: `$${id}$` })),
  edges: wE.map(([u, v]) => ({ id: `${u}-${v}`, from: String(u), to: String(v) })),
  sets: { leaves: ['5', '6', '7', '1-5', '1-6', '1-7'] },
  frames: [
    { caption: R`$K_4$에 잎 세 개를 붙였다. $\Delta=6$이므로 maximum degree를 이용하면 일곱 색이면 충분하다. 그런데 $\mu_1\approx${f2(wmu)}$이므로 Wilf 정리를 적용하면 $\lfloor\mu_1\rfloor+1=4$색이면 된다.` },
    { caption: R`$d_{\mathrm{av}}\le\mu_1$이므로 degree $\le\lfloor\mu_1\rfloor=3$인 vertex가 있다. 잎 $5$(degree 1)를 뺀다. 끼워넣기에 의해 남은 그래프의 $\mu_1$은 커지지 않는다.`, highlight: { accent: ['5', '1-5'] } },
    { caption: R`이 과정을 반복하면 $K_4$만 남는다($\mu_1=3$). 각 vertex의 degree가 3이므로 계속 지울 수 있다. 이제 지운 순서의 역순으로 vertex를 되돌리며 색칠한다.`, hide: ['leaves'] },
    { caption: R`$K_4$를 4색으로 칠한다.`, hide: ['leaves'], style: wStyle([1, 2, 3, 4]) },
    { caption: R`잎을 하나씩 되돌린다. 이미 칠한 이웃의 수는 $3$ 이하이므로 네 색 중 쓸 수 있는 색이 항상 남는다. 따라서 $\chi\le4$이다.`, style: wStyle([1, 2, 3, 4, 5, 6, 7]) },
  ],
};
// F16: Perron vector vs second eigenvector on G
const figPF = gGraph({
  vertexShape: 'dot',
  frames: [
    { caption: R`그래프가 연결되어 있으면 $\mu_1$에 대응하는 eigenvector를 모든 좌표가 양수가 되도록 고를 수 있다.`, labels: Object.fromEntries(pv.map((v, i) => [String(i + 1), `$${v}$`])), style: { 1: { fill: 'red' }, 2: { fill: 'red' }, 3: { fill: 'red' }, 4: { fill: 'red' } } },
    { caption: R`$\mu_2\approx${f2(Geig[1].val)}$에 대응하는 eigenvector는 첫 번째 eigenvector와 직교하므로 양수와 음수인 좌표가 모두 있다. 빨강은 양수, 파랑은 음수다.`,
      labels: Object.fromEntries(Gv2.map((v, i) => [String(i + 1), `$${f2(v / Math.max(...Gv2.map(Math.abs)))}$`])),
      style: Object.fromEntries(Gv2.map((v, i) => [String(i + 1), { fill: Math.abs(v) < 1e-6 ? 'light' : v > 0 ? 'red' : 'blue' }])) },
  ],
});

// F17: Laplacian connectivity
const figConn = {
  kind: 'graph', layout: 'given', aspect: 2.2,
  vertices: [{ id: '1', at: [0, 0.6] }, { id: '2', at: [0, -0.6] }, { id: '3', at: [1, 0] }, { id: '4', at: [2.2, 0.6] }, { id: '5', at: [2.2, -0.6] }].map(v => Object.assign(v, { label: `$${v.id}$` })),
  edges: [['1', '2'], ['1', '3'], ['2', '3'], ['4', '5']].map(([u, v]) => ({ id: `${u}${v}`, from: u, to: v })).concat([{ id: '35', from: '3', to: '5', hidden: true }]),
  frames: [
    { caption: R`그래프가 끊어져 있다면 성분 $\{1,2,3\}$에 1을, 나머지 성분에 0을 적어 보자. 모든 edge에서 양 끝점의 값이 같으므로 $L\mathbf x=0$이다.`, labels: { 1: '$1$', 2: '$1$', 3: '$1$', 4: '$0$', 5: '$0$' }, style: { 1: { fill: 'red' }, 2: { fill: 'red' }, 3: { fill: 'red' } } },
    { caption: R`상수 벡터 $\mathbf 1$과 일차독립인 eigenvector가 하나 더 eigenvalue 0에 대응하므로 $\lambda_2=0$이다.`, labels: { 1: '$0$', 2: '$0$', 3: '$0$', 4: '$1$', 5: '$1$' }, style: { 4: { fill: 'red' }, 5: { fill: 'red' } } },
    { caption: R`edge $35$를 추가해 두 성분을 잇는다. 이제 $\sum(x_i-x_j)^2=0$이 성립하려면 새 edge를 포함한 모든 edge에서 양 끝점의 값이 같아야 한다.`, show: ['35'], labels: { 3: '$c$' }, highlight: { accent: ['3'] } },
    { caption: R`한 vertex의 값이 $c$이면 길을 따라 이어진 모든 vertex의 값도 $c$다. 따라서 0의 고유공간에는 상수 벡터만 남고 $\lambda_2>0$이다.`, show: ['35'], labels: { 1: '$c$', 2: '$c$', 3: '$c$', 4: '$c$', 5: '$c$' }, highlight: { accent: ['1', '2', '3', '4', '5', '35', '13', '23', '45'] } },
  ],
};
const figConnMat = {
  kind: 'matrix', rows: [[2, -1, -1, 0, 0], [-1, 2, -1, 0, 0], [-1, -1, 2, 0, 0], [0, 0, 0, 1, -1], [0, 0, 0, -1, 1]].map(texRow),
  rowLabels: ['1', '2', '3', '4', '5'], colLabels: ['1', '2', '3', '4', '5'], left: 'L=',
  blocks: [{ id: 'G1', rows: [1, 3], cols: [1, 3], label: 'L_{G_1}', color: 'red' }, { id: 'G2', rows: [4, 5], cols: [4, 5], label: 'L_{G_2}', color: 'blue' }],
  frames: [{ caption: R`connected component별로 vertex에 번호를 매기면 $L$은 block 대각행렬이 된다. 각 block에 상수 벡터를 곱하면 영벡터가 나온다.`, highlight: { red: ['G1'], blue: ['G2'] }, dim: ['r1c4', 'r1c5', 'r2c4', 'r2c5', 'r3c4', 'r3c5', 'r4c1', 'r4c2', 'r4c3', 'r5c1', 'r5c2', 'r5c3'] }],
};

// F18: barbell two K4 + bridge
const bbE = [[1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4], [5, 6], [5, 7], [5, 8], [6, 7], [6, 8], [7, 8], [4, 5]];
const bbL2 = jacobi(lap(adj(8, bbE)))[6].val;
const bbAt = { 1: [0, 1], 2: [0, 0], 3: [1, 1], 4: [1, 0], 5: [2, 0], 6: [2, 1], 7: [3, 0], 8: [3, 1] };
const figBar = {
  kind: 'graph', layout: 'given', aspect: 2.6,
  vertices: Object.entries(bbAt).map(([id, at]) => ({ id, at, label: '' })), vertexShape: 'circle',
  edges: bbE.map(([u, v]) => ({ id: `${u}-${v}`, from: String(u), to: String(v) })),
  frames: [
    { caption: R`$K_4$ 두 개를 edge 하나로 이었다. 왼쪽에 $+1$, 오른쪽에 $-1$을 적으면 좌표의 합은 0이고 노름의 제곱은 $2r=8$이다.`, labels: { 1: '$+$', 2: '$+$', 3: '$+$', 4: '$+$', 5: '$-$', 6: '$-$', 7: '$-$', 8: '$-$' }, style: { 1: { fill: 'red' }, 2: { fill: 'red' }, 3: { fill: 'red' }, 4: { fill: 'red' }, 5: { fill: 'blue' }, 6: { fill: 'blue' }, 7: { fill: 'blue' }, 8: { fill: 'blue' } } },
    { caption: R`같은 쪽의 두 vertex를 잇는 edge에서는 $(x_u-x_v)^2$가 0이다. 두 쪽을 잇는 다리에서만 $(1-(-1))^2=4$가 된다.`, labels: { 1: '$+$', 2: '$+$', 3: '$+$', 4: '$+$', 5: '$-$', 6: '$-$', 7: '$-$', 8: '$-$', '4-5': '$4$' }, highlight: { accent: ['4-5'] }, style: { 1: { fill: 'red' }, 2: { fill: 'red' }, 3: { fill: 'red' }, 4: { fill: 'red' }, 5: { fill: 'blue' }, 6: { fill: 'blue' }, 7: { fill: 'blue' }, 8: { fill: 'blue' } } },
    { caption: R`Rayleigh quotient이 $4/8=1/2$이므로 $\lambda_2\le2/r=0.5$이다. 실제로 계산하면 $\lambda_2\approx${f2(bbL2)}$이다. 두 부분을 모두 이은 $K_8$이었다면 $\lambda_2=8$이다.`, labels: { '4-5': '$4$' }, highlight: { accent: ['4-5'] } },
  ],
};

// F19: walks
const wkA = GA, wk2 = mul(GA, GA), wk3 = mul(wk2, GA);
function walks(u, v, k) { const out = []; const rec = (w) => { if (w.length === k + 1) { if (w[k] === v) out.push(w.slice()); return; } for (let x = 1; x <= 4; x++) if (GA[w[w.length - 1] - 1][x - 1]) { w.push(x); rec(w); w.pop(); } }; rec([u]); return out; }
const w3 = walks(1, 2, 3);
const edgeId = (a, b) => (a < b ? `${a}${b}` : `${b}${a}`);
const figWalk = gGraph({
  vertexShape: 'circle',
  frames: [
    { caption: R`$1$에서 $2$로 가는 길이 3인 walk는 모두 ${w3.length}개다. 다음 단계에서 하나씩 확인한다.`, highlight: { accent: ['1'], blue: ['2'] } },
    ...w3.map((w, i) => ({ caption: `walk ${i + 1}: $${w.join('\\to')}$`, highlight: { accent: [...new Set(w.slice(1).map((x, t) => edgeId(w[t], x)))], blue: ['1', '2'] } })),
  ],
});
const figWalkMat = {
  kind: 'matrix', rows: wkA.map(texRow), rowLabels: ['1', '2', '3', '4'], colLabels: ['1', '2', '3', '4'], left: 'A=',
  frames: [
    { caption: R`$1$에서 $2$로 가는 길이 1인 walk는 $1\to2$ 하나이므로 $A_{1,2}=1$이다.`, highlight: ['r1c2'] },
    { caption: R`$(A^2)_{1,2}=\sum_vA_{1,v}A_{v,2}$는 중간 vertex $v$를 거쳐 가는 walk를 모두 더한 것이다. 이 그래프에서는 $v=3$을 거치는 $1\to3\to2$ 하나뿐이다. 한편 대각성분은 $(A^2)_{i,i}=d(i)$이다.`, rows: wk2.map(texRow), highlight: { accent: ['r1c2'], blue: ['r1c1', 'r2c2', 'r3c3', 'r4c4'] } },
    { caption: `$(A^3)_{1,2}=${wk3[0][1]}$은 위에서 하나씩 확인한 세 walk에 해당한다. 또한 $(A^3)_{1,1}=${wk3[0][0]}$인데, 이는 $1$에서 출발해 삼각형을 한 바퀴 돌고 돌아오는 두 방향의 closed walk에 해당한다.`, rows: wk3.map(texRow), highlight: { accent: ['r1c2'], blue: ['r1c1'] } },
  ],
};

// F20: bipartite symmetry on P4 and odd cycle C5
const sinP4 = [1, 2, 3, 4].map(k => Math.sin(k * Math.PI / 5));
const figBip = {
  kind: 'plane', view: [0.4, 4.6, -1.3, 1.45], axes: false,
  elements: [
    S('axis', [0.6, 0], [4.4, 0], { color: 'light', dash: true, width: 1 }),
    ...[1, 2, 3].map(k => S(`p${k}`, `v${k}`, `v${k + 1}`, { color: 'gray', width: 1.6 })),
    ...sinP4.map((y, i) => S(`b${i + 1}`, [i + 1, 0], [i + 1, r3(0.95 * y)], { color: 'red', width: 5 })),
    ...sinP4.map((y, i) => S(`f${i + 1}`, [i + 1, 0], [i + 1, r3(0.95 * y * (i % 2 ? -1 : 1))], { color: i % 2 ? 'blue' : 'red', width: 5, hidden: true })),
    ...[1, 2, 3, 4].map(k => P(`v${k}`, [k, 0], '', { size: 5, color: k % 2 ? 'primary' : 'teal' })),
    T('mu', [2.5, 1.25], R`$\mu=\frac{1+\sqrt5}2\approx1.62$`), T('mu2', [2.5, 1.25], R`$\mu=-\frac{1+\sqrt5}2\approx-1.62$`, { hidden: true }),
  ],
  sets: { F: ['f2', 'f4'], Bb: ['b2', 'b4'] },
  frames: [
    { caption: R`$P_4$의 vertex를 홀수 번째와 짝수 번째로 나누었다. 가장 큰 eigenvalue에 대응하는 eigenvector는 $(\mathbf x,\mathbf y)$이다.` },
    { caption: R`짝수 번째 좌표의 부호만 바꿔 $(\mathbf x,-\mathbf y)$를 만든다. 홀수 번째 vertex에서는 이웃 값의 합만 부호가 바뀌고, 짝수 번째 vertex에서는 자기 값만 부호가 바뀐다. 따라서 새 eigenvalue는 $-\mu$이다.`, hide: ['Bb', 'mu'], show: ['F', 'mu2'] },
  ],
};
const specLine = (vals, y, id, color) => vals.map((v, i) => P(`${id}${i}`, [r3(v), y], '', { color, size: 5.5 }));
const c5s = [0, 1, 2, 3, 4].map(j => 2 * Math.cos(2 * Math.PI * j / 5)), c6s = [0, 1, 2, 3, 4, 5].map(j => 2 * Math.cos(2 * Math.PI * j / 6));
const figSym = {
  kind: 'plane', view: [-2.4, 2.4, -0.7, 1.7], axes: false,
  elements: [
    S('l6', [-2.2, 1], [2.2, 1], { color: 'light', width: 1.2 }), S('l5', [-2.2, 0], [2.2, 0], { color: 'light', width: 1.2 }),
    S('z', [0, -0.35], [0, 1.35], { color: 'gray', dash: true, width: 1 }),
    T('t6', [-2.2, 1.35], '$C_6$ (이분)', { labelPos: 'e', color: 'gray' }), T('t5', [-2.2, -0.4], '$C_5$ (odd cycle)', { labelPos: 'e', color: 'gray' }),
    ...specLine(c6s, 1, 'a', 'teal'), ...specLine(c5s, 0, 'b', 'red'),
    T('m6', [-1, 1.25], '×2', { color: 'gray' }), T('m6b', [1, 1.25], '×2', { color: 'gray' }), T('m5', [0.62, 0.25], '×2', { color: 'gray' }), T('m5b', [-1.62, 0.25], '×2', { color: 'gray' }),
  ],
  frames: [
    { caption: R`$C_6$의 스펙트럼 $2,1,1,-1,-1,-2$는 0을 중심으로 대칭이다.`, highlight: { teal: ['a0', 'a1', 'a2', 'a3', 'a4', 'a5'] } },
    { caption: R`$C_5$의 스펙트럼 $2,\ 0.62^{(2)},\ -1.62^{(2)}$은 0을 중심으로 대칭이 아니다. 실제로 $\sum\mu_i^5\ne0$이다. cycle을 한 바퀴 돌면 길이가 5인 closed walk가 생긴다.`, highlight: { red: ['b0', 'b1', 'b2', 'b3', 'b4'] } },
  ],
};

const figBipMat = {
  kind: 'matrix', rows: [[0, 0, 1, 0], [0, 0, 1, 1], [1, 1, 0, 0], [0, 1, 0, 0]], rowLabels: ['1', '3', '2', '4'], colLabels: ['1', '3', '2', '4'], left: 'A(P_4)=',
  blocks: [{ id: 'W', rows: [1, 2], cols: [3, 4], label: 'W', color: 'accent' }, { id: 'WT', rows: [3, 4], cols: [1, 2], label: 'W^T', color: 'blue' }, { id: 'Z1', rows: [1, 2], cols: [1, 2], color: 'gray' }, { id: 'Z2', rows: [3, 4], cols: [3, 4], color: 'gray' }],
  frames: [
    { caption: R`vertex를 $\{1,3\}$, $\{2,4\}$ 순서로 배열하면 각 부분 안에는 edge가 없어 대각 block이 0이다. edge는 두 block $W$와 $W^T$에만 표시된다.`, highlight: { accent: ['W'], blue: ['WT'] } },
    { caption: R`$A\binom{\mathbf x}{\mathbf y}=\binom{W\mathbf y}{W^T\mathbf x}$이다. 위쪽은 $\mathbf y$에만, 아래쪽은 $\mathbf x$에만 의존한다. 따라서 $\mathbf y\to-\mathbf y$로 바꾸면 곱의 위쪽만 부호가 바뀐다. 이 결과는 새 벡터의 $-\mu$배다.`, highlight: { gray: ['Z1', 'Z2'] } },
  ],
};
const figMSmove = {
  kind: 'formula',
  parts: [{ id: 'd', tex: R`Q_G(\mathbf x')-Q_G(\mathbf x)` }, '=', { id: 'n', tex: R`(x_i+x_j)a_i` }, '-', { id: 'o', tex: R`(x_ia_i+x_ja_j)` }, '=', { id: 'r', tex: R`x_j(a_i-a_j)\ge0` }],
  frames: [
    { caption: R`$x_i$가 들어간 항은 $x_ia_i$뿐이다. $ij$가 edge가 아니므로 $x_ix_j$ 항이 없기 때문이다. $x_j$도 마찬가지다.`, highlight: ['o'] },
    { caption: R`$j$의 질량을 $i$로 옮기면 그 두 항이 $(x_i+x_j)a_i$로 바뀐다. $a_i,a_j$는 $x_i,x_j$와 무관하다.`, highlight: ['n'] },
    { caption: R`옮기기 전후의 차이는 $x_j(a_i-a_j)$이다. 이웃들의 질량 합이 큰 쪽으로 옮기면 이 차이가 음수가 되지 않는다.`, highlight: ['r'] },
  ],
};

// F21: Motzkin–Straus mass moving on G
const figMS = gGraph({
  vertexShape: 'dot',
  frames: [
    { caption: R`처음에 질량을 $\mathbf x=(\frac14,\frac14,\frac14,\frac14)$으로 나누면 $Q_G=\sum_{ij\in E}x_ix_j=4\cdot\frac1{16}=\frac14$이다.`, labels: { 1: R`$\tfrac14$`, 2: R`$\tfrac14$`, 3: R`$\tfrac14$`, 4: R`$\tfrac14$` } },
    { caption: R`$2$와 $4$가 이웃하지 않으므로 지지집합은 clique가 아니다. 두 vertex의 이웃에 놓인 질량을 각각 더해 비교하면 $a_2=x_1+x_3=\frac12\ge a_4=x_3=\frac14$이다.`, labels: { 1: R`$\tfrac14$`, 2: R`$\tfrac14$`, 3: R`$\tfrac14$`, 4: R`$\tfrac14$` }, highlight: { accent: ['2', '12', '23'], blue: ['4', '34'] } },
    { caption: R`$4$의 질량을 $2$로 옮기면 $Q_G$가 $x_4(a_2-a_4)=\frac1{16}$만큼 증가해 $\frac5{16}$가 된다.`, labels: { 1: R`$\tfrac14$`, 2: R`$\tfrac12$`, 3: R`$\tfrac14$`, 4: '$0$' }, highlight: { accent: ['2'] }, style: { 4: { fill: 'light' } } },
    { caption: R`이제 지지집합 $\{1,2,3\}$은 clique다. 세 vertex에 각각 $\frac13$씩 나누는 것이 가장 좋다. 이때 $Q_G=\binom32\frac19=\frac13=\frac12(1-\frac13)$이고 $\omega=3$이다.`, labels: { 1: R`$\tfrac13$`, 2: R`$\tfrac13$`, 3: R`$\tfrac13$`, 4: '$0$' }, highlight: { accent: ['12', '13', '23'] }, style: { 4: { fill: 'light' } } },
  ],
});
const figMSpf = {
  kind: 'formula',
  parts: [{ id: 'Q', tex: R`Q_G(\mathbf y)` }, '=', { id: 'h', tex: R`\tfrac12\Big[\big(\textstyle\sum y_i\big)^2-\textstyle\sum y_i^2\Big]` }, { id: 'le', tex: R`\le` }, { id: 'r', tex: R`\tfrac12\big(1-\tfrac1s\big)` }],
  frames: [
    { caption: R`지지집합이 clique이면 서로 다른 모든 vertex 쌍이 edge다. 따라서 $Q_G$는 질량의 합을 제곱한 값에서 각 질량의 제곱합을 빼고 2로 나눈 값이다.`, highlight: ['Q', 'h'] },
    { caption: R`질량의 합이 1이므로 코시–슈바르츠 부등식에 따라 $\sum y_i^2\ge1/s$이다. 여기에 $s\le r=\omega$을 이용한다.`, highlight: ['le', 'r'] },
  ],
};

// F22: Hoffman on C5 and Petersen
const pet = jacobi(adj(10, [[1, 2], [2, 3], [3, 4], [4, 5], [5, 1], [1, 6], [2, 7], [3, 8], [4, 9], [5, 10], [6, 8], [8, 10], [10, 7], [7, 9], [9, 6]]));
const petE = [[1, 2], [2, 3], [3, 4], [4, 5], [5, 1], [1, 6], [2, 7], [3, 8], [4, 9], [5, 10], [6, 8], [7, 9], [8, 10], [9, 6], [10, 7]];
const petInd = (() => { // a maximum independent set (brute force)
  let best = [];
  for (let m = 0; m < 1 << 10; m++) {
    const S = []; for (let i = 0; i < 10; i++) if (m >> i & 1) S.push(i + 1);
    if (S.length > best.length && petE.every(([u, v]) => !(S.includes(u) && S.includes(v)))) best = S;
  }
  return best;
})();
const petIndKeys = petInd.map(String);
const c5min = jacobi(adj(5, [[1, 2], [2, 3], [3, 4], [4, 5], [5, 1]]))[4];
const c5vec = c5min.vec.map(x => x / Math.max(...c5min.vec.map(Math.abs)));
const figC5H = {
  kind: 'graph', generator: { name: 'cycle', n: 5 }, vertexShape: 'dot',
  frames: [
    { caption: R`$C_5$에서 가장 작은 eigenvalue $\mu_5=-\frac{1+\sqrt5}2\approx-1.62$에 대응하는 eigenvector를 보자. 서로 이웃한 vertex에서 값의 부호가 어떻게 바뀌는지 살펴보자.`,
      labels: Object.fromEntries(c5vec.map((v, i) => [String(i + 1), `$${f2(v)}$`])), style: Object.fromEntries(c5vec.map((v, i) => [String(i + 1), { fill: v > 1e-6 ? 'red' : v < -1e-6 ? 'blue' : 'light' }])) },
    { caption: R`odd cycle에서는 모든 이웃의 부호가 번갈아 나타날 수 없으므로 최소 eigenvalue가 $-2$보다 크다. Hoffman 상한에 따르면 $\alpha\le\frac{5\cdot1.62}{2+1.62}=\sqrt5\approx2.24$이고 independence number는 정수이므로 $\alpha\le2$이다.` },
    { caption: R`거리가 2인 두 vertex $\{1,3\}$은 서로 이웃하지 않는다. 따라서 $\alpha(C_5)=2$이고 앞의 상한과 합치면 $\chi\ge\lceil5/2\rceil=3$이다.`, highlight: ['1', '3'] },
  ],
};
const figPet = {
  kind: 'graph', generator: { name: 'petersen' }, vertexShape: 'dot',
  frames: [
    { caption: `Petersen 그래프는 3-regular graph이고 스펙트럼은 $3,\\ 1^{(5)},\\ (-2)^{(4)}$이다. 계산한 최소 eigenvalue는 $\\mu_{10}=${f2(pet[9].val)}$이다.` },
    { caption: R`Hoffman: $\alpha\le\frac{-\mu_nn}{d-\mu_n}=\frac{2\cdot10}{3+2}=4$.` },
    { caption: `크기가 4인 independent set $\\{${petInd.join(',')}\\}$이 있으므로 상한이 정확하다. 따라서 $\\alpha=4$이고 $\\chi\\ge10/4$이다. chromatic number는 정수이므로 $\\chi\\ge3$이다.`, highlight: petIndKeys },
  ],
};
// thm 12.25 proof figure: x = 1_S - (|S|/n)1 on C5 with S = {1,3}
const figGN = {
  kind: 'graph', generator: { name: 'cycle', n: 5 }, vertexShape: 'dot',
  frames: [
    { caption: R`independent set을 $S=\{1,3\}$로 두고 $s=|S|/n=\frac25$이라 하자. 시험 벡터 $\mathbf x=\mathbf 1_S-s\mathbf 1$은 $S$ 안에서 $\frac35$, 밖에서 $-\frac25$의 값을 갖는다.`, labels: { 1: R`$\tfrac35$`, 3: R`$\tfrac35$`, 2: R`$-\tfrac25$`, 4: R`$-\tfrac25$`, 5: R`$-\tfrac25$` }, style: { 1: { fill: 'red' }, 3: { fill: 'red' }, 2: { fill: 'blue' }, 4: { fill: 'blue' }, 5: { fill: 'blue' } } },
    { caption: R`모든 좌표에서 같은 상수를 빼도 두 좌표의 차이는 변하지 않으므로 $\mathbf x^TL\mathbf x=\mathbf 1_S^TL\mathbf 1_S$이다. 양 끝점의 값이 1만큼 다른 edge는 $S$에 닿는 edge이고 그 수는 $d(S)=4$이다.`, labels: { '1-2': '$1$', '2-3': '$1$', '3-4': '$1$', '5-1': '$1$', '4-5': '$0$' }, highlight: { accent: ['1-2', '2-3', '3-4', '5-1'] }, style: { 1: { fill: 'red' }, 3: { fill: 'red' } } },
    { caption: R`$\mathbf x^T\mathbf x=2\cdot\frac9{25}+3\cdot\frac4{25}=\frac65=n(s-s^2)$이므로 Rayleigh quotient을 계산하면 $\lambda_n\ge\frac{4}{6/5}=\frac{10}3$이다. 실제 값은 $\lambda_5\approx3.62$이다.` },
  ],
};

// F23: Hoffman chromatic — C5 coloured and its block matrix
const ord = [1, 3, 2, 4, 5];
const C5A = adj(5, [[1, 2], [2, 3], [3, 4], [4, 5], [5, 1]]);
const C5Ar = ord.map(i => ord.map(j => C5A[i - 1][j - 1]));
const figHofCol = {
  kind: 'graph', generator: { name: 'cycle', n: 5 },
  vertices: [{ id: '1', fill: 'red' }, { id: '3', fill: 'red' }, { id: '2', fill: 'blue' }, { id: '4', fill: 'blue' }, { id: '5', fill: 'green' }],
  frames: [{ caption: R`$C_5$를 세 색으로 칠하면 그림의 색 부류 $\{1,3\},\{2,4\},\{5\}$을 얻는다. 같은 부류 안에는 edge가 없다.` }],
};
const figHofMat = {
  kind: 'matrix', rows: C5Ar.map(texRow), rowLabels: ord.map(String), colLabels: ord.map(String), left: 'A=',
  blocks: [{ id: 'B1', rows: [1, 2], cols: [1, 2], color: 'red' }, { id: 'B2', rows: [3, 4], cols: [3, 4], color: 'blue' }, { id: 'B3', rows: [5, 5], cols: [5, 5], color: 'green' }],
  frames: [
    { caption: R`같은 색의 vertex끼리 모아 배열하면 대각 block이 모두 $0$이므로 $\lambda_{\max}(M_{i,i})=0$이다.`, highlight: { red: ['B1'], blue: ['B2'], green: ['B3'] } },
    { caption: R`보조정리 12.28에 따라 $(k-1)\mu_n+\mu_1\le0$이다. $C_5$에서는 $1+\frac{2}{1.62}\approx2.24$이고 chromatic number는 정수이므로 $\chi\ge3$이다.` },
  ],
};
const figProp27 = {
  kind: 'formula',
  parts: [{ id: 'l', tex: R`\lambda_{\max}(A)+\lambda_{\min}(A)` }, { id: 'le', tex: R`\le` }, { id: 'xy', tex: R`\mathbf x^TA\mathbf x+\mathbf y^TA\mathbf y` }, '=', { id: 'r', tex: R`\big(1+\tfrac{\|\mathbf z\|^2}{\|\mathbf w\|^2}\big)\mathbf w^TB\mathbf w+\big(1+\tfrac{\|\mathbf w\|^2}{\|\mathbf z\|^2}\big)\mathbf z^TD\mathbf z` }],
  frames: [
    { caption: R`$\mathbf x=\binom{\mathbf w}{\mathbf z}$는 가장 큰 eigenvalue에 대응하는 eigenvector다. 두 block에 서로 다른 계수를 곱하고 아래쪽 부호를 바꿔 단위벡터 $\mathbf y$를 만든다. 이 벡터에 대해 $\mathbf y^TA\mathbf y\ge\lambda_{\min}$이다.`, highlight: ['l', 'le', 'xy'] },
    { caption: R`더하면 비대각 block $C$의 항이 정확히 상쇄되고 대각 block $B,D$의 항만 남는다.`, highlight: ['xy', 'r'] },
    { caption: R`두 대각 block에 각각 $\mathbf w^TB\mathbf w\le\lambda_{\max}(B)\|\mathbf w\|^2$와 같은 부등식을 적용하면 합이 $\lambda_{\max}(B)+\lambda_{\max}(D)$를 넘지 않는다.`, labels: { r: R`\lambda_{\max}(B)+\lambda_{\max}(D)` }, highlight: ['r'] },
  ],
};

// F24: spanning trees of C4
const sqAt = { 1: [0, 1], 2: [1, 1], 3: [1, 0], 4: [0, 0] };
const sqEdges = [['1', '2'], ['2', '3'], ['3', '4'], ['4', '1']];
const sqGraph = (extra) => Object.assign({ kind: 'graph', layout: 'given', aspect: 1,
  vertices: Object.entries(sqAt).map(([id, at]) => ({ id, at, label: `$${id}$` })),
  edges: sqEdges.map(([u, v]) => ({ id: `${u}${v}`, from: u, to: v })) }, extra);
const delStyle = id => ({ [id]: { dash: 'dot', color: 'light' } });
const figTrees = sqGraph({
  compare: true,
  frames: ['12', '23', '34', '41'].map(d => ({ caption: `$${d}$ 삭제`, style: delStyle(d), highlight: d === '12' ? [] : ['12'] })),
});
const L4 = [[2, -1, 0, -1], [-1, 2, -1, 0], [0, -1, 2, -1], [-1, 0, -1, 2]];
const figL4 = {
  kind: 'matrix', rows: L4.map(texRow), rowLabels: ['1', '2', '3', '4'], colLabels: ['1', '2', '3', '4'], left: 'L(C_4)=',
  frames: [
    { caption: R`$C_4$의 Laplacian matrix는 각 행의 합이 0이므로 $\det L=0$이다. spanning tree를 세려면 여기서 같은 번호의 행과 열을 하나씩 지운다.` },
    { caption: R`행 $4$와 열 $4$를 지운다.`, dim: ['r4', 'c4'] },
    { caption: R`남은 $3\times3$ 행렬의 행렬식은 $2(4-1)+1\cdot(-2)=4$로 spanning tree의 수와 같다. 어느 번호 $i$를 골라도 결과는 같다.`, dim: ['r4', 'c4'], highlight: { accent: ['r1c1', 'r1c2', 'r1c3', 'r2c1', 'r2c2', 'r2c3', 'r3c1', 'r3c2', 'r3c3'] } },
  ],
};
// proof figures: a tree gives a triangular block; a cycle gives dependent columns
const figTreeOrient = {
  kind: 'graph', layout: 'given', aspect: 1, directed: true,
  vertices: Object.entries(sqAt).map(([id, at]) => ({ id, at, label: `$${id}$` })),
  edges: [{ id: 'a', from: '1', to: '2', label: '$a$' }, { id: 'b', from: '2', to: '3', label: '$b$' }, { id: 'c', from: '3', to: '4', label: '$c$' }],
  frames: [
    { caption: R`spanning tree $\{12,23,34\}$에서 $i=4$를 뿌리로 정한다. edge가 자식에서 부모로 향하도록 방향을 주면 $1\to2\to3\to4$가 된다.`, highlight: { accent: ['4'] } },
    { caption: R`edge를 자식 순서(1의 edge $a$, 2의 $b$, 3의 $c$)로 놓으면, 열 $a$는 행 $1$(자식)과 그 뒤의 행 $2$(부모)에만 성분이 있다.`, highlight: { accent: ['a', '1', '2'] } },
  ],
};
const figTreeMat = {
  kind: 'matrix', rows: [['-1', '0', '0'], ['1', '-1', '0'], ['0', '1', '-1']], rowLabels: ['1', '2', '3'], colLabels: ['a', 'b', 'c'], left: R`\widetilde B_4[:,S]=`, right: R`\Rightarrow\ \det=\pm1`,
  frames: [
    { caption: R`주대각선 위쪽이 모두 0인 삼각행렬이고 대각성분은 $\pm1$이다. 따라서 Cauchy–Binet 공식에서 이 항의 값은 $(\pm1)^2=1$이다.`, highlight: { accent: ['r1c1', 'r2c2', 'r3c3'] }, dim: ['r1c2', 'r1c3', 'r2c3'] },
  ],
};
const DE = [[1, 2], [2, 3], [1, 3], [3, 4], [4, 1]];
const figCycleDep = {
  kind: 'matrix', rows: [['-1', '0', '-1'], ['1', '-1', '0'], ['0', '1', '1']], rowLabels: ['1', '2', '3'], colLabels: ['1\\to2', '2\\to3', '1\\to3'], left: R`\widetilde B_4[:,S]=`,
  frames: [
    { caption: R`$S$가 삼각형 $1\to2\to3$, $1\to3$을 포함하면(그림: $C_4$에 대각선 $13$을 더한 그래프), 첫 두 열의 합이 셋째 열과 같다.`, highlight: { accent: ['c1', 'c2'], blue: ['c3'] } },
    { caption: R`열들이 일차종속이므로 $\det=0$이다. 따라서 cycle이 포함된 $S$에 해당하는 항은 합에 영향을 주지 않는다.`, highlight: { blue: ['c3'] } },
  ],
};

// F25: weighted C4
const figWTrees = sqGraph({
  compare: true,
  frames: [['12', 'c_2c_3c_4'], ['23', 'c_1c_3c_4'], ['34', 'c_1c_2c_4'], ['41', 'c_1c_2c_3']].map(([d, w]) => ({ caption: `$w(T)=${w}$`, style: delStyle(d), labels: { 12: '$c_1$', 23: '$c_2$', 34: '$c_3$', 41: '$c_4$', [d]: null } })),
});
const figWL = {
  kind: 'matrix', rowLabels: ['1', '2', '3', '4'], colLabels: ['1', '2', '3', '4'], left: 'L(C_4;c)=',
  rows: [['c_1+c_4', '-c_1', '0', '-c_4'], ['-c_1', 'c_1+c_2', '-c_2', '0'], ['0', '-c_2', 'c_2+c_3', '-c_3'], ['-c_4', '0', '-c_3', 'c_3+c_4']],
  frames: [
    { caption: R`weighted Laplacian matrix의 대각성분은 그 vertex에 닿는 edge들의 conductance를 더한 값이다. 이웃한 두 vertex에 해당하는 성분은 $-c_{uv}$이다.`, highlight: { accent: ['r1'] } },
    { caption: R`$4$행과 같은 번호의 열을 지우면 남은 행렬의 행렬식은 $c_1c_2c_3+c_4(c_1c_2+c_1c_3+c_2c_3)$이다. 네 spanning tree의 무게를 더한 값과 같다.`, dim: ['r4', 'c4'] },
  ],
};

// F26: electrical square
const eq = { 1: [0, 1], 2: [1.6, 1], 3: [1.6, 0], 4: [0, 0] };
const figCurrent = {
  kind: 'plane', view: [-1.2, 2.8, -0.55, 1.55], axes: false,
  elements: [
    S('e12', 'v1', 'v2', { width: 2, color: 'gray' }), S('e14', 'v1', 'v4', { width: 2, color: 'gray' }), S('e43', 'v4', 'v3', { width: 2, color: 'gray' }), S('e32', 'v3', 'v2', { width: 2, color: 'gray' }),
    S('i12', [0.12, 1], [1.48, 1], { arrow: true, color: 'accent', width: 3.5, hidden: true, label: R`$\tfrac34$`, labelPos: 'n' }),
    S('i14', [0, 0.88], [0, 0.12], { arrow: true, color: 'blue', width: 2, hidden: true, label: R`$\tfrac14$`, labelPos: 'e' }),
    S('i43', [0.12, 0], [1.48, 0], { arrow: true, color: 'blue', width: 2, hidden: true, label: R`$\tfrac14$`, labelPos: 's' }),
    S('i32', [1.6, 0.12], [1.6, 0.88], { arrow: true, color: 'blue', width: 2, hidden: true, label: R`$\tfrac14$`, labelPos: 'w' }),
    P('v1', eq[1], '$1$', { labelPos: 'n', size: 6 }), P('v2', eq[2], '$2$', { labelPos: 'n', size: 6 }), P('v3', eq[3], '$3$', { labelPos: 's', size: 6 }), P('v4', eq[4], '$4$', { labelPos: 's', size: 6 }),
    T('in', [-0.75, 1.3], '$+1$ 넣기', { color: 'red' }), T('out', [2.35, 1.3], '$-1$ 빼기', { color: 'red' }),
    T('p1', [-0.6, 0.95], R`$\phi=\tfrac34$`, { hidden: true }), T('p2', [2.2, 0.95], R`$\phi=0$`, { hidden: true }),
    T('p3', [2.2, 0.05], R`$\phi=\tfrac14$`, { hidden: true }), T('p4', [-0.6, 0.05], R`$\phi=\tfrac12$`, { hidden: true }),
  ],
  sets: { phi: ['p1', 'p2', 'p3', 'p4'], cur: ['i12', 'i14', 'i43', 'i32'] },
  frames: [
    { caption: R`모든 edge의 저항이 1인 정사각형 회로에서 $1$로 단위 전류를 흘려보내고 $2$에서 빼낸다.` },
    { caption: R`$1\to2$로 가는 두 길 중 한 edge로 곧장 가면 저항이 1이고, 나머지 세 edge를 따라 $1432$로 돌아가면 저항이 3이다. 두 길은 병렬이므로 $R_{\mathrm{eff}}=(1+\frac13)^{-1}=\frac34$이다.`, highlight: { accent: ['e12'], blue: ['e14', 'e43', 'e32'] } },
    { caption: R`각 vertex의 전위를 적으면 $\phi(1)=\frac34,\ \phi(4)=\frac12,\ \phi(3)=\frac14,\ \phi(2)=0$이다.`, show: ['phi'] },
    { caption: R`각 edge의 저항이 1이므로 옴의 법칙에 따라 전류는 전위차와 같다. 직선에는 $\frac34$, 우회로의 각 edge에는 $\frac14$가 흐른다.`, show: ['phi', 'cur'] },
    { caption: R`키르히호프의 법칙에 따라 $4$와 $3$에서는 들어온 만큼 전류가 나간다. $1$에서 나가는 전류의 합은 $\frac34+\frac14=1$이고 두 단자 사이의 전위차는 $\phi(1)-\phi(2)=\frac34=R_{\mathrm{eff}}$이다.`, show: ['phi', 'cur'], highlight: { accent: ['v3', 'v4'] } },
  ],
};
const figSeries = {
  kind: 'plane', view: [-0.4, 4.4, -1.05, 1.15], axes: false,
  elements: [
    // series
    ...[0, 1, 2].map(i => S(`s${i}`, [i * 1.3 + 0.2, 0], [(i + 1) * 1.3 + 0.2, 0], { width: 2.2, hidden: true, label: `$r_${i + 1}$`, labelPos: 'n' })),
    ...[0, 1, 2, 3].map(i => P(`sv${i}`, [r3(i * 1.3 + 0.2), 0], i === 0 ? '$s$' : i === 3 ? '$t$' : '', { hidden: true, labelPos: 's' })),
    // parallel
    L('q1', bez2([0.4, 0], [2, 1.6], [3.6, 0]), { width: 2.2, hidden: true }), L('q2', [[0.4, 0], [3.6, 0]], { width: 2.2, hidden: true }), L('q3', bez2([0.4, 0], [2, -1.6], [3.6, 0]), { width: 2.2, hidden: true }),
    T('qa', [2, 0.92], '$R_1$', { hidden: true }), T('qb', [2, 0.15], '$R_2$', { hidden: true }), T('qc', [2, -0.62], '$R_3$', { hidden: true }),
    P('qs', [0.4, 0], '$s$', { hidden: true, labelPos: 'w' }), P('qt', [3.6, 0], '$t$', { hidden: true, labelPos: 'e' }),
    // cycle split into a and b
    { type: 'circle', id: 'cy', center: [2, 0], r: 0.85, hidden: true },
    P('cs', [1.15, 0], '$s$', { hidden: true, labelPos: 'w' }), P('ct', [2.85, 0], '$t$', { hidden: true, labelPos: 'e' }),
    T('ca', [2, 1.0], '길이 $a$', { hidden: true }), T('cb', [2, -1.0], '길이 $b$', { hidden: true }),
  ],
  sets: { ser: ['s0', 's1', 's2', 'sv0', 'sv1', 'sv2', 'sv3'], par: ['q1', 'q2', 'q3', 'qa', 'qb', 'qc', 'qs', 'qt'], cyc: ['cy', 'cs', 'ct', 'ca', 'cb'] },
  frames: [
    { caption: R`직렬로 연결하면 같은 전류가 흐르고 각 구간의 전위차가 더해지므로 $R_{\mathrm{eff}}=r_1+r_2+r_3$이다.`, show: ['ser'] },
    { caption: R`병렬로 연결하면 양 끝의 전위차가 같고 각 path의 전류가 더해지므로 $R_{\mathrm{eff}}=(\frac1{R_1}+\frac1{R_2}+\frac1{R_3})^{-1}$이다.`, show: ['par'] },
    { caption: R`cycle의 두 vertex를 잇는 두 길의 길이를 $a$와 $b$라 하자. 두 길이 병렬로 연결되므로 $R_{\mathrm{eff}}=\frac{ab}{a+b}$이다. 두 vertex가 이웃하면 $a=1,b=n-1$이므로 effective resistance는 $\frac{n-1}n$이다.`, show: ['cyc'] },
  ],
};
// F27: Thomson principle on the square with slider a = current on 12
const figThomson = {
  kind: 'plane', view: [-0.5, 5.0, -0.75, 1.85], axes: false, params: { a: 0.5 },
  controls: [{ type: 'slider', param: 'a', min: 0, max: 1, step: 0.05, value: 0.5, label: '직선 $12$의 전류 $a$' }],
  elements: [
    S('e12', [0, 1], [1.4, 1], { arrow: true, color: 'accent', width: 3, label: '$a=$ {{a}}', labelPos: 'n' }),
    S('e14', [0, 1], [0, 0], { arrow: true, color: 'blue', width: 2 }), S('e43', [0, 0], [1.4, 0], { arrow: true, color: 'blue', width: 2, label: '$1-a$', labelPos: 's' }), S('e32', [1.4, 0], [1.4, 1], { arrow: true, color: 'blue', width: 2 }),
    P('v1', [0, 1], '$1$', { labelPos: 'w' }), P('v2', [1.4, 1], '$2$', { labelPos: 'e' }), P('v3', [1.4, 0], '', {}), P('v4', [0, 0], '', {}),
    S('ax', [2.3, 0], [4.8, 0], { color: 'light', width: 1 }), S('ay', [2.3, 0], [2.3, 1.7], { color: 'light', width: 1 }),
    { type: 'parametric', id: 'en', x: '2.3+2.4*t', y: '0.5*(t^2+3*(1-t)^2)', t: [0, 1], color: 'primary', width: 2 },
    P('opt', [r3(2.3 + 2.4 * 0.75), r3(0.5 * 0.75)], R`$\tfrac34$`, { color: 'red', labelPos: 's' }),
    P('cur', ['2.3+2.4*a', '0.5*(a^2+3*(1-a)^2)'], '', { color: 'accent', size: 6 }),
    T('E', [3.55, 1.72], R`$\mathcal E(i)=a^2+3(1-a)^2=$ {{a^2+3*(1-a)^2}}`),
  ],
  frames: [
    { caption: R`단위 전류를 두 길로 나누어 보자. 직선으로 $a$만큼 보내면 우회로의 세 edge에는 각각 $1-a$만큼 흐른다.`, params: { a: 0.5 } },
    { caption: R`직선으로만 보내도, 두 길에 절반씩 나누어 보내도 에너지는 1이다.`, params: { a: 1 } },
    { caption: R`$a=\frac34$일 때 에너지가 가장 작다. 이때의 흐름이 실제 회로의 전류이고 최소 에너지는 $\frac34=R_{\mathrm{eff}}(1,2)$이다. 이것이 Thomson 원리다.`, params: { a: 0.75 }, highlight: { red: ['opt'] } },
  ],
};
const figDirichlet = {
  kind: 'graph', layout: 'given', aspect: 1.3,
  vertices: Object.entries({ 1: [0, 1], 2: [1, 1], 3: [1, 0], 4: [0, 0] }).map(([id, at]) => ({ id, at, label: `$${id}$` })),
  edges: [['1', '2'], ['1', '4'], ['4', '3'], ['3', '2']].map(([u, v]) => ({ id: `${u}${v}`, from: u, to: v })),
  vertexShape: 'dot',
  frames: [
    { caption: R`경계의 두 값 $\phi(1)=1$과 $\phi(2)=0$을 고정하고 나머지 전위를 조절해 $\mathcal E(\phi)=\sum(\phi(u)-\phi(v))^2$를 최소화한다.`, labels: { 1: '$1$', 2: '$0$', 3: '$?$', 4: '$?$' } },
    { caption: R`에너지가 최소일 때 각 내부 vertex의 전위는 이웃 전위의 평균과 같다. 따라서 $\phi(4)=\frac{1+\phi(3)}2$와 $\phi(3)=\frac{\phi(4)+0}2$를 연립하면 두 전위는 각각 $\frac23,\frac13$이다.`, labels: { 1: '$1$', 2: '$0$', 3: R`$\tfrac13$`, 4: R`$\tfrac23$` } },
    { caption: R`Dirichlet 원리에 따라 최소 에너지는 $1+3\cdot\frac19=\frac43=1/R_{\mathrm{eff}}$이다. 지금의 전위에 $\frac34$를 곱하면 앞 그림에서 구한 전위가 된다.`, labels: { 1: '$1$', 2: '$0$', 3: R`$\tfrac13$`, 4: R`$\tfrac23$`, 12: '$1$', 14: R`$\tfrac19$`, 43: R`$\tfrac19$`, 32: R`$\tfrac19$` }, highlight: { accent: ['12', '14', '43', '32'] } },
  ],
};

// F28: Kirchhoff
const figKirch = sqGraph({
  compare: true,
  frames: ['12', '23', '34', '41'].map(d => ({ caption: d === '12' ? '$12\\notin T$' : '$12\\in T$', style: delStyle(d), highlight: d === '12' ? [] : ['12'] })),
});
const reffTri = 2 / 3;
const figFoster = gGraph({
  vertexShape: 'circle',
  frames: [
    { caption: R`$G$의 모든 edge에서 conductance를 1로 두었다. 삼각형의 한 edge와 나머지 두 edge로 이루어진 길은 병렬이므로 $R_{\mathrm{eff}}=\frac23$이다.`, labels: { 12: R`$\tfrac23$`, 13: R`$\tfrac23$`, 23: R`$\tfrac23$` }, highlight: { accent: ['12', '13', '23'] } },
    { caption: R`다리 $34$의 양 끝점을 잇는 다른 길이 없으므로 $R_{\mathrm{eff}}=1$이다. 이 edge는 모든 spanning tree에 포함된다.`, labels: { 12: R`$\tfrac23$`, 13: R`$\tfrac23$`, 23: R`$\tfrac23$`, 34: '$1$' }, highlight: { red: ['34'] } },
    { caption: `확률을 모두 더한 값 $3\\cdot\\tfrac23+1=${3 * reffTri + 1}=|V|-1$은 spanning tree 하나에 들어가는 edge의 수와 같다.`, labels: { 12: R`$\tfrac23$`, 13: R`$\tfrac23$`, 23: R`$\tfrac23$`, 34: '$1$' } },
  ],
});
const figJacobi = {
  kind: 'formula',
  parts: [{ id: 'pr', tex: R`\Pr(e\in T)` }, '=', { id: 'd', tex: R`c_e\frac{\partial}{\partial c_e}\log\det L_r` }, '=', { id: 'q', tex: R`c_e\,\mathbf b'^T_eL_r^{-1}\mathbf b'_e` }, '=', { id: 'R', tex: R`c_eR_{\mathrm{eff}}(u,v)` }],
  frames: [
    { caption: R`spanning tree 열거식을 $c_e$에 대해 로그 미분하면 $e$을 포함하는 트리의 비율을 구할 수 있다.`, highlight: ['pr', 'd'] },
    { caption: R`Jacobi 공식을 적용하면 $\partial_x\log\det M=\operatorname{tr}(M^{-1}M')$이다. 여기서 $M'=\mathbf b'_e\mathbf b'^T_e$이다.`, highlight: ['d', 'q'] },
    { caption: R`$L_r^{-1}\mathbf b'_e$는 $u$로 단위 전류를 넣고 $v$로 뺄 때 뿌리의 전위를 0으로 정한 전위 벡터다. 두 단자 사이의 전위차가 $R_{\mathrm{eff}}$이다.`, highlight: ['q', 'R'] },
  ],
};

// sanity check: every numeric plane coordinate inside its view
function checkViews(figs) {
  const bad = [];
  for (const [name, f] of Object.entries(figs)) {
    if (f.kind !== 'plane' || !f.view) continue;
    const [x0, x1, y0, y1] = f.view;
    const chk = (p, w) => { if (Array.isArray(p) && typeof p[0] === 'number' && typeof p[1] === 'number' && (p[0] < x0 || p[0] > x1 || p[1] < y0 || p[1] > y1)) bad.push(`${name}:${w} ${p}`); };
    for (const el of f.elements) {
      chk(el.at, el.id); chk(el.from, el.id); chk(el.to, el.id); chk(el.center, el.id);
      (el.points || []).forEach(p => chk(p, el.id));
    }
  }
  if (bad.length) console.warn('outside view:\n ' + bad.join('\n '));
}
checkViews({ figAdj, figInc, figCn, figPn, figRay, figInter, figBip, figSym, figCurrent, figSeries, figThomson });

/* ───────────────────────── pages ───────────────────────── */
const pages1 = [
  { id: 'p-ch12-matrices', title: '그래프를 행렬로 적기',
    goal: '그래프와 adjacency matrix, incidence matrix, degree matrix, Laplacian matrix를 나란히 놓고 비교한다. 각 행렬에서 vertex와 edge가 어느 행과 열에 대응하는지 확인한다.',
    takeaway: 'adjacency matrix $A$에서는 두 vertex가 이웃하면 해당 성분이 1이다. signed incidence matrix $\\widetilde B$에서는 각 edge의 꼬리에 $-1$, 머리에 $+1$을 적는다. degree matrix $D$의 대각성분은 각 vertex의 degree다. Laplacian matrix는 $L=D-A$로 정의한다.',
    about: ['def-12.1', 'def-12.2', 'def-12.3', 'def-12.4'],
    blocks: [
      fig(figAdj, R`adjacency matrix의 $i$행에서 1이 적힌 열을 찾으면 vertex $i$의 이웃을 알 수 있다. 각 edge는 주대각선을 기준으로 대칭인 두 칸에 표시된다.`),
      st('def-12.1'),
      fig(figInc, R`incidence matrix의 한 열을 보면 edge의 꼬리($-1$)와 머리($+1$)를 알 수 있다. 한 행을 보면 해당 vertex에 어떤 edge가 닿는지 알 수 있다.`),
      st('def-12.2'),
      st('def-12.3'),
      fig(figLap, R`Laplacian matrix는 대각선에 degree, 이웃 자리에 $-1$을 둔 행렬이며 모든 행의 합이 0이다.`),
      st('def-12.4'),
      qn(R`위 그래프 $G$에서 $L$의 $4$행을 구하라.`, R`$d(4)=1$이고 유일한 이웃이 $3$이므로 구하는 행은 $(0,0,-1,1)$이다.`),
    ] },
  { id: 'p-ch12-eigen-on-vertices', title: 'eigenvector의 성분을 vertex에 적어 보기',
    goal: '벡터의 각 성분을 vertex에 적어 보자. $A\\mathbf x$의 각 성분이 이웃에 적힌 값의 합이라는 사실을 이용해 eigenvector인지 확인한다.',
    takeaway: 'adjacency matrix를 곱하면 $(A\\mathbf x)_i=\\sum_{j\\sim i}x_j$이다. 모든 vertex에서 이웃 값의 합이 자기 값의 $\\mu$배이고 $\\mathbf x\\ne0$이면 $\\mathbf x$는 eigenvalue $\\mu$에 대응하는 eigenvector다. Laplacian matrix $L$을 곱할 때는 자기 값에서 각 이웃의 값을 뺀 차이를 모두 더한다.',
    about: ['ex-12.6', 'thm-12.5', 'rem-ch12-spectra'],
    blocks: [
      fig(figP3, R`adjacency matrix $A$를 곱하면 각 vertex의 값이 이웃들의 값을 더한 결과로 바뀐다. 처음 벡터가 영벡터가 아니고 계산 결과가 처음 벡터의 상수배라면 처음 벡터는 eigenvector다.`),
      fig(figP3mat, R`행렬의 $i$행과 벡터의 내적이 그래프에서 vertex $i$의 이웃 합이다.`),
      st('ex-12.6', { layer: 'example' }),
      st('thm-12.5'),
      st('rem-ch12-spectra'),
      tf(R`$G$가 $d$-regular라면 $A$의 가장 큰 eigenvalue는 $d$이고 $L$의 가장 작은 eigenvalue는 0이다.`, 'O', R`상수 벡터에서 이웃 값의 합은 자기 값의 $d$배이므로 $\mu=d$이다. 또 $L=dI-A$에 따라 $d-d=0$이다.`),
    ] },
  { id: 'p-ch12-model-spectra', title: '네 가지 그래프의 스펙트럼 비교하기',
    goal: '$C_n$와 $P_n$에서는 파동 모양의 eigenvector를, $K_n$와 $K_{a,b}$에서는 각 부분에서 값이 일정한 벡터를 이용해 스펙트럼을 구한다.',
    takeaway: '$C_n$에서 파동 $\\cos(2\\pi jk/n)$에 대응하는 eigenvalue는 $\\mu=2\\cos(2\\pi j/n)$이다. $P_n$에서는 양 끝 바깥의 값이 0인 정상파 $\\sin(jk\\pi/(n+1))$를 쓴다. $K_n$의 eigenvalue는 $n-1$과 $-1$이고, $K_{a,b}$의 eigenvalue는 $\\pm\\sqrt{ab}$이고, 0의 중복도는 $a+b-2$이다.',
    about: ['ex-12.7'],
    blocks: [
      fig(figCn, R`cycle에서 각 vertex의 두 이웃 값을 더하면 자기 값의 $2\cos(2\pi j/n)$배가 된다. 따라서 이 파동은 eigenvector다. 그림의 순서대로 주파수가 높아질수록 eigenvalue는 작아진다.`),
      fig(figPn, R`길에서는 양 끝 밖에 값 0인 점을 두면 cycle과 같은 점화식이 성립한다. 그래서 eigenvector는 양 끝이 고정된 줄의 정상파다.`),
      fig(figKab, R`complete bipartite graph에서 각 부분의 값이 일정한 eigenvector로부터 eigenvalue $\pm\sqrt{ab}$를 얻는다. 각 부분의 값의 합이 0인 영벡터가 아닌 벡터는 eigenvalue 0에 대응한다.`),
      table(['그래프', 'adjacency spectrum', 'Laplacian spectrum'], [
        ['$P_n$', R`$2\cos\frac{j\pi}{n+1}$, $1\le j\le n$`, R`$2-2\cos\frac{j\pi}{n}$, $0\le j\le n-1$`],
        ['$C_n$', R`$2\cos\frac{2\pi j}{n}$, $0\le j\le n-1$`, R`$2-2\cos\frac{2\pi j}{n}$, $0\le j\le n-1$`],
        ['$K_n$', R`$n-1,\ (-1)^{(n-1)}$`, R`$0,\ n^{(n-1)}$`],
        ['$K_{a,b}$', R`$\pm\sqrt{ab},\ 0^{(a+b-2)}$`, R`$0,\ a+b,\ b^{(a-1)},\ a^{(b-1)}$`],
      ]),
      st('ex-12.7', { layer: 'rigor' }),
      qn(R`$K_4$에서 $(1,-1,0,0)$이 eigenvalue $-1$의 eigenvector임을 이웃 합으로 확인하라.`, R`vertex 1에서 이웃들의 합은 $-1+0+0=-1=(-1)\cdot1$이고, vertex 2에서는 $1+0+0=1=(-1)(-1)$이며, vertex 3과 4에서는 $1-1+0=0$이다. 모두 원래 값의 $-1$배다.`),
    ] },
  { id: 'p-ch12-quadratic-forms', title: '$\\widetilde B\\widetilde B^T=L$과 quadratic form',
    goal: 'signed incidence matrix에 그 전치행렬을 곱하면 Laplacian matrix가 된다. 이 행렬의 quadratic form이 edge 양 끝의 값의 차를 제곱해 모두 더한 값임을 확인하고, adjacency matrix의 quadratic form으로 edge를 세는 방법도 살펴본다.',
    takeaway: '$\\mathbf x^TL\\mathbf x=\\sum_{ij\\in E}(x_i-x_j)^2\\ge0$. $\\mathbf 1_{S_1}^TA\\mathbf 1_{S_2}=e_G(S_1,S_2)$.',
    about: ['prop-12.8', 'rem-ch12-psd', 'not-ch12-charvec', 'prop-12.9'],
    blocks: [
      fig(figQuad, R`$\mathbf x^TL\mathbf x$는 edge마다 양 끝 값의 차를 제곱해 더한 것이다. 그래서 음수가 될 수 없다.`),
      st('prop-12.8'),
      pf('prop-12.8', { figs: { s3: sf(figBBT) } }),
      st('rem-ch12-psd'),
      st('not-ch12-charvec'),
      fig(figES, R`$\mathbf 1_{S_1}^TA\mathbf 1_{S_2}$는 한 끝이 $S_1$, 다른 끝이 $S_2$에 있는 edge를 세는데, 두 끝이 모두 겹친 곳에 있는 edge는 두 번 센다.`),
      st('prop-12.9'),
      pf('prop-12.9', { figs: { s2: sf(figESmat) } }),
    ] },
  { id: 'p-ch12-rayleigh', title: 'Rayleigh quotient과 Courant–Fischer',
    goal: '벡터의 방향에 따라 Rayleigh quotient이 어떻게 변하는지 살펴보고 최댓값과 최솟값이 각각 어떤 eigenvalue인지 확인한다. 이어 Courant–Fischer 정리로 그 사이의 eigenvalue도 구한다.',
    takeaway: 'Rayleigh quotient은 eigenvalue들의 가중평균이다. $k$번째로 큰 eigenvalue를 구하려면 각 $k$차원 부분공간에서 Rayleigh quotient의 최솟값을 구한 뒤 그중 가장 큰 값을 택한다.',
    about: ['def-12.10', 'thm-12.11'],
    blocks: [
      fig(figRay, R`단위벡터를 돌리면 Rayleigh quotient이 가장 큰 eigenvalue와 가장 작은 eigenvalue 사이를 오가며, 극값은 eigenvector 방향에서 나온다.`),
      st('def-12.10'),
      st('thm-12.11'),
      pf('thm-12.11', { figs: { s2: sf(figCF) } }),
    ] },
];
const pages2 = [
  { id: 'p-ch12-spectral-radius', title: '가장 큰 eigenvalue $\\mu_1$은 왜 average degree와 maximum degree 사이에 있을까?',
    goal: '상수 벡터의 Rayleigh quotient으로 하한을, eigenvector에서 절댓값이 가장 큰 좌표로 상한을 구한다. 등호가 성립할 때 어떤 조건에서 regular graph가 되는지 살펴본다.',
    takeaway: '$d_{\\mathrm{av}}\\le\\mu_1\\le\\Delta$이다. 하한은 $\\mathbf 1$의 Rayleigh quotient으로 얻는다. 상한을 구할 때는 이웃 값의 합이 그 vertex의 degree와 최대 좌표의 곱을 넘지 않는다는 사실을 쓴다.',
    about: ['lem-12.12', 'lem-12.13', 'rem-ch12-spectral-radius'],
    blocks: [
      fig(figMu1, R`$\mu_1$의 eigenvector에서 값이 가장 큰 vertex를 보면, 이웃 합이 degree × 최대값을 넘을 수 없어 $\mu_1\le\Delta$이다.`),
      st('rem-ch12-spectral-radius'),
      st('lem-12.12'),
      pf('lem-12.12'),
      st('lem-12.13'),
      pf('lem-12.13', { figs: { s2: sf(figReg) } }),
    ] },
  { id: 'p-ch12-interlacing', title: 'vertex를 하나 지우면 eigenvalue는 어떻게 달라질까?',
    goal: 'Cauchy interlacing theorem을 $P_4\\to P_3$의 스펙트럼으로 보고, 가장 큰 eigenvalue가 subgraph에서 커지지 않음을 이해한다.',
    takeaway: '$\\alpha_1\\ge\\beta_1\\ge\\alpha_2\\ge\\cdots\\ge\\beta_{n-1}\\ge\\alpha_n$. 특히 $\\mu_1(G[S])\\le\\mu_1(G)$.',
    about: ['thm-12.14', 'rem-ch12-interlace-dav'],
    blocks: [
      fig(figInter, R`vertex 하나를 지운 뒤의 eigenvalue를 크기순으로 나열하면 각각 원래의 연속한 두 eigenvalue 사이에 놓인다. 양 끝값과 같을 수도 있다.`),
      fig(figInterMat, R`vertex를 지우는 것은 adjacency matrix에서 같은 번호의 행과 열을 지우는 것, 곧 주부분행렬을 취하는 것이다.`),
      st('thm-12.14'),
      pf('thm-12.14', { figs: { s2: sf(figInterPf) } }),
      st('rem-ch12-interlace-dav'),
    ] },
  { id: 'p-ch12-wilf-pf', title: 'Wilf의 chromatic number 상한 $\\chi\\le\\lfloor\\mu_1\\rfloor+1$과 Perron–Frobenius 정리',
    goal: 'greedy coloring의 상한에서 $\\Delta$를 $\\mu_1$로 바꾸는 Wilf의 논증을 살펴본다. 이어 connected graph에서 가장 큰 eigenvalue에 대응하는 eigenvector의 모든 좌표를 양수로 고를 수 있음을 알아본다.',
    takeaway: 'degree가 $\\lfloor\\mu_1\\rfloor$ 이하인 vertex를 지워도 interlacing theorem에 따라 가장 큰 eigenvalue는 원래의 $\\mu_1$을 넘지 않는다. 따라서 귀납법으로 $\\lfloor\\mu_1\\rfloor+1$색이면 충분하다. connected graph에서는 $\\mu_1$에 대응하는 eigenvector를 모든 좌표가 양수가 되도록 고를 수 있다.',
    about: ['thm-12.15', 'thm-12.16', 'rem-ch12-pf-converse'],
    blocks: [
      fig(figWilf, R`degree가 $\lfloor\mu_1\rfloor$ 이하인 vertex를 차례로 빼고 거꾸로 칠하면 $\lfloor\mu_1\rfloor+1$색으로 충분하다. degree 큰 vertex 하나가 $\Delta$를 키워도 $\mu_1$은 별로 커지지 않는다.`),
      st('thm-12.15'),
      pf('thm-12.15', { figs: { s2: sf(figInterMat) } }),
      fig(figPF, R`connected graph의 가장 큰 eigenvalue에는 모든 좌표가 양수인 eigenvector가 있다. 다른 eigenvalue에 대응하는 eigenvector는 이 벡터와 직교하므로 양수와 음수인 좌표를 모두 갖는다.`),
      st('thm-12.16'),
      st('rem-ch12-pf-converse', { layer: 'example' }),
    ] },
];
const pages3 = [
  { id: 'p-ch12-algebraic-connectivity', title: '$\\lambda_2>0$이면 왜 그래프가 연결되어 있을까?',
    goal: 'Laplacian matrix의 eigenvalue 0에 대응하는 벡터가 각 connected component에서 일정하다는 사실을 이용해 둘째 eigenvalue로 connectivity를 판정한다.',
    takeaway: '$L\\mathbf x=0$이 성립할 필요충분조건은 모든 edge에서 $x_i=x_j$인 것이다. 즉 각 connected component에서 값이 일정해야 한다. 따라서 eigenvalue 0의 중복도는 connected component의 수이고, $\\lambda_2>0$일 때 그리고 그때에만 그래프가 연결된다.',
    about: ['lem-12.17', 'def-ch12-algebraic-connectivity'],
    blocks: [
      fig(figConn, R`Laplacian의 0-eigenvector는 모든 edge에서 양 끝 값이 같은 벡터, 곧 성분마다 상수인 벡터이다.`),
      fig(figConnMat, R`disconnected graph의 Laplacian matrix는 성분별 block 대각이고, block마다 상수 벡터가 0-eigenvector를 준다.`),
      st('lem-12.17'),
      pf('lem-12.17'),
      st('def-ch12-algebraic-connectivity'),
    ] },
  { id: 'p-ch12-narrow-cut', title: '두 부분을 잇는 edge가 적을 때 $\\lambda_2$의 상한', layer: 'example',
    goal: 'vertex를 두 집합으로 나누고 각 집합에 서로 다른 상숫값을 주어 만든 시험 벡터로 $\\lambda_2$의 상한을 구한다.',
    takeaway: '상수 벡터에 직교하는 벡터 중 Rayleigh quotient의 최솟값이 $\\lambda_2$다. $S$ 안에는 $t$를, 밖에는 $-s$를 적은 벡터를 대입하면 $\\lambda_2\\le n\\,e(S,\\bar S)/(st)$이다.',
    about: ['rem-ch12-lambda2-min', 'ex-12.18', 'rem-ch12-cut-bound'],
    blocks: [
      fig(figBar, R`두 덩어리에 $+1$, $-1$을 주면 다리 하나만 quadratic form에 기여하므로 Rayleigh quotient이 작고, 따라서 $\lambda_2$가 작다.`),
      st('rem-ch12-lambda2-min'),
      st('ex-12.18'),
      st('rem-ch12-cut-bound'),
    ] },
  { id: 'p-ch12-walks', title: '$A^k$의 성분으로 walk의 수 구하기',
    goal: '그래프 위에서 walk를 하나씩 따라가며, $A^k$의 성분이 길이 $k$인 walk의 수와 같다는 것을 확인한다. 이어 trace가 eigenvalue의 $k$제곱을 모두 더한 값과 같다는 것을 살펴본다.',
    takeaway: '$(A^k)_{i,j}$는 $i$에서 $j$로 가는 길이 $k$인 walk의 수이다. 대각성분을 모두 더한 $\\operatorname{tr}A^k=\\sum\\mu_i^k$는 시작 vertex를 지정한 길이 $k$인 closed walk의 수이다.',
    about: ['prop-12.19', 'prop-12.20', 'rem-ch12-closed-walks'],
    blocks: [
      fig(figWalk, R`$1$에서 출발해 $2$에 도착하는 길이 3인 walk를 하나씩 따라가 보자. 그 개수는 $(A^3)_{1,2}$와 같다.`),
      fig(figWalkMat, R`$A$를 한 번 더 곱하면 지금까지 센 각 walk의 끝에서 한 걸음 더 갈 수 있는 경우를 모두 세게 된다.`),
      st('prop-12.19'),
      pf('prop-12.19'),
      st('prop-12.20'),
      pf('prop-12.20'),
      st('rem-ch12-closed-walks'),
    ] },
  { id: 'p-ch12-bipartite', title: 'bipartite graph의 스펙트럼은 왜 0을 중심으로 대칭일까?',
    goal: 'bipartite graph에서 한쪽 부분의 좌표만 부호를 바꾸면 부호가 반대인 eigenvalue를 얻는다. 역방향은 홀수 길이의 closed walk를 세어 증명한다.',
    takeaway: 'bipartite graph에서 eigenvector를 $(\\mathbf x,\\mathbf y)\\mapsto(\\mathbf x,-\\mathbf y)$와 같이 바꾸면 eigenvalue도 $\\mu\\leftrightarrow-\\mu$로 대응한다. 반대로 스펙트럼이 대칭이면 홀수 $k$에 대해 $\\operatorname{tr}A^k=0$이므로 odd cycle이 없다.',
    about: ['thm-12.21'],
    blocks: [
      fig(figBip, R`bipartite graph의 한쪽에서만 좌표의 부호를 바꾸자. 그쪽에서는 이웃 값의 합이 그대로이고, 반대쪽에서는 이웃 값의 합만 부호가 바뀐다. 따라서 eigenvalue $\mu$에 대응하는 벡터로부터 eigenvalue $-\mu$에 대응하는 벡터를 얻는다.`),
      fig(figSym, R`even cycle의 스펙트럼은 0에 대해 대칭이지만 odd cycle은 그렇지 않다.`),
      st('thm-12.21'),
      pf('thm-12.21', { figs: { s1: sf(figBipMat) } }),
    ] },
  { id: 'p-ch12-motzkin-straus', title: 'Motzkin–Straus 정리와 clique 위의 확률분포', layer: 'example',
    goal: 'vertex에 배분한 확률질량을 옮겨 가며 가장 큰 clique에 균등하게 나눌 때 $Q_G$가 최대가 됨을 보인다. 이어 Turán 상한을 구한다.',
    takeaway: '지지집합 안에 이웃하지 않는 두 vertex가 있으면 이웃들의 질량 합이 큰 쪽으로 질량을 옮겨도 $Q_G$가 줄지 않는다. 이 과정을 반복해 지지집합을 clique로 만들면 $\\max Q_G=\\frac12(1-\\frac1\\omega)$을 얻는다.',
    about: ['thm-12.22', 'rem-ch12-ms-turan'],
    blocks: [
      fig(figMS, R`이웃하지 않는 두 vertex 중 이웃들의 질량 합이 큰 쪽으로 질량을 모아도 $Q_G$는 줄지 않는다. 이 과정을 반복하면 질량이 clique 위에 모인다. 그 안에서는 균등하게 나눌 때 최댓값을 얻는다.`),
      st('thm-12.22'),
      pf('thm-12.22', { figs: { s2: sf(figMSmove), s4: sf(figMSpf) } }),
      st('rem-ch12-ms-turan', { layer: 'rigor' }),
    ] },
];
const pages4 = [
  { id: 'p-ch12-hoffman', title: 'Hoffman 상한: independence number와 가장 작은 eigenvalue',
    goal: '$\\alpha(G)\\le\\frac{-\\mu_nn}{d-\\mu_n}$을 $C_5$와 Petersen 그래프에서 확인한 뒤 시험 벡터 $\\mathbf 1_S-s\\mathbf 1$을 이용해 증명한다.',
    takeaway: 'independent set $S$에 대해 시험 벡터 $\\mathbf 1_S-\\frac{|S|}n\\mathbf 1$을 택한다. Laplacian matrix의 Rayleigh quotient은 $\\lambda_n$ 이하이므로 이를 정리하면 $|S|\\le n(1-\\bar d(S)/\\lambda_n)$을 얻는다.',
    about: ['thm-12.23', 'ex-12.24', 'not-ch12-dbar', 'thm-12.25'],
    blocks: [
      fig(figPet, R`Petersen 그래프에서 Hoffman 상한 4가 정확히 independence number와 같다.`),
      st('thm-12.23'),
      pf('thm-12.23'),
      efig(figC5H, R`$C_5$의 가장 작은 eigenvalue $-1.62$가 Hoffman 상한 $\sqrt5$를 주고, 정수로 내리면 $\alpha(C_5)=2$이다.`),
      st('ex-12.24', { layer: 'example' }),
      st('not-ch12-dbar'),
      st('thm-12.25'),
      pf('thm-12.25', { figs: { s2: sf(figGN) } }),
    ] },
  { id: 'p-ch12-hoffman-chromatic', title: 'Hoffman: $\\chi\\ge1+\\mu_1/(-\\mu_n)$',
    goal: '색 부류 순서로 놓은 adjacency matrix의 대각 block이 0이라는 것에서 chromatic number의 스펙트럼 하한을 얻는다.',
    takeaway: '$k$색으로 칠한 뒤 같은 색끼리 vertex를 모으면 $A$는 대각 block이 모두 0인 $k\\times k$ block 행렬이 된다. 따라서 $(k-1)\\mu_n+\\mu_1\\le0$이다.',
    about: ['thm-12.26', 'prop-12.27', 'lem-12.28'],
    blocks: [
      fig(figHofCol, R`적절한 색칠의 색 부류는 independent set이다.`),
      fig(figHofMat, R`같은 색의 vertex끼리 모으면 adjacency matrix의 대각 block이 모두 0이 된다. 이 성질을 이용하면 $(k-1)\mu_n+\mu_1\le0$을 얻는다.`),
      st('thm-12.26'),
      pf('thm-12.26'),
      st('prop-12.27', { layer: 'rigor' }),
      pf('prop-12.27', { figs: { s3: sf(figProp27) } }),
      st('lem-12.28', { layer: 'rigor' }),
      pf('lem-12.28'),
      qn(R`bipartite graph($k=2$)에서 이 정리는 무엇을 말하는가?`, R`$\chi=2\ge1+\mu_1/(-\mu_n)$이므로 $\mu_1\le-\mu_n$이다. bipartite graph의 스펙트럼은 0을 중심으로 대칭이어서 실제로 $\mu_1=-\mu_n$가 성립한다.`),
    ] },
  { id: 'p-ch12-matrix-tree', title: 'Matrix–Tree theorem',
    goal: '$C_4$의 spanning tree 네 개를 직접 그린다. Laplacian matrix에서 같은 번호의 행과 열을 하나씩 지운 뒤 행렬식을 구해 이 개수와 같은지 확인하고, 일반적인 경우를 증명한다.',
    takeaway: '$\\tau(G)=\\det L_i=\\frac1n\\prod_{j\\ge2}\\lambda_j$이다. $L_i=\\widetilde B_i\\widetilde B_i^T$에 Cauchy–Binet 공식을 적용하면 spanning tree에 해당하는 부분행렬의 행렬식은 $\\pm1$이고 cycle을 포함하면 0이다.',
    about: ['ex-12.29', 'rem-12.30', 'thm-12.31', 'rem-ch12-cayley'],
    blocks: [
      fig(figTrees, R`$C_4$에서 edge 하나를 지우면 길이 된다. 지울 edge를 고르는 방법이 네 가지이므로 spanning tree도 네 개다. 점선은 지운 edge를, 주황색은 edge $12$를 나타낸다.`),
      st('ex-12.29', { layer: 'example' }),
      fig(figL4, R`Laplacian matrix에서 같은 번호의 행과 열을 하나씩 지우면 남은 행렬의 행렬식은 4다. 직접 그려 본 spanning tree의 수와 일치한다.`),
      st('thm-12.31'),
      st('rem-12.30', { layer: 'rigor' }),
      pf('thm-12.31', { figs: { s2: sf(figCycleDep), s3: sf(figTreeOrient) } }),
      Object.assign(fig(figTreeMat, R`자식 순서로 놓은 트리의 incidence matrix block은 대각 성분 $\pm1$인 삼각행렬이라 행렬식이 $\pm1$이다.`), { layer: 'rigor' }),
      st('rem-ch12-cayley'),
      qn(R`$K_4$의 spanning tree는 몇 개인가? Laplacian eigenvalue로 계산하라.`, R`$K_4$의 Laplacian eigenvalue는 $0,4,4,4$이므로 $\tau=\frac14\cdot4^3=16=4^{4-2}$.`),
    ] },
  { id: 'p-ch12-weighted-trees', title: '가중 spanning tree 세기', layer: 'example',
    goal: 'edge에 conductance를 주면 같은 행렬식이 트리 무게의 합을 준다는 것을 $C_4$에서 확인한다.',
    takeaway: '$\\tau(G;c)=\\sum_T\\prod_{e\\in T}c_e=\\det L_r(G;c)$이다. incidence matrix에서 각 edge에 해당하는 열에 $\\sqrt{c_e}$를 곱하면 앞의 증명을 그대로 적용할 수 있다.',
    about: ['def-ch12-weighted', 'thm-12.32', 'ex-ch12-c4-weighted'],
    blocks: [
      fig(figWTrees, R`각 spanning tree의 무게는 그 트리에 속한 edge들의 conductance를 모두 곱한 값이다. 네 트리의 무게를 더하면 $\tau(C_4;c)$이다.`),
      st('def-ch12-weighted'),
      fig(figWL, R`weighted Laplacian matrix에서 같은 번호의 행과 열을 지우면 남은 행렬의 행렬식이 모든 spanning tree의 무게를 더한 값과 같다.`),
      st('thm-12.32'),
      pf('thm-12.32'),
      st('ex-ch12-c4-weighted'),
    ] },
];
const pages5 = [
  { id: 'p-ch12-electrical', title: 'electric circuit: 전위, 전류, effective resistance', layer: 'example',
    goal: 'Laplacian matrix를 전위 벡터에 곱하면 각 vertex에서 나가는 전류와 들어오는 전류의 차이를 구할 수 있다. 정사각형 회로에 단위 전류를 흘려 전위와 전류, effective resistance를 계산한다.',
    takeaway: '옴의 법칙에 따르면 $i(uv)=c_{uv}(\\phi(u)-\\phi(v))$이다. $(L\\phi)(v)$은 vertex $v$에서 나가는 전류의 합에서 들어오는 전류의 합을 뺀 값이다. $R_{\\mathrm{eff}}(s,t)$은 단위 전류를 흘릴 때 두 점 사이의 전위차다. 직렬에서는 저항을 더하고 병렬에서는 저항의 역수를 더한다.',
    about: ['def-ch12-electrical', 'def-12.33', 'ex-12.34', 'ex-12.35'],
    blocks: [
      fig(figCurrent, R`단위 전류는 저항이 작은 길로 더 많이 흐른다. 정사각형에서 $1\to2$의 effective resistance는 $\frac34$이다.`),
      st('def-ch12-electrical'),
      st('def-12.33'),
      fig(figSeries, R`직렬에서는 저항이, 병렬에서는 conductance가 더해진다.`),
      st('ex-12.34'),
      st('ex-12.35'),
    ] },
  { id: 'p-ch12-energy', title: 'Dirichlet 원리와 Thomson 원리에서 에너지가 최소가 되는 조건', layer: 'example',
    goal: '슬라이더로 흐름과 전위를 바꿔 보자. unit flow 중에서는 실제 전류가, 경계값이 같은 전위 중에서는 실제 전위가 에너지를 최소화한다는 사실을 확인한다.',
    takeaway: 'unit flow의 에너지 최솟값은 $R_{\\mathrm{eff}}$이고 양 끝의 전위를 1과 0으로 고정했을 때 전위 에너지의 최솟값은 $1/R_{\\mathrm{eff}}$이다. 두 경우 모두 교차항이 0이므로 최솟값에서 벗어난 만큼의 에너지가 따로 더해진다.',
    about: ['def-ch12-energy', 'thm-12.36', 'thm-12.37'],
    blocks: [
      fig(figThomson, R`unit flow를 바꾸어 가며 에너지를 계산하면 실제 회로에 흐르는 전류에서 최솟값을 얻는다. 이 최솟값은 effective resistance와 같다.`),
      st('def-ch12-energy'),
      st('thm-12.36'),
      pf('thm-12.36', { figs: { s2: sf(figDirichlet) } }),
      st('thm-12.37'),
    ] },
  { id: 'p-ch12-kirchhoff', title: 'random spanning tree와 effective resistance', layer: 'example',
    goal: 'random spanning tree가 특정 edge를 포함할 확률은 그 edge의 conductance와 양 끝점 사이의 effective resistance를 곱한 값이다. 이 Kirchhoff 공식을 정사각형과 $G$에서 확인한다.',
    takeaway: '각 edge에 대해 $\\Pr(e\\in T)=c_eR_{\\mathrm{eff}}(e)$이다. 모든 edge에 걸쳐 이 확률을 더하면 $n-1$이고, 다리는 모든 spanning tree에 포함되므로 확률이 1이다.',
    about: ['def-ch12-random-tree', 'ex-12.38', 'thm-12.39', 'rem-ch12-foster'],
    blocks: [
      fig(figKirch, R`정사각형의 네 spanning tree 중 셋이 edge $12$를 포함하므로 확률 $\frac34$인데, 이것은 $R_{\mathrm{eff}}(1,2)$와 같다.`),
      st('def-ch12-random-tree'),
      st('ex-12.38'),
      st('thm-12.39'),
      pf('thm-12.39', { figs: { s3: sf(figJacobi) } }),
      fig(figFoster, R`모든 edge에서 $c_eR_{\mathrm{eff}}(e)$를 더하면 spanning tree의 edge 수 $n-1$이 된다. 다리는 확률 1이다.`),
      st('rem-ch12-foster'),
    ] },
];

const unit = {
  schema: 'mq/unit@2', id: 'ch12', source: 'kim-gt', title: '12. Spectrum of graphs',
  summary: R`그래프를 adjacency matrix, incidence matrix, Laplacian matrix로 나타내고 각 vertex에 eigenvector의 성분을 적어 그 의미를 살펴본다. Rayleigh quotient과 Courant–Fischer 정리를 이용해 $d_{\mathrm{av}}\le\mu_1\le\Delta$과 interlacing theorem을 증명하고 Wilf의 chromatic number 상한 $\chi\le\lfloor\mu_1\rfloor+1$을 구한다. Laplacian matrix의 둘째 eigenvalue $\lambda_2$가 connectivity와 어떤 관계인지 알아보고, $A^k$로 walk의 수를 세어 bipartite graph의 스펙트럼이 대칭인 이유를 밝힌다. 이어 Motzkin–Straus 정리, Hoffman의 independence number 상한과 chromatic number 하한, Matrix–Tree theorem을 다룬다. 마지막으로 electric circuit의 에너지를 최소화하는 원리와 effective resistance를 배우고 Kirchhoff 공식으로 random spanning tree와의 관계를 살펴본다.`,
  origin: { kind: 'manual', createdAt: '2026-12-11', engine: 'claude-opus-5-5', notes: 'pipeline/manual/kim-gt-ch12.mjs' },
  covers: [{ loc: '§12.1–§12.12', pages: [133, 151] }],
  entities: E,
  parts: [
    { id: 'pt-ch12-matrices', title: '12.1 그래프 행렬과 스펙트럼', pages: pages1 },
    { id: 'pt-ch12-largest', title: '12.2–12.3 가장 큰 eigenvalue, 끼워넣기, 색칠', pages: pages2 },
    { id: 'pt-ch12-laplacian-walks', title: '12.4–12.7 Laplacian connectivity, walk, clique', pages: pages3 },
    { id: 'pt-ch12-hoffman-trees', title: '12.8–12.10 Hoffman 상한과 spanning tree', pages: pages4 },
    { id: 'pt-ch12-electrical', title: '12.11–12.12 electric circuit과 random spanning tree', pages: pages5 },
  ],
};
fs.writeFileSync(path.join(root, 'content/kim-gt/ch12.json'), JSON.stringify(unit, null, 1) + '\n');
console.log('wrote content/kim-gt/ch12.json —', E.length, 'entities,', [...pages1, ...pages2, ...pages3, ...pages4, ...pages5].length, 'pages');
console.log('numbers: G mu1', f2(Gmu1), 'perron', pv.join(','), 'mu2', f2(Geig[1].val), '| wilf mu1', f2(wmu), '| barbell l2', f2(bbL2), '| walks1→2 len3', w3.length, wk3[0][1], '| petersen min', f2(pet[9].val), 'ind', petInd.join(','));
