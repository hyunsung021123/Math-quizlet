# V2 콘텐츠 형식 (mq@2)

이 문서는 **사람과 AI 모두를 위한 규격서**다. 생성 파이프라인의 프롬프트가 이 문서를 그대로 첨부한다. 검증기
`shared/schema.js`가 이 규격의 기계적 정본이며, 둘이 어긋나면 검증기를 기준으로 이 문서를 고친다.

규격은 **도구**만 정의한다. 페이지를 몇 장 쓸지, 어떤 순서로 가르칠지, 예제부터 시작할지 정의부터 시작할지는 정하지
않는다 — 그것은 자료를 분석한 작성자(AI)가 정한다.

## 1. 파일

| 파일 | schema 값 | 설명 |
|---|---|---|
| `content/library.json` | `mq/library@2` | 자료 목록 |
| `content/<source>/source.json` | `mq/source@2` | 자료 하나의 메타데이터와 unit 목록 |
| `content/<source>/<unit>.json` | `mq/unit@2` | 학습 단위 하나(보통 한 챕터) |
| `content/<source>/index.json` | `mq/index@2` | **생성물**(`npm run build-index`). 손으로 고치지 않는다 |

### ID 규칙
- source·unit ID: `^[a-z0-9][a-z0-9-]*$` (예: `diestel`, `ch2`)
- entity·page ID: `^[a-z][a-z0-9._-]*$`, **source 전체에서 유일**(entity와 page가 같은 이름공간을 나눠 쓴다).
  권장 형태: entity는 `def-2.1.1`, `thm-2.1.1`, `lem-...`, `prop-...`, `cor-...`, `ex-...`(원문 번호가 있으면 그대로),
  page는 `p-<unit>-<짧은-설명>`(예: `p-ch2-konig-small-cases`).
- block ID: `^[a-z0-9][a-z0-9._-]*$`, 페이지 안에서 유일. 비워 두면 `tools/validate.mjs --fix`가 채운다. 한 번 정해지면 바꾸지 않는다.
- proof step ID: `^[a-z0-9][a-z0-9._-]*$`, entity 안에서 유일(예: `s1`, `s2`, `s2a`).

## 2. library.json

```json
{ "schema": "mq/library@2",
  "sources": [ { "id": "diestel", "title": "Graph Theory", "authors": ["Reinhard Diestel"],
                 "kind": "book", "group": "전공서" } ] }
```
`kind`: `book | paper | notes | exam`. `group`(선택)은 자료 선택 메뉴의 묶음 이름.

## 3. source.json

```json
{ "schema": "mq/source@2", "id": "diestel", "title": "Graph Theory", "authors": ["Reinhard Diestel"],
  "kind": "book", "edition": "6th", "fields": ["graph theory"], "lang": "ko",
  "units": [ { "id": "ch2", "title": "2. Matching, Covering and Packing", "file": "ch2.json", "status": "complete" } ] }
```
`status`: `complete | partial | draft`.

## 4. unit 파일

```json
{
  "schema": "mq/unit@2",
  "id": "ch2", "source": "diestel",
  "title": "2. Matching, Covering and Packing",
  "summary": "이 단원을 마치면 … (md)",
  "origin": { "kind": "v2", "createdAt": "2026-12-09", "engine": "claude-opus-5-5", "reviewedAt": "…" },
  "covers": [ { "loc": "§2.1", "pages": [33, 40] } ],
  "entities": [ /* Entity */ ],
  "parts":    [ { "id": "pt-2.1", "title": "2.1 Matching in bipartite graphs", "summary": "(선택, md)", "pages": [ /* Page */ ] } ]
}
```
- `origin.kind`: `v2 | v1-migrated | manual`.
- `covers`(선택): 이 unit이 다루는 원문 범위. 커버리지 검사에 쓴다.

## 5. Entity — 원문의 수학적 사실

```json
{ "id": "thm-2.1.1", "kind": "theorem", "label": "Theorem 2.1.1", "name": "König 1931",
  "statement": "이분그래프 $G$에서 매칭의 최대 크기는 정점 덮개의 최소 크기와 같다.",
  "proof": { "steps": [
      { "id": "s1", "md": "…", "why": "(선택) 이 단계가 필요한 이유 / 쓰인 가정" } ] },
  "uses": ["def-2.1.a"],
  "source": { "loc": "§2.1", "page": 36 } }
```
- `kind`: `definition | theorem | lemma | proposition | corollary | example | remark | notation | conjecture | axiom | exercise`
- `statement`는 **원문에 충실한 엄밀한 진술**이다(번역은 하되 내용을 바꾸지 않는다). 쉬운 말 풀이는 page에 쓴다.
- `proof.steps`는 **빠짐없는 엄밀한 증명**이다. 원문이 생략한 단계는 채워 넣되 원문의 논증 구조를 따른다. 원문에 증명이
  없으면(정의, 다른 곳 인용 등) `proof`를 생략한다. 원문이 증명을 다른 곳에 미루면 `proof` 대신 `notes`에 그 사실을 적는다.
- `uses`: 이 진술·증명이 기대는 다른 entity(같은 source 안, 다른 unit도 가능).
- `notes`(선택, md): 원문 밖의 짧은 주석.
- entity는 튜터 보충이나 패치로 바뀌지 않는다(설계 문서 §7).

