/**
 * Enum display-label registry — i18n 抓手.
 *
 * Proto-derived enum values (e.g. 'CITY_DRIVING', 'MIX_3_VERTICAL')
 * are the source of truth on the wire and in zod schemas. The UI
 * needs human-readable labels per language. This module is the
 * single funnel: components call `getEnumLabel(category, value)`
 * and the active locale selects the matching message.
 *
 * Categories match the proto message that owns the enum, not the
 * form-field name, so the same boundary type used by Lane.left and
 * Lane.right shares one entry.
 */
import { t, type TranslationKey } from '@/i18n';
import type {
  LaneType,
  LaneTurn,
  LaneDirection,
  BoundaryLineType,
  JunctionType,
  SignalType,
  SignInfoType,
  StopSignType,
  RoadType,
  PassageType,
  SubsignalType,
  AreaType,
  BarrierGateType,
} from '@/types/apollo';

export type EnumCategory =
  | 'laneType'
  | 'laneTurn'
  | 'laneDirection'
  | 'boundaryType'
  | 'junctionType'
  | 'signalType'
  | 'signInfoType'
  | 'subsignalType'
  | 'stopSignType'
  | 'roadType'
  | 'passageType'
  | 'areaType'
  | 'barrierGateType';

const laneType = {
  NONE: 'enums.laneType.NONE',
  CITY_DRIVING: 'enums.laneType.CITY_DRIVING',
  BIKING: 'enums.laneType.BIKING',
  SIDEWALK: 'enums.laneType.SIDEWALK',
  PARKING: 'enums.laneType.PARKING',
  SHOULDER: 'enums.laneType.SHOULDER',
  SHARED: 'enums.laneType.SHARED',
} as const satisfies Record<LaneType, TranslationKey>;

const laneTurn = {
  NO_TURN: 'enums.laneTurn.NO_TURN',
  LEFT_TURN: 'enums.laneTurn.LEFT_TURN',
  RIGHT_TURN: 'enums.laneTurn.RIGHT_TURN',
  U_TURN: 'enums.laneTurn.U_TURN',
} as const satisfies Record<LaneTurn, TranslationKey>;

const laneDirection = {
  FORWARD: 'enums.laneDirection.FORWARD',
  BACKWARD: 'enums.laneDirection.BACKWARD',
  BIDIRECTION: 'enums.laneDirection.BIDIRECTION',
} as const satisfies Record<LaneDirection, TranslationKey>;

const boundaryType = {
  UNKNOWN: 'enums.boundaryType.UNKNOWN',
  DOTTED_YELLOW: 'enums.boundaryType.DOTTED_YELLOW',
  DOTTED_WHITE: 'enums.boundaryType.DOTTED_WHITE',
  SOLID_YELLOW: 'enums.boundaryType.SOLID_YELLOW',
  SOLID_WHITE: 'enums.boundaryType.SOLID_WHITE',
  DOUBLE_YELLOW: 'enums.boundaryType.DOUBLE_YELLOW',
  CURB: 'enums.boundaryType.CURB',
} as const satisfies Record<BoundaryLineType, TranslationKey>;

const junctionType = {
  UNKNOWN: 'enums.junctionType.UNKNOWN',
  IN_ROAD: 'enums.junctionType.IN_ROAD',
  CROSS_ROAD: 'enums.junctionType.CROSS_ROAD',
  FORK_ROAD: 'enums.junctionType.FORK_ROAD',
  MAIN_SIDE: 'enums.junctionType.MAIN_SIDE',
  DEAD_END: 'enums.junctionType.DEAD_END',
} as const satisfies Record<JunctionType, TranslationKey>;

const signalType = {
  UNKNOWN_SIGNAL: 'enums.signalType.UNKNOWN_SIGNAL',
  MIX_2_HORIZONTAL: 'enums.signalType.MIX_2_HORIZONTAL',
  MIX_2_VERTICAL: 'enums.signalType.MIX_2_VERTICAL',
  MIX_3_HORIZONTAL: 'enums.signalType.MIX_3_HORIZONTAL',
  MIX_3_VERTICAL: 'enums.signalType.MIX_3_VERTICAL',
  SINGLE: 'enums.signalType.SINGLE',
} as const satisfies Record<SignalType, TranslationKey>;

