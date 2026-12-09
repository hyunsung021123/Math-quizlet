#!/bin/bash
# 세션 시작 훅 — Claude Code on the web 전용.
# 1) 검증·테스트에 필요한 npm 의존성(katex) 설치
# 2) 현재 브랜치, 할 일(ROADMAP), 진행 중인 V2 파이프라인 작업을 요약해 세션 컨텍스트에 띄운다
set -uo pipefail

if [ "${CLAUDE_CODE_REMOTE:-}" != "true" ]; then
  exit 0
fi

cd "$CLAUDE_PROJECT_DIR"
npm ci --silent --no-audit --no-fund >/dev/null 2>&1 || npm install --silent --no-audit --no-fund >/dev/null 2>&1 || true

echo "## 저장소 상태 요약 (session-start 훅)"
echo ""
echo "- 현재 브랜치: $(git branch --show-current 2>/dev/null || echo '(알 수 없음)')"
echo "- 구조·규칙: CLAUDE.md, docs/v2/DESIGN.md · 남은 일: docs/v2/ROADMAP.md"
echo ""
if [ -d pipeline/work ]; then
  for d in pipeline/work/*/*/; do
    [ -f "$d/job.json" ] || continue
    t="$(basename "$(dirname "$d")")/$(basename "$d")"
    node pipeline/run.mjs status "$t" 2>&1 || true
  done
fi
