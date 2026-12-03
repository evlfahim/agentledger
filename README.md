# AgentLedger

Local-first, hash-chained ledger for agent runs. Every run — prompt, tools, files, tests, tokens/cost and outcome — is appended to an append-only JSONL file with a hash chain, so agent work is auditable, comparable and replayable instead of buried in chat logs.

No paid services, no network. Storage is plain JSONL; the dashboard is a static page served by a tiny local server.

## Layout

- `packages/core` — framework-free ledger logic (`@agentledger/core`): schema, store, hash chain, filters, compare, test-runner, hook mapping, export
- `packages/cli` — `agentledger` CLI (`@agentledger/cli`)
- `packages/web` — local web dashboard (`@agentledger/web`)
- `hooks/` — shell/Node auto-capture hook wrappers
- `examples/` — sample project + sample ledger (24 runs)
- `tests/` — vitest tests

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

```sh
agentledger record --prompt "add tests" --agent claude-code --model claude-sonnet-4 --run-tests
```

### `list`

```sh
agentledger list [--agent <agent>] [--outcome <outcome>] [--since <date>] [--until <date>] [--limit N] [--json]
```

### `show`

```sh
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

Reads a JSON hook payload from stdin and appends a run. Accepts Claude Code / Cursor / generic shell payloads (`prompt`, `agent`, `model`, `tools`, `files`, `tests`, `tokens`, `cost_usd`, `outcome`, `exit_code`, `git_ref`, `timestamp`); derives outcome from `exit_code` when missing.

```sh
echo '{"prompt":"fix the bug","agent":"claude-code","exit_code":0}' | agentledger hook
```

Shell and Node wrappers in `hooks/` (`agentledger-hook.sh`, `agentledger-hook.js`) fall back to the repo-local CLI build when `agentledger` is not on PATH. See `examples/sample-project/` for a Claude Code `PostToolUse` wiring.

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

## Development

```sh
npm install
npm run build
npm test
npm run typecheck
```

## Wrapping as a VS Code plugin

Core logic lives in `@agentledger/core` (record/list/compare/verify over JSONL) with no framework dependencies. A VS Code extension can import it directly:

```ts
import { readLedger, appendEntry, compareEntries, verifyLedger } from '@agentledger/core';
```

Suggested extension shape:

- **Sidebar view** — list runs from `.agentledger/ledger.jsonl` (or a workspace-configured path), with outcome badges
- **Commands** — `AgentLedger: Record Run`, `AgentLedger: Compare Runs`, `AgentLedger: Verify Ledger`, `AgentLedger: Open Dashboard`
- **Inline badges** — cost/outcome shown next to entries in the sidebar

The extension should depend on `@agentledger/core` (workspace or published package) and keep all ledger logic in core — the extension only renders and forwards user input. See `packages/web` for the thin-wrapper pattern (core + tiny local server).

## License

MIT
