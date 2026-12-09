# V2 콘텐츠 파이프라인

원문 PDF → 단원 전체 분석 → 교육 설계 → 배치별 작성 → 조립·검증 → 독립 검토 → 지적된 곳만 수정 → 게시.
설계 근거는 `docs/v2/DESIGN.md` §8, 품질 기준은 `prompts/principles.md`. V1 파이프라인은 `legacy/pipeline-v1/`에 보관돼 있다.

```
node pipeline/run.mjs kim-gt/ch5                      # 처음부터(또는 멈춘 곳부터) 끝까지
node pipeline/run.mjs kim-gt/ch5 --sections 5.1        # 원문 범위를 절 단위로 좁히기(시범 제작용)
node pipeline/run.mjs kim-gt/ch5 --stages review,revise --force   # 특정 단계만 다시
node pipeline/run.mjs status kim-gt/ch5
node pipeline/run.mjs check write kim-gt/ch5 --batch w2          # 산출물 검사만
node pipeline/run.mjs publish kim-gt/ch5               # content/에 반영(+V1 단원은 ch5-v1로 보관) 후 전체 검증
bash pipeline/batch.sh kim-gt ch3 ch4 ch5              # 여러 단원을 순서대로 생성 → 게시 → 커밋·푸시(한도에 걸리면 멈춤, 다시 실행하면 이어서)
```

V1 이관 단원은 곧 재생성될 것이므로 새 단원이 참조할 수 없다(`context.json`의 referable에서 빠진다). 그래서 단원은 앞에서부터
순서대로 만든다.

## 단계와 산출물 (`pipeline/work/<source>/<unit>/`)

| 단계 | 산출물 | 누가 |
|---|---|---|
| (준비) | `job.json`(원문 목록·세션·기록), `context.json`(참조 가능한 기존 entity, 쓸 수 없는 id) | 러너 |
| analyze | `analysis.json` — 목표, entity 전부(원문 진술·위치·의존·증명 뼈대), 핵심 아이디어, 어려운 점, 커버리지 체크리스트 | 엔진 |
| design | `plan.json` — part/page 순서, 페이지별 목표·entity·접근·시각화 계획, **배치 분할**(엔진이 결정) | 엔진 |
| write | `pages/<batch>.json` — 배치별 페이지 + 그 배치가 처음 다루는 entity의 완전한 객체(증명 포함) | 엔진(배치끼리 같은 세션을 이어 써서 문체·용어 일관) |
| assemble | `unit.json` — 병합, 블록 id 부여, 엄격 검증(형식·참조·KaTeX·entity 누락) | 러너 |
| review | `review.json` — 문제 목록(위치·심각도·범주·고칠 방법) | 엔진(**작성 세션을 모르는 새 세션**) |
| revise | `unit.json` 수정 + `revise-notes.json`(처리·거부 이유, entity 수정 근거) | 엔진 |
| publish | `content/<source>/<unit>.json`, `source.json` 갱신, `index.json` 재생성 | 러너 |

- 엔진이 "통과했다"고 말해도 러너가 매 단계 산출물을 **직접 다시 검사**하고, 오류가 있으면 그 오류 목록만 주고 고치게 한다(최대 2회).
- 엔진 권한: 저장소 읽기 + 작업 폴더 쓰기 + `node pipeline/run.mjs check …` 실행만(`--permission-mode dontAsk`, MCP·슬래시 명령 없음).
- 이미 있는 산출물은 건너뛴다(중간에 멈춰도 이어서 실행). `--force`로 다시 만든다.
- 종료 코드 2 = 구독 사용 한도. 기다렸다가 같은 명령을 다시 실행하면 이어진다.

## 엔진

- 기본: `--engine claude --model opus`(Claude Code CLI, 로그인한 구독). **이 좌석은 포함 사용량을 넘으면 API 요율로 과금될 수 있다**
  (예전 "individual spend limit" 오류). 큰 단원을 돌리기 전에 `claude` 안에서 `/usage`를 확인하라. `job.json`의 `history`에
  호출별 시간과 API 환산 비용이 남는다(`status`가 합계를 보여 준다).
- 검토: 기본은 Claude 새 세션. 다른 모델 계열이 더 독립적이므로 Codex가 쓸 수 있게 되면 `--review-engine codex --review-model <모델>`
  (지금 이 PC의 Codex는 계정에서 모든 모델이 거부된다). Codex는 PDF를 못 읽으므로 러너가 pypdf로 텍스트 추출본을 만들어 준다.
- 제작 모델은 고정하지 않는다(기획안 §12). `--engine codex`로 작성할 수도 있다.

## 원문 위치

`pipeline/sources.json`: 자료별 PDF 폴더(V1이 절 단위로 잘라 둔 `legacy/pipeline-v1/work/<book>/sections_out/`, 커밋되지 않음).
unit id가 `ch<N>`이면 그 장의 절 PDF를 자동으로 모은다(연습문제·노트 제외). 새 자료는 `--pdf a.pdf,b.pdf`로 직접 주거나
sources.json에 등록한다. 새 자료(예: 대수기하)는 먼저 `content/<id>/source.json`과 `content/library.json` 항목을 만든다.

## 기존(V1) 단원 교체

`publish`가 같은 id의 V1 변환 단원을 발견하면 `<id>-v1`으로 보관한다: entity id에 `v1-` 접두사를 붙이고(겹침 방지),
페이지 id와 `keyAs`(진도·필기 키)는 그대로라 학습 기록이 사라지지 않는다. 비교가 끝나면 보관본은 지워도 된다.
