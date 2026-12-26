import { useMemo, useState } from 'react';
import { FaExpand } from 'react-icons/fa6';
import { useTranslation, type TranslationKey } from '@/i18n';
import type { ScenarioFormat } from '@/types/scenario';
import { JsonCodeEditor } from './JsonCodeEditor';
import { ScenarioRawJsonFullscreen } from './ScenarioRawJsonFullscreen';
import { parseJsonInput, parseRawScenarioDraft, type RawScenarioDraftResult } from './model';

interface ScenarioRawJsonEditorProps {
  raw: Record<string, unknown>;
  onApply: (raw: Record<string, unknown>, format: ScenarioFormat) => void;
}

const BUTTON_CLASS =
  'rounded border border-white/10 px-2 py-0.5 text-[10px] text-zinc-300 hover:bg-white/10 disabled:opacity-40';

/** 整份场景 JSON 的直接编辑模式：本地草稿 + 显式“应用”，避免每次按键写回整个文档。 */
export function ScenarioRawJsonEditor({ raw, onApply }: ScenarioRawJsonEditorProps) {
  const { t } = useTranslation();
  const externalText = useMemo(() => JSON.stringify(raw, null, 2), [raw]);
  const [draft, setDraft] = useState(externalText);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [prevExternal, setPrevExternal] = useState(externalText);

  // Unedited drafts follow the incoming document; adjust during render so an
  // external document change does not go through a state-sync effect.
  if (prevExternal !== externalText) {
    setPrevExternal(externalText);
    if (!dirty) setDraft(externalText);
  }

  const applyParsed = (parsed: RawScenarioDraftResult): boolean => {
    if (!parsed.ok) {
      const errorKey: TranslationKey =
        parsed.errorKey === 'invalidJson'
          ? 'scenario.editor.invalidJson'
          : parsed.errorKey === 'mustBeObject'
            ? 'scenario.editor.raw.mustBeObject'
            : 'scenario.editor.raw.unrecognized';
      setError(
        parsed.errorKey === 'invalidJson'
          ? t(errorKey, { error: parsed.detail ?? '' })
          : t(errorKey),
      );
      return false;
    }
    onApply(parsed.raw, parsed.format);
    setDirty(false);
    setDraft(JSON.stringify(parsed.raw, null, 2));
    setError(null);
    return true;
  };

  const handleDraftChange = (value: string) => {
    setDraft(value);
    setDirty(true);
    setError(null);
  };

  const handleFormat = () => {
    const parsed = parseJsonInput(draft);
    if (!parsed.ok) {
      setError(t('scenario.editor.invalidJson', { error: parsed.error }));
      return;
    }
    setDraft(JSON.stringify(parsed.value, null, 2));
    setError(null);
  };

  const handleReset = () => {
    setDraft(externalText);
    setDirty(false);
    setError(null);
  };

  return (
    <div data-testid="scenario-raw-editor" className="flex min-w-0 flex-col gap-2 p-2 sm:p-3">
      <div className="flex shrink-0 flex-wrap items-center gap-2 text-[10px] text-zinc-500">
        <span className="min-w-0 flex-1 basis-32">{t('scenario.editor.raw.hint')}</span>
        {dirty && <span className="shrink-0 text-amber-300">{t('scenario.editor.raw.dirty')}</span>}
        <button type="button" onClick={handleFormat} className={BUTTON_CLASS}>
          {t('scenario.editor.raw.format')}
        </button>
        <button type="button" onClick={handleReset} disabled={!dirty} className={BUTTON_CLASS}>
          {t('scenario.editor.raw.reset')}
        </button>
        <button
          type="button"
          onClick={() => setExpanded(true)}
          data-testid="scenario-raw-expand"
          title={t('scenario.editor.raw.expand')}
          className={`${BUTTON_CLASS} flex shrink-0 items-center gap-1`}
        >
          <FaExpand className="size-2.5" aria-hidden="true" />
          {t('scenario.editor.raw.expand')}
        </button>
        <button
          type="button"
          data-testid="scenario-raw-apply"
          onClick={() => applyParsed(parseRawScenarioDraft(draft))}
          disabled={!dirty}
          className="shrink-0 rounded bg-cyan-600/80 px-2 py-0.5 text-[10px] font-medium text-white hover:bg-cyan-600 disabled:opacity-40"
        >
          {t('scenario.editor.raw.apply')}
        </button>
      </div>
      {error && (
        <div
          role="alert"
          data-testid="scenario-raw-error"
          className="rounded border border-red-500/30 bg-red-500/10 px-2 py-1 text-[10px] text-red-300"
        >
          {error}
        </div>
      )}
      <JsonCodeEditor
        value={draft}
        ariaLabel={t('scenario.editor.mode.raw')}
        testId="scenario-raw-input"
        onChange={handleDraftChange}
        onApplyShortcut={() => {
          applyParsed(parseRawScenarioDraft(draft));
        }}
      />
      {expanded && (
        <ScenarioRawJsonFullscreen
          draft={draft}
          dirty={dirty}
          error={error}
          onChange={handleDraftChange}
          onFormat={handleFormat}
          onReset={handleReset}
          onApply={() => applyParsed(parseRawScenarioDraft(draft))}
          onClose={() => setExpanded(false)}
        />
      )}
    </div>
  );
}
