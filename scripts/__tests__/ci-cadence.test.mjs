import { describe, expect, it } from 'vitest';

import { decideCadence } from '../ci-cadence.mjs';

describe('decideCadence', () => {
  it('runs benchmarks every 20 commits and desktop every 50 commits', () => {
    expect(
      decideCadence({
        commitCount: 19,
        eventName: 'push',
        ref: 'refs/heads/main',
      }),
    ).toEqual({ runBenchmarks: false, runDesktop: false });

    expect(
      decideCadence({
        commitCount: 20,
        eventName: 'push',
        ref: 'refs/heads/main',
      }),
    ).toEqual({ runBenchmarks: true, runDesktop: false });

    expect(
      decideCadence({
        commitCount: 40,
        eventName: 'pull_request',
        ref: 'refs/pull/12/merge',
      }),
    ).toEqual({ runBenchmarks: true, runDesktop: false });

    expect(
      decideCadence({
        commitCount: 50,
        eventName: 'push',
        ref: 'refs/heads/main',
      }),
    ).toEqual({ runBenchmarks: false, runDesktop: true });

    expect(
      decideCadence({
        commitCount: 100,
        eventName: 'push',
        ref: 'refs/heads/v1',
      }),
    ).toEqual({ runBenchmarks: true, runDesktop: true });
  });

  it('always runs the full pipeline for version tags and manual dispatch', () => {
    expect(
      decideCadence({
        commitCount: 21,
        eventName: 'push',
        ref: 'refs/tags/v1.0.0',
      }),
    ).toEqual({ runBenchmarks: true, runDesktop: true });

    expect(
      decideCadence({
        commitCount: 21,
        eventName: 'workflow_dispatch',
        ref: 'refs/heads/main',
      }),
    ).toEqual({ runBenchmarks: true, runDesktop: true });
  });
});
