import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const BENCHMARK_EVERY = 20;
export const DESKTOP_EVERY = 50;

export function decideCadence({ commitCount, eventName, ref }) {
  const forceFull =
    eventName === 'workflow_dispatch' || String(ref ?? '').startsWith('refs/tags/v');

  return {
    runBenchmarks: forceFull || commitCount % BENCHMARK_EVERY === 0,
    runDesktop: forceFull || commitCount % DESKTOP_EVERY === 0,
  };
}

function readCommitCount() {
  const raw = execFileSync('git', ['rev-list', '--count', 'HEAD'], {
    encoding: 'utf8',
  }).trim();
  const commitCount = Number.parseInt(raw, 10);
  if (!Number.isInteger(commitCount) || commitCount < 1) {
    throw new Error(`Unable to read commit count from git: ${raw}`);
  }
  return commitCount;
}

function writeOutputs(decision) {
  const lines = [`run_benchmarks=${decision.runBenchmarks}`, `run_desktop=${decision.runDesktop}`];
  const outputPath = process.env.GITHUB_OUTPUT;
  if (outputPath) {
    appendFileSync(outputPath, `${lines.join('\n')}\n`);
  }
  for (const line of lines) {
    console.log(line);
  }
}

function main() {
  const commitCount = readCommitCount();
  const eventName = process.env.GITHUB_EVENT_NAME ?? '';
  const ref = process.env.GITHUB_REF ?? '';
  const decision = decideCadence({ commitCount, eventName, ref });
  console.log(`commit_count=${commitCount}`);
  console.log(`event_name=${eventName}`);
  console.log(`ref=${ref}`);
  writeOutputs(decision);
}

const invokedDirectly =
  Boolean(process.argv[1]) && import.meta.url === pathToFileURL(process.argv[1]).href;

if (invokedDirectly) {
  main();
}
