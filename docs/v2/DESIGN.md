# Math-quizlet V2 — 설계 문서

> 이 문서는 「Math-quizlet V2 개편 기획안」을 실제 아키텍처로 옮긴 결정 기록이다. 기획안의 절 번호를 `§`로
> 인용한다. 진행 상황과 남은 일은 [`ROADMAP.md`](ROADMAP.md), 콘텐츠 형식의 정확한 규격은
> [`content-format.md`](content-format.md), 시각화 규격은 [`viz.md`](viz.md), 튜터 백엔드 조사는
> [`tutor.md`](tutor.md)에 있다.

## 0. 한 문단 요약

V1은 "소단원 하나 → 고정 3단계(큰 그림·엄밀한 논리·체크포인트) JSON → 카드 한 장 = 정리 하나"였다. V2는
**(1) 원문의 정의·정리·증명(entity)과 (2) 그것을 가르치는 사고 단계(page)를 분리**한다. entity는 원문에 충실한
수학적 사실로 보호되고 안정적인 ID를 가진다. page는 AI가 자료마다 자유롭게 설계하는 학습 단위이고, 정해진 도구
(블록 타입)만 엄격히 검증한다. 뷰어는 같은 콘텐츠를 깊이(훑기·학습·정독)에 따라 다르게 펼치고, 텍스트나 수식을
선택하면 학습 맥락을 실어 AI 튜터에게 물을 수 있다. 쓸모 있는 답은 페이지의 "보충"으로 저장되고, 검증을 거쳐
원본 콘텐츠에 합쳐진다.

## 1. 설계 원칙 (기획안 §3을 코드 규칙으로)

| 기획안 원칙 | 코드에서의 규칙 |
|---|---|
| 규격은 엄격하게 | `shared/schema.js`가 모든 콘텐츠를 검증한다(필드·타입·ID 유일성·상호참조 해석·수식 파싱·시각화 스펙). 오류가 있으면 게시하지 않는다. |
| 교육 방식은 자유롭게 | 스키마는 **도구(블록 타입)** 만 정의하고 **순서·개수·페이지 구성은 정의하지 않는다**. "큰 그림 → 정리 → 문제" 같은 순서를 강제하는 필드는 없다. |
| 분야 비종속 | 분야별 규칙·분야별 블록 없음. 시각화 종류도 수학 대상의 일반 형식(그래프·평면·공간·행렬·교환도표·표)으로만 나눈다. |
| 분량을 인위적으로 제한하지 않음 | 페이지 수·블록 수 상한 없음. 단, 한 페이지가 지나치게 무거우면 **경고**(오류 아님)로 알려 검토 단계가 판단하게 한다. |
| 정확성·원문 보존 | 원문의 정의·정리·증명은 `entities`에 원문 번호·위치와 함께 보존한다. 튜터 답변이나 보충은 entity를 바꿀 수 없다(§9). |
| 학습 시간 최소화 | 깊이 3단계 + 복습 요약 보기. 같은 콘텐츠를 처음 볼 때와 복습할 때 다르게 소비한다. |

## 2. 저장소 구조

