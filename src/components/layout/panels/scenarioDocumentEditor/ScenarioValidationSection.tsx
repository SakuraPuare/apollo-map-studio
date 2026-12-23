import { useMemo } from 'react';
import { validateApolloScenarioFile } from '@/io/scenario/schema';
import { ScenarioDiagnosticsList } from './ScenarioDiagnosticsList';

export function ScenarioValidationSection({ raw }: { raw: Record<string, unknown> }) {
  const diagnostics = useMemo(() => validateApolloScenarioFile(raw), [raw]);

  return (
    <section data-testid="scenario-validation" className="mt-2 border-t border-white/[0.07] pt-2">
      <div className="mb-1 text-[10px] font-medium uppercase tracking-wider text-zinc-500">
        校验 ({diagnostics.length})
      </div>
      <ScenarioDiagnosticsList diagnostics={diagnostics} />
    </section>
  );
}
