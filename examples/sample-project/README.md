# Sample project

A tiny sample project wired to AgentLedger auto-capture.

- `.claude/settings.json` registers a `PostToolUse` hook that pipes the hook
  payload into `agentledger hook`, appending a run to
  `.agentledger/ledger.jsonl`.
- `hooks/agentledger-hook.sh` / `.js` in the repo root are generic shell/Node
  variants you can wire into any agent harness.

Try it:

```sh
cd examples/sample-project
echo '{"prompt":"fix the bug","agent":"claude-code","model":"claude-sonnet-4","exit_code":0}' | npx agentledger hook
npx agentledger list
```
