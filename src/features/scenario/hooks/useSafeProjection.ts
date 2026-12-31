import { useMemo } from 'react';
import { makeProjection, type Projection } from '@/io/proto/projection';

/** Memoized projection from a scenario PROJ string; null when unset or invalid. */
export function useSafeProjection(projString: string | null): Projection | null {
  return useMemo(() => {
    if (!projString) return null;
    try {
      return makeProjection(projString);
    } catch {
      return null;
    }
  }, [projString]);
}
