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

export function coreVersion(): string {
  return CORE_VERSION;
}
