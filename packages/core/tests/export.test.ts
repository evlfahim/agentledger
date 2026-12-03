import { describe, it, expect } from 'vitest';
import { toCSV, toJSON, exportEntries, entryToRow, EXPORT_COLUMNS } from '../src/export.js';
import type { LedgerEntry } from '../src/schema.js';

const entry: LedgerEntry = {
  id: 'id-1', timestamp: '2026-11-01T00:00:00Z', prompt: 'Fix "quoted", prompt',
  agent: 'claude-code', model: 'claude-sonnet-4', tools: ['read_file'], files: ['a.ts','b.ts'],
  tests: { passed: 3, failed: 1, duration_ms: 100 }, tokens: 100, cost_usd: 0.05,
  outcome: 'success', git_ref: null, prev_hash: '0'.repeat(64), hash: 'abc'
};

describe('export', () => {
  it('CSV escapes commas and quotes', () => {
    const csv = toCSV([entry]);
    expect(csv).toContain('"Fix ""quoted"", prompt"');
    expect(csv.split('\n')[0]).toBe(EXPORT_COLUMNS.join(','));
  });
  it('entryToRow flattens files/tools to counts', () => {
    const row = entryToRow(entry);
    expect(row.files_changed).toBe(2);
    expect(row.tools_used).toBe(1);
    expect(row.git_ref).toBeNull();
  });
  it('toJSON round-trips entries', () => {
    const parsed = JSON.parse(toJSON([entry]));
    expect(parsed[0].id).toBe('id-1');
  });
  it('exportEntries rejects unknown format', () => {
    expect(() => exportEntries([entry], 'xml' as never)).toThrow();
  });
});
