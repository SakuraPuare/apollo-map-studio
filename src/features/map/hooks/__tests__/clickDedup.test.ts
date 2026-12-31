/**
 * Draw input dedupe + double-click commit contract.
 *
 * Browser dblclick sequence: click (detail=1) → click (detail=2) → dblclick.
 * The second press is ignored via detail >= 2, so the FSM sees exactly one
 * MOUSE_DOWN per dblclick gesture. A dblclick only finishes when it lands on
 * the anchor placed by the first click; distinct fast clicks keep both anchors.
 */

import { describe, it, expect } from 'vitest';
import {
  DBLCLICK_COMMIT_PX_TOLERANCE,
  isDuplicateInput,
  shouldCommitOnDblClick,
  shouldIgnoreDrawPress,
} from '../mapEventRouter/inputDedup';

describe('shouldIgnoreDrawPress', () => {
  it('ignores the 2nd and later clicks of a multi-click gesture', () => {
    expect(shouldIgnoreDrawPress(1)).toBe(false);
    expect(shouldIgnoreDrawPress(2)).toBe(true);
    expect(shouldIgnoreDrawPress(3)).toBe(true);
  });

  it('does not ignore presses without a detail count', () => {
    expect(shouldIgnoreDrawPress(undefined)).toBe(false);
  });
});

describe('isDuplicateInput', () => {
  it('returns false when there is no previous sample', () => {
    expect(isDuplicateInput(null, { x: 100, y: 200, ts: 1000 })).toBe(false);
  });

  it('dedupes the same pixel within 50ms (duplicate DOM event)', () => {
    const prev = { x: 100, y: 200, ts: 1000 };
    expect(isDuplicateInput(prev, { x: 100, y: 200, ts: 1020 })).toBe(true);
  });

  it('rejects same pixel beyond 50ms (separate deliberate clicks)', () => {
    const prev = { x: 100, y: 200, ts: 1000 };
    expect(isDuplicateInput(prev, { x: 100, y: 200, ts: 1100 })).toBe(false);
    expect(isDuplicateInput(prev, { x: 100, y: 200, ts: 1400 })).toBe(false);
  });

  it('keeps distinct nearby pixels even within the time window', () => {
    const prev = { x: 100, y: 200, ts: 1000 };
    expect(isDuplicateInput(prev, { x: 102, y: 201, ts: 1010 })).toBe(false);
    expect(isDuplicateInput(prev, { x: 104, y: 200, ts: 1010 })).toBe(false);
  });

  it('handles a dblclick simulation: 2 clicks (detail 1, 2) then DOUBLE_CLICK', () => {
    let last: { x: number; y: number; ts: number } | null = null;
    const sentToFsm: string[] = [];
    const handleClick = (sample: { x: number; y: number; ts: number }, detail: number) => {
      if (shouldIgnoreDrawPress(detail)) return;
      if (isDuplicateInput(last, sample)) {
        last = sample;
        return;
      }
      last = sample;
      sentToFsm.push(`MOUSE_DOWN@${sample.x},${sample.y}`);
    };
    const handleDblClick = () => {
      last = null;
      sentToFsm.push('DOUBLE_CLICK');
    };

    handleClick({ x: 50, y: 50, ts: 0 }, 1);
    handleClick({ x: 80, y: 80, ts: 500 }, 1);
    handleClick({ x: 110, y: 110, ts: 1000 }, 1);
    handleClick({ x: 200, y: 200, ts: 1200 }, 1);
    handleClick({ x: 200, y: 200, ts: 1280 }, 2);
    handleDblClick();

    expect(sentToFsm).toEqual([
      'MOUSE_DOWN@50,50',
      'MOUSE_DOWN@80,80',
      'MOUSE_DOWN@110,110',
      'MOUSE_DOWN@200,200',
      'DOUBLE_CLICK',
    ]);
  });

  it('resets state after DOUBLE_CLICK so the next click is fresh', () => {
    let last: { x: number; y: number; ts: number } | null = null;
    const fired: string[] = [];
    const click = (s: { x: number; y: number; ts: number }) => {
      if (isDuplicateInput(last, s)) {
        last = s;
        return;
      }
      last = s;
      fired.push(`click@${s.x},${s.y}`);
    };
    const dbl = () => {
      last = null;
      fired.push('dbl');
    };

    click({ x: 100, y: 100, ts: 0 });
    click({ x: 100, y: 100, ts: 10 });
    dbl();
    click({ x: 100, y: 100, ts: 20 });

    expect(fired).toEqual(['click@100,100', 'dbl', 'click@100,100']);
  });
});

describe('shouldCommitOnDblClick', () => {
  it('does not commit without a previously placed anchor', () => {
    expect(shouldCommitOnDblClick(null, { x: 10, y: 20 })).toBe(false);
  });

  it('commits when the dblclick lands on the last anchor', () => {
    expect(shouldCommitOnDblClick({ x: 10, y: 20 }, { x: 10, y: 20 })).toBe(true);
    expect(shouldCommitOnDblClick({ x: 10, y: 20 }, { x: 12, y: 22 })).toBe(true);
  });

  it('ignores a dblclick far from the last anchor', () => {
    expect(DBLCLICK_COMMIT_PX_TOLERANCE).toBeLessThanOrEqual(4);
    expect(shouldCommitOnDblClick({ x: 10, y: 20 }, { x: 16, y: 20 })).toBe(false);
    expect(shouldCommitOnDblClick({ x: 10, y: 20 }, { x: 10, y: 40 })).toBe(false);
  });
});
