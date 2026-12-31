import { FormProvider } from 'react-hook-form';
import { Section, Select, Value } from '@/components/ui/form-fields';
import { barrierGateSchema, barrierGateTypeOptions } from '@/utils/schemas';
import { useMapStore } from '@/stores/mapStore';
import type { BarrierGateEntity } from '@/types/apollo';
import type { GeoPoint } from '@/types/entities';
import { useEntityForm } from './formSync';
import {
  applyBarrierGateFormValuesToEntity,
  barrierGateFormValuesFromEntity,
} from './barrierGateFormModel';
import { EntityIdField } from './entityIdField';
import { CurveListEditor, MapGeometryPointsEditor, OverlapIdsField } from './geometryPointsEditor';
import { appendDefaultCurve, removeCurveAt, replaceCurvePoints } from './geometryPointsModel';
import { useTranslation } from '@/i18n';

function readLiveBarrierGate(entity: BarrierGateEntity): BarrierGateEntity {
  const live = useMapStore.getState().entities.get(entity.id);
  return live?.entityType === 'barrierGate' ? live : entity;
}

export function BarrierGateForm({ entity }: { entity: BarrierGateEntity }) {
  const { t } = useTranslation();
  const { methods, updateEntity } = useEntityForm({
    entity,
    validation: barrierGateSchema,
    valuesFromEntity: barrierGateFormValuesFromEntity,
    applyToEntity: applyBarrierGateFormValuesToEntity,
  });

  const updateStopLinePoints = (curveIndex: number, points: GeoPoint[]) => {
    const live = readLiveBarrierGate(entity);
    const stopLines = replaceCurvePoints(live.stopLines, curveIndex, points);
    if (stopLines) updateEntity(live.id, { ...live, stopLines });
  };

  const addStopLine = () => {
    const live = readLiveBarrierGate(entity);
    updateEntity(live.id, { ...live, stopLines: appendDefaultCurve(live.stopLines) });
  };

  const removeStopLine = (curveIndex: number) => {
    const live = readLiveBarrierGate(entity);
    const stopLines = removeCurveAt(live.stopLines, curveIndex);
    if (stopLines) updateEntity(live.id, { ...live, stopLines });
  };

  return (
    <FormProvider {...methods}>
      <form className="min-w-0">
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
          <OverlapIdsField entity={entity} />
        </Section>
        <CurveListEditor
          curves={entity.stopLines}
          testIdPrefix="barrier-gate-stop-lines"
          label={t('common.stopLines')}
          onChangeCurvePoints={updateStopLinePoints}
          onAddCurve={addStopLine}
          onRemoveCurve={removeStopLine}
        />
        <MapGeometryPointsEditor entity={entity} />
      </form>
    </FormProvider>
  );
}
