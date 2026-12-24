import { FormProvider } from 'react-hook-form';
import { Section, Select, Value } from '@/components/ui/form-fields';
import { curvePoints } from '@/core/geometry/apolloCompile/laneBoundaryGeometry';
import { regenerateSignalGeometry } from '@/core/geometry/apolloCompile/signalTemplate';
import { getEnumLabel } from '@/lib/enumLabels';
import { polylineLengthMeters } from '@/lib/geo';
import {
  signalSchema,
  signalTypeOptions,
  signInfoTypeOptions,
  subsignalTypeOptions,
} from '@/lib/schemas';
import type { SignalEntity, SubsignalType } from '@/types/apollo';
import { useEntityForm } from './formSync';
import {
  addSignalStopLine,
  applySignalFormValuesToEntity,
  applySignalSubsignalTypeToEntity,
  removeSignalStopLine,
  signalFormValuesFromEntity,
  type SignInfoFlag,
} from './signalFormModel';
import { EntityIdField } from './entityIdField';
import { useTranslation } from '@/i18n';

export function SignalForm({ entity }: { entity: SignalEntity }) {
  const { t } = useTranslation();
  const { methods, entityRef, updateEntity } = useEntityForm({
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
    const live = entityRef.current;
    const next = applySignalSubsignalTypeToEntity(live, index, type);
    if (next) updateEntity(live.id, next);
  };

  const regenerateGeometry = () => {
    const live = entityRef.current;
    const regenerated = regenerateSignalGeometry(live);
    if (regenerated !== live) updateEntity(live.id, regenerated);
  };

  const addStopLine = () => {
    const live = entityRef.current;
    updateEntity(live.id, addSignalStopLine(live));
  };

  const removeStopLine = (index: number) => {
    const live = entityRef.current;
    const next = removeSignalStopLine(live, index);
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
        </Section>
        <StopLinesSection entity={entity} onAdd={addStopLine} onRemove={removeStopLine} />
        <SubsignalsSection
          entity={entity}
          onRegenerate={regenerateGeometry}
          onTypeChange={updateSubsignalType}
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

interface StopLinesSectionProps {
  entity: SignalEntity;
  onAdd: () => void;
  onRemove: (index: number) => void;
}

function StopLinesSection({ entity, onAdd, onRemove }: StopLinesSectionProps) {
  const { t } = useTranslation();
  return (
    <Section title={`${t('common.stopLines')} (${entity.stopLines.length})`}>
      {entity.stopLines.length === 0 ? (
        <div className="text-[11px] text-zinc-500 py-1">{t('common.none')}</div>
      ) : (
        entity.stopLines.map((curve, i) => {
          const points = curvePoints(curve);
          const length = polylineLengthMeters(points);
          return (
            <div key={`${i}-${points.length}`} className="flex items-center gap-2 py-1">
              <span className="w-6 shrink-0 text-[11px] text-zinc-500">#{i}</span>
              <span className="min-w-0 flex-1 text-[11px] text-zinc-400 tabular-nums">
                {points.length} · {length.toFixed(1)} m
              </span>
              <button
                type="button"
                onClick={() => onRemove(i)}
                className="shrink-0 text-[10px] text-zinc-400 hover:text-red-400"
              >
                {t('common.remove')}
              </button>
            </div>
          );
        })
      )}
      <button
        type="button"
        onClick={onAdd}
        className="mt-2 w-full text-[11px] text-cyan-300 border border-cyan-700/40 rounded py-1 hover:bg-cyan-900/20 hover:border-cyan-500/60 transition-colors"
      >
        {t('common.add')}
      </button>
    </Section>
  );
}

interface SubsignalsSectionProps {
  entity: SignalEntity;
  onRegenerate: () => void;
  onTypeChange: (index: number, type: SubsignalType) => void;
}

function SubsignalsSection({ entity, onRegenerate, onTypeChange }: SubsignalsSectionProps) {
  const { t } = useTranslation();
  return (
    <Section title={t('inspector.signal.subsignals', { count: entity.subsignals.length })}>
      {entity.subsignals.length === 0 ? (
        <div className="text-[11px] text-zinc-500 py-1">{t('inspector.signal.noBulbs')}</div>
      ) : (
        entity.subsignals.map((sub, i) => (
          <div key={sub.id || i} className="flex flex-wrap items-center gap-2 py-1">
            <span className="w-6 shrink-0 text-[11px] text-zinc-500">#{i}</span>
            <select
              value={sub.type}
              onChange={(e) => onTypeChange(i, e.target.value as SubsignalType)}
              className="min-w-0 flex-1 bg-zinc-800 text-zinc-200 text-[11px] px-1.5 py-0.5 rounded border border-zinc-700 hover:border-cyan-700 focus:border-cyan-500 focus:outline-none"
            >
              {subsignalTypeOptions.map((t) => (
                <option key={t} value={t}>
                  {getEnumLabel('subsignalType', t)}
                </option>
              ))}
            </select>
            <span className="w-14 shrink-0 text-right text-[10px] text-zinc-500 tabular-nums">
              z={sub.location?.z?.toFixed(2) ?? '—'}
            </span>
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
