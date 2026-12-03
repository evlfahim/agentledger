#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { startDashboard } from '@agentledger/web';
import {
  coreVersion, defaultLedgerPath, appendEntry, readLedger, filterEntries, runTests, detectTestCommand,
  type NewLedgerEntry, type LedgerEntry, type Outcome, compareEntries, resolveEntries, mapHookPayload, exportEntries
} from '@agentledger/core';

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

function fmtCost(n: number): string { return `$${n.toFixed(4)}`; }
function fmtDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  return `${(ms / 60000).toFixed(1)}m`;
}
function fmtDate(iso: string): string {
  const d = new Date(iso);
  return d.toISOString().replace('T', ' ').slice(0, 19) + 'Z';
}
function outcomeColor(o: string): string {
  if (!process.stdout.isTTY) return o;
  const map: Record<string, string> = { success: '\x1b[32m', failure: '\x1b[31m', partial: '\x1b[33m', unknown: '\x1b[90m' };
  return `${map[o] ?? ''}${o}\x1b[0m`;
}

function printTable(entries: LedgerEntry[]): void {
  if (entries.length === 0) { console.log('(no runs match)'); return; }
  const rows = entries.map((e) => ({
    id: e.id.slice(0, 8),
    date: fmtDate(e.timestamp),
    agent: e.agent,
    model: e.model,
    outcome: outcomeColor(e.outcome),
    cost: fmtCost(e.cost_usd),
    tests: `${e.tests.passed}/${e.tests.passed + e.tests.failed}`,
    tokens: String(e.tokens)
  }));
  const cols: (keyof typeof rows[number])[] = ['id', 'date', 'agent', 'model', 'outcome', 'cost', 'tests', 'tokens'];
  const widths = cols.map((c) => Math.max(c.length, ...rows.map((r) => stripAnsi(r[c]).length)));
  const header = cols.map((c, i) => c.toUpperCase().padEnd(widths[i])).join('  ');
  console.log(header);
  console.log(widths.map((w) => '-'.repeat(w)).join('  '));
  for (const r of rows) {
    console.log(cols.map((c, i) => r[c].padEnd(widths[i] + (stripAnsi(r[c]).length - r[c].length))).join('  '));
  }
  console.log(`\n${entries.length} run(s)`);
}

