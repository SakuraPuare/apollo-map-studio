#!/usr/bin/env node
/**
 * Aggregate the JSON emitted by tests/e2e/error-recovery.spec.ts into a console and
 * Markdown error-frequency / recovery summary.
 *
 * Usage:
 *   node scripts/error-frequency-report.mjs
 *   node scripts/error-frequency-report.mjs --input .tmp/error-frequency/results.json \
 *     --markdown .tmp/error-frequency/results.md
 */
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
function argValue(flag, fallback) {
  const index = args.indexOf(flag);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
}

const inputPath = path.resolve(
  process.cwd(),
  argValue('--input', '.tmp/error-frequency/results.json'),
);
const markdownPath = path.resolve(
  process.cwd(),
  argValue('--markdown', '.tmp/error-frequency/results.md'),
);

if (!fs.existsSync(inputPath)) {
  console.error(
    `[error-frequency-report] missing ${inputPath}. Run:\n` +
      '  PLAYWRIGHT_BASE_URL=http://127.0.0.1:44xx pnpm exec playwright test tests/e2e/error-recovery.spec.ts --project=chromium',
  );
  process.exit(1);
}

const payload = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
const summary = payload.summary;
const suites = payload.suites ?? [];
const errors = suites.flatMap((suite) => suite.errors ?? []);

function pct(value) {
  return `${(Number(value) * 100).toFixed(1)}%`;
}

function escaped(value) {
  return String(value ?? '')
    .replace(/\|/g, '\\|')
    .replace(/\r?\n/g, ' ');
}

const suiteRows = (summary.bySuite ?? []).map(
  (row) =>
    `| ${escaped(row.suite)} | ${row.domain} | ${escaped(row.target)} | ${row.entities} | ${row.operations} | ` +
    `${row.errors} | ${row.errorsPerEntity.toFixed(2)} | ${row.errorsPerOperation.toFixed(2)} | ` +
    `${row.recovered}/${row.errors} (${pct(row.recoverySuccessRate)}) | ${row.meanRecoveryMs} | ${row.maxUndoDepth} | ` +
    `${row.silentFailures} | ${row.finalVerificationOk ? 'PASS' : 'FAIL'} |`,
);

const categoryRows = Object.entries(summary.byCategory ?? {})
  .sort((a, b) => b[1].errors - a[1].errors)
  .map(
    ([category, stats]) =>
      `| ${category} | ${stats.errors} | ${stats.recovered} | ${pct(stats.errors === 0 ? 0 : stats.recovered / stats.errors)} |`,
  );

const methodRows = Object.entries(summary.byMethod ?? {})
  .sort((a, b) => b[1] - a[1])
  .map(([method, count]) => `| ${method} | ${count} |`);

const operationRows = Object.entries(summary.byOperation ?? {})
  .sort((a, b) => b[1].errors - a[1].errors)
  .map(([operation, stats]) => `| ${operation} | ${stats.errors} | ${stats.recovered} |`);

const stageRows = Object.entries(summary.byStage ?? {}).map(
  ([stage, stats]) => `| ${stage} | ${stats.errors} | ${stats.recovered} |`,
);

const errorRows = errors.map(
  (entry) =>
    `| ${escaped(entry.id)} | ${entry.category} | ${escaped(entry.operation)} | ${escaped(entry.recoveryMethod)} | ` +
    `${entry.undoDepth} | ${entry.recoveryMs} | ${entry.recovered ? 'yes' : 'NO'} | ${entry.silentFailure ? 'yes' : 'no'} | ` +
    `${escaped(entry.observedEffect)} | ${escaped(entry.uxGap ?? '')} |`,
);

const verificationLines = suites.flatMap((suite) => {
  const details = suite.finalVerification?.details ?? [];
  const metrics = suite.finalVerification?.metrics ?? {};
  const metricText = Object.entries(metrics)
    .map(([key, value]) => `${key}=${typeof value === 'object' ? JSON.stringify(value) : value}`)
    .join(', ');
  return [
    `- **${suite.suite}** (${escaped(suite.target)}): ${suite.finalVerification?.ok ? 'PASS' : 'FAIL'}` +
      (details.length > 0 ? ` — ${details.join('; ')}` : '') +
      (metricText ? `  \n  metrics: \`${metricText}\`` : ''),
  ];
});

