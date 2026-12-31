/**
 * Canonical signal-head geometry templates.
 *
 * Apollo's official `signals_xml_parser.cc` requires every Signal to ship
 * with `boundary` (4-point 3D outline of the signal box) and a non-empty
 * `subsignal[]`. A .bin missing either field is rejected with
 * `HDMAP_DATA_ERROR`.
 *
 * The template below matches the convention used by the official Chinese
 * contest maps (Junction_V1.0, xh_2024_contest, xh_2025_contest,
 * xh_2025_gs_contest, Xh_2026_contest), which is also what the editor's
 * hand-drawn maps target:
 *
 *   - boundary is a 4-point vertical rectangle whose WIDE axis is parallel
 *     to the stop line (the face of the signal faces oncoming traffic),
 *     with points ordered `[A_bottom, A_top, B_top, B_bottom]` where A/B are
 *     the stop-line start/end sides;
 *   - sizes / heights per signal type:
 *       MIX_3_HORIZONTAL 2.2 m × 0.45 m, z 5.00–5.45
 *       MIX_2_HORIZONTAL 1.6 m × 0.45 m, z 5.00–5.45
 *       MIX_3_VERTICAL   0.9 m × 1.10 m, z 5.00–6.10
 *       MIX_2_VERTICAL   0.9 m × 0.80 m, z 5.00–5.80
 *     (SINGLE / UNKNOWN have no official contest fixture; 0.6 m × 0.45 m
 *     z 5.00–5.45 is used as a sensible single-bulb head.)
 *   - subsignals use ids `Subsignal_sub_1..N`, default type
 *     `UNKNOWN_SUBSIGNAL`, and omit `location` (proto2-optional, Apollo
 *     comment "now no data support"; official contests omit it on 100% of
 *     bulbs);
 *   - the head is placed at the stop-line midpoint. Official maps park the
 *     head 7–59 m to the roadside, but a deterministic midpoint placement
 *     keeps hand-drawn signals anchored to their stop line and inside the
 *     lane×signal overlap search window (bbox is merged with stop lines).
 *
 * When the editor lets the user "draw a signal" they only paint the
 * stop_line (a ground-level polyline). This module synthesises a
 * physically-plausible boundary + subsignals from that stop line + the
 * chosen layout type.
 *
 * Layout type defaults are NOT changed here: `factory.ts` decides the
 * initial type of a freshly drawn signal.
 */
import type { GeoPoint } from '@/types/entities';
import type {
  ApolloPolygon,
  SignalEntity,
  SignalType,
  Subsignal,
  SubsignalType,
} from '@/types/apollo';
import { metersToDegLat, metersToDegLng } from '@/utils/geo';
import { curvePoints } from '@/core/geometry/primitives';

/** Mount bottom height of the signal head above the road surface (m). */
const MOUNT_BOTTOM_Z_M = 5.0;

/** Default bulb type for synthesised heads (official contest convention). */
const DEFAULT_SUBSIGNAL_TYPE: SubsignalType = 'UNKNOWN_SUBSIGNAL';

/** Prefix for synthesised subsignal ids (`Subsignal_sub_1`, ...). */
const SUBSIGNAL_ID_PREFIX = 'Subsignal_sub_';

interface Layout {
  cols: number; // bulbs across (perpendicular to travel, i.e. along the stop line)
  rows: number; // bulbs vertical
  widthM: number; // boundary extent along the stop line
  heightM: number; // boundary extent in z
}

const LAYOUTS: Record<SignalType, Layout> = {
  UNKNOWN_SIGNAL: { cols: 1, rows: 1, widthM: 0.6, heightM: 0.45 },
  SINGLE: { cols: 1, rows: 1, widthM: 0.6, heightM: 0.45 },
  MIX_2_HORIZONTAL: { cols: 2, rows: 1, widthM: 1.6, heightM: 0.45 },
  MIX_2_VERTICAL: { cols: 1, rows: 2, widthM: 0.9, heightM: 0.8 },
  MIX_3_HORIZONTAL: { cols: 3, rows: 1, widthM: 2.2, heightM: 0.45 },
  MIX_3_VERTICAL: { cols: 1, rows: 3, widthM: 0.9, heightM: 1.1 },
};

export interface SignalTemplateInput {
  type: SignalType;
  /** Anchor point in lon/lat — typically the stop line midpoint. */
  anchor: GeoPoint;
  /**
   * Direction of the stop line in radians (metric-space atan2-style:
   * 0 = +x/east). The box's wide face runs parallel to the stop line.
   */
  heading: number;
}

export interface SignalTemplateOutput {
  boundary: ApolloPolygon;
  subsignals: Subsignal[];
}

