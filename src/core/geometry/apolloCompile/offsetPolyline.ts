import type { GeoPoint } from '@/types/entities';
import { DEG_TO_M, projectPoint, type Vec2 } from './projection';
import { collapseOffsetLoops, projectedLength, rebuildDenseOffset } from './offsetPolylineOps';

type BackProject = (mx: number, my: number, zi?: number) => GeoPoint;
type OffsetOptions = { widthMeters: number; sign: number; maxMiter: number };
type OffsetContext = {
  sourcePoints: GeoPoint[];
  projected: Vec2[];
  normals: Vec2[];
  opts: OffsetOptions;
  back: BackProject;
};
type JoinContext = {
  point: Vec2;
  n1: Vec2;
  n2: Vec2;
  zi: number | undefined;
  opts: OffsetOptions;
  back: BackProject;
};

/**
 * Offset a polyline to the left or right by a width in meters.
 *
 * Corners distinguish inside and outside joins:
 * - outside miter <= MAX_MITER: exact miter point
 * - outside miter over limit: bevel with a cap point
 * - inside: exact miter point, so the inside line shortens correctly
 */
/**
 * Variable-width offset for imported Apollo lanes whose left/right sample
 * widths change along the centerline. Falls back to the constant-width
 * implementation when every vertex shares the same width.
 */
export function offsetPolylineVariableDeg(
  points: GeoPoint[],
  widths: readonly number[],
  side: 'left' | 'right',
): GeoPoint[] {
  if (points.length < 2) return points;
  const firstWidth = widths[0] ?? 0;
  if (widths.every((w) => Math.abs(w - firstWidth) <= 1e-9)) {
    return offsetPolylineDeg(points, firstWidth, side);
  }

  const sign = side === 'left' ? 1 : -1;
  const MAX_MITER = 3;
  const midLat = points.reduce((s, p) => s + p.y, 0) / points.length;
  const cosLat = Math.cos((midLat * Math.PI) / 180);
  const pts: Vec2[] = points.map((p) => [p.x * cosLat * DEG_TO_M, p.y * DEG_TO_M]);
  const n = pts.length;
  const segN: Vec2[] = [];
  for (let i = 0; i < n - 1; i++) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy);
    segN.push(len < 1e-10 ? [0, sign] : [(-dy / len) * sign, (dx / len) * sign]);
  }
  const back = (mx: number, my: number, zi?: number): GeoPoint => ({
    x: mx / (cosLat * DEG_TO_M),
    y: my / DEG_TO_M,
    ...(zi !== undefined ? { z: zi } : {}),
  });
  const widthAt = (index: number): number => {
    const value = widths[Math.min(index, widths.length - 1)] ?? 0;
    return Math.max(0, value);
  };
  const result: GeoPoint[] = [];
  for (let i = 0; i < n; i++) {
    const [px, py] = pts[i]!;
    const width = widthAt(i);
    const zi = points[i]!.z;
    if (width <= 0) {
      result.push(back(px, py, zi));
    } else if (i === 0 || i === n - 1) {
      const normal = i === 0 ? segN[0]! : segN[n - 2]!;
      result.push(back(px + normal[0] * width, py + normal[1] * width, zi));
    } else {
      result.push(
        ...variableJoinPoint({
          point: pts[i]!,
          n1: segN[i - 1]!,
          n2: segN[i]!,
          width,
          sign,
          maxMiter: MAX_MITER,
          zi,
          back,
        }),
      );
    }
  }
  return result;
}

interface VariableJoinContext {
  point: Vec2;
  n1: Vec2;
  n2: Vec2;
  width: number;
  sign: number;
  maxMiter: number;
  zi: number | undefined;
  back: (mx: number, my: number, zi?: number) => GeoPoint;
}

function variableJoinPoint(context: VariableJoinContext): GeoPoint[] {
  const { point, n1, n2, width, sign, maxMiter, zi, back } = context;
  const [px, py] = point;
  const denom = 1 + n1[0] * n2[0] + n1[1] * n2[1];
  const crossN = n1[0] * n2[1] - n1[1] * n2[0];
  const isInner = crossN * sign < 0;
  if (denom < 0.01) {
    const avg: Vec2 = [n1[0] + n2[0], n1[1] + n2[1]];
    const avgLen = Math.hypot(avg[0], avg[1]);
    if (avgLen <= 1e-10) return [back(px, py, zi)];
    return [back(px + (avg[0] / avgLen) * width, py + (avg[1] / avgLen) * width, zi)];
  }
  const miter: Vec2 = [(n1[0] + n2[0]) / denom, (n1[1] + n2[1]) / denom];
  if (Math.hypot(miter[0], miter[1]) > maxMiter && !isInner) {
    const cap: Vec2 = crossN > 0 ? [n1[1], -n1[0]] : [-n1[1], n1[0]];
    return [
      back(px + n1[0] * width, py + n1[1] * width, zi),
      back(px + cap[0] * width, py + cap[1] * width, zi),
      back(px + n2[0] * width, py + n2[1] * width, zi),
    ];
  }
  return [back(px + miter[0] * width, py + miter[1] * width, zi)];
}

