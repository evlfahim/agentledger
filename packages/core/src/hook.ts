import type { NewLedgerEntry, Outcome } from './schema.js';

function str(v: unknown): string | undefined {
  return typeof v === 'string' && v.trim().length > 0 ? v : undefined;
}

function num(v: unknown): number | undefined {
  if (typeof v === 'number' && Number.isFinite(v) && v >= 0) return v;
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v);
    if (Number.isFinite(n) && n >= 0) return n;
  }
  return undefined;
}

function strList(v: unknown): string[] | undefined {
  if (Array.isArray(v)) return v.filter((x): x is string => typeof x === 'string');
  if (typeof v === 'string' && v.trim()) return v.split(',').map((s) => s.trim()).filter(Boolean);
  return undefined;
}

function outcomeOf(v: unknown, exitCode: unknown): Outcome {
  const s = str(v);
  if (s === 'success' || s === 'failure' || s === 'partial' || s === 'unknown') return s;
  if (typeof exitCode === 'number') return exitCode === 0 ? 'success' : 'failure';
  return 'unknown';
}

/**
 * Map an auto-capture hook payload (Claude Code / Cursor / generic shell)
 * onto a NewLedgerEntry. Accepts a wide range of field names and falls back
 * to sensible defaults so partial payloads still produce a valid entry.
 */
export function mapHookPayload(payload: unknown): NewLedgerEntry {
  const p = (payload ?? {}) as Record<string, unknown>;
  const exitCode = num(p.exit_code ?? p.exitCode);
  const testsRaw = p.tests as Record<string, unknown> | undefined;
  const tests = testsRaw && typeof testsRaw === 'object'
    ? {
        passed: num(testsRaw.passed) ?? 0,
        failed: num(testsRaw.failed) ?? 0,
        duration_ms: num(testsRaw.duration_ms ?? testsRaw.durationMs) ?? 0
      }
    : { passed: 0, failed: 0, duration_ms: 0 };

  const prompt = str(p.prompt) ?? str(p.user_prompt) ?? str(p.message) ?? str(p.task) ?? '(hook run)';
  const agent = str(p.agent) ?? str(p.agent_name) ?? str(p.agentName) ?? 'claude-code';
  const model = str(p.model) ?? str(p.model_name) ?? str(p.modelName) ?? 'unknown';

  return {
    timestamp: str(p.timestamp) ?? new Date().toISOString(),
    prompt,
    agent,
    model,
    tools: strList(p.tools) ?? strList(p.tool_names) ?? strList(p.toolNames) ?? [],
    files: strList(p.files) ?? strList(p.files_changed) ?? strList(p.filesChanged) ?? [],
    tests,
    tokens: num(p.tokens) ?? num(p.total_tokens) ?? num(p.totalTokens) ?? 0,
    cost_usd: num(p.cost_usd) ?? num(p.cost) ?? num(p.costUsd) ?? 0,
    outcome: outcomeOf(p.outcome, exitCode),
    git_ref: str(p.git_ref) ?? str(p.gitRef) ?? null
  };
}
