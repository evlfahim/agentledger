import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { appendEntry, type NewLedgerEntry } from '@agentledger/core';
import { startDashboard } from '../src/server.js';
import { dashboardHtml } from '../src/dashboard.js';

let dir: string;
let ledger: string;
let server: { port: number; close: () => Promise<void> };

function entry(i: number): NewLedgerEntry {
  return {
    timestamp: new Date(2026, 0, i + 1).toISOString(),
    prompt: `prompt ${i}`, agent: 'claude', model: 'm',
    tools: [], files: [], tests: { passed: 1, failed: 0, duration_ms: 10 },
    tokens: 100, cost_usd: 0.01 * i, outcome: i % 2 ? 'success' : 'failure', git_ref: null
  };
}

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'agentledger-web-'));
  ledger = join(dir, 'ledger.jsonl');
  for (let i = 0; i < 3; i++) appendEntry(ledger, entry(i));
  server = await startDashboard({ ledgerPath: ledger, port: 0 });
});

afterAll(async () => {
  await server.close();
  rmSync(dir, { recursive: true, force: true });
});

describe('dashboard server', () => {
  it('serves HTML at /', async () => {
    const res = await fetch(`http://127.0.0.1:${server.port}/`);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/html');
    const body = await res.text();
    expect(body).toContain('AgentLedger');
    expect(body).toContain('/api/entries');
  });

  it('serves entries JSON at /api/entries', async () => {
    const res = await fetch(`http://127.0.0.1:${server.port}/api/entries`);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data).toHaveLength(3);
    expect(data[0].prompt).toBe('prompt 0');
  });

  it('404s unknown paths', async () => {
    const res = await fetch(`http://127.0.0.1:${server.port}/nope`);
    expect(res.status).toBe(404);
  });

  it('dashboardHtml is self-contained', () => {
    const html = dashboardHtml();
    expect(html).toContain('<script>');
    expect(html).toContain('</html>');
  });
});
