import { createHash, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, appendFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { validateEntry, validateNewEntry, type LedgerEntry, type NewLedgerEntry, type ValidationIssue } from './schema.js';

export const GENESIS_HASH = '0'.repeat(64);

export function defaultLedgerPath(cwd: string = process.cwd()): string {
  return join(cwd, '.agentledger', 'ledger.jsonl');
}

function canonical(obj: unknown): string {
  if (obj === null || typeof obj !== 'object') return JSON.stringify(obj);
  if (Array.isArray(obj)) return '[' + obj.map(canonical).join(',') + ']';
  const rec = obj as Record<string, unknown>;
  const keys = Object.keys(rec).sort();
  return '{' + keys.map((k) => JSON.stringify(k) + ':' + canonical(rec[k])).join(',') + '}';
}

export function hashEntry(entry: Omit<LedgerEntry, 'hash'>): string {
  return createHash('sha256').update(canonical(entry), 'utf8').digest('hex');
}

export function computeHash(entry: Omit<LedgerEntry, 'hash'>): string {
  return hashEntry(entry);
}

export interface AppendResult {
  entry: LedgerEntry;
}

export interface VerifyResult {
  ok: boolean;
  entries: number;
  errors: { line: number; message: string }[];
}

export function readLedger(path: string): LedgerEntry[] {
  if (!existsSync(path)) return [];
  const raw = readFileSync(path, 'utf8');
  const entries: LedgerEntry[] = [];
  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  for (const line of lines) {
    const parsed = JSON.parse(line);
    const v = validateEntry(parsed);
    if (!v.ok) throw new Error(`Invalid entry in ledger: ${v.issues.map((i) => `${i.path}: ${i.message}`).join('; ')}`);
    entries.push(v.value);
  }
  return entries;
}

export function appendEntry(path: string, input: NewLedgerEntry): LedgerEntry {
  const v = validateNewEntry(input);
  if (!v.ok) {
    throw new Error(`Invalid entry: ${v.issues.map((i) => `${i.path}: ${i.message}`).join('; ')}`);
  }
  const entries = readLedger(path);
  const prev = entries.length > 0 ? entries[entries.length - 1] : null;
  const prev_hash = input.prev_hash ?? (prev ? prev.hash : GENESIS_HASH);
  const entry: LedgerEntry = {
    id: input.id ?? randomUUID(),
    timestamp: input.timestamp,
    prompt: input.prompt,
    agent: input.agent,
    model: input.model,
    tools: input.tools,
    files: input.files,
    tests: input.tests,
    tokens: input.tokens,
    cost_usd: input.cost_usd,
    outcome: input.outcome,
    git_ref: input.git_ref ?? null,
    prev_hash,
    hash: ''
  };
  const { hash: _h, ...rest } = entry;
  entry.hash = hashEntry(rest);
  const full = validateEntry(entry);
  if (!full.ok) throw new Error(`Internal error: computed entry invalid: ${full.issues.map((i) => i.message).join('; ')}`);
  mkdirSync(dirname(path), { recursive: true });
  appendFileSync(path, JSON.stringify(entry) + '\n', 'utf8');
  return entry;
}

export function verifyLedger(path: string): VerifyResult {
  const errors: { line: number; message: string }[] = [];
  let entries: LedgerEntry[];
  try {
    entries = readLedger(path);
  } catch (err) {
    return { ok: false, entries: 0, errors: [{ line: 0, message: err instanceof Error ? err.message : String(err) }] };
  }
  let prevHash = GENESIS_HASH;
  entries.forEach((e, idx) => {
    const line = idx + 1;
    if (e.prev_hash !== prevHash) {
      errors.push({ line, message: `prev_hash mismatch: expected ${prevHash}, got ${e.prev_hash}` });
    }
    const { hash, ...rest } = e;
    const expected = hashEntry(rest);
    if (hash !== expected) {
      errors.push({ line, message: `hash mismatch: expected ${expected}, got ${hash}` });
    }
    prevHash = e.hash;
  });
  return { ok: errors.length === 0, entries: entries.length, errors };
}

export function rewriteLedger(path: string, entries: LedgerEntry[]): void {
  mkdirSync(dirname(path), { recursive: true });
  const body = entries.map((e) => JSON.stringify(e)).join('\n');
  writeFileSync(path, body.length > 0 ? body + '\n' : '', 'utf8');
}
