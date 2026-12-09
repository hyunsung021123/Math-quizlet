# 단계 6 · 수정 (revise)

`{{WORK}}/review.json`의 지적 사항을 `{{WORK}}/unit.json`에 반영한다. **지적된 부분만** 고친다. 멀쩡한 페이지를 다시 쓰지 마라.

- critical·major는 모두 처리한다. minor는 비용이 작으면 처리한다.
- 지적이 틀렸다고 판단하면 고치지 말고 `{{WORK}}/revise-notes.json`에 이유를 남긴다:
  `{"rejected": [{"id": "r3", "reason": "..."}], "done": ["r1", "r2"]}` — 처리한 것도 여기 기록한다.
- **entity(정의·정리·증명)는 보호 대상이다.** category가 `math` 또는 `fidelity`인 지적에 한해, 원문 PDF로 확인한 뒤에만
  entity의 `statement`·`proof`를 고친다. 원문과 대조해 확인한 근거를 revise-notes의 해당 항목에 적는다.
- 페이지를 나누거나 합치면 id 규칙과 참조(`[[id]]`)가 깨지지 않게 한다. 기존 페이지 id는 가능하면 유지한다.
- 원문: {{SOURCES}}

고친 뒤 `node pipeline/run.mjs check unit {{TARGET}}`를 실행해 오류가 없을 때까지 고쳐라.
