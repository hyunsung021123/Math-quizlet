# 단계 1 · 분석 (analyze)

원문 범위 **전체**를 먼저 끝까지 읽어라. 글을 쓰기 전에 이 단원을 하나의 구조로 이해하는 것이 목적이다.
이 단계에서는 학습 자료를 쓰지 않는다.

## 산출물: `{{WORK}}/analysis.json`

```json
{
  "title": "단원 제목(원문 장 번호 포함, 예: \"2. Matching, Covering and Packing\")",
  "summary": "이 단원이 무엇을 왜 배우는지 2~4문장(md)",
  "covers": [{ "loc": "§2.1", "pages": [33, 41] }],
  "goals": ["학습자가 이 단원을 마치면 할 수 있어야 하는 것"],
  "prerequisites": [{ "what": "필요한 선행 지식", "ref": "다른 단원의 entity id 또는 null", "note": "어디서 왜 필요한가" }],
  "entities": [
    {
      "id": "thm-2.1.1",
      "kind": "theorem",
      "label": "정리 2.1.1",
      "name": "König 1931",
      "statement": "원문에 충실한 한국어 진술(md, 수식은 $...$). 조건을 빠짐없이.",
      "loc": "§2.1",
      "depends": ["def-2.1.a"],
      "proofSketch": "원문 증명의 뼈대 — 핵심 관찰과 단계(이후 단계에서 엄밀 증명을 쓸 때 기준이 된다)",
      "difficulty": "학습자가 막히기 쉬운 지점(없으면 null)"
    }
  ],
  "ideas": ["단원을 관통하는 핵심 아이디어/기법(예: 교대 경로로 매칭을 키운다, 최대-최소 쌍대성)"],
  "difficulties": ["단원 전체에서 어려운 지점과 그 이유"],
  "checklist": ["원문 커버리지 체크리스트: 빠뜨리면 안 되는 정의·정리·논증·예·주의사항(원문 위치 포함)"]
}
```

규칙:
- `entities`에는 원문의 정의·정리·보조정리·명제·따름정리를 **모두** 넣는다. 번호가 없는 정의/사실도 학습에 필요한 것이면 넣는다
  (`kind`: definition, theorem, lemma, proposition, corollary, example, remark, notation, conjecture, axiom 중 하나).
- id 규칙: 원문 번호가 있으면 `<접두사>-<번호>`(def/thm/lem/prop/cor/ex/rem/not/conj/ax), 없으면 `<접두사>-{{UNIT}}-<짧은영문>`.
  `{{WORK}}/context.json`의 `taken`에 있는 id는 쓸 수 없다.
- `statement`는 원문 진술을 그대로 옮긴 것이어야 한다(해설 금지). 기호는 원문과 같게.
- `prerequisites.ref`는 이 저장소의 다른 단원에 이미 있는 entity라면 그 id(`{{WORK}}/context.json`의 `referable`), 다른 자료면
  `source:id`, 없으면 null.
- 다 쓴 뒤 `node pipeline/run.mjs check analyze {{TARGET}}`를 실행해 통과할 때까지 고쳐라.
