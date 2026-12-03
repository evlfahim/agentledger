import type { LedgerEntry, Outcome } from './schema.js';

export interface EntryFilter {
  agent?: string;
  outcome?: Outcome;
  since?: string; // ISO date/datetime
  until?: string; // ISO date/datetime
}

export function filterEntries(entries: LedgerEntry[], filter: EntryFilter): LedgerEntry[] {
  const since = filter.since ? Date.parse(filter.since) : undefined;
  const until = filter.until ? Date.parse(filter.until) : undefined;
  if (filter.since && Number.isNaN(since)) throw new Error(`Invalid --since date: ${filter.since}`);
  if (filter.until && Number.isNaN(until)) throw new Error(`Invalid --until date: ${filter.until}`);
  return entries.filter((e) => {
    if (filter.agent && e.agent !== filter.agent) return false;
    if (filter.outcome && e.outcome !== filter.outcome) return false;
    const t = Date.parse(e.timestamp);
    if (since !== undefined && t < since) return false;
    if (until !== undefined && t > until) return false;
    return true;
  });
}
