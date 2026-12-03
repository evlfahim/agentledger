import { describe, it, expect } from 'vitest';
import { compareEntries, resolveEntries } from '../src/index.js';
import type { LedgerEntry } from '../src/index.js';

function entry(id: string, over: Partial<LedgerEntry> = {}): LedgerEntry {
  return {
    id, timestamp: '2026-12-03T00:00:00.000Z', prompt: 'p', agent: 'a', model: 'm',
    tools: ['t'], files: ['f1','f2'], tests: { passed: 3, failed: 1, duration_ms: 1500 },
    tokens: 100, cost_usd: 0.01, outcome: 'success', git_ref: null,
    prev_hash: 'x', hash: 'y', ...over
  };
}

describe('compareEntries', () => {
  it('builds side-by-side rows', () => {
    const r = compareEntries([entry('aaaa1111'), entry('bbbb2222', { cost_usd: 0.02 })]);
    expect(r.rows.length).toBeGreaterThan(5);
    const cost = r.rows.find((x) => x.label === 'cost')!;
    expect(cost.values).toEqual(['$0.0100', '$0.0200']);
  });
  it('computes pass rate and n/a for zero tests', () => {
    const r = compareEntries([entry('aaaa1111'), entry('bbbb2222', { tests: { passed: 0, failed: 0, duration_ms: 0 } })]);
    const pr = r.rows.find((x) => x.label === 'test pass rate')!;
    expect(pr.values[0]).toBe('75.0%');
    expect(pr.values[1]).toBe('n/a');
  });
  it('throws with fewer than 2 entries', () => {
    expect(() => compareEntries([entry('aaaa1111')])).toThrow();
  });
});

describe('resolveEntries', () => {
  const list = [entry('aaaa1111-aaaa'), entry('bbbb2222-bbbb')];
  it('resolves by full id and prefix', () => {
    expect(resolveEntries(list, ['aaaa1111-aaaa', 'bbbb'])).toHaveLength(2);
  });
  it('throws on unknown id', () => {
    expect(() => resolveEntries(list, ['zzzz'])).toThrow(/no entry/);
  });
  it('throws on ambiguous prefix', () => {
    const dup = [entry('aaaa1111-aaaa'), entry('aaaa1111-bbbb')];
    expect(() => resolveEntries(dup, ['aaaa1111'])).toThrow(/ambiguous/);
  });
});
