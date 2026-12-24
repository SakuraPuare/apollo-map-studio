import { FaTrash, FaPlus } from 'react-icons/fa6';
import { useTranslation, type TranslationKey } from '@/i18n';
import { useScenarioStore } from '@/store/scenarioStore';
import type {
  ScenarioTrafficLight,
  TrafficLightColor,
  TriggerType,
  WorldPoint,
} from '@/types/scenario';
import {
  Section,
  Row,
  NumRow,
  OptionalNumRow,
  CheckboxRow,
  TextRow,
  SelectRow,
  inputCls,
  type SelectRowOption,
} from './scenarioFormRows';
import { useStableRowKeys } from './useStableRowKeys';

const COLORS: ReadonlyArray<{ value: TrafficLightColor; labelKey: TranslationKey }> = [
  { value: 'RED', labelKey: 'scenario.trafficColor.RED' },
  { value: 'GREEN', labelKey: 'scenario.trafficColor.GREEN' },
  { value: 'YELLOW', labelKey: 'scenario.trafficColor.YELLOW' },
];
const TRIGGERS: ReadonlyArray<{ value: TriggerType; labelKey: TranslationKey }> = [
  { value: 'TIME', labelKey: 'scenario.triggerType.TIME' },
  { value: 'DISTANCE', labelKey: 'scenario.triggerType.DISTANCE' },
  { value: 'NA', labelKey: 'scenario.triggerType.NA' },
];

function stateSignature(state: ScenarioTrafficLight['stateGroup'][number]) {
  return [state.color, state.keepTime ?? '', state.blink ?? ''].join('|');
}

/** 红绿灯属性表单（含配时方案编辑）。读写 scenarioStore（含 undo）。 */
export function ScenarioTrafficLightForm({ light }: { light: ScenarioTrafficLight }) {
  const { t } = useTranslation();
  const updateTrafficLight = useScenarioStore((s) => s.updateTrafficLight);
  const removeTrafficLight = useScenarioStore((s) => s.removeTrafficLight);

  const liveLight = () =>
    useScenarioStore.getState().current?.doc.trafficLights.find((l) => l.uid === light.uid) ??
    light;
  const patchLoc = (key: keyof WorldPoint, value: number) => {
    const current = liveLight();
    updateTrafficLight(light.uid, { location: { ...current.location, [key]: value } });
  };
  const colorOptions: SelectRowOption[] = COLORS.map(({ value, labelKey }) => ({
    value,
    label: t(labelKey),
  }));
  const triggerOptions: SelectRowOption[] = TRIGGERS.map(({ value, labelKey }) => ({
    value,
    label: t(labelKey),
  }));

  return (
    <div className="min-w-0 text-xs text-zinc-300">
      <Section title={t('scenario.section.identity')}>
        <TextRow
          label={t('scenario.field.signalId')}
          value={light.signalId}
          onChange={(v) => updateTrafficLight(light.uid, { signalId: v })}
        />
      </Section>

      <Section title={t('scenario.section.position')}>
        <NumRow
          label={t('scenario.field.x')}
          value={light.location.x}
          onChange={(v) => patchLoc('x', v)}
        />
        <NumRow
          label={t('scenario.field.y')}
          value={light.location.y}
          onChange={(v) => patchLoc('y', v)}
        />
        <NumRow
          label={t('scenario.field.z')}
          value={light.location.z ?? 0}
          onChange={(v) => patchLoc('z', v)}
        />
      </Section>

      <Section title={t('scenario.section.initialState')}>
        <SelectRow
          label={t('scenario.field.color')}
          value={light.initialColor}
          options={colorOptions}
          onChange={(v) => updateTrafficLight(light.uid, { initialColor: v as TrafficLightColor })}
        />
        <CheckboxRow
          label={t('scenario.field.initialBlink')}
          checked={light.initialBlink === true}
          onChange={(v) => updateTrafficLight(light.uid, { initialBlink: v })}
        />
        <OptionalNumRow
          label={t('scenario.field.initialKeepTime')}
          value={light.initialKeepTime}
          step={0.5}
          onChange={(v) => updateTrafficLight(light.uid, { initialKeepTime: v })}
        />
        <SelectRow
          label={t('scenario.field.trigger')}
          value={light.triggerType}
          options={triggerOptions}
          onChange={(v) => {
            const triggerType = v as TriggerType;
            updateTrafficLight(
              light.uid,
              triggerType === 'NA' ? { triggerType, triggerValue: undefined } : { triggerType },
            );
          }}
        />
        {light.triggerType !== 'NA' && (
          <NumRow
            label={t('scenario.field.triggerValue')}
            value={light.triggerValue ?? 0}
            onChange={(v) => updateTrafficLight(light.uid, { triggerValue: v })}
          />
        )}
      </Section>

      <Section title={t('scenario.section.timingScheme')}>
        <StateGroupEditor light={light} onUpdate={updateTrafficLight} />
      </Section>

      <button
        type="button"
        onClick={() => removeTrafficLight(light.uid)}
        className="m-3 flex items-center gap-1.5 rounded bg-red-500/15 px-2 py-1 text-[11px] text-red-300 hover:bg-red-500/25"
      >
        <FaTrash className="size-3" />
        {t('scenario.trafficLight.delete')}
      </button>
    </div>
  );
}