export function buildSignalTemplate(input: SignalTemplateInput): SignalTemplateOutput {
  const { type, anchor, heading } = input;
  const layout = LAYOUTS[type] ?? LAYOUTS.MIX_3_VERTICAL;

  // Half of the boundary width along the stop-line direction, converted
  // from meters into lon/lat at the anchor latitude.
  const halfWidthM = layout.widthM / 2;
  const alongDxDeg = Math.cos(heading) * halfWidthM * metersToDegLng(anchor.y);
  const alongDyDeg = Math.sin(heading) * halfWidthM * metersToDegLat();

  // A = stop-line start side, B = stop-line end side.
  const A: GeoPoint = { x: anchor.x - alongDxDeg, y: anchor.y - alongDyDeg };
  const B: GeoPoint = { x: anchor.x + alongDxDeg, y: anchor.y + alongDyDeg };

  const zBottom = MOUNT_BOTTOM_Z_M;
  const zTop = zBottom + layout.heightM;

  // Boundary: 4-point vertical rectangle, official point order
  // [A_bottom, A_top, B_top, B_bottom].
  const boundary: ApolloPolygon = {
    points: [
      { x: A.x, y: A.y, z: zBottom },
      { x: A.x, y: A.y, z: zTop },
      { x: B.x, y: B.y, z: zTop },
      { x: B.x, y: B.y, z: zBottom },
    ],
  };

  // Subsignals: official convention, ids `Subsignal_sub_N`, UNKNOWN type,
  // and NO location (proto2-optional, omitted by official maps).
  const subsignals: Subsignal[] = [];
  const count = layout.cols * layout.rows;
  for (let i = 0; i < count; i++) {
    subsignals.push({
      id: `${SUBSIGNAL_ID_PREFIX}${i + 1}`,
      type: DEFAULT_SUBSIGNAL_TYPE,
    });
  }

  return { boundary, subsignals };
}

/** Primary stop line points (first non-empty curve, flattened across segments). */
function stopLinePoints(entity: SignalEntity): GeoPoint[] {
  for (const curve of entity.stopLines) {
    const points = curvePoints(curve);
    if (points.length > 0) return points;
  }
  return [];
}

/**
 * Stop-line midpoint + metric heading (radians, CCW from +x/east) from an
 * already-flattened point list. Returns null for fewer than 2 points.
 */
export function stopLineAnchorAndHeading(
  points: readonly GeoPoint[],
): { anchor: GeoPoint; heading: number } | null {
  if (points.length < 2) return null;
  const a = points[0]!;
  const b = points[points.length - 1]!;
  const anchor: GeoPoint = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  // Scale lng-differences by cos(lat) so the heading is a true metric
  // bearing (same convention as signalHeading.ts).
  const cosLat = Math.cos(((a.y + b.y) / 2) * (Math.PI / 180));
  const heading = Math.atan2(b.y - a.y, (b.x - a.x) * cosLat);
  return { anchor, heading };
}

/** Stop-line midpoint + metric heading; falls back to the entity's boundary
 *  centroid when no stop line exists yet. Returns null if neither is
 *  populated (caller should keep the previous geometry). */
function deriveAnchorAndHeading(
  entity: SignalEntity,
): { anchor: GeoPoint; heading: number } | null {
  const fromStopLine = stopLineAnchorAndHeading(stopLinePoints(entity));
  if (fromStopLine) return fromStopLine;
  const bp = entity.boundary.points;
  if (bp.length > 0) {
    const sx = bp.reduce((s, p) => s + p.x, 0) / bp.length;
    const sy = bp.reduce((s, p) => s + p.y, 0) / bp.length;
    return { anchor: { x: sx, y: sy }, heading: 0 };
  }
  return null;
}

/** Tolerance for matching a boundary against the template generated from the
 *  current stop line. Regenerated templates compare exactly; imported map
 *  boundaries sit metres away, so a tight tolerance is safe. */
const TEMPLATE_MATCH_EPS_DEG = 1e-7;
const TEMPLATE_MATCH_EPS_Z_M = 1e-3;

function sameTemplatePoint(a: GeoPoint, b: GeoPoint): boolean {
  return (
    Math.abs(a.x - b.x) <= TEMPLATE_MATCH_EPS_DEG &&
    Math.abs(a.y - b.y) <= TEMPLATE_MATCH_EPS_DEG &&
    Math.abs((a.z ?? 0) - (b.z ?? 0)) <= TEMPLATE_MATCH_EPS_Z_M
  );
}

