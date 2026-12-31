import { useMemo } from 'react';
import { useTranslation } from '@/i18n';
import { validateApolloScenarioFile } from '@/io/scenario/schema';
import { ScenarioDiagnosticsList } from './ScenarioDiagnosticsList';

export function ScenarioValidationSection({ raw }: { raw: Record<string, unknown> }) {
  const { t } = useTranslation();
  const diagnostics = useMemo(() => validateApolloScenarioFile(raw), [raw]);

  return (
    <section data-testid="scenario-validation" className="mt-2 border-t border-border-subtle pt-2">
      <div className="mb-1 text-[10px] font-medium uppercase tracking-wider text-fg-muted">
        {t('scenario.editor.validation', { count: diagnostics.length })}
      </div>
      <ScenarioDiagnosticsList diagnostics={diagnostics} />
    </section>
  );
}
