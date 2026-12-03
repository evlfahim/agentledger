#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { coreVersion, defaultLedgerPath, appendEntry, type NewLedgerEntry } from '@agentledger/core';

const args = process.argv.slice(2);

function argValue(flag: string): string | undefined {
  const i = args.indexOf(flag);
  if (i === -1) return undefined;
  return args[i + 1];
}

function argList(flag: string): string[] | undefined {
  const v = argValue(flag);
  if (v === undefined) return undefined;
  return v.split(',').map((s) => s.trim()).filter(Boolean);
}

function argNumber(flag: string): number | undefined {
  const v = argValue(flag);
  if (v === undefined) return undefined;
  const n = Number(v);
  if (!Number.isFinite(n)) throw new Error(`Invalid number for ${flag}: ${v}`);
  return n;
}

function readStdin(): string {
  if (process.stdin.isTTY) return '';
  try {
    return readFileSync(0, 'utf8');
  } catch {
    return '';
  }
}

if (args.includes('--version') || args.includes('-v')) {
  console.log(coreVersion());
  process.exit(0);
}

const cmd = args[0];

if (cmd === 'record') {
  try {
    const ledgerPath = argValue('--ledger') ?? defaultLedgerPath();
    let input: Record<string, unknown> = {};
    const stdinData = readStdin().trim();
    const dataFlags = ['--prompt','--agent','--model','--outcome','--timestamp','--git-ref','--id','--tools','--files','--tokens','--cost','--tests-passed','--tests-failed','--tests-duration-ms'];
    const hasDataFlags = dataFlags.some((f) => args.includes(f));
    if (stdinData && (args.includes('--stdin') || !hasDataFlags)) {
      input = JSON.parse(stdinData);
    }
    // flag overrides
    const prompt = argValue('--prompt');
    const agent = argValue('--agent');
    const model = argValue('--model');
    const outcome = argValue('--outcome');
    const timestamp = argValue('--timestamp');
    const gitRef = argValue('--git-ref');
    const id = argValue('--id');
    const tools = argList('--tools');
    const files = argList('--files');
    const tokens = argNumber('--tokens');
    const cost = argNumber('--cost');
    const testsPassed = argNumber('--tests-passed');
    const testsFailed = argNumber('--tests-failed');
    const testsDuration = argNumber('--tests-duration-ms');

    if (prompt !== undefined) input.prompt = prompt;
    if (agent !== undefined) input.agent = agent;
    if (model !== undefined) input.model = model;
    if (outcome !== undefined) input.outcome = outcome;
    if (timestamp !== undefined) input.timestamp = timestamp;
    if (gitRef !== undefined) input.git_ref = gitRef;
    if (id !== undefined) input.id = id;
    if (tools !== undefined) input.tools = tools;
    if (files !== undefined) input.files = files;
    if (tokens !== undefined) input.tokens = tokens;
    if (cost !== undefined) input.cost_usd = cost;
    if (testsPassed !== undefined || testsFailed !== undefined || testsDuration !== undefined) {
      const prev = (input.tests as Record<string, unknown> | undefined) ?? {};
      input.tests = {
        passed: testsPassed ?? (prev.passed as number | undefined) ?? 0,
        failed: testsFailed ?? (prev.failed as number | undefined) ?? 0,
        duration_ms: testsDuration ?? (prev.duration_ms as number | undefined) ?? 0
      };
    }

    input.timestamp = input.timestamp ?? new Date().toISOString();
    input.tools = input.tools ?? [];
    input.files = input.files ?? [];
    input.tests = input.tests ?? { passed: 0, failed: 0, duration_ms: 0 };
    input.tokens = input.tokens ?? 0;
    input.cost_usd = input.cost_usd ?? 0;
    input.outcome = input.outcome ?? 'unknown';
    input.git_ref = input.git_ref ?? null;

    const entry = appendEntry(ledgerPath, input as NewLedgerEntry);
    console.log(entry.id);
  } catch (err) {
    console.error(`record failed: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
} else if (cmd === 'verify') {
  const { verifyLedger } = await import('@agentledger/core');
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
} else {
  console.log('agentledger', coreVersion(), '- commands: record, verify');
  process.exit(cmd ? 1 : 0);
}