/** 配时阶段（颜色 + 保持秒数）的增删改。拆成子组件以控制父表单行数。 */
function StateGroupEditor({
  light,
  onUpdate,
}: {
  light: ScenarioTrafficLight;
  onUpdate: (uid: string, patch: Partial<ScenarioTrafficLight>) => void;
}) {
  const { t } = useTranslation();
  const liveStateGroup = () =>
    useScenarioStore.getState().current?.doc.trafficLights.find((l) => l.uid === light.uid)
      ?.stateGroup ?? light.stateGroup;
  const patchState = (i: number, patch: Partial<(typeof light.stateGroup)[number]>) =>
    onUpdate(light.uid, {
      stateGroup: liveStateGroup().map((s, idx) => (idx === i ? { ...s, ...patch } : s)),
    });
  const addState = () =>
    onUpdate(light.uid, { stateGroup: [...liveStateGroup(), { color: 'GREEN', keepTime: 10 }] });
  const removeState = (i: number) =>
    onUpdate(light.uid, { stateGroup: liveStateGroup().filter((_, idx) => idx !== i) });
  const stateRows = useStableRowKeys(light.stateGroup, `${light.uid}-state`, stateSignature);

  return (
    <>
      {stateRows.map(({ item: st, rowKey, index: i }) => (
        <Row key={rowKey} label={`#${i + 1}`}>
          <div className="flex min-w-0 items-center gap-1">
            <select
              aria-label={t('scenario.timing.phaseColorAria', { index: i + 1 })}
              value={st.color}
              onChange={(e) => patchState(i, { color: e.target.value as TrafficLightColor })}
              className={inputCls}
            >
              {COLORS.map(({ value, labelKey }) => (
                <option key={value} value={value}>
                  {t(labelKey)}
                </option>
              ))}
            </select>
            <input
              type="number"
              aria-label={t('scenario.timing.phaseKeepSecondsAria', { index: i + 1 })}
              step={0.5}
              value={st.keepTime ?? 0}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isFinite(v)) patchState(i, { keepTime: v });
              }}
              className={inputCls}
              title={t('scenario.timing.keepSeconds')}
            />
            <input
              type="checkbox"
              aria-label={t('scenario.timing.phaseBlinkAria', { index: i + 1 })}
              checked={st.blink === true}
              onChange={(e) => patchState(i, { blink: e.target.checked })}
              className="size-3.5 shrink-0 rounded border-white/20 bg-zinc-800 accent-cyan-500"
              title={t('scenario.field.blink')}
            />
            <button
              type="button"
              aria-label={t('scenario.timing.removePhase', { index: i + 1 })}
              onClick={() => removeState(i)}
              className="shrink-0 rounded p-1 text-red-300/70 hover:bg-red-500/15 hover:text-red-200"
            >
              <FaTrash className="size-2.5" />
            </button>
          </div>
        </Row>
      ))}
      <button
        type="button"
        onClick={addState}
        className="mt-1 flex items-center gap-1 rounded bg-white/5 px-2 py-1 text-[11px] text-zinc-300 hover:bg-white/10"
      >
        <FaPlus className="size-2.5" />
        {t('scenario.timing.addPhase')}
      </button>
    </>
  );
}
