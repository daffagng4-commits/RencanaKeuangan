import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { REPO_ROOT } from './_common.mjs';

const scripts = [
  'tests/stress/01-logic-fuzz-scale.mjs',
  'tests/stress/02-time-sync-chaos.mjs',
  'tests/stress/03-ui-consistency-audit.mjs',
  'tests/stress/04-generate-pdf-report.mjs',
];

let pdfFailed = false;
for (const s of scripts) {
  console.log(`\n=== Running ${s} ===`);
  const res = spawnSync(process.execPath, [path.join(REPO_ROOT, s)], {
    cwd: REPO_ROOT,
    stdio: 'inherit',
  });
  console.log(`=== Finished ${s} (exit=${res.status}) ===`);
  if (s.includes('04-generate-pdf-report') && res.status !== 0) pdfFailed = true;
}

if (pdfFailed) process.exitCode = 1;
