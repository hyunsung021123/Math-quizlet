#!/bin/bash
# 여러 단원을 차례로 생성 → 게시 → 커밋·푸시한다. 앞 단원이 먼저 게시돼야 뒤 단원이 [[id]]로 참조할 수 있으므로 순서대로.
#   bash pipeline/batch.sh <source> <unit>...      예: bash pipeline/batch.sh kim-gt ch3 ch4 ch5
# 멈추는 경우: 생성 실패(종료 1), 사용 한도(종료 2 — 나중에 같은 명령을 다시 실행하면 멈춘 단계부터 이어서 한다),
# 게시 검증 실패(content/는 그대로 되돌려진다). 이미 게시된 단원(job.json의 publishedAt)은 건너뛴다.
set -uo pipefail
cd "$(dirname "$0")/.."
src="$1"; shift
for u in "$@"; do
  t="$src/$u"
  if [ -f "pipeline/work/$t/job.json" ] && grep -q '"publishedAt"' "pipeline/work/$t/job.json"; then
    echo "■■ $t: 이미 게시됨 — 건너뜀"; continue
  fi
  echo "■■ $t: 생성 시작 $(date '+%m-%d %H:%M')"
  node pipeline/run.mjs "$t"; rc=$?
  if [ $rc -eq 2 ]; then echo "■■ $t: 사용 한도 — 중단(나중에 다시 실행)"; exit 2; fi
  if [ $rc -ne 0 ]; then echo "■■ $t: 생성 실패(종료 $rc) — 중단"; exit 1; fi
  node pipeline/run.mjs publish "$t" || { echo "■■ $t: 게시 실패 — 중단"; exit 1; }
  node pipeline/run.mjs status "$t"
  git add "content/$src" "pipeline/work/$t" && git commit -q -F - <<EOF
$src/$u: V2 생성 단원 게시 (pipeline/run.mjs)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_018sCCDhQBop6ZveNembfTTy
EOF
  git push -q origin HEAD 2>&1 | tail -1 || echo "■■ $t: 푸시 실패(커밋은 로컬에 있음)"
  echo "■■ $t: 완료 $(date '+%m-%d %H:%M')"
done
