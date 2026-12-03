# AgentLedger

Local-first, hash-chained ledger for agent runs. See SENTRY-PLAN.md for the full plan.

## Layout
- `packages/core` — framework-free ledger logic (`@agentledger/core`)
- `packages/cli` — `agentledger` CLI (`@agentledger/cli`)
- `packages/web` — local web dashboard (`@agentledger/web`)
- `tests/` — vitest tests

## Develop
```sh
npm install
npm run build
npm test
```

## Auto-capture hooks

`agentledger hook` reads a JSON hook payload from stdin and appends a run.
It accepts Claude Code / Cursor / generic shell payloads (`prompt`, `agent`,
`model`, `tools`, `files`, `tests`, `tokens`, `cost_usd`, `outcome`,
`exit_code`, `git_ref`, `timestamp`) and maps them onto the run schema.

```sh
echo '{"prompt":"fix the bug","agent":"claude-code","exit_code":0}' | agentledger hook
```

Shell and Node wrapper scripts live in `hooks/`:

- `hooks/agentledger-hook.sh` — generic shell hook (uses `agentledger` from PATH, falls back to the repo-local CLI build)
- `hooks/agentledger-hook.js` — Node variant (same fallback)

A sample project wired to Claude Code's `PostToolUse` hook is in
`examples/sample-project/` (see its README).
