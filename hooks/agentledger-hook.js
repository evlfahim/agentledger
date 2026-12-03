#!/usr/bin/env node
// Node variant of the auto-capture hook: reads a hook payload from stdin and
// appends a run via the CLI (falling back to the repo-local CLI build).
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const input = readFileSync(0, 'utf8');
const ledger = process.env.AGENTLEDGER_LEDGER || '.agentledger/ledger.jsonl';
const here = dirname(fileURLToPath(import.meta.url));
const localCli = join(here, '..', 'packages', 'cli', 'dist', 'cli.js');

function run(cmd, args) {
  return execFileSync(cmd, args, { input, encoding: 'utf8' });
}

try {
  process.stdout.write(run('agentledger', ['hook', '--ledger', ledger]));
} catch (err) {
  if (err && err.code === 'ENOENT') {
    try {
      process.stdout.write(run(process.execPath, [localCli, 'hook', '--ledger', ledger]));
    } catch (err2) {
      process.stderr.write(`agentledger-hook: ${err2.message}\n`);
      process.exit(1);
    }
  } else {
    process.stderr.write(`agentledger-hook: ${err.message}\n`);
    process.exit(1);
  }
}
