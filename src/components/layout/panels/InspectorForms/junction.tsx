import { FormProvider } from 'react-hook-form';
import { Section, Select, Value } from '@/components/ui/form-fields';
import { junctionSchema, junctionTypeOptions } from '@/lib/schemas';
import type { JunctionEntity } from '@/types/apollo';
import { useEntityForm } from './formSync';
import { applyJunctionFormValuesToEntity, junctionFormValuesFromEntity } from './junctionFormModel';

export function JunctionForm({ entity }: { entity: JunctionEntity }) {
  const { methods } = useEntityForm({
    entity,
    validation: junctionSchema,
    valuesFromEntity: junctionFormValuesFromEntity,
    applyToEntity: applyJunctionFormValuesToEntity,
  });

  return (
    <FormProvider {...methods}>
      <form>
        <Section title="Attributes">
          <Value label="ID" value={entity.id} />
          <Select
            name="type"
            label="Type"
            options={junctionTypeOptions}
            enumCategory="junctionType"
          />
          <Value label="Overlaps" value={entity.overlapIds.length || '—'} />
        </Section>
      </form>
    </FormProvider>
  );
}
