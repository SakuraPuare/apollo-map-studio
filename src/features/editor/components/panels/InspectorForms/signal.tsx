import { FormProvider } from 'react-hook-form';
import { Section, Select, Value } from '@/components/ui/form-fields';
import { regenerateSignalGeometry } from '@/core/geometry/apolloCompile/signalTemplate';
import { getEnumLabel } from '@/utils/enumLabels';
import {
  signalSchema,
  signalTypeOptions,
  signInfoTypeOptions,
  subsignalTypeOptions,
} from '@/utils/schemas';
import { useMapStore } from '@/stores/mapStore';
import type { SignalEntity, SubsignalType } from '@/types/apollo';
import type { GeoPoint } from '@/types/entities';
import { useEntityForm } from './formSync';
import {
  addSignalStopLine,
  applySignalFormValuesToEntity,
  applySignalSubsignalIdToEntity,
  applySignalSubsignalLocationToEntity,
  applySignalSubsignalTypeToEntity,
  removeSignalStopLine,
  signalFormValuesFromEntity,
  updateSignalStopLinePoints,
  type SignInfoFlag,
  type SubsignalLocationAxis,
} from './signalFormModel';
import { EntityIdField } from './entityIdField';
import { DraftTextField } from './draftTextField';
import { CurveListEditor, OverlapIdsField } from './geometryPointsEditor';
import { inputCls } from './scenarioFormRows';
import { useTranslation } from '@/i18n';

function readLiveSignal(entity: SignalEntity): SignalEntity {
  const live = useMapStore.getState().entities.get(entity.id);
  return live?.entityType === 'signal' ? live : entity;
}

export function SignalForm({ entity }: { entity: SignalEntity }) {
  const { t } = useTranslation();
  const { methods, updateEntity } = useEntityForm({
    entity,
    validation: signalSchema,
    valuesFromEntity: signalFormValuesFromEntity,
    applyToEntity: applySignalFormValuesToEntity,
  });
  const selectedSignInfo = methods.watch('signInfo') ?? [];

  const toggleSignInfo = (flag: SignInfoFlag, checked: boolean) => {
    methods.setValue('signInfo', toggleFlag(methods.getValues('signInfo') ?? [], flag, checked), {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: true,
    });
  };

  const updateSubsignalType = (index: number, type: SubsignalType) => {
    const live = readLiveSignal(entity);
    const next = applySignalSubsignalTypeToEntity(live, index, type);
    if (next) updateEntity(live.id, next);
  };

  const updateSubsignalId = (index: number, id: string) => {
    const live = readLiveSignal(entity);
    const next = applySignalSubsignalIdToEntity(live, index, id);
    if (next) updateEntity(live.id, next);
  };

  const updateSubsignalLocation = (
    index: number,
    axis: SubsignalLocationAxis,
    value: number | undefined,
  ) => {
    const live = readLiveSignal(entity);
    const next = applySignalSubsignalLocationToEntity(live, index, axis, value);
    if (next) updateEntity(live.id, next);
  };

  const regenerateGeometry = () => {
    const live = readLiveSignal(entity);
    const regenerated = regenerateSignalGeometry(live);
    if (regenerated !== live) updateEntity(live.id, regenerated);
  };

  const addStopLine = () => {
    const live = readLiveSignal(entity);
    updateEntity(live.id, addSignalStopLine(live));
  };

  const removeStopLine = (index: number) => {
    const live = readLiveSignal(entity);
    const next = removeSignalStopLine(live, index);
    if (next) updateEntity(live.id, next);
  };

  const updateStopLinePoints = (curveIndex: number, points: GeoPoint[]) => {
    const live = readLiveSignal(entity);
    const next = updateSignalStopLinePoints(live, curveIndex, points);
    if (next) updateEntity(live.id, next);
  };

  return (
    <FormProvider {...methods}>
      <form className="min-w-0">
        <Section title={t('common.attributes')}>
          <Value label={t('common.id')} value={<EntityIdField entityId={entity.id} />} />
          <Select
            name="type"
            label={t('common.type')}
            options={signalTypeOptions}
            enumCategory="signalType"
          />
          <Value label={t('common.overlaps')} value={entity.overlapIds.length || '—'} />
          <OverlapIdsField entity={entity} />
        </Section>
        <CurveListEditor
          curves={entity.stopLines}
          testIdPrefix="signal-stop-lines"
          label={t('common.stopLines')}
          onChangeCurvePoints={updateStopLinePoints}
          onAddCurve={addStopLine}
          onRemoveCurve={removeStopLine}
        />
        <SubsignalsSection
          entity={entity}
          onRegenerate={regenerateGeometry}
          onTypeChange={updateSubsignalType}
          onIdChange={updateSubsignalId}
          onLocationChange={updateSubsignalLocation}
        />
        <SignInfoSection selected={selectedSignInfo} onToggle={toggleSignInfo} />
      </form>
    </FormProvider>
  );
}

