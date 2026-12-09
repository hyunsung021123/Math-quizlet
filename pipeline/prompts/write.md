# 단계 3 · 작성 (write) — 배치 {{BATCH}}

`{{WORK}}/plan.json`의 배치 **{{BATCH}}**에 속한 페이지들을 실제로 쓴다. 전체 설계(plan)와 분석(analysis)을 맥락으로
유지하고, 원문 PDF에서 해당 부분을 다시 읽어 정확히 쓴다. 이미 쓴 배치: {{DONE_BATCHES}} (`{{WORK}}/pages/`).
앞 배치와 문체·용어·기호를 맞추고, 앞에서 설명한 것을 반복하지 말고 `[[id]]`로 참조하라.

## 산출물: `{{WORK}}/pages/{{BATCH}}.json`

```json
{
  "entities": [ /* 이 배치가 '소유'하는 entity의 완전한 객체 (아래 참고) */ ],
  "pages": [ /* plan 순서대로, 각 페이지에 "part": "<plan의 part id>" 필드를 추가 */ ]
}
```

- **entity 소유**: plan에서 어떤 entity가 처음 등장하는 페이지가 이 배치에 있으면 이 배치가 그 entity를 소유하고, 완전한 객체를
  `entities`에 쓴다: `id, kind, label, name, statement`(analysis의 진술 — 원문과 다르면 원문을 따르고 고친 이유를 남기지 마라),
  `source: {loc}`, 의존하는 entity는 `uses: [id...]`(analysis의 depends), 증명이 있는 명제는 `proof: {steps: [{id: "s1", md, why?}]}`.
  증명 단계는 원문 증명을 **빠짐없이** 엄밀하게 옮기되, 원문이 건너뛴 추론은 한 줄 이유(`why`)로 채운다.
  다른 배치가 소유한 entity는 쓰지 말고 블록에서 id로만 참조한다.
- **페이지**는 `docs/v2/content-format.md`의 page 형식(id, title, goal, takeaway, layer, about, blocks)을 그대로 따른다.
  블록 도구: text, box(tone), statement(ref), proof(ref, steps 부분집합 + notes 가능), figure(viz + explains 필수),
  question(open/truefalse, 답과 이유), table, supplement는 쓰지 않는다.
- 시각화는 `docs/v2/viz.md`의 kind와 형식만 쓴다. 그림마다 `explains`에 "무엇을 보여 주고 그것이 어디에 쓰이는지"를 쓴다.
- 증명 블록은 보통 `layer: "rigor"`로 두고, 그 앞에 핵심 아이디어를 core로 보여 준다(원칙 7).

다 쓴 뒤 `node pipeline/run.mjs check write {{TARGET}} --batch {{BATCH}}`를 실행해 오류가 없을 때까지 고쳐라.
경고는 읽고 타당하면 고친다(특히 페이지가 너무 무겁다는 경고는 나눌지 판단하라).