## 6. Page — 하나의 사고 단계

```json
{ "id": "p-ch2-konig-small-cases",
  "title": "작은 이분그래프에서 매칭과 덮개 비교하기",
  "goal": "매칭의 크기가 덮개의 크기를 넘을 수 없다는 관찰과, 등호가 실제로 성립하는 예를 본다.",
  "takeaway": "모든 매칭 간선은 덮개의 서로 다른 정점을 쓴다 ⇒ $\\nu(G) \\le \\tau(G)$.",
  "layer": "core",
  "about": ["thm-2.1.1"],
  "blocks": [ /* Block */ ] }
```
- `goal`: 이 페이지가 학습자의 사고에서 **하는 일**(한두 문장). 튜터 맥락과 내비게이션에 쓴다.
- `takeaway`: 복습 요약 화면에 뜨는 한 줄. 페이지를 다시 읽지 않아도 핵심이 떠오르게.
- `layer`: `core | example | rigor`(기본 `core`). 훑기 모드에서는 `core` 페이지만 순서에 들어간다.
- `about`: 이 페이지가 주로 다루는 entity ID들.

## 7. Block — 도구

모든 블록 공통: `type`(필수), `id`(권장), `layer`(선택, 기본 `core`).
`layer`가 `example`인 블록은 훑기 모드에서, `rigor`인 블록은 훑기·학습 모드에서 **접힌 채**(한 번 눌러 펼침) 나온다.

| type | 필드 | 용도 |
|---|---|---|
| `text` | `md` | 본문 |
| `box` | `tone`, `title?`, `md`, `collapsed?`, `waypoint?` | 강조 상자. `tone`은 `intuition`(직관) `example`(예) `observation`(관찰) `warning`(흔한 오해·주의) `question`(생각해 볼 물음) `note`(참고) `summary`(정리) `idea`(증명 아이디어) 중 하나. `collapsed:true`이면 제목을 눌러 펼친다. 긴 증명에서 `waypoint`에 짧은 단계 이름을 적으면 페이지 상단에 해당 상자로 이동하는 버튼이 생긴다. |
| `statement` | `ref`, `show?` | entity의 진술 상자. `show:"full"`이면 증명 단계도 함께(증명 부분은 rigor 층으로 접힘) |
| `proof` | `ref?`, `steps?`, `notes?`, `figs?`, `title?` | 증명 단계. `ref`가 있으면 `steps`는 그 entity의 **step ID 배열**(생략 시 전체)이고 `notes:{stepId: md}`로 단계별 해설을, `figs:{stepId: {viz, caption?}}`로 그 단계 안에 그림(단계별 프레임 가능)을 단다. 증명·예시도 그림으로 보여 줄 수 있으면 그림을 단다. `ref`가 없으면 `steps`는 `[{id?, md, why?}]` 인라인 단계(페이지 안의 작은 주장·계산) |
| `figure` | `viz`, `caption?`, `explains` | 시각화. `explains`: **이 그림이 보여 주는 수학적 사실과, 그것이 지금 논증에서 쓰이는 방식**(V2 콘텐츠 필수). `viz` 규격은 `viz.md` |
| `question` | `kind`, `prompt`, `hint?`, `answer`, `key?` | 자기 점검. `kind`: `open | truefalse`. `truefalse`면 `key`: `"O" | "X"` |
| `table` | `head?`, `rows`, `caption?` | 표. 셀은 md 문자열 |
| `supplement` | `origin`, `status`, `md`, `question?`, `createdAt?` | 보충. `origin`: `tutor | editor`, `status`: `unverified | verified`. 파이프라인 반영분만 파일에 들어간다 |

## 8. md — 서술 문자열 형식

모든 `md`·`statement`·`title`·`goal`·`takeaway`·`caption`·`explains`·`prompt`·`answer` 등 서술 문자열은 아래 방언을 쓴다.
**HTML은 쓸 수 없다**(그대로 문자로 보인다).

- 문단: 빈 줄로 구분. 한 줄 바꿈은 줄바꿈으로 보인다.
- 목록: 줄 맨 앞 `- ` 또는 `1. `.
- 강조: `**굵게**`, `*기울임*`.
- 수식: 인라인 `$...$`, 별행 `$$...$$`(KaTeX). JSON 문자열 안에서는 백슬래시를 두 번(`\\mathbb{R}`) 써야 한다.
  달러 기호 자체는 `\$`.
- 참조: `[[thm-2.1.1]]`(entity의 label/이름으로 표시), `[[thm-2.1.1|König 정리]]`(표시 문구 지정), 다른 자료는
  `[[hatcher:thm-2.13]]`. page ID도 참조할 수 있다. **해석되지 않는 참조는 검증 오류다.**

## 9. 검증 등급

- **오류**(게시 불가): 스키마 위반, ID 형식·중복, 해석되지 않는 참조, 존재하지 않는 step ID, 깨진 수식 구분자,
  KaTeX 파싱 실패(도구에서), 시각화 스펙 위반, V2 콘텐츠의 figure에 `explains` 없음.
- **경고**: 페이지 학습 부담 과다(본문 글자 수 기준), `about`가 비어 있는 페이지, 어느 페이지에서도 다뤄지지 않는 entity,
  `takeaway` 없음, 원문 `covers` 누락 등. 경고는 검토 단계가 판단한다.