const signInfoType = {
  NO_RIGHT_TURN_ON_RED: 'enums.signInfoType.NO_RIGHT_TURN_ON_RED',
  None: 'enums.signInfoType.None',
} as const satisfies Record<SignInfoType, TranslationKey>;

const subsignalType = {
  UNKNOWN_SUBSIGNAL: 'enums.subsignalType.UNKNOWN_SUBSIGNAL',
  CIRCLE: 'enums.subsignalType.CIRCLE',
  ARROW_LEFT: 'enums.subsignalType.ARROW_LEFT',
  ARROW_FORWARD: 'enums.subsignalType.ARROW_FORWARD',
  ARROW_RIGHT: 'enums.subsignalType.ARROW_RIGHT',
  ARROW_LEFT_AND_FORWARD: 'enums.subsignalType.ARROW_LEFT_AND_FORWARD',
  ARROW_RIGHT_AND_FORWARD: 'enums.subsignalType.ARROW_RIGHT_AND_FORWARD',
  ARROW_U_TURN: 'enums.subsignalType.ARROW_U_TURN',
} as const satisfies Record<SubsignalType, TranslationKey>;

const stopSignType = {
  UNKNOWN_STOP_SIGN: 'enums.stopSignType.UNKNOWN_STOP_SIGN',
  ONE_WAY: 'enums.stopSignType.ONE_WAY',
  TWO_WAY: 'enums.stopSignType.TWO_WAY',
  THREE_WAY: 'enums.stopSignType.THREE_WAY',
  FOUR_WAY: 'enums.stopSignType.FOUR_WAY',
  ALL_WAY: 'enums.stopSignType.ALL_WAY',
} as const satisfies Record<StopSignType, TranslationKey>;

const roadType = {
  UNKNOWN_ROAD: 'enums.roadType.UNKNOWN_ROAD',
  HIGHWAY: 'enums.roadType.HIGHWAY',
  CITY_ROAD: 'enums.roadType.CITY_ROAD',
  PARK: 'enums.roadType.PARK',
} as const satisfies Record<RoadType, TranslationKey>;

const passageType = {
  UNKNOWN_PASSAGE: 'enums.passageType.UNKNOWN_PASSAGE',
  ENTRANCE: 'enums.passageType.ENTRANCE',
  EXIT: 'enums.passageType.EXIT',
} as const satisfies Record<PassageType, TranslationKey>;

const areaType = {
  Driveable: 'enums.areaType.Driveable',
  UnDriveable: 'enums.areaType.UnDriveable',
  Custom1: 'enums.areaType.Custom1',
  Custom2: 'enums.areaType.Custom2',
  Custom3: 'enums.areaType.Custom3',
} as const satisfies Record<AreaType, TranslationKey>;

const barrierGateType = {
  ROD: 'enums.barrierGateType.ROD',
  FENCE: 'enums.barrierGateType.FENCE',
  ADVERTISING: 'enums.barrierGateType.ADVERTISING',
  TELESCOPIC: 'enums.barrierGateType.TELESCOPIC',
  OTHER: 'enums.barrierGateType.OTHER',
} as const satisfies Record<BarrierGateType, TranslationKey>;

const REGISTRY: Record<EnumCategory, Readonly<Record<string, TranslationKey>>> = {
  laneType,
  laneTurn,
  laneDirection,
  boundaryType,
  junctionType,
  signalType,
  signInfoType,
  subsignalType,
  stopSignType,
  roadType,
  passageType,
  areaType,
  barrierGateType,
};

/**
 * Resolve a display label for an enum value. Falls back to the raw
 * value (so a missing entry never blanks out the UI).
 */
export function getEnumLabel(category: EnumCategory, value: string): string {
  const key = REGISTRY[category][value];
  return key ? t(key) : value;
}

/** Build a Select-friendly `{ value, label }[]` from an option list. */
export function withLabels<T extends string>(
  category: EnumCategory,
  options: readonly T[],
): ReadonlyArray<{ value: T; label: string }> {
  return options.map((value) => ({ value, label: getEnumLabel(category, value) }));
}
