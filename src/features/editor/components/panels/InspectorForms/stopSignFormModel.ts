import type { StopSignFormValues } from '@/utils/schemas';
import type { StopSignEntity } from '@/types/apollo';
import { shouldSkipOptionalEnumWrite } from './formSync';

const STOP_SIGN_TYPE_FALLBACK: StopSignFormValues['type'] = 'UNKNOWN_STOP_SIGN';

export function stopSignFormValuesFromEntity(entity: StopSignEntity): StopSignFormValues {
  return { type: entity.type ?? STOP_SIGN_TYPE_FALLBACK };
}

export function applyStopSignFormValuesToEntity(
  entity: StopSignEntity,
  value: Partial<StopSignFormValues>,
): StopSignEntity | null {
  if (shouldSkipOptionalEnumWrite(value.type, entity.type, STOP_SIGN_TYPE_FALLBACK)) {
    return null;
  }
  return { ...entity, type: value.type };
}
