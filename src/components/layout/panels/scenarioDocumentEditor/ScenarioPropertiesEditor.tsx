import { useMemo, useState } from 'react';
import { FaCode, FaListUl } from 'react-icons/fa6';
import { clsx } from 'clsx';
import { useTranslation } from '@/i18n';
import { isRecord } from '@/io/scenario/detect';
import { APOLLO_SCENARIO_REGISTRY, APOLLO_SCENARIO_SCHEMA } from '@/io/scenario/schema';
import { scenarioDurationPath } from '@/io/scenario/scenarioDurationPath';
import { useScenarioStore } from '@/store/scenarioStore';
import { ScenarioNodeEditor } from './ScenarioNodeEditor';
import { ScenarioRawJsonEditor } from './ScenarioRawJsonEditor';
import { ScenarioValidationSection } from './ScenarioValidationSection';
import type { ScenarioEditorHandlers } from './types';

/**
 * Paths written by import/export rather than authored in the form:
 * map directory paths (`roadNetwork.logicFile.filepath` / classic `mapDir`)
 * are filled from the name entered on scenario export.
 */
const HIDDEN_SCENARIO_PATHS = ['scenario.roadNetwork.logicFile', 'scenario.mapDir'] as const;

export function ScenarioPropertiesEditor() {
  const { t } = useTranslation();
  const current = useScenarioStore((s) => s.current);
  const setDocumentValue = useScenarioStore((s) => s.setDocumentValue);
  const deleteDocumentValue = useScenarioStore((s) => s.deleteDocumentValue);
  const replaceDocumentRaw = useScenarioStore((s) => s.replaceDocumentRaw);
  const [mode, setMode] = useState<'form' | 'raw'>('form');

  const handlers = useMemo<ScenarioEditorHandlers>(
    () => ({
      registry: APOLLO_SCENARIO_REGISTRY,
      onSetValue: setDocumentValue,
      onDeleteValue: deleteDocumentValue,
      searchQuery: '',
      defaultExpandDepth: Number.MAX_SAFE_INTEGER,
      hiddenPaths: HIDDEN_SCENARIO_PATHS,
    }),
    [setDocumentValue, deleteDocumentValue],
  );

  const raw = current?.doc.raw;
  if (!current || !raw) return null;
  const scenarioValue = isRecord(raw.scenario) ? raw.scenario : {};

  return (
    <section data-testid="scenario-properties" className="border-b border-white/[0.07]">
      <header className="flex items-center gap-2 px-3 py-1.5">
        <span className="flex-1 text-[10px] font-medium uppercase tracking-wider text-zinc-500">
          {t('scenario.editor.propertiesTitle')}
        </span>
        <div
          role="group"
          aria-label={t('scenario.editor.modeAria')}
          className="flex shrink-0 items-center overflow-hidden rounded border border-white/10 text-[10px]"
        >
          <button
            type="button"
            aria-pressed={mode === 'form'}
            onClick={() => setMode('form')}
            className={clsx(
              'flex items-center gap-1 px-1.5 py-0.5',
              mode === 'form' ? 'bg-cyan-500/20 text-cyan-200' : 'text-zinc-400 hover:bg-white/5',
            )}
          >
            <FaListUl className="size-2.5" aria-hidden="true" />
            {t('scenario.editor.mode.form')}
          </button>
          <button
            type="button"
            aria-pressed={mode === 'raw'}
            onClick={() => setMode('raw')}
            className={clsx(
              'flex items-center gap-1 border-l border-white/10 px-1.5 py-0.5',
              mode === 'raw' ? 'bg-cyan-500/20 text-cyan-200' : 'text-zinc-400 hover:bg-white/5',
            )}
          >
            <FaCode className="size-2.5" aria-hidden="true" />
            {t('scenario.editor.mode.raw')}
          </button>
        </div>
      </header>

      {mode === 'form' ? (
        <div
          data-testid="scenario-properties-form"
          className="space-y-2 px-2 pb-2 text-xs text-zinc-300"
        >
          <label className="flex items-center gap-2 text-[11px] text-zinc-400">
            <span className="w-24 shrink-0">{t('scenario.editor.duration')}</span>
            <input
              type="number"
              min={0}
              step={1}
              aria-label={t('scenario.editor.duration')}
              value={current.doc.meta.simulatorTime ?? 0}
              onChange={(event) => {
                const value = Number(event.target.value);
                if (Number.isFinite(value) && value >= 0) {
                  setDocumentValue(scenarioDurationPath(raw), value);
                }
              }}
              className="w-24 rounded border border-white/10 bg-zinc-800/50 px-1.5 py-0.5 font-mono text-[11px] text-zinc-200 focus:border-cyan-500/50 focus:outline-none"
            />
          </label>
          <ScenarioNodeEditor
            node={APOLLO_SCENARIO_SCHEMA}
            value={scenarioValue}
            path={['scenario']}
            depth={0}
            handlers={handlers}
          />
          <ScenarioValidationSection raw={raw} />
        </div>
      ) : (
        <ScenarioRawJsonEditor raw={raw} onApply={replaceDocumentRaw} />
      )}
    </section>
  );
}
