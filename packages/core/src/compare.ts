import type { LedgerEntry } from './schema.js';

export interface CompareRow {
  label: string;
  values: string[];
}

export interface CompareResult {
  entries: LedgerEntry[];
  rows: CompareRow[];
}

function fmtCost(n: number): string { return `$${n.toFixed(4)}`; }
function fmtDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  return `${(ms / 60000).toFixed(1)}m`;
}

export function compareEntries(entries: LedgerEntry[]): CompareResult {
  if (entries.length < 2) throw new Error('compare requires at least 2 entries');
  const rows: CompareRow[] = [
    { label: 'id', values: entries.map((e) => e.id.slice(0, 8)) },
    { label: 'timestamp', values: entries.map((e) => e.timestamp) },
    { label: 'agent', values: entries.map((e) => e.agent) },
    { label: 'model', values: entries.map((e) => e.model) },
    { label: 'outcome', values: entries.map((e) => e.outcome) },
    { label: 'prompt', values: entries.map((e) => e.prompt.length > 60 ? e.prompt.slice(0, 57) + '...' : e.prompt) },
    { label: 'cost', values: entries.map((e) => fmtCost(e.cost_usd)) },
    { label: 'tokens', values: entries.map((e) => String(e.tokens)) },
    { label: 'tests passed', values: entries.map((e) => String(e.tests.passed)) },
    { label: 'tests failed', values: entries.map((e) => String(e.tests.failed)) },
    { label: 'test duration', values: entries.map((e) => fmtDuration(e.tests.duration_ms)) },
    { label: 'test pass rate', values: entries.map((e) => {
      const total = e.tests.passed + e.tests.failed;
      return total === 0 ? 'n/a' : `${((e.tests.passed / total) * 100).toFixed(1)}%`;
    }) },
    { label: 'files changed', values: entries.map((e) => String(e.files.length)) },
    { label: 'tools used', values: entries.map((e) => String(e.tools.length)) },
    { label: 'git_ref', values: entries.map((e) => e.git_ref ?? '(none)') }
  ];
  return { entries, rows };
}

export function resolveEntries(entries: LedgerEntry[], ids: string[]): LedgerEntry[] {
  const out: LedgerEntry[] = [];
  for (const id of ids) {
    const matches = entries.filter((e) => e.id === id || e.id.startsWith(id));
    if (matches.length === 0) throw new Error(`no entry found matching: ${id}`);
    if (matches.length > 1) throw new Error(`ambiguous id prefix '${id}' matches ${matches.length} entries: ${matches.map((m) => m.id.slice(0, 8)).join(', ')}`);
    out.push(matches[0]);
  }
  return out;
}
