# Changelog

All notable changes to this project are documented here. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-12-03

First public skeleton.

### Added

- Append-only JSONL ledger with a hash chain (each entry hashes the previous one) and `verify` command
- Run schema: id, timestamp, prompt, agent, model, tools, files, tests (passed/failed/duration), tokens, cost_usd, outcome, git_ref — validated on write
- CLI commands: `record` (flags or stdin JSON, `--run-tests`), `list`, `show`, `compare`, `verify`, `hook`, `export` (CSV/JSON), `serve`
- Auto-capture hooks (Claude Code / Cursor / generic shell) via `hooks/agentledger-hook.sh` and `hooks/agentledger-hook.js`
- Local web dashboard: run list, timeline, cost chart, outcome filter, JSON API at `/api/entries`
- CSV/JSON export for reporting
- VS Code extension skeleton: `Agent Runs` sidebar view, `AgentLedger: Compare Runs` and `AgentLedger: Refresh Runs` commands
- Sample dataset of 24 runs in `examples/sample-ledger.jsonl`
- Vitest test suite across core, CLI, web and extension packages
