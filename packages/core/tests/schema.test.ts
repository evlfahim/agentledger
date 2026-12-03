import { describe, it, expect } from 'vitest';
import { validateEntry, validateNewEntry, type LedgerEntry } from '../src/index.js';

const valid: LedgerEntry = {
  id: 'run_1',
  timestamp: '2026-12-03T08:00:00.000Z',
  prompt: 'fix the bug',
  agent: 'claude-code',
  model: 'claude-sonnet-4',
  tools: ['read', 'edit'],
  files: ['src/a.ts'],
  tests: { passed: 3, failed: 1, duration_ms: 1200 },
  tokens: 1500,
  cost_usd: 0.02,
  outcome: 'success',
  git_ref: 'abc123',
  prev_hash: '0'.repeat(64),
  hash: 'a'.repeat(64)
};

describe('validateEntry', () => {
  it('accepts a valid entry', () => {
    const r = validateEntry(valid);
    expect(r.ok).toBe(true);
  });
  it('rejects missing prompt', () => {
    const r = validateEntry({ ...valid, prompt: '' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.issues.some(i => i.path === 'prompt')).toBe(true);
  });
  it('rejects bad outcome', () => {
    const r = validateEntry({ ...valid, outcome: 'maybe' });
    expect(r.ok).toBe(false);
  });
  it('rejects negative cost', () => {
    const r = validateEntry({ ...valid, cost_usd: -1 });
    expect(r.ok).toBe(false);
  });
  it('rejects bad timestamp', () => {
    const r = validateEntry({ ...valid, timestamp: 'not-a-date' });
    expect(r.ok).toBe(false);
  });
  it('rejects non-integer tests.passed', () => {
    const r = validateEntry({ ...valid, tests: { passed: 1.5, failed: 0, duration_ms: 0 } });
    expect(r.ok).toBe(false);
  });
  it('rejects non-string tools', () => {
    const r = validateEntry({ ...valid, tools: ['ok', 42] });
    expect(r.ok).toBe(false);
  });
  it('rejects non-object', () => {
    expect(validateEntry(null).ok).toBe(false);
    expect(validateEntry('x').ok).toBe(false);
  });
});

describe('validateNewEntry', () => {
  it('accepts a new entry without id/hash', () => {
    const { id, prev_hash, hash, ...rest } = valid;
    const r = validateNewEntry(rest);
    expect(r.ok).toBe(true);
  });
  it('rejects missing agent', () => {
    const { id, prev_hash, hash, ...rest } = valid;
    const r = validateNewEntry({ ...rest, agent: '' });
    expect(r.ok).toBe(false);
  });
  it('allows git_ref null or undefined', () => {
    const { id, prev_hash, hash, ...rest } = valid;
    expect(validateNewEntry({ ...rest, git_ref: null }).ok).toBe(true);
    const { git_ref, ...rest2 } = rest;
    expect(validateNewEntry(rest2).ok).toBe(true);
  });
});