function stripAnsi(s: string): string { return s.replace(/\x1b\[[0-9;]*m/g, ''); }

function printEntryDetail(e: LedgerEntry): void {
  console.log(`id:        ${e.id}`);
  console.log(`timestamp: ${e.timestamp}`);
  console.log(`agent:     ${e.agent}`);
  console.log(`model:     ${e.model}`);
  console.log(`outcome:   ${outcomeColor(e.outcome)}`);
  console.log(`prompt:    ${e.prompt}`);
  console.log(`tokens:    ${e.tokens}`);
  console.log(`cost:      ${fmtCost(e.cost_usd)}`);
  console.log(`tests:     ${e.tests.passed} passed, ${e.tests.failed} failed, ${fmtDuration(e.tests.duration_ms)}`);
  console.log(`tools:     ${e.tools.length ? e.tools.join(', ') : '(none)'}`);
  console.log(`files:     ${e.files.length ? e.files.join(', ') : '(none)'}`);
  console.log(`git_ref:   ${e.git_ref ?? '(none)'}`);
  console.log(`prev_hash: ${e.prev_hash}`);
  console.log(`hash:      ${e.hash}`);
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
    if (args.includes('--run-tests')) {
      const testCmd = argValue('--test-command') ?? detectTestCommand();
      if (!testCmd) {
        console.error('record failed: no test command found (package.json scripts.test missing); use --test-command');
        process.exit(1);
      }
      console.error(`running tests: ${testCmd}`);
      const r = await runTests(process.cwd(), testCmd);
      const testsObj = { passed: r.passed, failed: r.failed, duration_ms: r.duration_ms };
      input.tests = testsObj;
      if (input.outcome === undefined) input.outcome = r.exitCode === 0 ? 'success' : 'failure';
      console.error(`tests: ${r.passed} passed, ${r.failed} failed, ${r.duration_ms}ms (exit ${r.exitCode})`);
    }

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
} else if (cmd === 'hook') {
  try {
    const ledgerPath = argValue('--ledger') ?? defaultLedgerPath();
    const stdinData = readStdin().trim();
    if (!stdinData) {
      console.error('hook failed: expected a JSON hook payload on stdin');
      process.exit(1);
    }
    const payload = JSON.parse(stdinData);
    const entry = appendEntry(ledgerPath, mapHookPayload(payload));
    console.log(entry.id);
  } catch (err) {
    console.error(`hook failed: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
} else if (cmd === 'serve') {
  try {
    const path = argValue('--ledger') ?? defaultLedgerPath();
    const port = argValue('--port') ? Number(argValue('--port')) : 0;
    const host = argValue('--host') ?? '127.0.0.1';
    const { port: actualPort } = await startDashboard({ ledgerPath: path, port, host });
    console.log(`AgentLedger dashboard: http://${host}:${actualPort}/`);
    console.log('Press Ctrl+C to stop');
    await new Promise(() => {});
  } catch (err) {
    console.error(`serve failed: ${err instanceof Error ? err.message : String(err)}`);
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
} else if (cmd === 'list') {
  try {
    const path = argValue('--ledger') ?? defaultLedgerPath();
    const agent = argValue('--agent');
    const outcome = argValue('--outcome') as Outcome | undefined;
    const since = argValue('--since');
    const until = argValue('--until');
    const limit = argValue('--limit') ? Number(argValue('--limit')) : undefined;
    let entries = readLedger(path);
    entries = filterEntries(entries, { agent, outcome, since, until });
    if (limit !== undefined && Number.isFinite(limit)) entries = entries.slice(-limit);
    if (args.includes('--json')) {
      console.log(JSON.stringify(entries, null, 2));
    } else {
      printTable(entries);
    }
  } catch (err) {
    console.error(`list failed: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
} else if (cmd === 'show') {
  try {
    const path = argValue('--ledger') ?? defaultLedgerPath();
    const flagsWithValue = new Set(['--ledger','--agent','--outcome','--since','--until','--limit']);
    const positional: string[] = [];
    for (let i = 1; i < args.length; i++) {
      const a = args[i];
      if (a.startsWith('--')) {
        if (flagsWithValue.has(a)) i++;
        continue;
      }
      positional.push(a);
    }
    const idArg = positional[0];
    if (!idArg) {
      console.error('show requires an entry id (or unique prefix)');
      process.exit(1);
    }
    const entries = readLedger(path);
    const matches = entries.filter((e) => e.id === idArg || e.id.startsWith(idArg));
    if (matches.length === 0) {
      console.error(`no entry found matching: ${idArg}`);
      process.exit(1);
    }
    if (matches.length > 1) {
      console.error(`ambiguous id prefix '${idArg}' matches ${matches.length} entries:`);
      for (const m of matches) console.error(`  ${m.id}  ${fmtDate(m.timestamp)}  ${m.agent}  ${m.outcome}`);
      process.exit(1);
    }
    const e = matches[0];
    if (args.includes('--json')) {
      console.log(JSON.stringify(e, null, 2));
    } else {
      printEntryDetail(e);
    }
  } catch (err) {
    console.error(`show failed: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
} else if (cmd === 'compare') {
  try {
    const path = argValue('--ledger') ?? defaultLedgerPath();
    const flagsWithValue = new Set(['--ledger']);
    const positional: string[] = [];
    for (let i = 1; i < args.length; i++) {
      const a = args[i];
      if (a.startsWith('--')) {
        if (flagsWithValue.has(a)) i++;
        continue;
      }
      positional.push(a);
    }
    if (positional.length < 2) {
      console.error('compare requires at least 2 entry ids (or unique prefixes)');
      process.exit(1);
    }
    const entries = readLedger(path);
    const selected = resolveEntries(entries, positional);
    const result = compareEntries(selected);
    if (args.includes('--json')) {
      console.log(JSON.stringify(result, null, 2));
    } else {
      const labelWidth = Math.max(...result.rows.map((r) => r.label.length));
      const colWidths = selected.map((_, i) => Math.max(...result.rows.map((r) => r.values[i].length), 8));
      const header = ' '.repeat(labelWidth) + '  ' + selected.map((e, i) => e.id.slice(0, 8).padEnd(colWidths[i])).join('  ');
      console.log(header);
      console.log('-'.repeat(header.length));
      for (const row of result.rows) {
        console.log(row.label.padEnd(labelWidth) + '  ' + row.values.map((v, i) => v.padEnd(colWidths[i])).join('  '));
      }
    }
  } catch (err) {
    console.error(`compare failed: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
} else if (cmd === 'export') {
  try {
    const path = argValue('--ledger') ?? defaultLedgerPath();
    const format = (argValue('--format') ?? 'csv').toLowerCase();
    if (format !== 'csv' && format !== 'json') {
      console.error(`export failed: unknown format '${format}' (use csv or json)`);
      process.exit(1);
    }
    const agent = argValue('--agent');
    const outcome = argValue('--outcome') as Outcome | undefined;
    const since = argValue('--since');
    const until = argValue('--until');
    let entries = readLedger(path);
    entries = filterEntries(entries, { agent, outcome, since, until });
    const out = argValue('--out');
    const text = exportEntries(entries, format as 'csv' | 'json');
    if (out) {
      const { writeFileSync } = await import('node:fs');
      writeFileSync(out, text);
      console.error(`exported ${entries.length} run(s) to ${out}`);
    } else {
      process.stdout.write(text);
    }
  } catch (err) {
    console.error(`export failed: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
} else {
  console.log('agentledger', coreVersion(), '- commands: record, list, show, compare, verify, hook, serve, export');
  process.exit(cmd ? 1 : 0);
}
