import type { ParkingSpaceFormValues } from '@/utils/schemas';
import type { ParkingSpaceEntity } from '@/types/apollo';

function headingDegrees(entity: ParkingSpaceEntity): number {
  return parseFloat(((entity.heading * 180) / Math.PI).toFixed(2));
}

export function parkingSpaceFormValuesFromEntity(
  entity: ParkingSpaceEntity,
): ParkingSpaceFormValues {
  return { heading: headingDegrees(entity) };
}

export function applyParkingSpaceFormValuesToEntity(
  entity: ParkingSpaceEntity,
  value: Partial<ParkingSpaceFormValues>,
): ParkingSpaceEntity | null {
  if (value.heading == null) return null;
  const nextHeadingRad = (value.heading * Math.PI) / 180;
  if (nextHeadingRad === entity.heading) return null;
  return { ...entity, heading: nextHeadingRad };
}
