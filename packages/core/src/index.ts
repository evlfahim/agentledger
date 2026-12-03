export const CORE_VERSION = '0.1.0';

export interface LedgerEntry {
  id: string;
  timestamp: string;
  prompt: string;
  agent: string;
  model: string;
  tools: string[];
  files: string[];
  tests: { passed: number; failed: number; duration_ms: number };
  tokens: number;
  cost_usd: number;
  outcome: 'success' | 'failure' | 'partial' | 'unknown';
  git_ref: string | null;
  prev_hash: string;
  hash: string;
}

export function coreVersion(): string {
  return CORE_VERSION;
}
