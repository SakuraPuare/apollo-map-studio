export interface ClickCycleState {
  point: { x: number; y: number };
  candidates: readonly string[];
  index: number;
}

export interface ClickCycleInput {
  previous: ClickCycleState | null;
  point: { x: number; y: number };
  candidates: readonly string[];
  selectedId: string | null | undefined;
}

export const CLICK_CYCLE_TOLERANCE_PX = 6;

function sameCandidates(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((id, index) => id === b[index]);
}

/**
 * Pick the next hit for a plain click at `point`.
 *
 * Repeated clicks at the same spot (within a small pixel tolerance) with the
 * same ordered candidate list cycle through every overlapping hit in priority
 * order and wrap around. Moving the pointer, changing the candidate list (for
 * example by hiding/locking a layer), or selecting something elsewhere resets
 * the cycle to the highest-priority hit.
 */
export function nextCycledHit(input: ClickCycleInput): {
  hitId: string | null;
  cycle: ClickCycleState | null;
} {
  const { previous, point, candidates, selectedId } = input;
  if (candidates.length === 0) return { hitId: null, cycle: null };

  let index = 0;
  if (
    previous &&
    sameCandidates(previous.candidates, candidates) &&
    previous.point.x === point.x &&
    previous.point.y === point.y
  ) {
    const previousId = previous.candidates[previous.index];
    if (selectedId === previousId) index = (previous.index + 1) % candidates.length;
  } else if (previous) {
    const distance = Math.hypot(previous.point.x - point.x, previous.point.y - point.y);
    if (distance <= CLICK_CYCLE_TOLERANCE_PX && sameCandidates(previous.candidates, candidates)) {
      const previousId = previous.candidates[previous.index];
      if (selectedId === previousId) index = (previous.index + 1) % candidates.length;
    }
  }

  return {
    hitId: candidates[index]!,
    cycle: { point: { x: point.x, y: point.y }, candidates: [...candidates], index },
  };
}
