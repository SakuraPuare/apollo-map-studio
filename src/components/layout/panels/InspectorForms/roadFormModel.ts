import type { RoadFormValues } from '@/lib/schemas';
import type { RoadEntity } from '@/types/apollo';
import { shouldSkipOptionalEnumWrite } from './formSync';

const ROAD_TYPE_FALLBACK: RoadFormValues['type'] = 'UNKNOWN_ROAD';

export function roadFormValuesFromEntity(entity: RoadEntity): RoadFormValues {
  return { type: entity.type ?? ROAD_TYPE_FALLBACK };
}

export function applyRoadFormValuesToEntity(
  entity: RoadEntity,
  value: Partial<RoadFormValues>,
): RoadEntity | null {
  if (shouldSkipOptionalEnumWrite(value.type, entity.type, ROAD_TYPE_FALLBACK)) return null;
  return { ...entity, type: value.type };
}
