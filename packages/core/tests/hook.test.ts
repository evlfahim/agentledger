import { describe, it, expect } from 'vitest';
import { mapHookPayload } from '../src/hook.js';

describe('mapHookPayload', () => {
  it('maps a full Claude Code-style payload', () => {
    const e = mapHookPayload({
      prompt: 'fix the bug', agent: 'claude-code', model: 'claude-sonnet-4',
      tools: ['Read', 'Edit'], files: ['src/a.ts'],
      tests: { passed: 3, failed: 1, duration_ms: 120 },
      tokens: 500, cost_usd: 0.01, outcome: 'success', git_ref: 'abc123',
      timestamp: '2026-12-03T00:00:00.000Z'
    });
    expect(e.prompt).toBe('fix the bug');
    expect(e.agent).toBe('claude-code');
    expect(e.tools).toEqual(['Read', 'Edit']);
    expect(e.tests).toEqual({ passed: 3, failed: 1, duration_ms: 120 });
    expect(e.outcome).toBe('success');
    expect(e.git_ref).toBe('abc123');
  });

  it('derives outcome from exit_code when outcome missing', () => {
    expect(mapHookPayload({ prompt: 'x', exit_code: 0 }).outcome).toBe('success');
    expect(mapHookPayload({ prompt: 'x', exit_code: 2 }).outcome).toBe('failure');
  });

  it('falls back to defaults for empty payload', () => {
    const e = mapHookPayload({});
    expect(e.prompt).toBe('(hook run)');
    expect(e.agent).toBe('claude-code');
    expect(e.model).toBe('unknown');
    expect(e.tools).toEqual([]);
    expect(e.outcome).toBe('unknown');
    expect(e.timestamp).toBeTruthy();
  });

  it('parses comma-separated tools/files strings', () => {
    const e = mapHookPayload({ prompt: 'x', tools: 'Read,Edit', files: 'a.ts,b.ts' });
    expect(e.tools).toEqual(['Read', 'Edit']);
    expect(e.files).toEqual(['a.ts', 'b.ts']);
  });
});
