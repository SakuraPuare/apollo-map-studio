import { t } from '@/i18n';
import { makeProjection } from '@/io/proto/projection';
import { useApolloMapStore, type ApolloMapHeaderBounds } from '@/store/apolloMapStore';
import { useProjDialogStore } from '@/store/projDialogStore';
import { useScenarioStore } from '@/store/scenarioStore';
import { useOpenDriveStore } from '@/store/openDriveStore';
import { reprojectResolver } from '@/io/opendrive/resolver';
import { isTaskEditingBlocked } from '@/lib/editable-guard';
import type { ApolloMapBounds } from '@/types/apollo';

export interface SwitchMapProjectionOptions {
  /** Override the picker (tests / programmatic callers). */
  requestProjection?: (currentProjString: string) => Promise<string | null>;
}

function projectBounds(bounds: ApolloMapBounds, projString: string): ApolloMapHeaderBounds | null {
  const proj = makeProjection(projString);
  const [[west, south], [east, north]] = bounds;
  let left = Infinity;
  let bottom = Infinity;
  let right = -Infinity;
  let top = -Infinity;
  for (const [lng, lat] of [
    [west, south],
    [west, north],
    [east, south],
    [east, north],
  ]) {
    const point = proj.fromLonLat({ x: lng!, y: lat! });
    if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) return null;
    if (point.x < left) left = point.x;
    if (point.y < bottom) bottom = point.y;
    if (point.x > right) right = point.x;
    if (point.y > top) top = point.y;
  }
  return { left, bottom, right, top };
}

function sanitizeProjOrFallback(projString: string | null, fallback: string): string {
  if (!projString) return fallback;
  try {
    return makeProjection(projString).projString;
  } catch {
    return fallback;
  }
}

/**
 * Move the entire loaded map from one projection to another:
 * editor entities already live in WGS84 lon/lat, scenario world coordinates
 * and the OpenDRIVE resolver are re-projected, and map metadata/bounds are
 * updated for the new CRS. Export then projects the cached base map and all
 * entities into the new CRS (with a matching Header.projection).
 */
export function applyMapProjection(fromProjString: string, toProjString: string): void {
  const from = makeProjection(fromProjString).projString;
  const target = makeProjection(toProjString).projString;
  if (target === from) return;

  const scenario = useScenarioStore.getState();
  const scenarioFrom = sanitizeProjOrFallback(scenario.projString, from);
  if (scenario.projString !== target) {
    if (scenario.current && scenarioFrom !== target) {
      scenario.reprojectCurrentScenario(scenarioFrom, target);
    }
    scenario.setProjString(target);
  }

  const openDrive = useOpenDriveStore.getState();
  if (openDrive.resolver && openDrive.projString !== target) {
    openDrive.setLoaded({
      document: openDrive.document,
      filename: openDrive.filename,
      diagnostics: openDrive.diagnostics,
      projString: target,
      resolver: reprojectResolver(
        openDrive.resolver,
        sanitizeProjOrFallback(openDrive.projString, from),
        target,
      ),
    });
  }

  const apollo = useApolloMapStore.getState();
  const bounds = apollo.bounds ? projectBounds(apollo.bounds, target) : null;
  apollo.updateProjection(target, bounds);
}

/**
 * One-click projection switch: prompts with the current projection prefilled,
 * validates the pick, then moves map metadata, scenarios and OpenDRIVE resolver
 * to the new CRS atomically. Returns the applied projection or null.
 */
export async function switchMapProjection(
  options: SwitchMapProjectionOptions = {},
): Promise<string | null> {
  if (isTaskEditingBlocked()) return null;
  const apollo = useApolloMapStore.getState();
  const info = apollo.info;
  if (!info) {
    apollo.setError(t('editor.mapIO.error.noMapForProjection'));
    return null;
  }

  const current = sanitizeProjOrFallback(info.projString, info.projString);
  const request =
    options.requestProjection ??
    ((currentProj: string) =>
      useProjDialogStore.getState().request({
        purpose: 'switch',
        initialValue: currentProj,
      }));
  const picked = await request(current);
  if (!picked) return null;

  let target: string;
  try {
    target = makeProjection(picked).projString;
  } catch (error) {
    apollo.setError(
      t('editor.mapIO.error.invalidProjection', {
        message: error instanceof Error ? error.message : String(error),
      }),
    );
    return null;
  }
  if (target === current) return current;
  try {
    applyMapProjection(current, target);
  } catch (error) {
    apollo.setError(
      t('editor.mapIO.error.switchProjectionFailed', {
        message: error instanceof Error ? error.message : String(error),
      }),
    );
    return null;
  }
  return target;
}
