# AgentLedger

**A local-first, hash-chained ledger that records every agent run — prompt, tools, files, tests, cost and outcome — so agent work is auditable, comparable and replayable instead of buried in chat logs.**

No paid services, no network. Storage is plain JSONL; the dashboard is a static page served by a tiny local server.

> Screenshots: none yet — drop images into `docs/screenshots/` and they will render here.

## Why AgentLedger?

| | Chat logs | Continuous Claude | MergeOS / AiSOC | Plain git history | **AgentLedger** |
|---|---|---|---|---|---|
| Per-run record (prompt, tools, files, tests, cost, outcome) | ✗ | partial | ✗ | ✗ | ✓ |
| Hash-chained, tamper-evident | ✗ | ✗ | ✓ | ✗ | ✓ |
| Cost / token tracking | ✗ | ✗ | ✗ | ✗ | ✓ |
| Comparable across runs | ✗ | ✗ | ✗ | ✗ | ✓ |
| Local-first, zero services | ✓ | ✗ | ✗ | ✓ | ✓ |
| Built for coding-agent runs | ✗ | partial | ✗ | ✗ | ✓ |

## Features

- Append-only JSONL ledger with a hash chain (each entry hashes the previous one)
- Per-run entries: prompt, agent, model, tools, files, tests (passed/failed/duration), tokens, cost, outcome, git ref
- CLI: `record`, `list`, `show`, `compare`, `verify`, `hook`, `export`, `serve`
- Auto-capture hooks (Claude Code / Cursor / generic shell) that append runs without manual logging
- Side-by-side comparison by task, model or agent — cost, duration, test pass rate, files changed
- Test-result integration: `--run-tests` executes the project's test command and attaches results
- Local web dashboard: run list, timeline, cost chart, outcome filter, JSON API
- CSV/JSON export for reporting
- VS Code extension skeleton (sidebar of runs, compare command)

## Install

Requires Node.js >= 18.

```sh
npm install
npm run build
```

The CLI is available via the workspace bin (`agentledger`). To use it globally from a checkout:

```sh
npm link --workspace packages/cli
```

## Quickstart

```sh
# record a run (flags)
agentledger record --prompt "fix the login bug" --agent claude-code --model claude-sonnet-4 \
  --outcome success --tokens 12345 --cost 0.42 --tools edit,bash --files src/auth.ts

# or from stdin JSON
echo '{"prompt":"refactor parser","agent":"cursor","model":"gpt-4o","outcome":"success"}' | agentledger record

# list / inspect / verify
agentledger list
agentledger show <id-or-prefix>
agentledger verify
```

The ledger lives at `.agentledger/ledger.jsonl` in the current working directory (override with `--ledger <path>`).

## CLI usage

All commands accept `--ledger <path>`.

### `record`

Append a run. Input comes from flags, from stdin JSON (`--stdin` or when no data flags are given), or both (flags win).

```sh
agentledger record --prompt "..." --agent <agent> --model <model> [--outcome success|failure|partial|unknown] \
  [--tokens N] [--cost N] [--tools a,b] [--files a,b] [--git-ref <ref>] [--timestamp <iso>]
```

`--run-tests` executes the project's test command (`scripts.test` from package.json, or `--test-command`), attaches `tests{passed,failed,duration_ms}` and defaults the outcome to success/failure from the exit code.

### `list` / `show`

```sh
agentledger list [--agent <agent>] [--outcome <outcome>] [--since <date>] [--until <date>] [--limit N] [--json]
agentledger show <id-or-unique-prefix> [--json]
```

### `compare`

Side-by-side cost/tokens/tests/files/tools for two or more runs:

```sh
agentledger compare <id> <id> [<id>...] [--json]
```

### `verify`

Checks the hash chain over the ledger. Exits non-zero and prints line-level errors on failure.

```sh
agentledger verify
```

### `hook`

Reads a JSON hook payload from stdin and appends a run. Accepts Claude Code / Cursor / generic shell payloads; derives outcome from `exit_code` when missing. Shell and Node wrappers in `hooks/` fall back to the repo-local CLI build when `agentledger` is not on PATH. See `examples/sample-project/` for a Claude Code `PostToolUse` wiring.

### `export`

```sh
agentledger export [--format csv|json] [--out file] [--agent <agent>] [--outcome <outcome>] [--since <date>] [--until <date>]
```

Writes to stdout (or `--out`). CSV columns: id, timestamp, agent, model, outcome, prompt, tokens, cost_usd, tests_passed, tests_failed, tests_duration_ms, files_changed, tools_used, git_ref, hash.

### `serve`

```sh
agentledger serve [--ledger <path>] [--port <port>] [--host <host>]
```

Starts the local dashboard (defaults to `127.0.0.1`, ephemeral port) and prints the URL.

## Web dashboard

`agentledger serve` serves a self-contained static dashboard (no build step, no network): run list, timeline, cost chart, outcome filter, and a JSON API at `/api/entries`. Try it against the bundled sample dataset:

```sh
agentledger serve --ledger examples/sample-ledger.jsonl
```

## Data model

Each entry in `.agentledger/ledger.jsonl`:

```json
{
  "id": "...", "timestamp": "ISO-8601", "prompt": "...", "agent": "...", "model": "...",
  "tools": ["..."], "files": ["..."],
  "tests": { "passed": 0, "failed": 0, "duration_ms": 0 },
  "tokens": 0, "cost_usd": 0, "outcome": "success|failure|partial|unknown",
  "git_ref": "...", "prev_hash": "...", "hash": "..."
}
```

`hash` is computed over the canonicalized entry (including `prev_hash`); the first entry chains from the genesis hash. `agentledger verify` re-checks the whole chain.

## Tests

```sh
npm test          # vitest, full workspace
npm run typecheck
```

## VS Code extension

A skeleton extension lives in `packages/vscode-extension` (`@agentledger/vscode-extension`). It imports `@agentledger/core` directly and provides:

- **Sidebar view** `Agent Runs` — one tree item per run, with outcome icon, cost and outcome description, and a tooltip with agent/model/timestamp/prompt
- **Commands** — `AgentLedger: Compare Runs` (multi-select runs, opens a markdown side-by-side comparison) and `AgentLedger: Refresh Runs`

Build it with `npm run build` (or `npm run build -w @agentledger/vscode-extension`). To try it locally, open the repo in VS Code and press F5. The extension reads the ledger from the first workspace folder's `.agentledger/ledger.jsonl`.

All ledger logic stays in `@agentledger/core` — the extension only renders and forwards user input, so the same core can back a future VS Code plugin, a web UI or a CLI without duplication.

## Repository layout

- `packages/core` — framework-free ledger logic (`@agentledger/core`)
- `packages/cli` — `agentledger` CLI (`@agentledger/cli`)
- `packages/web` — local web dashboard (`@agentledger/web`)
- `packages/vscode-extension` — VS Code extension skeleton (`@agentledger/vscode-extension`)
- `hooks/` — shell/Node auto-capture hook wrappers
- `examples/` — sample project + sample ledger (24 runs)
- `docs/screenshots/` — screenshots (none yet)

## License

MIT
