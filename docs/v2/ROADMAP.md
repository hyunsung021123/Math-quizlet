# V2 로드맵 · 인수인계

새 대화에서 이어 갈 때 이 문서부터 읽는다. 각 항목은 끝나면 상태를 고쳐 쓴다(기록이 아니라 현재 상태).

## 완료 (2026-12-09)

- **콘텐츠 모델 mq@2**: `docs/v2/content-format.md`, 검증기 `shared/schema.js`(브라우저·Node 공용), `tools/validate.mjs`
  (KaTeX 실제 파싱, source 전체 id 중복 검사, index.json 생성).
- **V1 이관**: 모든 V1 장(Ziegler 0·1·8, Hatcher 0–3, Stein–Shakarchi 1–8, Park 대수기하 1–5, Kim 그래프이론 강의 노트 1–7(10/6 판))을 무손실 변환(`tools/migrate-v1.mjs`,
  원본은 `legacy/data-v1/`). 브라우저의 V1 필기·완료 표시·마지막 위치는 첫 방문 때 새 페이지 id로 옮겨진다.
- **뷰어**: 해시 라우팅, 페이지(=사고 단계) 단위 이동, 묶음/페이지 레일, 깊이 모드(훑기·학습·정독)와 요약(복습) 화면,
  `[[id]]` 참조 미리보기 + "이동 → 돌아가기", 봤음/이해함/다시 보기 표시, 자기 채점, 펜 필기(V1 기능 이식),
  기기 간 동기화(항목 단위 병합, 삭제 표시 전파).
- **AI 튜터**: 문장·수식 선택 → 빠른 질문(왜 성립?/직관/예제/엄밀하게/왜 도입?) + 자유 질문, 스트리밍, 페이지별 대화,
  "페이지에 저장" → 미검증 보충, 프롬프트 복사(공급자 없이도). 공급자: Groq·Gemini·OpenRouter·Ollama·로컬 브리지·직접 입력.
  로컬 브리지(`bridge/server.mjs`) 실측: Ollama 통과, Claude haiku 2.2초.
- **시각화 엔진**: graph·plane·space·matrix·cd·formula·sandbox + V1 그림(legacy) — `docs/v2/viz.md`.
- **생성 파이프라인**: `pipeline/run.mjs`(analyze→design→write→assemble→review→revise→publish), 단계마다 러너가 직접 검사,
  V1 단원 보관(`<id>-v1`, `keyAs`) — 합성 데이터로 검사·조립 경로만 확인했고 **실제 모델로 돌린 적은 아직 없다**.
- 테스트(`npm test`), CI(`.github/workflows/check.yml`), 세션 시작 훅, CLAUDE.md.

## 진행 중 (2026-12-09)

- **최우선(사용자 지시): 강의 노트 변환** — 자료 `kim-gt`(Kim, *Introduction to Graph Theory*, KAIST Fall 2026, 11/30 판).
  원본·장별 PDF는 `pipeline/sources/kim-gt/`(커밋 안 함, 장↔PDF 쪽 대응은 `pipeline/sources.json`의 note와 분할 스크립트 참고:
  ch1 10–11, ch2 12–15, ch3 16–23, ch4 24–28, ch5 29–39, ch6 40–56, ch7 57–81, ch8 82–106, ch9 108–111, ch10 112–128,
  ch11 129–140, ch12 141–159; 기호 안내 6–7은 모든 장이 같이 읽는다). **13장(Nowhere-zero flows)은 이 PDF에 없다.**
  `node pipeline/run.mjs kim-gt/chN` → 확인 → `publish`. 앞 장부터 순서대로 해야 뒤 장이 앞 장을 `[[id]]`로 참조한다.
- **압축 기준(사용자 피드백 "페이지가 너무 많다")**: `pipeline/prompts/principles.md`의 "분량과 밀도" — 원문 1쪽당 0.5~1페이지,
  질문 전용 페이지 금지, 같은 예시 이어 쓰기. 손으로 쓴 데모 `pipeline/work/diestel/ch2`(§2.1, V1 20페이지 → 7페이지)가 기준 예시다. Diestel 노트는 사용자가 10/1에 사이트에서 지웠으므로 데모는 작업 폴더에만 두고 게시하지 않는다.
- **V1 Kim 노트(10/6 판) 1–7장**은 V1 이관 단원으로 들어와 있다. 11/30 판으로 만든 V2 장을 게시하면 같은 id의 V1 단원은 `chN-v1`로 보관된다(진도·필기 유지).

## 다음 (순서대로)

1. **시범 제작 결과 반영** — 강의 노트 첫 장의 실제 실행 결과(비용·품질·분량)로 프롬프트·검사를 손본다.
   비용 확인이 먼저다(이 좌석은 포함 사용량을 넘으면 API 요율로 과금될 수 있음).
2. **5개 분야 시범과 V1 비교** — `docs/v2/evaluation.md`. 대수기하(Park 노트)는 V1 이관본이 있다(`park-ag`). 원문 PDF는 이 PC에 없다.
3. **독립 검토 엔진** — Codex가 이 PC의 ChatGPT 계정에서 모델을 못 쓰고 있다(`model_not_in_accessible_catalog`). 계정이 해결되면
   `--review-engine codex --review-model <모델>`을 기본으로. 코드 보안 리뷰(§12)도 그때 Codex로.
4. **보충 반영 도구 `tools/patch.mjs`** — progress-state 브랜치의 미검증 보충을 모아 검토 후 콘텐츠에 넣는 패치 연산
   (insert-block / replace-block / insert-page / update-page). entity 보호(DESIGN §7).
5. **전체 재생성** — 시범 결과로 원칙·프롬프트를 고친 뒤 장 단위로. V1 보관본은 비교가 끝나면 삭제.
6. 선택: 튜터 답변 품질 표본 평가(공급자별 10문항), 모바일 실기기 점검(갤럭시 탭 S펜, 폰 하단 시트).

## 알려진 제약

- Pages가 `dev` 브랜치에서 바로 배포된다 — 푸시 = 공개 사이트 변경.
- 동기화 데이터(진도·필기·보충)는 공개 저장소의 `progress-state` 브랜치에 있으므로 공개된다.
- 튜터 키는 브라우저 localStorage에 있다 — 결제 수단이 연결되지 않은 무료 키만 쓴다.
- V1 변환 단원은 "카드 한 장 = 한 페이지"라 V2 원칙(한 페이지 한 생각, 구체 먼저)을 따르지 않는다. 재생성으로 해결.
