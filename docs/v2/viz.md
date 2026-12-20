# 시각화 규격 (`viz`) — 작성자용 참고서

그림은 `figure` 블록 안에 둔다(형식 전체는 `content-format.md`).

```json
{ "type": "figure", "id": "b3", "viz": { "kind": "graph", … }, "caption": "짧은 제목(선택)", "explains": "이 그림이 보여 주는 사실" }
```

엔진은 `app/viz/`이고 검사는 `shared/viz-spec.js`의 `validateViz`가 한다(`npm run validate`, `npm test`).
모든 종류의 동작하는 예시는 `app/viz/demo.html`에 있다(`npm run serve` → http://localhost:8080/app/viz/demo.html).
각 예시 아래에 검사 결과와 spec이 함께 표시되므로 **새 그림은 데모에서 가장 비슷한 것을 복사해 고치는 것이 가장 빠르다.**

---

## 1. 그림을 넣을지 판단

넣는다:
- 대상에 **모양이 있다**: 그래프, 배치, 영역, 사상의 그림, 곡면, 행렬의 구조, 도표.
- 논증이 **단계로 움직인다**: 구성 과정, 증가 경로 뒤집기, 소거, 도표 추적 → `frames`.
- **변형 전후**나 두 경우를 나란히 봐야 한다 → `compare`.
- 매개변수에 따라 **어떻게 변하는지**가 요점이다 → `controls`(슬라이더·토글).
- "임의의 예"로 감을 잡아야 한다(무작위 그래프·점집합) → `seed` + `reseed`.

넣지 않는다:
- 식 한 줄로 충분한 사실(그림이 식을 그대로 다시 쓰는 것뿐이면 생략).
- 장식, 제목 그림, "대략 이런 느낌" 그림.
- 그림이 틀리거나 오해를 부를 때(예: 일반적인 경우를 특수한 대칭 배치로 그려 특수성이 사실처럼 보이는 경우).

## 2. 그림이 사실을 말하게 하기

- `explains`에는 **그림이 보여 주는 명제**를 한 문장으로 쓴다(페이지가 그림 아래에 표시). "그림 1" 같은 설명 금지.
  예: "증가 경로 $P$가 있으면 $M\triangle P$는 크기가 1 큰 매칭이다."
- 프레임 `caption`은 **그 단계에서 보이는 관찰**이다. 증명 단계와 1:1로 맞추면 좋다.
- **강조는 그 사실에 관여하는 것에만.** 나머지는 그대로 두거나 `focus`로 흐린다. 한 프레임의 강조 색은 2개 이하.
- 색에 의미를 정해 일관되게: `accent`(지금 보는 것) · `blue`(비교 대상·두 번째 집합) · 기본 `primary`.
- 한 그림 = 한 사실. 두 사실이면 그림을 나눈다. 프레임은 보통 2~6개(20개 넘으면 경고).
- **좌표가 아니라 수학 데이터를 준다.** 볼록껍질·그래프 배치·3D 볼록다면체의 면·부등식 영역·이름 있는 그래프는 엔진이 계산한다.
  손으로 계산한 좌표는 틀리기 쉽다.
- 수식 라벨은 짧게(`$a_1$`, `$M$`). 긴 설명은 캡션·`explains`로.

## 3. 공통 규칙

### ID
- 형식: 영문·숫자로 시작, `영문 숫자 _ . : ' + -`, 48자 이내. 그림 안에서 유일.
- 프레임·집합·스타일은 **존재하는 ID만** 참조할 수 있다(오타는 오류).
- 자동 ID:

| 종류 | 자동 ID |
|---|---|
| graph 간선 | `"u-v"`(목록 순서 그대로), 같은 쌍이 또 나오면 `"u-v:2"`, `"u-v:3"` … `id`를 주면 그것 |
| graph 생성기 정점 | `"1"…"n"`, K_{m,n}은 `"a1"…`·`"b1"…`, star·wheel 중심 `"0"`, Petersen 바깥 1–5·안 6–10(i와 i+5가 바퀴살), hypercube는 비트열 `"010"`, grid는 `"r.c"` |
| plane `pointset` `S` | 점 `S.1`…`S.n`, 껍질 `S.hull` |
| space `polyhedron` `P` | 꼭짓점 `P.3`(또는 `names`의 이름), 모서리 `P.2-3`, 면 `P.1-2-3-4` — 번호(points 순서)를 오름차순으로 `-`로 잇는다 |
| matrix | 행 `r1`, 열 `c2`, 칸 `r1c2`(1부터), 블록은 그 `id` |
| cd 화살표 | `"from-to"`(중복이면 `:2`), `id`를 주면 그것 |

### `sets` — 이름 붙인 ID 묶음
```json
"sets": { "M": ["1-6", "2-7", "3-8"], "P": ["a3-b2", "a2-b2"] }
```
프레임에서 `"M"`처럼 쓰면 그 묶음 전체. 집합 안에 집합을 넣어도 된다.

### 색과 스타일
- 색 이름: `primary`(기본) `accent` `blue` `green` `red` `purple` `teal` `ink` `gray` `light`, 또는 `"#3E63A8"`.
- 스타일 필드(요소와 `frame.style`에서): `color` `fill`(true/false/"none"/색) `width`(px) `dash`(true, `"dot"`, `"4,3"`) `opacity`(0~1) `size`(점 반지름·글자 크기).

### 라벨 문자열
- graph·plane·space·캡션·조작 장치 라벨은 **마크다운 인라인**: `"$a_1$"`, `"기울기 $2a$"`.
- matrix 칸·cd 노드/화살표·formula는 **TeX 그대로**(`"\\alpha"`, `$` 없이). 칸에 `$`가 있으면 마크다운으로 처리.
- `{{식}}`은 현재 매개변수로 계산해 넣는다(소수 2자리): `"넓이 {{1+s}}"`, `"$x+y={{c}}$"`.

### 식(문자열 수)과 매개변수
좌표·반지름·정의역·생성기 인자 같은 **수 자리에는 수 또는 식 문자열**을 쓸 수 있다: `["cos(th)", "sin(th)"]`.
- 연산: `+ - * / ^`(또는 `**`) `( )`, 비교 `< <= > >= == !=`, 논리 `&& || !`. `2x`, `3pi`, `2(x+1)`처럼 수 바로 뒤 곱셈 생략 가능.
- 함수: `sin cos tan asin acos atan atan2 sinh cosh tanh asinh acosh atanh exp ln log log10 log2 sqrt cbrt abs sign
  floor ceil round trunc min max hypot pow mod clamp if(c,a,b) fact binom rad deg rnd(k)`. 상수 `pi e tau`.
- `rnd(k)`: seed로 정해지는 [0,1) 난수(k번째). "새 예제"를 누르면 바뀐다.
- 변수: 요소마다 정해진 것(`fn`의 `x`, `parametric`·`curve`의 `t`, `surface`의 `u v`, `field`·`region`의 `x y`) + 매개변수.
- 매개변수는 `params: {"a": 1}`로 선언하거나 슬라이더/토글이 선언한다. 이름은 영문 식별자, **예약어 금지**:
  `x y z t u v`, 상수·함수 이름.
- 속성 접근·문자열·대입·임의 함수 호출은 문법에 없다(검사에서 오류).
- 매개변수를 쓰는 종류: graph(생성기 인자·`at`), plane, space. matrix·cd·formula에는 없다.

## 4. 프레임·비교·조작

graph와 plane 그림에서 `autoplay: true`를 지정하면 자막이 화면에 들어왔을 때 한 번 재생한다. 모든 프레임에 짧은 자막이 필요하며 `compare`와 함께 쓰지 않는다. 연속한 프레임의 숫자 매개변수는 1.2초 동안 보간한다. 각 프레임의 `params`에 움직이는 변수를 모두 지정해야 앞뒤 이동과 다시 보기가 같은 결과를 낸다. 운영체제의 동작 줄이기가 켜져 있으면 정지 장면으로 시작하며, 사용자가 움직임을 선택할 수 있다.

### `frames` — 단계별 상태
각 프레임은 **기본 그림 위의 독립된 상태**다(앞 프레임의 효과가 누적되지 않는다). 뷰어는 ◀ k/N ▶과 그 프레임의 `caption`을 보여 준다
(키보드 ←/→도 동작).

| 키 | 의미 |
|---|---|
| `caption` | 그 단계의 설명(마크다운, `{{식}}` 가능) |
| `highlight` | `["id", …]` → accent 색 + 굵게. 색을 고르려면 `{"blue": ["…"], "accent": ["…"]}` |
| `focus` | 이것들만 선명하게, 나머지는 흐리게(강조된 것은 흐려지지 않음. graph에서 간선을 focus하면 끝점도 포함) |
| `dim` | 흐리게 |
| `hide` / `show` | 숨김 / 보이기. **기본 그림에서 `"hidden": true`인 요소를 나중 프레임에서 `show`로 등장**시킨다 |
| `labels` | `{"id": "새 라벨"}` — 그 프레임에서만 라벨 교체, `null`이면 라벨 숨김 |
| `style` | `{"id": {"color": "red", "width": 3, "dash": true}}` |
| `params` | (graph·plane·space) 그 프레임으로 갈 때 매개변수 값을 설정(슬라이더도 따라 움직임). 없으면 현재 값 유지 |
| `camera` | (space) 그 프레임으로 갈 때 시점 `{az, el}` |
| `rows` / `notes` | (matrix) 그 프레임의 행렬 전체(같은 크기) / 행 오른쪽 메모 |

```json
"frames": [
  { "caption": "매칭 $M$", "highlight": ["M"] },
  { "caption": "$M$-증가 경로 $P$", "focus": ["P"], "highlight": { "accent": ["M"], "blue": ["Pout"] } },
  { "caption": "$M\\triangle P$", "highlight": ["Pout"] }
]
```

### `compare` — 나란히 비교
`"compare": true`(프레임 2~4개 전부) 또는 `"compare": [0, 2]`. 프레임 대신 패널이 나란히 서고 각 패널 아래에 그 캡션이 붙는다.
전후 비교는 프레임별 `params`로: `{ "caption": "전", "params": {"s": 0} }, { "caption": "후", "params": {"s": 1} }`.

### `controls` — 조작 장치(최대 8개)
```json
"controls": [
  { "type": "slider", "param": "a", "min": -2, "max": 2, "step": 0.1, "value": 1, "label": "$a$" },
  { "type": "toggle", "param": "area", "label": "넓이 보기", "value": true },
  { "type": "toggle", "label": "정점 1 강조", "state": { "highlight": ["1"] } },
  { "type": "reseed", "label": "새 예제" }
]
```
- `slider`: 매개변수를 바꾸면 다시 계산해 그린다. 그림이 튀지 않도록 plane·space의 자동 보기 범위는 seed마다 고정되고,
  그래프 배치는 정점·간선 구조가 바뀔 때만 다시 계산된다(고정하려면 `view`를 적는다).
- `toggle` + `param`: 0/1 매개변수. 요소의 `"when": "area"`(식이 0이 아닐 때만 그림)과 함께 쓴다.
- `toggle` + `state`: 켜져 있는 동안 현재 프레임 위에 덧씌우는 상태(프레임 키 중 caption/params/camera 제외).
- `reseed`: seed를 바꿔 무작위 요소(생성기 `gnp`·`random_tree`·`random_bipartite`, `pointset.random`, `rnd()`, matrix `random`)를
  새로 뽑는다. 같은 seed → 같은 그림(재현 가능). graph·plane·space·matrix에서만.
- 끌 수 있는 점: plane `point`에 `"drag": true`, `at`의 성분 중 하나 이상이 매개변수 이름 그대로(`["a", "a^2"]`면 x로 `a`를 조작 —
  곡선 위로 제한된 점이 된다). 슬라이더가 있으면 그 범위·간격을 따른다.

---

## 5. 종류별 규격

### `graph` — 정점·간선
| 필드 | 값 |
|---|---|
| `vertices` | `["a", "b"]` 또는 `[{"id", "label", "at": [x,y], "hidden", "labelPos", 스타일}]`. 간선 끝점은 자동으로 정점이 된다 |
| `edges` | `[["a","b"], ["b","c","$e$"]]` 또는 `[{"id", "from", "to", "label", "directed", "bend": -3~3, "hidden", 스타일}]` |
| `generator` | `{"name": …, 인자}` — `complete{n}` `complete_bipartite{m,n}` `cycle{n}` `path{n}` `star{n}` `wheel{n}` `petersen` `hypercube{d}` `grid{rows,cols}` `gnp{n,p}` `random_tree{n}` `random_bipartite{m,n,p}`. 인자는 식 가능(`"n": "k"`). `vertices`/`edges`로 라벨·추가 간선을 덧붙일 수 있다 |
| `directed` | 화살표(간선별 `directed`로 덮어쓰기) |
| `layout` | `auto`(나무면 tree, 생성기는 고유 배치, 아니면 force) · `given`(모든 정점에 `at`) · `circle` · `bipartite`(`parts` 또는 자동 2-색칠) · `layered`(`layers`) · `tree`(`root`) · `grid`(`cols`) · `force`(seed로 결정적) |
| `parts` `layers` `root` `direction` `cols` | 배치 보조. `direction`: `TB BT LR RL` |
| `showIds` | 라벨 없는 정점에 ID 표시 |
| `vertexShape` | `circle`(라벨이 안에 들어감) · `dot`. 기본: 라벨이 모두 짧으면 circle |
| `aspect` `seed` `params` `controls` `frames` `compare` `sets` | 공통 |

평행 간선은 자동으로 휘고, 자기 고리도 그린다. 강조된 것은 맨 위에 그린다.
```json
{ "kind": "graph", "generator": { "name": "petersen" }, "showIds": true,
  "sets": { "M": ["1-6", "2-7", "3-8", "4-9", "5-10"] },
  "frames": [ { "caption": "Petersen 그래프" }, { "caption": "완전 매칭 $M$", "highlight": ["M"] }, { "caption": "$G-M$", "hide": ["M"] } ] }
```

### `plane` — 2D 기하·함수·영역·복소평면
| 필드 | 값 |
|---|---|
| `view` | `[xmin, xmax, ymin, ymax]`. 없으면 내용에 맞춤(함수·벡터장이 있으면 적어 두는 것이 안전) |
| `equal` | 가로세로 같은 축척(기본 true; 함수 그래프는 보통 false) |
| `axes` | `true` 또는 `{"x": "$x$", "y": "$y$"}`. fn·field·parametric·region-between·complex면 기본으로 켜짐 |
| `grid` `ticks` `complex` | 격자(true 또는 간격) · 눈금 숫자 · 복소평면(Re/Im, 눈금에 i) |
| `elements` | 아래 요소 배열(그린 순서 = 배열 순서, 강조된 것은 맨 위) |

좌표는 `[x, y]`(수·식) 또는 **점 ID 문자열**(`"P"`, `"S.3"`). 공통 요소 필드: `type id hidden when label labelPos` + 스타일.

| `type` | 필드 |
|---|---|
| `point` | `at`, `hollow`, `drag` |
| `segment` / `vector` | `from`(vector 기본 원점), `to`, `arrow`(segment) |
| `line` | `through: [A, B]` · `point` + `dir` · `normal: [a,b]` + `offset: c` (ax+by=c) |
| `ray` | `from` + `through` 또는 `dir` |
| `polygon` `polyline` `curve` | `points`; `curve`는 매끄럽게(`closed`, `arrow`) |
| `hull` | `points`의 볼록껍질(엔진 계산) |
| `circle` | `center` + `r` 또는 `through` |
| `arc` | `center r start end`(도), `sector`, `arrow` |
| `angle` | `at from to`(세 점), `r`(px), `right`(직각 표시) |
| `fn` | `y: "x^2-1"`, `domain`, `samples` |
| `parametric` | `x y` (t의 식), `t: [t0, t1]`, `arrow`(가운데 방향 표시) |
| `field` | `dx dy`(x,y의 식), `step`, `normalize`(기본 true) |
| `region` | `ineqs: [[a,b,c], …]`(각각 ax+by≤c, 교집합 다각형을 엔진이 계산) 또는 `between: ["하한식", "상한식"]` + `domain` |
| `pointset` | `points` 또는 `random: {"n", "box": [x0,x1,y0,y1]}`, `hull`(껍질 꼭짓점은 진하게, 나머지 회색), `labels` |
| `label` | `at`, `text` |

```json
{ "kind": "plane", "view": [-3, 3, -1.2, 6], "axes": { "x": "$x$", "y": "$y$" }, "grid": true,
  "params": { "a": 1 }, "controls": [{ "type": "slider", "param": "a", "min": -2.4, "max": 2.4, "step": 0.1, "label": "$a$" }],
  "elements": [
    { "type": "fn", "y": "x^2", "label": "$y=x^2$" },
    { "type": "line", "point": ["a", "a^2"], "dir": [1, "2*a"], "color": "accent", "label": "기울기 $2a={{2*a}}$" },
    { "type": "point", "id": "P", "at": ["a", "a^2"], "drag": true, "label": "$P$" } ] }
```

### `space` — 3D (z가 위)
| 필드 | 값 |
|---|---|
| `camera` | `{"az": 30, "el": 20, "perspective": false, "zoom": 1}` (도) |
| `rotate` | 끌어서 돌리기(기본 true; 터치는 좌우 회전만, 세로 스크롤은 페이지로) |
| `views` | 고정 시점 버튼 `[{"label": "위에서", "az": 30, "el": 89}]` (↺ 버튼은 처음 시점) |
| `axes` | `true` 또는 `{"x","y","z": 라벨, "length"}` |

| `type` | 필드 |
|---|---|
| `point` | `at: [x,y,z]` |
| `segment` / `vector` | `from`, `to`, `arrow` |
| `polygon` | `points`(평면 다각형) |
| `polyhedron` | `points` → **3D 볼록껍질**(면·모서리 계산, 뒤쪽 모서리 점선), `names`(꼭짓점 이름), `labels`(true 또는 배열), `vertices`(false면 점 숨김) |
| `curve` | `points` 또는 `x y z` (t의 식) + `t`, `closed`, `arrow` |
| `surface` | `x y z` (u, v의 식), `u v` 범위, `grid: [nu, nv]`(기본 22), `mesh` |
| `label` | `at`, `text` |

```json
{ "kind": "space", "elements": [{ "type": "polyhedron", "id": "C", "labels": true,
    "points": [[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]] }],
  "frames": [ { "caption": "정육면체" }, { "caption": "면 하나", "highlight": ["C.1-2-3-4"] },
              { "caption": "모서리 하나", "highlight": ["C.2-3"], "camera": { "az": 60, "el": 25 } } ] }
```

### `matrix` — 행렬·표
| 필드 | 값 |
|---|---|
| `rows` | `[[1, 2], ["a", "\\frac12"]]` (칸은 수 또는 TeX) — 또는 `random: {"rows", "cols", "min", "max"}`(정수, reseed) |
| `brackets` | `"("`(기본) `"["` `"\|"` `"none"`(grid면 기본 none) |
| `rowLabels` `colLabels` | 행·열 머리글(TeX) |
| `rowNotes` | 행 오른쪽 메모(TeX, `null` 가능) — 행 연산 표기 |
| `augment` | k → k열 뒤에 세로줄(확대행렬) |
| `left` `right` | 행렬 양옆 TeX(`"\\det"`, `"= 2"`) |
| `blocks` | `[{"id", "rows": [i0, i1], "cols": [j0, j1], "label", "color"}]`(1부터, 양끝 포함) — 강조·스타일될 때만 테두리 표시 |
| `grid` | 표 모양(칸 테두리) |

```json
{ "kind": "matrix", "rows": [[1,2,1,4],[2,5,3,11],[1,3,4,10]], "augment": 3, "brackets": "[", "rowLabels": ["R_1","R_2","R_3"],
  "frames": [ { "caption": "1열 피벗", "highlight": ["r1c1"] },
              { "caption": "피벗 아래를 0으로", "rows": [[1,2,1,4],[0,1,1,3],[0,1,3,6]], "notes": [null, "R_2-2R_1", "R_3-R_1"],
                "highlight": { "accent": ["r2c1", "r3c1"] } } ] }
```

### `cd` — 가환도표·완전열
| 필드 | 값 |
|---|---|
| `nodes` | `[{"id", "at": [열, 행], "label"(TeX, 기본 id), "hidden", "color"}]` — 행은 아래로 증가 |
| `arrows` | `[{"id", "from", "to", "label", "swap", "pos": 0~1, "line": solid\|dashed\|dotted\|double\|none, "head": arrow\|two\|harpoon\|none, "tail": none\|hook\|hook-\|mapsto\|tail, "bend": ±80(도), "shift": ±4(평행 화살표), "hidden", "color", "width", "opacity"}]` |
| `spacing` | `[가로, 세로]` px(기본 `[120, 86]`) |

단사 `"tail": "hook"`, 전사 `"head": "two"`, 유일 존재 `"line": "dashed"`, 같음 `"line": "double", "head": "none"`, 원소 대응 `"tail": "mapsto"`.
```json
{ "kind": "cd", "nodes": [{ "id": "Z", "at": [1, 0] }, { "id": "A", "at": [0, 1] }, { "id": "P", "at": [1, 1], "label": "A\\times B" }, { "id": "B", "at": [2, 1] }],
  "arrows": [{ "id": "h", "from": "Z", "to": "P", "label": "\\exists!\\,h", "line": "dashed" },
             { "id": "p1", "from": "P", "to": "A", "label": "p_1" }, { "id": "p2", "from": "P", "to": "B", "label": "p_2", "swap": true },
             { "id": "f", "from": "Z", "to": "A", "label": "f", "bend": -20, "swap": true }, { "id": "g", "from": "Z", "to": "B", "label": "g", "bend": 20 }],
  "frames": [{ "caption": "곱" }, { "caption": "$p_1h=f$", "highlight": ["h", "p1", "f"] }] }
```

### `formula` — 식의 부분 강조
`parts`: TeX 문자열 또는 `{"id", "tex"}`, `display`(기본 true). 프레임 `labels`로 부분의 TeX를 바꿀 수 있다(식의 변형 과정).
```json
{ "kind": "formula", "parts": [{ "id": "lhs", "tex": "(a+b)^2" }, "=", { "id": "t1", "tex": "a^2" }, "+", { "id": "t2", "tex": "2ab" }, "+", { "id": "t3", "tex": "b^2" }],
  "frames": [{ "caption": "전개" }, { "caption": "가운데 항", "highlight": ["t2"], "focus": ["t2", "lhs"] }] }
```

### `legacy` — V1 그림
V1 `visualization` 객체를 `{"kind": "legacy", …}`로 감싼 것(마이그레이션이 자동으로 만든다). **새 그림에는 쓰지 않는다.**
V1 렌더러를 그대로 쓰며(9종: zonotope_2d, hyperplane_arrangement_2d, convex_hull_2d, vectors_2d, custom_2d,
identification_polygon_2d, complex_2d, torus_2d, cylinder_2d) 알 수 없는 필드는 경고만 한다.

### `sandbox` — 직접 쓰는 코드(최후의 수단)
위 종류로 표현할 수 없을 때만. 필드: `code`(JS, 20000자 이하·12000자 넘으면 경고), `height`(처음 높이 80~1200, 이후 내용에 맞춰 자동),
`params`(→ `mq.params`), `seed`(→ `mq.seed`), `title`.

격리: 코드는 `app/viz/sandbox.html` 안에서만 돈다 — `<iframe sandbox="allow-scripts">`(allow-same-origin 없음 → 별도 출처),
그 페이지 자신의 CSP(`connect-src 'none'`, 이미지·프레임·워커 금지, 스크립트·스타일·글꼴은 고정된 KaTeX 경로만).
저장소·쿠키·부모 페이지·네트워크에 접근할 수 없고, 직접 열거나 sandbox 속성 없이 넣으면 아무것도 실행하지 않는다.
검사는 `fetch XMLHttpRequest WebSocket localStorage document.cookie parent. top.location opener …`가 보이면 오류로 막는다.

`mq` API:
```js
mq.params, mq.seed, mq.colors            // {primary, accent, blue, green, red, purple, teal, ink, gray, light}
mq.rng(seed) / mq.random                 // {random(), range(a,b), int(a,b), pick(arr), shuffle(arr)} — 결정적
const S = mq.svg(w, h, { view: [x0, x1, y0, y1], margin: 16, equal: true })   // 수학 좌표(y 위로)
S.line(x1,y1,x2,y2,attrs) S.circle(x,y,rPx,attrs) S.rect(x,y,w,h,attrs) S.polygon(pts) S.polyline(pts) S.path(d)
S.arrow(x1,y1,x2,y2,attrs) S.text(x,y,str,attrs) S.label(x,y,"$\\alpha$",{color,size}) S.group() S.clear()
S.x(x) S.y(y) S.map([x,y]) S.toWorld(px,py) S.el                         // 좌표 변환·원소
const C = mq.canvas(w, h)                // {ctx, width, height} (고해상도 처리됨)
mq.slider({label, min, max, step, value, oninput(v)})  mq.button(label, fn)  mq.toggle(label, value, fn(on))
mq.stepper(n, onStep(k), captions)       // ◀ k/n ▶ + 단계 캡션
mq.text("설명 $x^2$")  mq.math(el, "…$…$…")  mq.tex(el, "\\int", display)  mq.resize()
```
```js
var S = mq.svg(360, 360, { view: [0, 1, 0, 1] }), n = 400;
function draw() { S.clear(); var r = mq.rng(mq.seed);
  for (var i = 0; i < n; i++) { var x = r.random(), y = r.random(); S.circle(x, y, 2, { fill: x*x + y*y <= 1 ? mq.colors.primary : mq.colors.light }); } }
mq.slider({ label: '점 $n$', min: 50, max: 3000, step: 50, value: n, oninput: function (v) { n = v; draw(); } });
draw();
```
샌드박스 그림에는 엔진의 프레임·강조·검사(ID, 식)가 적용되지 않는다. 오류는 그림 자리에 표시된다.

---

## 6. 한도

| 항목 | 한도 |
|---|---|
| frames | 40 (20 넘으면 경고) |
| controls | 8 넘으면 경고 |
| plane/space elements | 600 |
| graph | 정점 400, 간선 2000 |
| matrix 칸 | 400 |
| fn/parametric/curve samples | 2000 |
| surface grid | 각 방향 60 |
| 식 길이 | 1000자 |
| sandbox code | 20000자 |

## 7. 엔진 API(뷰어·도구용)

```js
import { mountViz, renderFrame, VIZ_KINDS } from './app/viz/index.js';
const ctl = mountViz(hostEl, spec, { onFrame(k) {} });  // → { destroy(), goTo(k), frame }
renderFrame(spec, k, { params, toggles, reseeds })     // 순수 함수(DOM 없음): 종류 렌더러 출력 {W,H,svg,labels} | {html}
import { validateViz, vizIds, vizStrings } from './shared/viz-spec.js';
validateViz(viz, { path: 'viz', strict: true })        // → [{level: 'error'|'warn', path, msg}]
```
`mountViz`는 `viz.caption`을 그리지 않는다(캡션·`explains`는 페이지 몫).
