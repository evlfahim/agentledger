export const OUTCOMES = ['success', 'failure', 'partial', 'unknown'] as const;
export type Outcome = (typeof OUTCOMES)[number];

export interface TestsResult {
  passed: number;
  failed: number;
  duration_ms: number;
}

export interface LedgerEntry {
  id: string;
  timestamp: string;
  prompt: string;
  agent: string;
  model: string;
  tools: string[];
  files: string[];
  tests: TestsResult;
  tokens: number;
  cost_usd: number;
  outcome: Outcome;
  git_ref: string | null;
  prev_hash: string;
  hash: string;
}

export type NewLedgerEntry = Omit<LedgerEntry, 'id' | 'prev_hash' | 'hash'> & {
  id?: string;
  prev_hash?: string;
  hash?: string;
};

export interface ValidationIssue {
  path: string;
  message: string;
}

export type ValidationResult =
  | { ok: true; value: LedgerEntry }
  | { ok: false; issues: ValidationIssue[] };

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0;
}

function isNonNegativeNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0;
}

function isStringArray(v: unknown): v is string[] {
  return Array.isArray(v) && v.every((x) => typeof x === 'string');
}

export function validateEntry(input: unknown): ValidationResult {
  const issues: ValidationIssue[] = [];
  if (!isRecord(input)) {
    return { ok: false, issues: [{ path: '', message: 'entry must be an object' }] };
  }
  const req = (cond: boolean, path: string, msg: string) => {
    if (!cond) issues.push({ path, message: msg });
  };

  req(isNonEmptyString(input.id), 'id', 'id must be a non-empty string');
  req(typeof input.timestamp === 'string' && !Number.isNaN(Date.parse(input.timestamp)), 'timestamp', 'timestamp must be an ISO date string');
  req(isNonEmptyString(input.prompt), 'prompt', 'prompt must be a non-empty string');
  req(isNonEmptyString(input.agent), 'agent', 'agent must be a non-empty string');
  req(isNonEmptyString(input.model), 'model', 'model must be a non-empty string');
  req(isStringArray(input.tools), 'tools', 'tools must be an array of strings');
  req(isStringArray(input.files), 'files', 'files must be an array of strings');

  if (!isRecord(input.tests)) {
    issues.push({ path: 'tests', message: 'tests must be an object' });
  } else {
    req(isNonNegativeNumber(input.tests.passed) && Number.isInteger(input.tests.passed), 'tests.passed', 'tests.passed must be a non-negative integer');
    req(isNonNegativeNumber(input.tests.failed) && Number.isInteger(input.tests.failed), 'tests.failed', 'tests.failed must be a non-negative integer');
    req(isNonNegativeNumber(input.tests.duration_ms), 'tests.duration_ms', 'tests.duration_ms must be a non-negative number');
  }

  req(isNonNegativeNumber(input.tokens), 'tokens', 'tokens must be a non-negative number');
  req(isNonNegativeNumber(input.cost_usd), 'cost_usd', 'cost_usd must be a non-negative number');
  req(typeof input.outcome === 'string' && (OUTCOMES as readonly string[]).includes(input.outcome), 'outcome', `outcome must be one of: ${OUTCOMES.join(', ')}`);
  req(input.git_ref === null || typeof input.git_ref === 'string', 'git_ref', 'git_ref must be a string or null');
  req(typeof input.prev_hash === 'string', 'prev_hash', 'prev_hash must be a string');
  req(typeof input.hash === 'string', 'hash', 'hash must be a string');

  if (issues.length > 0) return { ok: false, issues };
  return { ok: true, value: input as unknown as LedgerEntry };
}

export function validateNewEntry(input: unknown): ValidationResult {
  if (!isRecord(input)) {
    return { ok: false, issues: [{ path: '', message: 'entry must be an object' }] };
  }
  const issues: ValidationIssue[] = [];
  const req = (cond: boolean, path: string, msg: string) => {
    if (!cond) issues.push({ path, message: msg });
  };
  req(input.id === undefined || isNonEmptyString(input.id), 'id', 'id must be a non-empty string if provided');
  req(typeof input.timestamp === 'string' && !Number.isNaN(Date.parse(input.timestamp)), 'timestamp', 'timestamp must be an ISO date string');
  req(isNonEmptyString(input.prompt), 'prompt', 'prompt must be a non-empty string');
  req(isNonEmptyString(input.agent), 'agent', 'agent must be a non-empty string');
  req(isNonEmptyString(input.model), 'model', 'model must be a non-empty string');
  req(isStringArray(input.tools), 'tools', 'tools must be an array of strings');
  req(isStringArray(input.files), 'files', 'files must be an array of strings');
  if (!isRecord(input.tests)) {
    issues.push({ path: 'tests', message: 'tests must be an object' });
  } else {
    req(isNonNegativeNumber(input.tests.passed) && Number.isInteger(input.tests.passed), 'tests.passed', 'tests.passed must be a non-negative integer');
    req(isNonNegativeNumber(input.tests.failed) && Number.isInteger(input.tests.failed), 'tests.failed', 'tests.failed must be a non-negative integer');
    req(isNonNegativeNumber(input.tests.duration_ms), 'tests.duration_ms', 'tests.duration_ms must be a non-negative number');
  }
  req(isNonNegativeNumber(input.tokens), 'tokens', 'tokens must be a non-negative number');
  req(isNonNegativeNumber(input.cost_usd), 'cost_usd', 'cost_usd must be a non-negative number');
  req(typeof input.outcome === 'string' && (OUTCOMES as readonly string[]).includes(input.outcome), 'outcome', `outcome must be one of: ${OUTCOMES.join(', ')}`);
  req(input.git_ref === null || input.git_ref === undefined || typeof input.git_ref === 'string', 'git_ref', 'git_ref must be a string or null');
  req(input.prev_hash === undefined || typeof input.prev_hash === 'string', 'prev_hash', 'prev_hash must be a string if provided');
  req(input.hash === undefined || typeof input.hash === 'string', 'hash', 'hash must be a string if provided');
  if (issues.length > 0) return { ok: false, issues };
  return { ok: true, value: input as unknown as LedgerEntry };
}
