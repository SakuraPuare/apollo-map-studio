import { useEffect } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { Input, Section, Select, Value } from '@/components/ui/form-fields';
import { areaSchema, areaTypeOptions, type AreaFormValues } from '@/lib/schemas';
import { useMapStore } from '@/store/mapStore';
import type { AreaEntity } from '@/types/apollo';
import { applyAreaFormValuesToEntity, areaFormValuesFromEntity } from './areaFormModel';
import { useEntityFormSync } from './formSync';
import { zodResolverZ4 } from './resolver';

export function AreaForm({ entity }: { entity: AreaEntity }) {
  const updateEntity = useMapStore((s) => s.updateEntity);
  const methods = useForm<AreaFormValues>({
    resolver: zodResolverZ4<AreaFormValues>(areaSchema),
    mode: 'onChange',
    defaultValues: areaFormValuesFromEntity(entity),
  });
  const entityRef = useEntityFormSync(entity, methods, areaFormValuesFromEntity);

  useEffect(() => {
    const subscription = methods.watch((value) => {
      const liveEntity = entityRef.current;
      const next = applyAreaFormValuesToEntity(liveEntity, value);
      if (next) updateEntity(liveEntity.id, next);
    });
    return () => subscription.unsubscribe();
  }, [entityRef, methods, updateEntity]);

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
