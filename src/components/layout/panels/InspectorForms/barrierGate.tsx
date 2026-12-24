import { FormProvider } from 'react-hook-form';
import { Section, Select, Value } from '@/components/ui/form-fields';
import { barrierGateSchema, barrierGateTypeOptions } from '@/lib/schemas';
import type { BarrierGateEntity } from '@/types/apollo';
import { useEntityForm } from './formSync';
import {
  applyBarrierGateFormValuesToEntity,
  barrierGateFormValuesFromEntity,
} from './barrierGateFormModel';
import { EntityIdField } from './entityIdField';
import { MapGeometryPointsEditor } from './geometryPointsEditor';
import { useTranslation } from '@/i18n';

export function BarrierGateForm({ entity }: { entity: BarrierGateEntity }) {
  const { t } = useTranslation();
  const { methods } = useEntityForm({
    entity,
    validation: barrierGateSchema,
    valuesFromEntity: barrierGateFormValuesFromEntity,
    applyToEntity: applyBarrierGateFormValuesToEntity,
  });

  return (
    <FormProvider {...methods}>
      <form>
        <Section title={t('common.attributes')}>
          <Value label={t('common.id')} value={<EntityIdField entityId={entity.id} />} />
          <Select
            name="type"
            label={t('common.type')}
            options={barrierGateTypeOptions}
            enumCategory="barrierGateType"
          />
          <Value label={t('common.stopLines')} value={entity.stopLines.length || '—'} />
          <Value label={t('common.overlaps')} value={entity.overlapIds.length || '—'} />
        </Section>
        <MapGeometryPointsEditor entity={entity} />
      </form>
    </FormProvider>
  );
}
