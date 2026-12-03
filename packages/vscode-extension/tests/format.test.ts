import { describe, it, expect } from 'vitest';
import { formatCompareDocument, runLabel, runDescription, runTooltip, outcomeIcon } from '../src/format';
import { compareEntries, type LedgerEntry } from '@agentledger/core';

function entry(overrides: Partial<LedgerEntry> = {}): LedgerEntry {
  return {
    id: 'abcdef1234567890',
    timestamp: '2026-12-03T00:00:00.000Z',
    prompt: 'do the thing',
    agent: 'claude-code',
    model: 'claude-sonnet',
    tools: ['Read'],
    files: ['a.ts'],
    tests: { passed: 3, failed: 1, duration_ms: 1200 },
    tokens: 100,
    cost_usd: 0.0123,
    outcome: 'success',
    git_ref: null,
    prev_hash: '0'.repeat(64),
    hash: '1'.repeat(64),
    ...overrides
  };
}

describe('formatCompareDocument', () => {
  it('renders a markdown doc with one line per row', () => {
    const result = compareEntries([entry(), entry({ id: '99999999', outcome: 'failure' })]);
    const doc = formatCompareDocument(result);
    expect(doc).toContain('AgentLedger compare (2 runs)');
    expect(doc).toContain('**cost**');
    expect(doc).toContain('**outcome**');
  });
});

describe('run helpers', () => {
  it('labels, describes, tooltips and icons runs', () => {
    const e = entry();
    expect(runLabel(e)).toBe('do the thing');
    expect(runDescription(e)).toContain('success');
    expect(runTooltip(e)).toContain('claude-code');
    expect(outcomeIcon(e)).toBe('pass');
    expect(outcomeIcon(entry({ outcome: 'failure' }))).toBe('error');
    expect(outcomeIcon(entry({ outcome: 'cancelled' }))).toBe('circle-outline');
  });

  it('falls back for empty prompt', () => {
    expect(runLabel(entry({ prompt: '' }))).toBe('(empty prompt)');
  });
});
