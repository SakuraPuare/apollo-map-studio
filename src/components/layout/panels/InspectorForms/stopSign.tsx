import { FormProvider } from 'react-hook-form';
import { Section, Select, Value } from '@/components/ui/form-fields';
import { stopSignSchema, stopSignTypeOptions } from '@/lib/schemas';
import type { StopSignEntity } from '@/types/apollo';
import { useEntityForm } from './formSync';
import { applyStopSignFormValuesToEntity, stopSignFormValuesFromEntity } from './stopSignFormModel';

export function StopSignForm({ entity }: { entity: StopSignEntity }) {
  const { methods } = useEntityForm({
    entity,
    validation: stopSignSchema,
    valuesFromEntity: stopSignFormValuesFromEntity,
    applyToEntity: applyStopSignFormValuesToEntity,
  });

  return (
    <FormProvider {...methods}>
      <form>
        <Section title="Attributes">
          <Value label="ID" value={entity.id} />
          <Select
            name="type"
            label="Type"
            options={stopSignTypeOptions}
            enumCategory="stopSignType"
          />
          <Value label="Stop Lines" value={entity.stopLines.length || '—'} />
          <Value label="Overlaps" value={entity.overlapIds.length || '—'} />
        </Section>
      </form>
    </FormProvider>
  );
}
