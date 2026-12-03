import type { CompareResult, LedgerEntry } from '@agentledger/core';

export function formatCompareDocument(result: CompareResult): string {
  const lines = [`AgentLedger compare (${result.entries.length} runs)`, ''];
  for (const row of result.rows) {
    lines.push(`**${row.label}**: ${row.values.join(' | ')}`);
  }
  return lines.join('\n');
}

export function runLabel(entry: LedgerEntry): string {
  return entry.prompt.slice(0, 60) || '(empty prompt)';
}

export function runDescription(entry: LedgerEntry): string {
  return `${entry.outcome} · $${entry.cost_usd.toFixed(4)}`;
}

export function runTooltip(entry: LedgerEntry): string {
  return `${entry.agent} · ${entry.model}\n${entry.timestamp}\n${entry.prompt}`;
}

export function outcomeIcon(entry: LedgerEntry): 'pass' | 'error' | 'circle-outline' {
  if (entry.outcome === 'success') return 'pass';
  if (entry.outcome === 'failure') return 'error';
  return 'circle-outline';
}
