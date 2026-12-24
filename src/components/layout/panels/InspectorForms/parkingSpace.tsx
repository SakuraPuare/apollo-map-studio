import { FormProvider } from 'react-hook-form';
import { Input, Section, Value } from '@/components/ui/form-fields';
import { parkingSpaceSchema } from '@/lib/schemas';
import type { ParkingSpaceEntity } from '@/types/apollo';
import { useEntityForm } from './formSync';
import {
  applyParkingSpaceFormValuesToEntity,
  parkingSpaceFormValuesFromEntity,
} from './parkingSpaceFormModel';
import { useTranslation } from '@/i18n';

export function ParkingSpaceForm({ entity }: { entity: ParkingSpaceEntity }) {
  const { t } = useTranslation();
  const { methods } = useEntityForm({
    entity,
    validation: parkingSpaceSchema,
    valuesFromEntity: parkingSpaceFormValuesFromEntity,
    applyToEntity: applyParkingSpaceFormValuesToEntity,
  });

  return (
    <FormProvider {...methods}>
      <form>
        <Section title={t('common.attributes')}>
          <Value label={t('common.id')} value={entity.id} />
          <Input
            name="heading"
            label={t('inspector.parkingSpace.heading')}
            type="number"
            min={-180}
            max={180}
            step={1}
          />
          <Value label={t('common.overlaps')} value={entity.overlapIds.length || '—'} />
        </Section>
      </form>
    </FormProvider>
  );
}
