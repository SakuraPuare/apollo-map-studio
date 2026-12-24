import { TURN_INFER_NO_TURN_RAD, TURN_INFER_U_TURN_RAD } from '@/config/mapConstants';
import type { GeoPoint } from '@/types/entities';
import type { LaneTurn } from '@/types/apollo';
import { projectPoint } from './projection';

export function inferLaneTurn(centerPts: GeoPoint[]): LaneTurn {
  if (centerPts.length < 2) return 'NO_TURN';
  const midLat = centerPts.reduce((sum, p) => sum + p.y, 0) / centerPts.length;
  const cosLat = Math.cos((midLat * Math.PI) / 180);
  const proj = centerPts.map((p) => projectPoint(p, cosLat));

  const start = proj[0]!;
  const afterStart = proj[1]!;
  const end = proj[proj.length - 1]!;
  const beforeEnd = proj[proj.length - 2]!;

  const startHeading = Math.atan2(afterStart.y - start.y, afterStart.x - start.x);
  const endHeading = Math.atan2(end.y - beforeEnd.y, end.x - beforeEnd.x);

  let delta = endHeading - startHeading;
  while (delta > Math.PI) delta -= 2 * Math.PI;
  while (delta <= -Math.PI) delta += 2 * Math.PI;

  const absDelta = Math.abs(delta);
  if (absDelta < TURN_INFER_NO_TURN_RAD) return 'NO_TURN';
  if (absDelta >= TURN_INFER_U_TURN_RAD) return 'U_TURN';
  return delta > 0 ? 'LEFT_TURN' : 'RIGHT_TURN';
}
