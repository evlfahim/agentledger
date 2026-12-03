// Generates a sample ledger of 24 runs for demos.
// Usage: node scripts/generate-sample-ledger.mjs [output-path]
import { appendEntry, defaultLedgerPath } from '@agentledger/core';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { dirname } from 'node:path';

const out = process.argv[2] ?? 'examples/sample-ledger.jsonl';
try { rmSync(out); } catch {}

const agents = ['claude-code', 'cursor', 'aider', 'codex'];
const models = ['claude-sonnet-4', 'gpt-4o', 'claude-opus-4', 'gemini-2.5-pro'];
const prompts = [
  'Fix the failing login test',
  'Add CSV export to the report module',
  'Refactor the ledger store to use hash chaining',
  'Write unit tests for the compare command',
  'Update README with quickstart',
  'Fix race condition in the web server',
  'Add outcome filter to the dashboard',
  'Implement CSV export command',
  'Migrate sample project to new schema',
  'Add hook payload mapping',
  'Fix flaky test in testRunner',
  'Add verify command to CLI',
  'Refactor CLI arg parsing',
  'Add sample dataset generator',
  'Fix CSV escaping for quoted commas',
  'Add --run-tests flag to record',
  'Add compare command',
  'Add list filters',
  'Add show command',
  'Add hook command',
  'Add serve command',
  'Add test-runner integration',
  'Add hash chain to store',
  'Add schema validation'
];
const tools = ['read_file', 'write_file', 'run_tests', 'grep', 'git_diff', 'shell'];
const files = ['src/store.ts', 'src/cli.ts', 'src/schema.ts', 'src/compare.ts', 'src/export.ts', 'README.md', 'package.json', 'src/server.ts'];
const outcomes = ['success', 'success', 'success', 'failure', 'partial', 'unknown'];

const start = Date.parse('2026-11-01T09:00:00Z');
for (let i = 0; i < 24; i++) {
  const agent = agents[i % agents.length];
  const model = models[i % models.length];
  const passed = 5 + ((i * 7) % 40);
  const failed = (i * 3) % 5;
  const outcome = outcomes[i % outcomes.length];
  const entry = {
    timestamp: new Date(start + i * 26 * 3600 * 1000).toISOString(),
    prompt: prompts[i % prompts.length],
    agent,
    model,
    tools: [tools[i % tools.length], tools[(i + 2) % tools.length]],
    files: [files[i % files.length], files[(i + 3) % files.length]],
    tests: { passed, failed, duration_ms: 800 + (i * 137) % 9000 },
    tokens: 1200 + (i * 977) % 18000,
    cost_usd: Math.round((0.02 + (i * 0.037) % 0.85) * 10000) / 10000,
    outcome,
    git_ref: `abc${String(i).padStart(4, '0')}`
  };
  appendEntry(out, entry);
}
console.log(`wrote ${out}`);
