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
