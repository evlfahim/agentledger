import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { appendEntry, readLedger, verifyLedger, hashEntry, GENESIS_HASH, type LedgerEntry } from '../src/index.js';

let dir: string;
let path: string;

const base = {
  timestamp: '2026-12-03T08:00:00.000Z',
  prompt: 'fix the bug',
  agent: 'claude-code',
  model: 'claude-sonnet-4',
  tools: ['read', 'edit'],
  files: ['src/a.ts'],
  tests: { passed: 3, failed: 0, duration_ms: 120 },
  tokens: 1000,
  cost_usd: 0.05,
  outcome: 'success' as const,
  git_ref: null
};

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'agentledger-'));
  path = join(dir, 'ledger.jsonl');
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

describe('appendEntry', () => {
  it('appends an entry with id, prev_hash genesis and hash', () => {
    const e = appendEntry(path, base);
    expect(e.id).toBeTruthy();
    expect(e.prev_hash).toBe(GENESIS_HASH);
    expect(e.hash).toMatch(/^[0-9a-f]{64}$/);
    expect(existsSync(path)).toBe(true);
  });

  it('chains entries via prev_hash', () => {
    const a = appendEntry(path, base);
    const b = appendEntry(path, { ...base, prompt: 'second' });
    expect(b.prev_hash).toBe(a.hash);
    const entries = readLedger(path);
    expect(entries).toHaveLength(2);
  });

  it('rejects invalid input', () => {
    expect(() => appendEntry(path, { ...base, prompt: '' })).toThrow(/Invalid entry/);
  });
});

describe('verifyLedger', () => {
  it('verifies a valid chain', () => {
    appendEntry(path, base);
    appendEntry(path, { ...base, prompt: 'b' });
    const r = verifyLedger(path);
    expect(r.ok).toBe(true);
    expect(r.entries).toBe(2);
  });

  it('detects tampered hash', () => {
    appendEntry(path, base);
    const lines = readFileSync(path, 'utf8').trim().split('\n');
    const e = JSON.parse(lines[0]) as LedgerEntry;
    e.prompt = 'tampered';
    writeFileSync(path, JSON.stringify(e) + '\n');
    const r = verifyLedger(path);
    expect(r.ok).toBe(false);
    expect(r.errors[0].message).toMatch(/hash mismatch/);
  });

  it('detects broken chain', () => {
    appendEntry(path, base);
    appendEntry(path, { ...base, prompt: 'b' });
    const lines = readFileSync(path, 'utf8').trim().split('\n');
    const e = JSON.parse(lines[1]) as LedgerEntry;
    e.prev_hash = 'deadbeef';
    // recompute hash so only chain check fails
    const { hash, ...rest } = e;
    e.hash = hashEntry(rest);
    writeFileSync(path, JSON.stringify(JSON.parse(lines[0])) + '\n' + JSON.stringify(e) + '\n');
    const r = verifyLedger(path);
    expect(r.ok).toBe(false);
    expect(r.errors.some((x) => x.message.includes('prev_hash mismatch'))).toBe(true);
  });

  it('returns ok for empty ledger', () => {
    const r = verifyLedger(path);
    expect(r.ok).toBe(true);
    expect(r.entries).toBe(0);
  });
});
