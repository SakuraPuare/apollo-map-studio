import { useState, type FormEvent } from 'react';
import { useTranslation } from '@/i18n';
import { INPUT_CLASS } from './model';

interface ScenarioUnknownFieldFormProps {
  pathKey: string;
  /** Adds the raw key and returns true when it was accepted (so the input can be cleared). */
  onAdd: (key: string) => boolean;
}

export function ScenarioUnknownFieldForm({ pathKey, onAdd }: ScenarioUnknownFieldFormProps) {
  const { t } = useTranslation();
  const [key, setKey] = useState('');
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (onAdd(key)) setKey('');
  };

  return (
    <form
      data-testid={`scenario-unknown-form-${pathKey}`}
      onSubmit={submit}
      className="mt-1 flex items-center gap-1 border-t border-border-subtle pt-1"
    >
      <input
        type="text"
        name="unknownKey"
        value={key}
        onChange={(event) => setKey(event.target.value)}
        data-testid={`scenario-unknown-key-${pathKey}`}
        aria-label={t('scenario.editor.addUnknownFieldAria', { path: pathKey })}
        placeholder={t('scenario.editor.addUnknownKeyPlaceholder')}
        className={INPUT_CLASS}
      />
      <button
        type="submit"
        data-testid={`scenario-unknown-add-${pathKey}`}
        aria-label={t('scenario.editor.addUnknownFieldAria', { path: pathKey })}
        className="shrink-0 rounded bg-surface-hover px-2 py-0.5 text-[10px] text-fg hover:bg-surface-active"
      >
        {t('scenario.editor.add')}
      </button>
    </form>
  );
}
