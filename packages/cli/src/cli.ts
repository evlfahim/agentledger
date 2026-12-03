#!/usr/bin/env node
import { coreVersion, defaultLedgerPath, verifyLedger } from '@agentledger/core';

const args = process.argv.slice(2);

function argValue(flag: string): string | undefined {
  const i = args.indexOf(flag);
  if (i === -1) return undefined;
  return args[i + 1];
}

if (args.includes('--version') || args.includes('-v')) {
  console.log(coreVersion());
  process.exit(0);
}

const cmd = args[0];

if (cmd === 'verify') {
  const path = argValue('--ledger') ?? defaultLedgerPath();
  const r = verifyLedger(path);
  if (r.ok) {
    console.log(`OK: ${r.entries} entries verified`);
    process.exit(0);
  } else {
    console.error(`FAILED: ${r.entries} entries, ${r.errors.length} error(s)`);
    for (const e of r.errors) console.error(`  line ${e.line}: ${e.message}`);
    process.exit(1);
  }
}

console.log('agentledger', coreVersion(), '- commands: verify');
