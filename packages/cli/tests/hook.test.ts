import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CLI = new URL('../dist/cli.js', import.meta.url).pathname;

describe('agentledger hook', () => {
  let dir: string;
  beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'al-hook-')); });
  afterEach(() => { rmSync(dir, { recursive: true, force: true }); });

  it('appends a run from a stdin payload', () => {
    const ledger = join(dir, 'ledger.jsonl');
    const out = execFileSync('node', [CLI, 'hook', '--ledger', ledger], {
      input: JSON.stringify({ prompt: 'test hook', agent: 'claude-code', model: 'm', exit_code: 0 }),
      encoding: 'utf8'
    });
    expect(out.trim().length).toBeGreaterThan(0);
    const list = execFileSync('node', [CLI, 'list', '--ledger', ledger, '--json'], { encoding: 'utf8' });
    const entries = JSON.parse(list);
    expect(entries).toHaveLength(1);
    expect(entries[0].prompt).toBe('test hook');
    expect(entries[0].outcome).toBe('success');
  });
});
