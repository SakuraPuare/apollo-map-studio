import type { AreaFormValues } from '@/utils/schemas';
import type { AreaEntity } from '@/types/apollo';

export function areaFormValuesFromEntity(entity: AreaEntity): AreaFormValues {
  return { type: entity.type, name: entity.name ?? '' };
}

export function applyAreaFormValuesToEntity(
  entity: AreaEntity,
  value: Partial<AreaFormValues>,
): AreaEntity | null {
  const nextType = value.type;
  const rawName = (value.name ?? '').trim();
  const nextName = rawName.length > 0 ? rawName : undefined;
  const typeChanged = nextType !== undefined && nextType !== entity.type;
  const nameChanged = nextName !== entity.name;
  if (!typeChanged && !nameChanged) return null;
  return {
    ...entity,
    type: typeChanged ? (nextType as AreaEntity['type']) : entity.type,
    name: nextName,
  };
}
