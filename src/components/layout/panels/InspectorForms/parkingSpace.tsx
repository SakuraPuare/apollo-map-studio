import { FormProvider } from 'react-hook-form';
import { Input, Section, Value } from '@/components/ui/form-fields';
import { parkingSpaceSchema } from '@/lib/schemas';
import type { ParkingSpaceEntity } from '@/types/apollo';
import { useEntityForm } from './formSync';
import {
  applyParkingSpaceFormValuesToEntity,
  parkingSpaceFormValuesFromEntity,
} from './parkingSpaceFormModel';

export function ParkingSpaceForm({ entity }: { entity: ParkingSpaceEntity }) {
  const { methods } = useEntityForm({
    entity,
    validation: parkingSpaceSchema,
    valuesFromEntity: parkingSpaceFormValuesFromEntity,
    applyToEntity: applyParkingSpaceFormValuesToEntity,
  });

  return (
    <FormProvider {...methods}>
      <form>
        <Section title="Attributes">
          <Value label="ID" value={entity.id} />
          <Input name="heading" label="Heading (°)" type="number" min={-180} max={180} step={1} />
          <Value label="Overlaps" value={entity.overlapIds.length || '—'} />
        </Section>
      </form>
    </FormProvider>
  );
}
