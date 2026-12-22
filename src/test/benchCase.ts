import { test } from 'vitest';
import type { BenchFnOptions } from 'vitest';

/**
 * Registers a Vitest 5 benchmark as a test. Vitest 5 removed the top-level
 * `bench()` export; benchmarks now run through the `bench` test-context fixture.
 */
export function benchCase(
  name: string,
  fn: () => void | Promise<void>,
  options?: BenchFnOptions,
): void {
  test(name, async ({ bench }) => {
    const registration = options ? bench(name, options, fn) : bench(name, fn);
    await registration.run();
  });
}