function boundaryMatchesTemplate(entity: SignalEntity): boolean {
  const ah = deriveAnchorAndHeading(entity);
  if (!ah) return false;
  const tpl = buildSignalTemplate({ type: entity.type, anchor: ah.anchor, heading: ah.heading });
  const existing = entity.boundary.points;
  if (existing.length !== tpl.boundary.points.length) return false;
  return existing.every((point, i) => sameTemplatePoint(point, tpl.boundary.points[i]!));
}

function subsignalsMatchTemplate(entity: SignalEntity): boolean {
  const expected = buildSignalTemplate({
    type: entity.type,
    anchor: { x: 0, y: 0 },
    heading: 0,
  }).subsignals;
  if (entity.subsignals.length !== expected.length) return false;
  return entity.subsignals.every((sub, i) => {
    const want = expected[i]!;
    return sub.id === want.id && sub.type === want.type && sub.location === undefined;
  });
}

export interface SignalGeometryDerivation {
  /** Boundary is missing or exactly the template generated from the stop line. */
  boundary: boolean;
  /** Subsignals are missing or a template-generated layout on a derived head. */
  subsignals: boolean;
}

/**
 * Classify a signal's boundary / subsignals as template-derived vs authored.
 *
 * - Missing geometry is always derived (it should be filled in).
 * - A boundary counts as derived only when it coincides with the template
 *   computed from the signal's own stop line + type; official/imported heads
 *   are parked metres away from the stop line and stay custom.
 * - Subsignals count as derived only when they match the template layout AND
 *   the boundary is derived. Imported heads with template-looking bulbs but a
 *   custom boundary keep their bulb layout on edits/type changes.
 */
export function signalGeometryDerivation(entity: SignalEntity): SignalGeometryDerivation {
  const boundary = entity.boundary.points.length === 0 || boundaryMatchesTemplate(entity);
  const subsignals =
    entity.subsignals.length === 0 || (boundary && subsignalsMatchTemplate(entity));
  return { boundary, subsignals };
}

/**
 * Keep template-derived signal geometry in sync after a stop-line edit, a
 * stop-line add/remove, or a layout `type` change.
 *
 * `previous` is the pre-edit snapshot: derived-ness is judged there, then the
 * template for `next` (new stop line / new type) is generated. Custom
 * imported boundaries/subsignals are never touched here — the Inspector's
 * explicit "Regenerate from stop line" button is the way to force a rebuild.
 */
export function syncTemplateDerivedSignalGeometry(
  previous: SignalEntity,
  next: SignalEntity,
): SignalEntity {
  const derived = signalGeometryDerivation(previous);
  if (!derived.boundary && !derived.subsignals) return next;
  const ah = deriveAnchorAndHeading(next);
  if (!ah) return next;
  const tpl = buildSignalTemplate({ type: next.type, anchor: ah.anchor, heading: ah.heading });
  const boundary = derived.boundary ? tpl.boundary : next.boundary;
  const subsignals = derived.subsignals ? tpl.subsignals : next.subsignals;
  if (boundary === next.boundary && subsignals === next.subsignals) return next;
  return { ...next, boundary, subsignals };
}

/**
 * Fill in whichever of boundary / subsignals is missing without touching
 * the ones that already exist. Kept for callers that need Apollo-valid
 * geometry without overwriting authored/imported boundary or bulb layouts;
 * Inspector edits go through `syncTemplateDerivedSignalGeometry` so only
 * template-derived pieces follow type/stop-line changes.
 */
export function ensureSignalGeometry(entity: SignalEntity): SignalEntity {
  const needsBoundary = entity.boundary.points.length === 0;
  const needsSubsignals = entity.subsignals.length === 0;
  if (!needsBoundary && !needsSubsignals) return entity;
  const ah = deriveAnchorAndHeading(entity);
  if (!ah) return entity;
  const tpl = buildSignalTemplate({ type: entity.type, anchor: ah.anchor, heading: ah.heading });
  return {
    ...entity,
    boundary: needsBoundary ? tpl.boundary : entity.boundary,
    subsignals: needsSubsignals ? tpl.subsignals : entity.subsignals,
  };
}

/**
 * Explicitly recompute boundary + subsignals from the current `type` and
 * the first stop line (Inspector "Regenerate from stop line" button, and
 * factory construction). Extra stop lines, signInfo, overlapIds and ids
 * are preserved by the spread.
 *
 * Returns the entity unchanged when there's no anchor to base the
 * geometry on (no stop line and no existing boundary).
 */
export function regenerateSignalGeometry(entity: SignalEntity): SignalEntity {
  const ah = deriveAnchorAndHeading(entity);
  if (!ah) return entity;
  const { boundary, subsignals } = buildSignalTemplate({
    type: entity.type,
    anchor: ah.anchor,
    heading: ah.heading,
  });
  return { ...entity, boundary, subsignals };
}