export function offsetPolylineDeg(
  points: GeoPoint[],
  widthMeters: number,
  side: 'left' | 'right',
): GeoPoint[] {
  if (points.length < 2 || widthMeters <= 0) return points;

  const sign = side === 'left' ? 1 : -1;
  const MAX_MITER = 3;

  const midLat = points.reduce((s, p) => s + p.y, 0) / points.length;
  const cosLat = Math.cos((midLat * Math.PI) / 180);

  const pts: Vec2[] = points.map((p) => [p.x * cosLat * DEG_TO_M, p.y * DEG_TO_M]);
  const n = pts.length;

  const segN: Vec2[] = [];
  for (let i = 0; i < n - 1; i++) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy);
    segN.push(len < 1e-10 ? [0, sign] : [(-dy / len) * sign, (dx / len) * sign]);
  }

  const back = (mx: number, my: number, zi?: number): GeoPoint => ({
    x: mx / (cosLat * DEG_TO_M),
    y: my / DEG_TO_M,
    ...(zi !== undefined ? { z: zi } : {}),
  });

  const result: GeoPoint[] = [];
  const offsetContext: OffsetContext = {
    sourcePoints: points,
    projected: pts,
    normals: segN,
    opts: { widthMeters, sign, maxMiter: MAX_MITER },
    back,
  };

  for (let i = 0; i < n; i++) {
    result.push(...offsetVertex(i, offsetContext));
  }

  if (points.length < 6) {
    return result;
  }

  if (hasDenseSegmentCollapse(result, pts, cosLat)) {
    return collapseOffsetLoops(rebuildDenseOffset(pts, segN, widthMeters, cosLat), cosLat);
  }

  // Ordinary dense curves should preserve their sampled shape. Running the
  // global loop collapse on them can cut across a valid arc and leave a long
  // chord, which turns the lane fill into a large triangle. The branch above
  // handles the tight-radius cases where adjacent offset segments actually
  // fold backward and need pruning.
  return result;
}

function offsetVertex(index: number, context: OffsetContext): GeoPoint[] {
  const { sourcePoints, projected, normals, opts, back } = context;
  const [px, py] = projected[index]!;
  const zi = sourcePoints[index]!.z;
  if (index === 0) return endpointOffset(projected[0]!, normals[0]!, opts.widthMeters, zi, back);
  if (index === projected.length - 1) {
    return endpointOffset(projected[index]!, normals[index - 1]!, opts.widthMeters, zi, back);
  }
  return joinOffset({
    point: [px, py],
    n1: normals[index - 1]!,
    n2: normals[index]!,
    zi,
    opts,
    back,
  });
}

function endpointOffset(
  point: Vec2,
  normal: Vec2,
  widthMeters: number,
  zi: number | undefined,
  back: BackProject,
): GeoPoint[] {
  return [back(point[0] + normal[0] * widthMeters, point[1] + normal[1] * widthMeters, zi)];
}

function joinOffset(context: JoinContext): GeoPoint[] {
  const { point, n1, n2, zi, opts, back } = context;
  const [px, py] = point;
  const [n1x, n1y] = n1;
  const [n2x, n2y] = n2;
  const dot = n1x * n2x + n1y * n2y;
  const denom = 1 + dot;
  const crossN = n1x * n2y - n1y * n2x;
  const isInner = crossN * opts.sign < 0;
  const cap: Vec2 = crossN > 0 ? [n1y, -n1x] : [-n1y, n1x];

  if (denom < 0.01) {
    return isInner ? innerDegenerateJoin(context) : bevelJoin({ ...context, cap });
  }

  const miter: Vec2 = [(n1x + n2x) / denom, (n1y + n2y) / denom];
  if (Math.hypot(miter[0], miter[1]) > opts.maxMiter && !isInner) {
    return bevelJoin({ ...context, cap });
  }
  return [back(px + miter[0] * opts.widthMeters, py + miter[1] * opts.widthMeters, zi)];
}

function innerDegenerateJoin({ point, n1, n2, zi, opts, back }: JoinContext): GeoPoint[] {
  const avg: Vec2 = [n1[0] + n2[0], n1[1] + n2[1]];
  const avgLen = Math.hypot(avg[0], avg[1]);
  if (avgLen <= 1e-10) return [back(point[0], point[1], zi)];
  return [
    back(
      point[0] + (avg[0] / avgLen) * opts.widthMeters,
      point[1] + (avg[1] / avgLen) * opts.widthMeters,
      zi,
    ),
  ];
}

function bevelJoin({
  point,
  n1,
  n2,
  cap,
  zi,
  opts,
  back,
}: JoinContext & { cap: Vec2 }): GeoPoint[] {
  const [px, py] = point;
  return [
    back(px + n1[0] * opts.widthMeters, py + n1[1] * opts.widthMeters, zi),
    back(px + cap[0] * opts.widthMeters, py + cap[1] * opts.widthMeters, zi),
    back(px + n2[0] * opts.widthMeters, py + n2[1] * opts.widthMeters, zi),
  ];
}

function hasDenseSegmentCollapse(
  offsetPoints: GeoPoint[],
  sourcePts: Vec2[],
  cosLat: number,
): boolean {
  if (offsetPoints.length !== sourcePts.length || offsetPoints.length < 3) return false;

  const projected = offsetPoints.map((point) => projectPoint(point, cosLat));
  for (let i = 0; i < sourcePts.length - 1; i++) {
    const a = sourcePts[i]!;
    const b = sourcePts[i + 1]!;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy);
    if (len < 1e-8) continue;

    if (projectedLength(projected[i]!, projected[i + 1]!, [dx / len, dy / len]) <= 1e-4) {
      return true;
    }
  }

  return false;
}
