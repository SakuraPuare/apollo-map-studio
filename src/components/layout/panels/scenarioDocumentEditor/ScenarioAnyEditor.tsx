import { useEffect, useRef, useState } from 'react';
import { useTranslation } from '@/i18n';
import type { SchemaAnyNode } from '@/io/scenario/schema';
import { formatPath, INPUT_CLASS, parseJsonInput, stringifyJsonValue } from './model';
import type { ScenarioTypedNodeProps } from './types';

export function ScenarioAnyEditor({
  node,
  value,
  path,
  handlers,
}: ScenarioTypedNodeProps<SchemaAnyNode>) {
  const { t } = useTranslation();
  const pathKey = formatPath(path);
  const externalText = stringifyJsonValue(value);
  const [draft, setDraft] = useState(externalText);
  const [error, setError] = useState<string | null>(null);
  const editedRef = useRef(false);

  useEffect(() => {
    if (!editedRef.current) setDraft(externalText);
  }, [externalText]);

  const handleChange = (next: string) => {
    setDraft(next);
    editedRef.current = true;
    const parsed = parseJsonInput(next);
    if (parsed.ok) {
      setError(null);
      handlers.onSetValue(path, parsed.value);
    } else {
      setError(parsed.error);
    }
  };

  const handleBlur = () => {
    if (!editedRef.current) return;
    const parsed = parseJsonInput(draft);
    if (!parsed.ok) return; // 保留草稿与错误，允许继续修正
    editedRef.current = false;
    setError(null);
    setDraft(stringifyJsonValue(parsed.value));
    if (JSON.stringify(parsed.value) !== JSON.stringify(value)) {
      handlers.onSetValue(path, parsed.value);
    }
  };

  return (
    <div className="min-w-0 space-y-0.5">
      <textarea
        data-testid={`scenario-any-${pathKey}`}
        aria-label={pathKey}
        aria-invalid={error !== null}
        title={node.description}
        value={draft}
        rows={4}
        spellCheck={false}
        onChange={(event) => handleChange(event.target.value)}
        onBlur={handleBlur}
        className={`${INPUT_CLASS} font-mono text-[10px]`}
      />
      {error && (
        <div data-testid={`scenario-any-error-${pathKey}`} className="text-[10px] text-red-300">
          {t('scenario.editor.invalidJson', { error })}
        </div>
      )}
    </div>
  );
}
