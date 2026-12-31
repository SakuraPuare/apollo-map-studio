import { useState } from 'react';
import { FaCode, FaListUl } from 'react-icons/fa6';
import { clsx } from 'clsx';
import { useTranslation } from '@/i18n';
import { scenarioDurationPath } from '@/io/scenario/scenarioDurationPath';
import { useScenarioStore } from '@/stores/scenarioStore';
import { ScenarioPropertiesEditorView } from './ScenarioPropertiesEditorView';
import { ScenarioRawJsonEditor } from './ScenarioRawJsonEditor';
import type { ScenarioPropertiesExpandMode } from './model';

type EditorMode = 'form' | 'raw';

interface ScenarioEditorRawBridge {
  getScenarioRaw?: () => Record<string, unknown> | null;
}

function isMutableRawBridge(value: unknown): value is ScenarioEditorRawBridge {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * E2E harness hook: read-only access to the live raw document. Attached once at module load
 * (the app bundle imports this module through the scenarios view) and intentionally never
 * detached, so tests can inspect the document while the sidebar is collapsed for recording.
 */
if (typeof window !== 'undefined' && '__amsE2E' in window) {
  const bridge = window.__amsE2E;
  if (isMutableRawBridge(bridge)) {
    bridge.getScenarioRaw = () => useScenarioStore.getState().current?.doc.raw ?? null;
  }
}

function EditorModeToggle({
  mode,
  onChange,
}: {
  mode: EditorMode;
  onChange: (mode: EditorMode) => void;
}) {
  const { t } = useTranslation();
  return (
    <div
      role="group"
      aria-label={t('scenario.editor.modeAria')}
      className="flex shrink-0 items-center overflow-hidden rounded border border-border text-[10px]"
    >
      <button
        type="button"
        aria-pressed={mode === 'form'}
        onClick={() => onChange('form')}
        className={clsx(
          'flex items-center gap-1 px-1.5 py-0.5',
          mode === 'form'
            ? 'bg-primary/20 text-primary'
            : 'text-fg-secondary hover:bg-surface-hover',
        )}
      >
        <FaListUl className="size-2.5" aria-hidden="true" />
        {t('scenario.editor.mode.form')}
      </button>
      <button
        type="button"
        aria-pressed={mode === 'raw'}
        onClick={() => onChange('raw')}
        className={clsx(
          'flex items-center gap-1 border-l border-border px-1.5 py-0.5',
          mode === 'raw'
            ? 'bg-primary/20 text-primary'
            : 'text-fg-secondary hover:bg-surface-hover',
        )}
      >
        <FaCode className="size-2.5" aria-hidden="true" />
        {t('scenario.editor.mode.raw')}
      </button>
    </div>
  );
}

export function ScenarioPropertiesEditor() {
  const { t } = useTranslation();
  const current = useScenarioStore((s) => s.current);
  const setDocumentValue = useScenarioStore((s) => s.setDocumentValue);
  const deleteDocumentValue = useScenarioStore((s) => s.deleteDocumentValue);
  const replaceDocumentRaw = useScenarioStore((s) => s.replaceDocumentRaw);
  const [mode, setMode] = useState<EditorMode>('form');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandMode, setExpandMode] = useState<ScenarioPropertiesExpandMode>('default');
  const [treeRevision, setTreeRevision] = useState(0);

  const format = current?.doc.format ?? 'openscenario';
  const raw = current?.doc.raw;
  if (!current || !raw) return null;

  const expandAll = () => {
    setExpandMode('expanded');
    setTreeRevision((revision) => revision + 1);
  };
  const collapseAll = () => {
    setExpandMode('collapsed');
    setTreeRevision((revision) => revision + 1);
  };

  return (
    <section data-testid="scenario-properties" className="min-w-0 border-b border-border-subtle">
      <header className="flex flex-wrap items-center gap-2 px-3 py-1.5">
        <span className="min-w-0 flex-1 truncate text-[10px] font-medium uppercase tracking-wider text-fg-muted">
          {t('scenario.editor.propertiesTitle')}
        </span>
        <EditorModeToggle mode={mode} onChange={setMode} />
      </header>

      {mode === 'form' ? (
        <ScenarioPropertiesEditorView
          raw={raw}
          format={format}
          simulatorTime={current.doc.meta.simulatorTime ?? 0}
          searchQuery={searchQuery}
          expandMode={expandMode}
          treeRevision={treeRevision}
          onSearchQueryChange={setSearchQuery}
          onExpandAll={expandAll}
          onCollapseAll={collapseAll}
          onSetDuration={(value) => setDocumentValue(scenarioDurationPath(raw), value)}
          onSetValue={setDocumentValue}
          onDeleteValue={deleteDocumentValue}
        />
      ) : (
        <ScenarioRawJsonEditor raw={raw} onApply={replaceDocumentRaw} />
      )}
    </section>
  );
}
