import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const stages = [
  {
    name: '1. UNIT TESTS (tests/unit/)',
    command: process.execPath,
    args: ['--test', 'tests/unit/authUtils.unit.test.js', 'tests/unit/schedule.unit.test.js', 'tests/unit/classSearch.unit.test.js'],
  },
  {
    name: '2. INTEGRATION TESTS (tests/integration/)',
    command: process.execPath,
    args: ['--test', 'tests/integration/requestLifecycle.integration.test.js', 'tests/integration/moderationSync.integration.test.js'],
  },
  {
    name: '3. E2E TESTS (tests/e2e/)',
    command: process.execPath,
    args: [path.join(rootDir, 'apps/web/node_modules/@playwright/test/cli.js'), 'test', '-c', path.join(rootDir, 'playwright.lab5.config.mjs')],
  },
];

let hasFailure = false;
console.log('============================================================');
console.log(' TutorNearMe — Lab 5 Full Automated Test Suite');
console.log('============================================================\n');

for (const stage of stages) {
  console.log(`\n--- ${stage.name} ---`);
  const result = spawnSync(stage.command, stage.args, {
    cwd: rootDir,
    stdio: 'inherit',
    shell: false,
  });
  if (result.status !== 0) {
    hasFailure = true;
    console.log(`[STAGE RESULT] ${stage.name}: FAILED (exit code ${result.status})`);
  } else {
    console.log(`[STAGE RESULT] ${stage.name}: PASSED`);
  }
}

console.log('\n============================================================');
console.log(hasFailure
  ? ' SUMMARY: Completed all 3 levels with failure(s) — see docs/BUGS.md for verified defect(s).'
  : ' SUMMARY: All 3 levels PASSED.');
console.log('============================================================');

process.exit(hasFailure ? 1 : 0);
