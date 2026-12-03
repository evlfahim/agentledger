import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export interface TestRunResult {
  command: string;
  passed: number;
  failed: number;
  duration_ms: number;
  exitCode: number;
  output: string;
}

export function detectTestCommand(cwd: string = process.cwd()): string | null {
  const pkgPath = join(cwd, 'package.json');
  if (!existsSync(pkgPath)) return null;
  try {
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
    const script = pkg?.scripts?.test;
    return typeof script === 'string' && script.trim() ? script.trim() : null;
  } catch {
    return null;
  }
}

function parseCounts(output: string): { passed: number; failed: number } {
  let passed = 0;
  let failed = 0;
  const p = output.match(/(\d+)\s+passed/);
  const f = output.match(/(\d+)\s+failed/);
  if (p) passed = Number(p[1]);
  if (f) failed = Number(f[1]);
  // vitest style: "Tests  12 passed | 2 failed"
  const v = output.match(/Tests\s+(?:\d+\s+)?(\d+)\s+passed/);
  if (v) passed = Number(v[1]);
  return { passed, failed };
}

export async function runTests(cwd: string = process.cwd(), command?: string): Promise<TestRunResult> {
  const cmd = command ?? detectTestCommand(cwd);
  if (!cmd) throw new Error('No test command found (package.json scripts.test missing). Use --test-command to specify one.');
  const start = Date.now();
  let exitCode = 0;
  let output = '';
  try {
    const { stdout, stderr } = await execFileAsync('sh', ['-c', cmd], { cwd, timeout: 10 * 60 * 1000, maxBuffer: 16 * 1024 * 1024 });
    output = (stdout ?? '') + (stderr ?? '');
  } catch (err: any) {
    exitCode = typeof err?.code === 'number' ? err.code : 1;
    output = ((err?.stdout ?? '') + (err?.stderr ?? '') + (err?.message ?? ''));
  }
  const duration_ms = Date.now() - start;
  const { passed, failed } = parseCounts(output);
  return { command: cmd, passed, failed, duration_ms, exitCode, output };
}
