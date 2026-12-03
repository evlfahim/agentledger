#!/bin/sh
# Auto-capture hook: append a run to the local ledger from a hook payload on stdin.
# Usage: echo '{"prompt":"...","agent":"claude-code"}' | hooks/agentledger-hook.sh
# Or wire into Claude Code / Cursor / generic shell hooks.
set -eu
LEDGER_DIR="${AGENTLEDGER_DIR:-.}"
LEDGER="$LEDGER_DIR/.agentledger/ledger.jsonl"
HERE="$(cd "$(dirname "$0")" && pwd)"
if command -v agentledger >/dev/null 2>&1; then
  exec agentledger hook --ledger "$LEDGER"
fi
exec node "$HERE/../packages/cli/dist/cli.js" hook --ledger "$LEDGER"
