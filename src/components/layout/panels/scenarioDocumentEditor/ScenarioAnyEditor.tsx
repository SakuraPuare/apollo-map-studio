import { useState } from 'react';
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
  const [error, setError] = useState<string | null>(null);

  const handleChange = (next: string) => {
    const parsed = parseJsonInput(next);
    if (parsed.ok) {
      setError(null);
      handlers.onSetValue(path, parsed.value);
    } else {
      setError(parsed.error);
    }
  };

  return (
    <div className="space-y-0.5">
      <textarea
        key={externalText}
        data-testid={`scenario-any-${pathKey}`}
        aria-label={pathKey}
        aria-invalid={error !== null}
        title={node.description}
        defaultValue={externalText}
        rows={4}
        spellCheck={false}
        onChange={(event) => handleChange(event.target.value)}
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
