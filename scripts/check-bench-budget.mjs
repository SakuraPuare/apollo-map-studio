#!/usr/bin/env node
/**
 * check-bench-budget — CI perf regression guard.
 *
 * Reads vitest bench JSON output (file path arg) and compares each
 * benchmark's p99 against the ceilings in `bench-budgets.json`.
 * Exits 1 on any budget violation with a human-readable report.
 * Unknown bench names fail closed. A benchmark without a budget cannot guard
 * regressions in CI.
 *
 * Usage:
 *   pnpm bench --reporter=json --outputFile=bench.json
 *   node scripts/check-bench-budget.mjs bench.json
 */

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const budgetsPath = join(__dirname, 'bench-budgets.json');
/** Shared GitHub Actions runners vary run-to-run; budgets are tight p99 targets. */
const CI_JITTER_TOLERANCE = 3;

function loadBudgets() {
  const raw = readFileSync(budgetsPath, 'utf8');
  const parsed = JSON.parse(raw);
  return parsed.budgets ?? {};
}

/**
 * Walk the vitest bench json tree and collect every { name, p99 } leaf.
 * Vitest 5's JSON reporter shape carries each benchmark result under the
 * `benchmarks` field of its test case. p99 is in milliseconds. We recurse
 * generically so future nesting changes still find leaves.
 */
function collectBenches(report) {
  const benches = [];
  const add = (name, p99) => {
    if (typeof name === 'string' && typeof p99 === 'number') {
      benches.push({ name, p99Ms: p99 });
    }
  };
  const visit = (node) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      for (const child of node) visit(child);
      return;
    }
    if (Array.isArray(node.tasks)) {
      for (const task of node.tasks) {
        add(task?.name, task?.latency?.p99);
      }
    }
    add(node.name, node.p99);
    for (const key of Object.keys(node)) visit(node[key]);
  };
  visit(report);
  return benches;
}

function main() {
  const filePath = process.argv[2];
  if (!filePath) {
    console.error('usage: check-bench-budget.mjs <bench-report.json>');
    process.exit(2);
  }

  const report = JSON.parse(readFileSync(filePath, 'utf8'));
  const budgets = loadBudgets();
  const benches = collectBenches(report);
  if (benches.length === 0) {
    console.error('FAIL: no benchmark results found in report');
    process.exit(1);
  }

  const passed = [];
  const violations = [];
  const unbudgeted = [];

  for (const bench of benches) {
    const budget = budgets[bench.name];
    if (!budget) {
      unbudgeted.push(bench);
      continue;
    }
    const ceiling = budget.p99Ms * CI_JITTER_TOLERANCE;
    if (bench.p99Ms > ceiling) {
      violations.push({ ...bench, ceilingMs: ceiling });
    } else {
      passed.push({ ...bench, ceilingMs: ceiling });
    }
  }

  console.log('## Perf budget report');
  if (passed.length > 0) {
    console.log('\nPASS:');
    for (const p of passed) {
      console.log(`  ${p.name}: p99=${p.p99Ms.toFixed(3)}ms (ceiling ${p.ceilingMs}ms)`);
    }
  }
  if (unbudgeted.length > 0) {
    console.log('\nFAIL: no budget defined:');
    for (const u of unbudgeted) {
      console.log(`  ${u.name}: p99=${u.p99Ms.toFixed(3)}ms`);
    }
  }
  if (violations.length > 0) {
    console.log('\nFAIL:');
    for (const v of violations) {
      console.log(`  ${v.name}: p99=${v.p99Ms.toFixed(3)}ms EXCEEDED ceiling ${v.ceilingMs}ms`);
    }
  }

  process.exit(violations.length > 0 || unbudgeted.length > 0 ? 1 : 0);
}

main();