```
index.html              뷰어 진입점(얇은 셸) — app/main.js 를 ES module로 로드
app/                    뷰어. 빌드 없음, 네이티브 ES modules, 외부 의존은 KaTeX CDN뿐
  main.js               부팅·라우팅(#/source/unit/page)·레일·이동·참조 미리보기
  ui.js                 모달·토스트
  depth.js              깊이 모드(훑기/학습/정독) 규칙
  content.js            library/source/unit/index 로딩, 참조 해석
  render/               페이지·블록 렌더러, 수식 조판, 참조 미리보기(peek)
  viz/                  시각화 엔진(종류별 렌더러 + 프레임/강조 + 샌드박스)
  tutor/                선택→질문 UI, 패널, 맥락 구성, 공급자(provider) 어댑터
  store/                localStorage 저장소, GitHub 동기화, V1 기록 이관
  ink/                  펜 필기(V1 기능 이식)
  styles/               CSS
shared/                 브라우저와 Node 양쪽에서 쓰는 순수 모듈(동일 코드 = 뷰어와 검증기의 규칙이 어긋나지 않음)
  md.js                 마크다운 방언(+수식, +참조) 토크나이저/렌더러
  schema.js             콘텐츠 검증기
  viz-spec.js           시각화 스펙 검증기
  migrate-v1.js         V1 → V2 변환기
  sync-merge.js         기기 간 동기화 병합 규칙
content/                V2 콘텐츠(사이트가 실제로 읽는 데이터)
  library.json
  <source>/source.json, <source>/index.json(생성물), <source>/<unit>.json
tools/                  Node CLI: validate(+index.json 생성), migrate-v1, serve, fix — patch(보충 반영)는 ROADMAP
pipeline/               V2 콘텐츠 생성 파이프라인(프롬프트 + 오케스트레이터)
bridge/                 (선택) PC에서 돌리는 튜터 브리지 — 구독 CLI/Ollama를 OpenAI 호환 API로 노출
tests/                  node --test
legacy/pipeline-v1/     V1 파이프라인(비교 실험용으로 보존, 신규 제작에는 쓰지 않음). 절 단위 원문 PDF가 work/*/sections_out에 있다(커밋 안 됨)
legacy/data-v1/         V1 콘텐츠 원본(이관의 출처, 비교용)
docs/v2/                설계·형식·로드맵·평가 문서
```

**기술 선택과 이유**
- **뷰어는 무빌드 ES modules**: GitHub Pages에 그대로 올라가고, 의존성 업데이트·번들러 관리 부담이 없다.
  모듈 분리로 V1의 2,300줄 단일 파일 문제를 해결한다. 프레임워크를 쓸 만큼 상태가 복잡하지 않다.
- **도구·파이프라인은 Node**: 검증기(`shared/schema.js`)를 뷰어와 **같은 코드**로 돌리고, KaTeX(npm)로 모든 수식을
  실제로 파싱해 깨진 수식을 게시 전에 잡는다. V1은 Python 검증기와 HTML 검증기 두 벌을 손으로 맞췄다.
- 테스트는 `node --test`(내장, 의존성 없음). 개발 의존성은 `katex` 하나.

## 3. 콘텐츠 모델 (§4, §10)

정확한 필드 규격은 `content-format.md`. 여기서는 구조와 이유만 적는다.

```
library.json ─ sources[] ─▶ <source>/source.json ─ units[] ─▶ <source>/<unit>.json
                                                                ├─ entities[]   원문의 수학적 사실(보호됨)
                                                                └─ parts[] ─ pages[] ─ blocks[]   교육 설계(자유)
```

- **Source**: 책·논문·강의노트·시험 세트. `kind`로 구분한다(시험 대비 세트는 `kind:"exam"`인 source일 뿐이다 —
  V1처럼 별도 디렉터리·매니페스트를 두지 않는다).
- **Unit**: 한 번에 로드·학습하는 단위(보통 한 챕터). 단위를 어떻게 자를지는 생성 단계에서 정한다.
- **Entity**: 정의·정리·보조정리·명제·따름정리·예·주의·표기·추측·연습문제. 원문 번호(`label`), 원문 위치(`source.loc`),
  진술(`statement`), 엄밀한 증명 단계(`proof.steps[]`, 단계별 ID), 의존(`uses`)을 가진다. **ID는 source 안에서 유일**하고
  다른 unit에서도 `[[thm-2.1.1]]`처럼 참조한다.
- **Part**: 페이지 묶음(내비게이션 레일의 한 줄). 보통 원문의 절에 대응하지만 강제하지 않는다.
- **Page**: **하나의 의미 있는 사고 단계**(§4.2). `title`, `goal`(이 단계가 하는 일), `takeaway`(복습용 한 줄),
  `about`(다루는 entity들), `layer`, `blocks[]`. 복잡한 정리 하나에 여러 페이지를 써도 되고, 쉬운 예에서 시작해도 되고,
  정의부터 시작해도 된다 — 순서는 콘텐츠가 정한다.
