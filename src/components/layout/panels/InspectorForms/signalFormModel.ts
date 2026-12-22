import { regenerateSignalGeometry } from '@/core/geometry/apolloCompile/signalTemplate';
import { signInfoTypeOptions, type SignalFormValues } from '@/lib/schemas';
import type { SignalEntity, SignInfoType, SubsignalType } from '@/types/apollo';
import { arraysShallowEqual } from './formSync';

export type SignInfoFlag = (typeof signInfoTypeOptions)[number];

const SIGN_INFO_TYPE_SET: ReadonlySet<string> = new Set(signInfoTypeOptions);

function signInfoFlagsFromEntity(entity: SignalEntity): SignInfoFlag[] {
  const result: SignInfoFlag[] = [];
  for (const s of entity.signInfo) {
    if (SIGN_INFO_TYPE_SET.has(s.type)) result.push(s.type as SignInfoFlag);
  }
  return result;
}

export function signalFormValuesFromEntity(entity: SignalEntity): SignalFormValues {
  return { type: entity.type, signInfo: signInfoFlagsFromEntity(entity) };
}

export function applySignalFormValuesToEntity(
  entity: SignalEntity,
  value: Partial<SignalFormValues>,
): SignalEntity | null {
  if (value.type && value.type !== entity.type) {
    return regenerateSignalGeometry({ ...entity, type: value.type });
  }

  const nextFlags = (value.signInfo ?? []).filter((t): t is SignInfoFlag => typeof t === 'string');
  const liveFlags = entity.signInfo.map((s) => s.type);
  if (!arraysShallowEqual(nextFlags, liveFlags)) {
    return {
      ...entity,
      signInfo: nextFlags.map((t) => ({ type: t as SignInfoType })),
    };
  }
  return null;
}

export function applySignalSubsignalTypeToEntity(
  entity: SignalEntity,
  index: number,
  type: SubsignalType,
): SignalEntity | null {
  const current = entity.subsignals[index];
  if (!current || current.type === type) return null;
  const subsignals = entity.subsignals.map((s, i) => (i === index ? { ...s, type } : s));
  return { ...entity, subsignals };
}
