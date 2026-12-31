import { useMemo, useState } from 'react';
import {
  parseJsonInput,
  parseRawScenarioDraft,
} from '@/features/scenario/components/scenarioDocumentEditor/model';
import { JsonCodeEditor } from '@/features/scenario/components/scenarioDocumentEditor/JsonCodeEditor';
import { useScenarioStore } from '@/stores/scenarioStore';
import type { EditorStrings } from '../strings';

const BUTTON_CLASS =
  'rounded border border-ams-border-strong px-2 py-0.5 text-[10px] text-ams-text-primary hover:bg-ams-surface-active disabled:cursor-not-allowed disabled:opacity-40';

/** Dedicated raw JSON panel (apply replaces the whole scenario document). */
export function RawJsonPanel({ strings, readOnly }: { strings: EditorStrings; readOnly: boolean }) {
  const raw = useScenarioStore((s) => s.current?.doc.raw ?? null);
  const replaceDocumentRaw = useScenarioStore((s) => s.replaceDocumentRaw);
  const externalText = useMemo(() => (raw ? JSON.stringify(raw, null, 2) : ''), [raw]);
  const [draft, setDraft] = useState(externalText);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [prevExternal, setPrevExternal] = useState(externalText);

  // Follow external document changes while the local draft is untouched.
  if (prevExternal !== externalText) {
    setPrevExternal(externalText);
    if (!dirty) setDraft(externalText);
  }

  const apply = () => {
    if (readOnly) return;
    const parsed = parseRawScenarioDraft(draft);
    if (!parsed.ok) {
      setError(
        parsed.errorKey === 'invalidJson'
          ? `${strings.rawInvalidJson}: ${parsed.detail ?? ''}`
          : parsed.errorKey === 'mustBeObject'
            ? strings.rawMustBeObject
            : strings.rawUnrecognized,
      );
      return;
    }
    replaceDocumentRaw(parsed.raw, parsed.format);
    setDirty(false);
    setDraft(JSON.stringify(parsed.raw, null, 2));
    setError(null);
  };

  const formatDraft = () => {
    const parsed = parseJsonInput(draft);
    if (!parsed.ok) {
      setError(`${strings.rawInvalidJson}: ${parsed.error}`);
      return;
    }
    setDraft(JSON.stringify(parsed.value, null, 2));
    setError(null);
  };

  return (
    <div
      className="flex h-full min-w-0 flex-col gap-2 overflow-hidden p-2"
      data-testid="apollo-scenario-raw-json-panel"
    >
      <div className="flex shrink-0 flex-wrap items-center gap-2 text-[10px] text-ams-text-muted">
        <span className="min-w-0 flex-1 basis-32">{strings.rawHint}</span>
        {dirty && <span className="shrink-0 text-ams-warning">{strings.rawDirty}</span>}
        <button type="button" className={BUTTON_CLASS} onClick={formatDraft} disabled={readOnly}>
          {strings.rawFormat}
        </button>
        <button
          type="button"
          className={BUTTON_CLASS}
          onClick={() => {
            setDraft(externalText);
            setDirty(false);
            setError(null);
          }}
          disabled={!dirty || readOnly}
        >
          {strings.rawReset}
        </button>
        <button
          type="button"
          data-testid="apollo-scenario-raw-json-apply"
          className="shrink-0 rounded bg-ams-accent/80 px-2 py-0.5 text-[10px] font-medium text-ams-accent-fg hover:bg-ams-accent disabled:cursor-not-allowed disabled:opacity-40"
          onClick={apply}
          disabled={!dirty || readOnly}
        >
          {strings.rawApply}
        </button>
      </div>
      {error && (
        <div
          role="alert"
          data-testid="apollo-scenario-raw-json-error"
          className="rounded border border-ams-danger/30 bg-ams-danger/10 px-2 py-1 text-[10px] text-ams-danger"
        >
          {error}
        </div>
      )}
      <div className="min-h-0 min-w-0 flex-1 overflow-hidden rounded border border-ams-border-strong bg-ams-bg-base">
        <JsonCodeEditor
          value={draft}
          ariaLabel="Scenario JSON"
          testId="apollo-scenario-raw-json"
          onChange={(value) => {
            if (readOnly) return;
            setDraft(value);
            setDirty(true);
            setError(null);
          }}
          onApplyShortcut={() => {
            if (dirty) apply();
          }}
        />
      </div>
    </div>
  );
}
