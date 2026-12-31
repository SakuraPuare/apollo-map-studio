import { useEffect } from 'react';
import { useUIStore } from '@/stores/uiStore';
import { useApolloMapStore } from '@/stores/apolloMapStore';
import { useOpenDriveStore } from '@/stores/openDriveStore';
import { useScenarioStore } from '@/stores/scenarioStore';
import { ensureScenarioDocument } from '@/application/scenarioController';

/**
 * Scene mode is an implicit document: entering it auto-creates a clean
 * untitled scenario when none is open, and keeps a missing scenario projection
 * in sync with the loaded map (Apollo map or OpenDRIVE sidecar).
 */
export function useEnsureScenarioDocument(): void {
  const appMode = useUIStore((s) => s.appMode);
  const mapProj = useApolloMapStore((s) => s.info?.projString ?? null);
  const openDriveProj = useOpenDriveStore((s) => s.projString);
  const scenarioNeedsProj = useScenarioStore((s) => s.current !== null && !s.projString);

  useEffect(() => {
    if (appMode === 'scene') void ensureScenarioDocument();
  }, [appMode]);

  useEffect(() => {
    const proj = mapProj ?? openDriveProj;
    if (scenarioNeedsProj && proj) useScenarioStore.getState().setProjString(proj);
  }, [scenarioNeedsProj, mapProj, openDriveProj]);
}
