import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CLI = join(__dirname, '..', 'dist', 'cli.js');

describe('record command', () => {
  let dir: string;
  let ledger: string;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'agentledger-cli-'));
    ledger = join(dir, 'ledger.jsonl');
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it('appends a run from flags and prints the id', () => {
    const out = execFileSync('node', [CLI, 'record', '--ledger', ledger, '--prompt', 'p', '--agent', 'a', '--model', 'm', '--outcome', 'success'], { encoding: 'utf8' }).trim();
    expect(out).toMatch(/^[0-9a-f-]{36}$/);
    const lines = readFileSync(ledger, 'utf8').trim().split('\n');
    expect(lines).toHaveLength(1);
    const entry = JSON.parse(lines[0]);
    expect(entry.id).toBe(out);
    expect(entry.prompt).toBe('p');
  });

  it('appends a run from stdin JSON', () => {
    const out = execFileSync('node', [CLI, 'record', '--ledger', ledger], { encoding: 'utf8', input: JSON.stringify({ prompt: 'p', agent: 'a', model: 'm', outcome: 'failure' }) }).trim();
    expect(out).toBeTruthy();
    expect(readFileSync(ledger, 'utf8').trim().split('\n')).toHaveLength(1);
  });

  it('fails with non-zero exit on invalid input', () => {
    let code = 0;
    try {
      execFileSync('node', [CLI, 'record', '--ledger', ledger, '--agent', 'a'], { encoding: 'utf8', stdio: 'pipe' });
    } catch (e: any) { code = e.status; }
    expect(code).toBe(1);
    expect(existsSync(ledger)).toBe(false);
  });
});