const markdown = `# Error-frequency and recovery evaluation — results

Generated: ${payload.generatedAt}
Input: \`${path.relative(process.cwd(), inputPath)}\`

## Headline

- Injected errors: **${summary.totalErrors}**
- Recovered & verified: **${summary.recovered}/${summary.totalErrors} (${pct(summary.recoverySuccessRate)})**
- Silent failures (no UI notice): **${summary.silentFailures} (${pct(summary.silentFailureRate)})**
- Undo depth: total **${summary.totalUndoDepth}**, max **${summary.maxUndoDepth}**
- Recovery time: mean **${summary.meanRecoveryMs} ms**, median **${summary.medianRecoveryMs} ms**
- Final exported/reimported state: **${summary.allFinalVerificationsOk ? 'PASS' : 'FAIL'}**

## Per-suite frequency and recovery

| suite | domain | target | entities | operations | errors | errors/entity | errors/operation | recovered | mean recovery ms | max undo depth | silent | final verify |
|---|---|---|---:|---:|---:|---:|---:|---|---:|---:|---:|---|
${suiteRows.join('\n')}

## By error category

| category | errors | recovered | recovery rate |
|---|---:|---:|---:|
${categoryRows.join('\n')}

## By recovery method

| method | count |
|---|---:|
${methodRows.join('\n')}

## By operation

| operation | errors | recovered |
|---|---:|---:|
${operationRows.join('\n')}

## By workflow stage

| stage | errors | recovered |
|---|---:|---:|
${stageRows.join('\n')}

## Undo depth histogram

${Object.entries(summary.undoDepthHistogram ?? {})
  .map(([depth, count]) => `- depth ${depth}: ${count}`)
  .join('\n')}

## Final state verification

${verificationLines.join('\n')}

## Per-error detail

| id | category | operation | recovery | undo depth | recovery ms | recovered | silent | observed effect | UX gap |
|---|---|---|---:|---:|---:|---|---|---|---|
${errorRows.join('\n')}
`;

console.log(
  `[error-frequency-report] ${summary.totalErrors} errors across ${suites.length} suites; ` +
    `recovery ${summary.recovered}/${summary.totalErrors} (${pct(summary.recoverySuccessRate)}); ` +
    `silent ${summary.silentFailures}; median recovery ${summary.medianRecoveryMs} ms; ` +
    `final verification ${summary.allFinalVerificationsOk ? 'PASS' : 'FAIL'}`,
);
console.log('\nPer-suite:');
for (const row of summary.bySuite ?? []) {
  console.log(
    `  ${row.suite.padEnd(24)} errors=${row.errors} (${row.errorsPerEntity.toFixed(2)}/entity, ${row.errorsPerOperation.toFixed(2)}/op) ` +
      `recovered=${row.recovered}/${row.errors} (${pct(row.recoverySuccessRate)}) ` +
      `mean=${row.meanRecoveryMs}ms silent=${row.silentFailures} final=${row.finalVerificationOk ? 'PASS' : 'FAIL'}`,
  );
}
console.log('\nBy category:');
for (const [category, stats] of Object.entries(summary.byCategory ?? {}).sort(
  (a, b) => b[1].errors - a[1].errors,
)) {
  console.log(`  ${category.padEnd(20)} ${stats.errors} errors, recovered ${stats.recovered}`);
}
console.log('\nBy recovery method:');
for (const [method, count] of Object.entries(summary.byMethod ?? {}).sort((a, b) => b[1] - a[1])) {
  console.log(`  ${method.padEnd(20)} ${count}`);
}

fs.mkdirSync(path.dirname(markdownPath), { recursive: true });
fs.writeFileSync(markdownPath, markdown);
console.log(`\n[error-frequency-report] wrote ${markdownPath}`);
