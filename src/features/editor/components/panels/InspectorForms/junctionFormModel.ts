import type { JunctionFormValues } from '@/utils/schemas';
import type { JunctionEntity } from '@/types/apollo';
import { shouldSkipOptionalEnumWrite } from './formSync';

const JUNCTION_TYPE_FALLBACK: JunctionFormValues['type'] = 'UNKNOWN';

export function junctionFormValuesFromEntity(entity: JunctionEntity): JunctionFormValues {
  return { type: entity.type ?? JUNCTION_TYPE_FALLBACK };
}

export function applyJunctionFormValuesToEntity(
  entity: JunctionEntity,
  value: Partial<JunctionFormValues>,
): JunctionEntity | null {
  if (shouldSkipOptionalEnumWrite(value.type, entity.type, JUNCTION_TYPE_FALLBACK)) return null;
  return { ...entity, type: value.type };
}