function toggleFlag(flags: SignInfoFlag[], flag: SignInfoFlag, checked: boolean): SignInfoFlag[] {
  if (checked) return flags.includes(flag) ? flags : [...flags, flag];
  return flags.filter((f) => f !== flag);
}

interface SubsignalsSectionProps {
  entity: SignalEntity;
  onRegenerate: () => void;
  onTypeChange: (index: number, type: SubsignalType) => void;
  onIdChange: (index: number, id: string) => void;
  onLocationChange: (index: number, axis: SubsignalLocationAxis, value: number | undefined) => void;
}

function SubsignalLocationInputs({
  index,
  location,
  onChange,
}: {
  index: number;
  location: { x?: number; y?: number; z?: number } | undefined;
  onChange: (index: number, axis: SubsignalLocationAxis, value: number | undefined) => void;
}) {
  const { t } = useTranslation();
  const axes: readonly SubsignalLocationAxis[] = ['x', 'y', 'z'];
  return (
    <div className="flex items-center gap-1 pb-1 pl-6">
      {axes.map((axis) => (
        <input
          key={axis}
          type="number"
          step="any"
          aria-label={`${t('inspector.signal.subsignalLocation')} ${axis.toUpperCase()}`}
          data-testid={`signal-subsignal-${index}-location-${axis}`}
          value={location?.[axis] ?? ''}
          onChange={(event) => {
            const raw = event.target.value.trim();
            const next = raw === '' ? undefined : Number(raw);
            if (raw !== '' && !Number.isFinite(next)) return;
            onChange(index, axis, next);
          }}
          className={inputCls}
        />
      ))}
      <span className="w-14 shrink-0 text-right text-[10px] text-zinc-500 tabular-nums">
        z={location?.z?.toFixed(2) ?? '—'}
      </span>
    </div>
  );
}

function SubsignalsSection({
  entity,
  onRegenerate,
  onTypeChange,
  onIdChange,
  onLocationChange,
}: SubsignalsSectionProps) {
  const { t } = useTranslation();
  return (
    <Section title={t('inspector.signal.subsignals', { count: entity.subsignals.length })}>
      {entity.subsignals.length === 0 ? (
        <div className="py-1 text-[11px] text-zinc-500">{t('inspector.signal.noBulbs')}</div>
      ) : (
        entity.subsignals.map((sub, i) => (
          <div
            key={i}
            data-testid={`signal-subsignal-${i}`}
            className="min-w-0 rounded border border-white/5 bg-zinc-900/20 mb-1"
          >
            <div className="flex flex-wrap items-center gap-2 px-1 pt-1">
              <span className="w-6 shrink-0 text-[11px] text-zinc-500">#{i}</span>
              <DraftTextField
                ariaLabel={t('inspector.signal.subsignalId')}
                testId={`signal-subsignal-${i}-id`}
                syncKey={`${entity.id}:${i}:subsignal`}
                value={sub.id}
                onCommit={(id) => onIdChange(i, id)}
                className="min-w-0 flex-1 rounded border border-zinc-700 bg-zinc-800/50 px-1.5 py-0.5 text-[11px] text-zinc-200"
              />
              <select
                data-testid={`signal-subsignal-${i}-type`}
                value={sub.type}
                onChange={(e) => onTypeChange(i, e.target.value as SubsignalType)}
                className="min-w-0 flex-1 bg-zinc-800 text-zinc-200 text-[11px] px-1.5 py-0.5 rounded border border-zinc-700 hover:border-cyan-700 focus:border-cyan-500 focus:outline-none"
              >
                {subsignalTypeOptions.map((option) => (
                  <option key={option} value={option}>
                    {getEnumLabel('subsignalType', option)}
                  </option>
                ))}
              </select>
            </div>
            <SubsignalLocationInputs
              index={i}
              location={sub.location}
              onChange={onLocationChange}
            />
          </div>
        ))
      )}
      <button
        type="button"
        onClick={onRegenerate}
        className="mt-2 w-full text-[11px] text-cyan-300 border border-cyan-700/40 rounded py-1 hover:bg-cyan-900/20 hover:border-cyan-500/60 transition-colors"
      >
        {t('inspector.signal.regenerate')}
      </button>
    </Section>
  );
}

function SignInfoSection({
  selected,
  onToggle,
}: {
  selected: SignInfoFlag[];
  onToggle: (flag: SignInfoFlag, checked: boolean) => void;
}) {
  const { t } = useTranslation();
  return (
    <Section title={t('inspector.signal.signInfo')}>
      {signInfoTypeOptions.map((flag) => (
        <label
          key={flag}
          className="flex min-w-0 items-center gap-2 py-1 cursor-pointer text-[11px] text-zinc-300 hover:text-cyan-300"
        >
          <input
            type="checkbox"
            checked={selected.includes(flag)}
            onChange={(e) => onToggle(flag, e.target.checked)}
            className="accent-cyan-500"
          />
          <span>{getEnumLabel('signInfoType', flag)}</span>
        </label>
      ))}
    </Section>
  );
}
