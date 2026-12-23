import { FormProvider } from 'react-hook-form';
import { Input, Section, Select, Value } from '@/components/ui/form-fields';
import { areaSchema, areaTypeOptions } from '@/lib/schemas';
import type { AreaEntity } from '@/types/apollo';
import { applyAreaFormValuesToEntity, areaFormValuesFromEntity } from './areaFormModel';
import { useEntityForm } from './formSync';

export function AreaForm({ entity }: { entity: AreaEntity }) {
  const { methods } = useEntityForm({
    entity,
    validation: areaSchema,
    valuesFromEntity: areaFormValuesFromEntity,
    applyToEntity: applyAreaFormValuesToEntity,
  });

  return (
    <FormProvider {...methods}>
      <form>
        <Section title="Attributes">
          <Value label="ID" value={entity.id} />
          <Select name="type" label="Type" options={areaTypeOptions} enumCategory="areaType" />
          <Input name="name" label="Name" />
          <Value label="Overlaps" value={entity.overlapIds.length || '—'} />
        </Section>
      </form>
    </FormProvider>
  );
}
