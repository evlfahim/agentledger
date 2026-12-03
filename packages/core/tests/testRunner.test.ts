import { describe, it, expect } from 'vitest';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { detectTestCommand, runTests } from '../src/testRunner.js';

describe('testRunner', () => {
  it('detects test script from package.json', () => {
    const dir = mkdtempSync(join(tmpdir(), 'al-'));
    writeFileSync(join(dir, 'package.json'), JSON.stringify({ scripts: { test: 'echo hi' } }));
    expect(detectTestCommand(dir)).toBe('echo hi');
    rmSync(dir, { recursive: true, force: true });
  });

  it('returns null when no test script', () => {
    const dir = mkdtempSync(join(tmpdir(), 'al-'));
    writeFileSync(join(dir, 'package.json'), JSON.stringify({ scripts: {} }));
    expect(detectTestCommand(dir)).toBeNull();
    rmSync(dir, { recursive: true, force: true });
  });

  it('runs a command and parses counts', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'al-'));
    const r = await runTests(dir, 'echo "Tests  3 passed | 1 failed"');
    expect(r.passed).toBe(3);
    expect(r.failed).toBe(1);
    expect(r.exitCode).toBe(0);
    expect(r.duration_ms).toBeGreaterThanOrEqual(0);
    rmSync(dir, { recursive: true, force: true });
  });

  it('captures non-zero exit', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'al-'));
    const r = await runTests(dir, 'echo "2 failed"; exit 1');
    expect(r.exitCode).toBe(1);
    expect(r.failed).toBe(2);
    rmSync(dir, { recursive: true, force: true });
  });
});
