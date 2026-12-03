import type { LedgerEntry } from './schema.js';

function csvEscape(value: unknown): string {
  const s = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

export const EXPORT_COLUMNS = [
  'id', 'timestamp', 'agent', 'model', 'outcome', 'prompt',
  'tokens', 'cost_usd', 'tests_passed', 'tests_failed', 'tests_duration_ms',
  'files_changed', 'tools_used', 'git_ref', 'hash'
] as const;

export function entryToRow(e: LedgerEntry): Record<string, string | number | null> {
  return {
    id: e.id,
    timestamp: e.timestamp,
    agent: e.agent,
    model: e.model,
    outcome: e.outcome,
    prompt: e.prompt,
    tokens: e.tokens,
    cost_usd: e.cost_usd,
    tests_passed: e.tests.passed,
    tests_failed: e.tests.failed,
    tests_duration_ms: e.tests.duration_ms,
    files_changed: e.files.length,
    tools_used: e.tools.length,
    git_ref: e.git_ref,
    hash: e.hash
  };
}

export function toCSV(entries: LedgerEntry[]): string {
  const header = EXPORT_COLUMNS.join(',');
  const lines = entries.map((e) => {
    const row = entryToRow(e);
    return EXPORT_COLUMNS.map((c) => csvEscape(row[c])).join(',');
  });
  return [header, ...lines].join('\n') + (entries.length ? '\n' : '');
}

export function toJSON(entries: LedgerEntry[]): string {
  return JSON.stringify(entries, null, 2) + '\n';
}

export function exportEntries(entries: LedgerEntry[], format: 'csv' | 'json'): string {
  if (format === 'csv') return toCSV(entries);
  if (format === 'json') return toJSON(entries);
  throw new Error(`Unknown export format: ${format}`);
}
