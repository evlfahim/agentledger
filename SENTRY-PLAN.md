# AgentLedger

> A local-first, hash-chained ledger that records every agent run — prompt, tools, files, tests, cost and outcome — so agent work is auditable, comparable and replayable instead of buried in chat logs.

Task: AgentLedger: local-first agent ledger that records prompt, tools, files, tests, cost and outcome per run; better than chat logs by making agent work auditable and comparable, later a VS Code plugin #productivity #vscode #web _(idea from Jarvis)_

## Why it is better than what exists
- Chat logs: unstructured, unsearchable, no cost or outcome tracking
- Continuous Claude: context handoffs but no per-run cost/outcome ledger
- MergeOS/AiSOC: hash-chained proofs but aimed at money/security, not coding-agent runs
- Plain git history: shows diffs, not what the agent did, spent or decided

## Features
- Append-only JSONL ledger with hash chain and per-run entries (prompt, tools, files touched, tests, tokens/cost, outcome)
- CLI: `agentledger record`, `list`, `show`, `compare`, `verify`
- Auto-capture hooks (Claude Code / Cursor / generic shell) that append runs without manual logging
- Comparison view: runs side-by-side by task, model, or agent — cost, duration, test pass rate, files changed
- Test-result integration: run tests and attach pass/fail + duration to the run
- Local web dashboard (static, offline) with run timeline, cost chart and outcome filter
- Export to CSV/JSON for reporting; optional git-worktree tagging of runs
- VS Code plugin (later): sidebar of runs, inline cost/outcome badges, compare command

## Stack
TypeScript/Node (CLI + local web dashboard), SQLite or plain JSONL for storage, zero paid services

## Becoming a plugin
Core logic lives in a framework-free `@agentledger/core` package (record/list/compare/verify over JSONL); the CLI and web dashboard are thin wrappers, so a VS Code extension can import the same core and render a sidebar + commands without duplicating logic

## Steps
- [x] 1. Scaffold npm workspace: packages/core (ledger logic), packages/cli, packages/web, tests with vitest
- [x] 2. Define the run schema (id, timestamp, prompt, agent, model, tools[], files[], tests{passed,failed,duration}, tokens, cost_usd, outcome, git_ref) and validate it
- [x] 3. Implement append-only JSONL store with hash chain (each entry hashes previous entry) and `verify` command
- [x] 4. Implement `record` CLI command: append a run from flags or stdin JSON, print entry id
- [x] 5. Implement `list` and `show` commands with filters (agent, outcome, date range) and pretty output
- [x] 6. Implement `compare` command: side-by-side cost/duration/tests/files for two or more runs
- [ ] 7. Add test-runner integration: `agentledger record --run-tests` executes the project's test command and attaches results
- [ ] 8. Add auto-capture hook script (shell/Node) that appends a run from a hook payload and wire it into a sample project
- [ ] 9. Build static web dashboard: run list, timeline, cost chart, outcome filter, served by a tiny local server
- [ ] 10. Add CSV/JSON export command and a sample dataset of 20+ runs for demos
- [ ] 11. Write README: install, quickstart, CLI usage, web dashboard, how to wrap as a VS Code plugin
- [ ] 12. Add VS Code extension skeleton (package.json, sidebar view, compare command) importing @agentledger/core