- **Block(도구)**: `text` · `box`(tone: intuition/example/observation/warning/question/note/summary/idea, `collapsed`로
  "먼저 생각해 보고 펼치기") · `statement`(entity 진술) · `proof`(entity 증명 단계 전체 또는 일부 + 단계별 주석, 또는
  페이지 안의 작은 주장의 인라인 증명) · `figure`(시각화 + **이 그림이 보여 주는 수학적 사실 `explains`**) ·
  `question`(자기 점검: open/truefalse) · `table` · `supplement`(튜터·편집자가 덧붙인 보충, 검증 상태 포함).
- **깊이(§4.4)**: 모든 page와 block에 `layer ∈ {core, example, rigor}`(기본 core). 뷰어 모드:
  - **훑기**: core 페이지만 순서에 넣고, core가 아닌 블록은 접어 둔다(한 번 눌러 펼침).
  - **학습**(기본): 모든 페이지, example은 펼치고 rigor 블록은 접어 둔다.
  - **정독**: 모든 페이지, 모든 블록을 펼친다.
  - **복습 요약**: 페이지 제목·takeaway·entity 진술만 한 화면에 이어서 보여 준다.
  접힌 내용은 사라지지 않는다 — 어느 모드에서든 한 번 누르면 펼쳐진다.
- **참조(§10)**: 본문 어디서나 `[[id]]`, `[[id|표시문구]]`, 다른 source는 `[[hatcher:thm-2.13]]`. 뷰어는 누르면
  진술 미리보기(peek)를 띄우고, "이동"하면 현재 위치를 되돌아가기 스택에 넣는다(화면에 "← 돌아가기" 칩).
  `tools/build-index`가 source별 `index.json`(entity·page → unit, 요약 진술)을 만들어, 다른 unit 파일을 통째로
  받지 않고도 미리보기를 띄운다.
- **안정적 ID**: page·block·entity·proof step 모두 ID를 가진다. 블록 ID는 `tools/validate --fix`가 비어 있는 곳에만
  채워 넣고 이후 바꾸지 않는다. 진도·필기·보충·패치가 모두 이 ID에 매달린다(V1은 카드 순번에 매달려 콘텐츠가
  바뀌면 필기가 어긋났다).

### V1 콘텐츠 보존
`shared/migrate-v1.js`가 V1 챕터를 V2 unit으로 **손실 없이** 변환한다(테스트가 V1의 모든 문자열이 V2에 남아 있음을
확인). V1 카드 한 장 = V2 페이지 하나로 옮기고, `legacy:{sec,card}`를 남겨 기존 필기·진도를 새 ID로 옮긴다.
V1 정리 블록은 entity가 되고, `idea_behind_proof`는 그 페이지의 `box(idea)`, `proof_steps`는 entity의 증명 단계가 된다.
V1 시각화는 `{"kind":"legacy", ...}`로 감싸 V1 렌더러를 그대로 쓴다. 변환된 unit은 `origin.kind:"v1-migrated"`로
표시되고, V2 파이프라인으로 재제작하면 교체된다.

## 4. 뷰어 (§4.4, §8, §10, §11)

- **라우팅**: `#/<source>/<unit>/<page>`. 브라우저 뒤로가기도 동작하고 페이지마다 링크를 공유할 수 있다.
- **레이아웃**: V1의 "한 화면 한 장 + 하단 시크바"를 유지한다(사용자가 익숙하고 필기와 궁합이 좋음). 상단에 자료 선택·
  깊이 모드·필기 도구·튜터·설정. 레일은 part → page 목록과 진도 표시.
- **학습 관리(§10)**: 페이지마다 자동 "봄"과 선택적 "이해함 ✓" / "다시 보기 ⚑" 두 버튼만 둔다(강제 없음). 레일과 복습 요약이
  이 표시를 사용한다. question 블록은 답을 펼친 뒤 "맞힘/헷갈림"을 누를 수 있지만 누르지 않아도 된다.
- **필기**: V1 inkPad 동작(펜/손가락 구분, 책보기 모드, 획 단위 지우개, 핀치줌 위임)을 그대로 이식하되 키를
  `source/unit/page`로 바꾼다.
