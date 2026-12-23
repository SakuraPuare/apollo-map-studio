import { FormProvider } from 'react-hook-form';
import { Section, Select, Value } from '@/components/ui/form-fields';
import { barrierGateSchema, barrierGateTypeOptions } from '@/lib/schemas';
import type { BarrierGateEntity } from '@/types/apollo';
import { useEntityForm } from './formSync';
import {
  applyBarrierGateFormValuesToEntity,
  barrierGateFormValuesFromEntity,
} from './barrierGateFormModel';

export function BarrierGateForm({ entity }: { entity: BarrierGateEntity }) {
  const { methods } = useEntityForm({
    entity,
    validation: barrierGateSchema,
    valuesFromEntity: barrierGateFormValuesFromEntity,
    applyToEntity: applyBarrierGateFormValuesToEntity,
  });

  return (
    <FormProvider {...methods}>
      <form>
        <Section title="Attributes">
          <Value label="ID" value={entity.id} />
          <Select
            name="type"
            label="Type"
            options={barrierGateTypeOptions}
            enumCategory="barrierGateType"
          />
          <Value label="Stop Lines" value={entity.stopLines.length || '—'} />
          <Value label="Overlaps" value={entity.overlapIds.length || '—'} />
        </Section>
      </form>
    </FormProvider>
  );
}
