import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { readLedger, defaultLedgerPath, type LedgerEntry } from '@agentledger/core';
import { dashboardHtml } from './dashboard.js';

export interface DashboardServerOptions {
  ledgerPath?: string;
  port?: number;
  host?: string;
}

export function createDashboardServer(opts: DashboardServerOptions = {}) {
  const ledgerPath = opts.ledgerPath ?? defaultLedgerPath();
  const server = createServer((req: IncomingMessage, res: ServerResponse) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    if (url.pathname === '/' || url.pathname === '/index.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(dashboardHtml());
      return;
    }
    if (url.pathname === '/api/entries') {
      let entries: LedgerEntry[] = [];
      try { entries = readLedger(ledgerPath); } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }));
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(entries));
      return;
    }
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
  });
  return server;
}

export function startDashboard(opts: DashboardServerOptions = {}): Promise<{ port: number; close: () => Promise<void> }> {
  const port = opts.port ?? 0;
  const host = opts.host ?? '127.0.0.1';
  const server = createDashboardServer(opts);
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => {
      const addr = server.address();
      const actualPort = typeof addr === 'object' && addr ? addr.port : port;
      resolve({ port: actualPort, close: () => new Promise<void>((res) => server.close(() => res())) });
    });
  });
}
