import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { execFileSync, execSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CLI = join(__dirname, '..', 'dist', 'cli.js');

function run(args: string[], input?: string): string {
  return execFileSync('node', [CLI, ...args], { encoding: 'utf8', input });
}

describe('list and show', () => {
  let dir: string; let ledger: string;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'agentledger-ls-'));
    ledger = join(dir, 'ledger.jsonl');
    run(['record','--ledger',ledger,'--prompt','a','--agent','claude','--model','opus','--outcome','success','--timestamp','2026-12-01T10:00:00Z','--tokens','100','--cost','0.01']);
    run(['record','--ledger',ledger,'--prompt','b','--agent','cursor','--model','sonnet','--outcome','failure','--timestamp','2026-12-02T10:00:00Z','--tokens','200','--cost','0.02']);
    run(['record','--ledger',ledger,'--prompt','c','--agent','claude','--model','opus','--outcome','partial','--timestamp','2026-12-03T10:00:00Z','--tokens','300','--cost','0.03']);
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it('lists all entries', () => {
    const out = run(['list','--ledger',ledger]);
    expect(out).toContain('3 run(s)');
  });

  it('filters by agent', () => {
    const out = run(['list','--ledger',ledger,'--agent','claude']);
    expect(out).toContain('2 run(s)');
  });

  it('filters by outcome', () => {
    const out = run(['list','--ledger',ledger,'--outcome','failure']);
    expect(out).toContain('1 run(s)');
  });

  it('filters by date range', () => {
    const out = run(['list','--ledger',ledger,'--since','2026-12-02','--until','2026-12-02T23:59:59Z']);
    expect(out).toContain('1 run(s)');
  });

  it('shows an entry by id prefix', () => {
    const json = JSON.parse(run(['list','--ledger',ledger,'--json']));
    const id = json[0].id;
    const out = run(['show','--ledger',ledger,id.slice(0,8)]);
    expect(out).toContain('prompt:    a');
    expect(out).toContain(id);
  });

  it('errors on unknown id', () => {
    let code = 0;
    try { run(['show','--ledger',ledger,'zzzzzzzz']); } catch (e: any) { code = e.status; }
    expect(code).toBe(1);
  });
});
