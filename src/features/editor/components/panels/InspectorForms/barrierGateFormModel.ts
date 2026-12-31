import type { BarrierGateFormValues } from '@/utils/schemas';
import type { BarrierGateEntity } from '@/types/apollo';

export function barrierGateFormValuesFromEntity(entity: BarrierGateEntity): BarrierGateFormValues {
  return { type: entity.type };
}

export function applyBarrierGateFormValuesToEntity(
  entity: BarrierGateEntity,
  value: Partial<BarrierGateFormValues>,
): BarrierGateEntity | null {
  if (!value.type || value.type === entity.type) return null;
  return { ...entity, type: value.type };
}
