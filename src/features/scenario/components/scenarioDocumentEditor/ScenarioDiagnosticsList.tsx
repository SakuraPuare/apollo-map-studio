import { useTranslation, type TranslationKey } from '@/i18n';

export interface ScenarioDiagnosticEntry {
  severity: 'error' | 'warning' | 'info';
  code: string;
  path?: string;
  message: string;
}

const SEVERITY_LABEL_KEYS: Record<ScenarioDiagnosticEntry['severity'], TranslationKey> = {
  error: 'scenario.editor.severity.error',
  warning: 'scenario.editor.severity.warning',
  info: 'scenario.editor.severity.info',
};

export function ScenarioDiagnosticsList({
  diagnostics,
}: {
  diagnostics: readonly ScenarioDiagnosticEntry[];
}) {
  const { t } = useTranslation();
  if (diagnostics.length === 0) {
    return (
      <div data-testid="scenario-diagnostics" className="text-[10px] text-zinc-500">
        {t('scenario.editor.noIssues')}
      </div>
    );
  }

  return (
    <ul data-testid="scenario-diagnostics" className="space-y-1">
      {diagnostics.map((diagnostic, index) => {
        const isError = diagnostic.severity === 'error';
        return (
          <li
            key={`${diagnostic.severity}:${diagnostic.code}:${diagnostic.path}:${diagnostic.message}`}
            data-testid={`scenario-diagnostic-${index}`}
            className={`rounded border px-1.5 py-1 text-[10px] ${
              isError
                ? 'border-red-500/30 bg-red-500/10 text-red-200'
                : 'border-amber-500/30 bg-amber-500/10 text-amber-200'
            }`}
          >
            <div className="flex flex-wrap items-center gap-1">
              <span className="font-medium uppercase">
                {t(SEVERITY_LABEL_KEYS[diagnostic.severity])}
              </span>
              <span className="text-zinc-400">{diagnostic.code}</span>
              <span className="font-mono text-zinc-500">{diagnostic.path}</span>
            </div>
            <div className="mt-0.5 min-w-0 break-words text-zinc-300">{diagnostic.message}</div>
          </li>
        );
      })}
    </ul>
  );
}
