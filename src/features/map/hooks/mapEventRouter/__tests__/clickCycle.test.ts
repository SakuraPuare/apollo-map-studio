import { describe, expect, it } from 'vitest';
import { nextCycledHit, type ClickCycleState } from '../clickCycle';

const point = { x: 100, y: 100 };
const candidates = ['signal-1', 'lane-1', 'road-1'];

function click(
  previous: ClickCycleState | null,
  selectedId: string | null,
  at = point,
  list = candidates,
) {
  return nextCycledHit({ previous, point: at, candidates: list, selectedId });
}

describe('nextCycledHit', () => {
  it('cycles through overlapping candidates on repeated clicks and wraps around', () => {
    const first = click(null, null);
    expect(first.hitId).toBe('signal-1');

    const second = click(first.cycle, first.hitId);
    expect(second.hitId).toBe('lane-1');

    const third = click(second.cycle, second.hitId);
    expect(third.hitId).toBe('road-1');

    const fourth = click(third.cycle, third.hitId);
    expect(fourth.hitId).toBe('signal-1');
  });

  it('tolerates a few pixels of jitter while cycling', () => {
    const first = click(null, null);
    const next = click(first.cycle, first.hitId, { x: 103, y: 102 });
    expect(next.hitId).toBe('lane-1');
  });

  it('resets to the first candidate after moving far away, changing candidates or selecting elsewhere', () => {
    const first = click(null, null);
    const moved = click(first.cycle, first.hitId, { x: 140, y: 140 });
    expect(moved.hitId).toBe('signal-1');

    const second = click(first.cycle, first.hitId);
    const changed = click(second.cycle, second.hitId, point, ['signal-1', 'road-1']);
    expect(changed.hitId).toBe('signal-1');

    const externalSelection = click(second.cycle, 'lane-2');
    expect(externalSelection.hitId).toBe('signal-1');
  });

  it('clears the cycle when there are no candidates', () => {
    const prev = click(null, null).cycle;
    expect(
      nextCycledHit({ previous: prev, point, candidates: [], selectedId: 'signal-1' }),
    ).toEqual({ hitId: null, cycle: null });
  });
});
