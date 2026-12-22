import { test } from 'vitest';
import type { BenchRunOptions } from 'vitest';

/**
 * Registers a Vitest 5 benchmark as a test. Vitest 5 removed the top-level
 * `bench()` export; benchmarks now run through the `bench` test-context fixture.
 */
export function benchCase(
  name: string,
  fn: () => void | Promise<void>,
  options?: BenchRunOptions,
): void {
  test(name, async ({ bench }) => {
    await bench(name, fn).run(options);
  });
}