- **동기화**: V1과 같은 GitHub Contents API + `progress-state` 브랜치, 토큰은 그 브라우저의 localStorage에만 둔다.
  V2는 덮어쓰기 대신 **항목 단위 병합**(`shared/sync-merge.js`: 항목마다 `t` 타임스탬프, 최신 우선; 보충은 ID 합집합)을
  하고, 필기도 unit별 파일로 나눠 동기화한다(V1은 크기 문제로 필기를 동기화하지 않았다).
  ⚠ 저장소가 public이므로 progress-state 브랜치의 진도·필기·보충·튜터 질문은 공개된다(V1과 동일).
- **보안**: 콘텐츠·튜터 답변은 모두 `shared/md.js`를 거쳐 HTML이 이스케이프된 상태로만 렌더링한다(raw HTML 불가).
  AI가 작성한 사용자 정의 시각화 코드는 `sandbox="allow-scripts"`(allow-same-origin 없음) iframe + CSP
  `connect-src 'none'`에서만 실행하므로 토큰·localStorage·부모 DOM에 접근하거나 외부로 데이터를 보낼 수 없다.

## 5. 시각화 엔진 (§6)

규격은 `viz.md`. 핵심 결정:
- **좌표가 아니라 수학 데이터를 받는다**(V1 원칙 유지 — 볼록껍질·조노토프·그래프 배치 등은 엔진이 계산).
- 종류는 수학 대상의 형식으로만 나눈다: `graph`(정점·간선, 자동 배치·이름 있는 그래프·무작위 생성), `plane`(2D 기하·
  함수 그래프·영역·복소평면), `space`(3D: 회전 가능한 카메라, 3D 볼록껍질), `matrix`, `cd`(교환도표·완전열),
  `legacy`(V1 9종 그대로), `sandbox`(AI가 쓰는 사용자 정의 JS, 격리 실행).
- **모든 그림 요소에 ID** → `frames[]`로 단계별 상태(강조·흐림·숨김·라벨·스타일 덮어쓰기)를 기술하고, 뷰어는
  ◀ 1/4 ▶ 단계 버튼과 단계별 캡션을 보여 준다. 구성 과정·변형 전후 비교·증명 단계별 그림이 모두 이것 하나로 된다.
- **상호작용**: `controls[]`(슬라이더·토글·"새 예제" 버튼)로 매개변수를 바꾸면 다시 계산해 그린다. 무작위 그래프 등은
  `seed`를 가지므로 "새 예제"가 재현 가능하다.
- figure 블록의 `explains`가 **그림이 보여 주는 사실과 그것이 현재 논증에서 쓰이는 방식**을 적는다(§6.2). V2 콘텐츠에서는
  필수, V1 변환본은 예외.
- 확장: 새 종류는 `app/viz/kinds/<kind>.js` 렌더러 + `shared/viz-spec.js` 검증 규칙 한 쌍을 추가하면 된다.

## 6. AI 튜터 (§8)

조사 결과와 공급자별 설정은 `tutor.md`. 구조:
- **UI**: 페이지 안의 텍스트·수식을 선택하면 선택 위에 작은 "질문" 막대가 뜬다(왜 성립? · 직관 · 예제 · 더 엄밀하게 ·
  왜 도입?). 모바일에서 선택이 불편한 경우를 위해 블록마다 작은 "?" 버튼도 둔다(그 블록 전체를 선택한 것으로 취급).
  답은 데스크톱에서는 오른쪽 서랍, 모바일·태블릿에서는 아래쪽 시트로 **현재 페이지 위에** 스트리밍된다. 후속 질문 가능.
  KaTeX 수식을 선택하면 렌더링된 글자 대신 원래 LaTeX를 추출해 보낸다.
- **맥락 구성(§8.3)**: `app/tutor/context.js`가 예산(문자 수) 안에서 우선순위대로 채운다 — 선택 문장 > 현재 페이지의 목표와
  본문 > 페이지가 다루는/참조하는 entity의 진술 > 논증 속 위치(앞뒤 페이지 제목·takeaway) > 그림의 `explains` > unit 요약 >
  같은 스레드의 이전 문답. 매번 전부 보내지 않는다.
- **공급자 독립**: 뷰어는 **OpenAI 호환 `/v1/chat/completions`(SSE 스트리밍)** 하나만 말한다. Gemini·Groq·OpenRouter·
  Ollama·GitHub Models 등은 프리셋으로 base URL만 다르다. 구독 CLI(`claude -p`, `codex exec`)는 브라우저에서 직접 부를 수
  없으므로 `bridge/`가 PC에서 같은 API를 흉내 내며 중계한다. 공급자를 쓸 수 없을 때는 "맥락 포함 프롬프트 복사"로 대체한다.

