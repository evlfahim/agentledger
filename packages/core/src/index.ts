export const CORE_VERSION = '0.1.0';

export {
  OUTCOMES,
  validateEntry,
  validateNewEntry,
  type Outcome,
  type TestsResult,
  type LedgerEntry,
  type NewLedgerEntry,
  type ValidationIssue,
  type ValidationResult
} from './schema.js';

export {
  GENESIS_HASH,
  defaultLedgerPath,
  hashEntry,
  computeHash,
  readLedger,
  appendEntry,
  verifyLedger,
  rewriteLedger,
  type AppendResult,
  type VerifyResult
} from './store.js';

export function coreVersion(): string {
  return CORE_VERSION;
}

export { filterEntries, type EntryFilter } from './filter.js';

export { compareEntries, resolveEntries, type CompareResult, type CompareRow } from './compare.js';

export { detectTestCommand, runTests, type TestRunResult } from './testRunner.js';

export { mapHookPayload } from './hook.js';

export { EXPORT_COLUMNS, entryToRow, toCSV, toJSON, exportEntries } from './export.js';
