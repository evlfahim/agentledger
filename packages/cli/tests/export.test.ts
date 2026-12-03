import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CLI = new URL('../dist/cli.js', import.meta.url).pathname;
let dir: string;
beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'al-export-')); });
afterEach(() => { rmSync(dir, { recursive: true, force: true }); });

function record(ledger: string) {
  execFileSync('node', [CLI, 'record', '--ledger', ledger, '--prompt', 'test', '--agent', 'a', '--model', 'm', '--outcome', 'success', '--tokens', '1', '--cost', '0.01', '--tests-passed', '1', '--tests-failed', '0', '--tests-duration-ms', '10'], { stdio: 'pipe' });
}

describe('export command', () => {
  it('exports CSV to stdout', () => {
    const ledger = join(dir, 'l.jsonl');
    record(ledger);
    const out = execFileSync('node', [CLI, 'export', '--ledger', ledger, '--format', 'csv'], { encoding: 'utf8' });
    expect(out.split('\n')[0]).toContain('id,timestamp,agent');
    expect(out.split('\n').filter(Boolean).length).toBe(2);
  });
  it('exports JSON to a file', () => {
    const ledger = join(dir, 'l.jsonl');
    const outFile = join(dir, 'out.json');
    record(ledger);
    execFileSync('node', [CLI, 'export', '--ledger', ledger, '--format', 'json', '--out', outFile], { stdio: 'pipe' });
    const parsed = JSON.parse(readFileSync(outFile, 'utf8'));
    expect(parsed).toHaveLength(1);
    expect(parsed[0].agent).toBe('a');
  });
  it('rejects unknown format', () => {
    const ledger = join(dir, 'l.jsonl');
    record(ledger);
    expect(() => execFileSync('node', [CLI, 'export', '--ledger', ledger, '--format', 'xml'], { stdio: 'pipe' })).toThrow();
  });
});