## 7. 지속 개선 (§9)

1. 튜터 답변 옆 "페이지에 저장" → 그 페이지 블록 뒤에 `supplement(status:"unverified", origin:"tutor")`로 **로컬 오버레이**
   저장(동기화됨). 뷰어는 "미검증 보충" 표시와 함께 보여 준다.
2. `tools/patch.mjs`가 동기화 브랜치의 보충을 모아 **패치 연산**(`insert-block`, `replace-block`, `insert-page`,
   `update-page`)으로 바꾸고, 검토(AI 또는 사람)를 거친 것만 콘텐츠 파일에 반영한다. 반영된 보충은 `status:"verified"`.
3. **entity 보호**: 패치 연산은 entity를 건드리지 못한다. entity 수정은 `--entity` 플래그와 검토 기록(`review` 필드)이 있어야만
   적용된다. 튜터의 답은 원본 정의·정리·증명을 조용히 바꿀 수 없다.

## 8. 생성 파이프라인 (§7, §12)

`pipeline/README.md`에 사용법. 단계마다 산출물이 파일로 남아 중간부터 다시 돌릴 수 있다.

| 단계 | 입력 | 산출물 | 하는 일 |
|---|---|---|---|
| analyze | 원문 PDF(챕터 전체 쪽 범위) | `analysis.json` | 학습 목표, entity 목록(원문 번호·진술·위치·의존), 핵심 증명 아이디어, 어려운 지점, 원문 커버리지 체크리스트 |
| design | analysis | `plan.json` | 교육 설계: part/page 순서, 각 page의 목표·다룰 entity·접근법·시각화 계획·layer, **생성 배치 분할**(AI가 결정) |
| write | plan + analysis + 원문 | `pages/*.json` | 배치별로 페이지 작성(전체 설계를 맥락으로 유지). 생성 에이전트가 검증기를 직접 돌려 고친 뒤 끝낸다 |
| assemble | 위 전부 | `content/<source>/<unit>.json` | 병합 + 엄격 검증 + 커버리지 검사(모든 entity가 어느 page에서 다뤄지는가) |
| review | unit + 원문 | `review.json` | **독립 모델**(다른 엔진 또는 새 세션)이 §7.4 체크리스트로 문제를 위치·심각도와 함께 보고 |
| revise | review | 패치 | 문제가 있는 page/entity만 다시 쓴다 → 다시 assemble |

- 원문 분할은 전제가 아니다. 모델이 한 번에 읽을 수 있으면 챕터 전체를 읽고, 출력은 모델이 정한 배치로 나눠 쓴다(§7.3:
  "긴 컨텍스트 처리 ≠ 긴 출력").
- 엔진은 `--engine claude|codex`로 바꾼다(§12: 제작 모델 비고정). 리뷰는 기본적으로 작성 엔진과 다른 엔진을 쓴다.
- 프롬프트는 분야별 규칙이 아니라 **목표와 품질 기준**(`pipeline/prompts/principles.md`)과 **도구 설명서**
  (`content-format.md`, `viz.md`)로 구성한다.

## 9. 검증 체계 (§11, §13)

- `npm test`: 검증기·변환기·마크다운·참조 해석·동기화 병합·맥락 구성·시각화 계산 단위 테스트.
- `npm run validate`: 모든 콘텐츠 엄격 검증 + KaTeX 파싱 + index 재생성 확인. CI(GitHub Actions)에서도 돌린다.
- 콘텐츠 품질 평가: `docs/v2/evaluation.md`의 기준(정확성·원문 보존·핵심 아이디어 이해·소요 시간·페이지 구성·자연스러움·
  시각화 유용성·튜터 속도/품질)으로 V1과 V2를 같은 원문 구간에서 비교한다. 전체 재생성 전에 5개 분야 대표 구간으로 검증한다.
- 독립 코드 리뷰: Codex CLI(`codex exec`)로 보안·버그 리뷰(§12).
