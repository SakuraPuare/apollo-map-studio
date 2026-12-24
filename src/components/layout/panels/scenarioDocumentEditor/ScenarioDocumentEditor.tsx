import { useMemo } from 'react';
import { APOLLO_SCENARIO_FILE_SCHEMA, APOLLO_SCENARIO_REGISTRY } from '@/io/scenario/schema';
import { ScenarioNodeEditor } from './ScenarioNodeEditor';
import { ScenarioValidationSection } from './ScenarioValidationSection';
import type { ScenarioDocumentEditorProps, ScenarioEditorHandlers } from './types';

export function ScenarioDocumentEditor({
  raw,
  onSetValue,
  onDeleteValue,
  searchQuery = '',
  defaultExpandDepth,
}: ScenarioDocumentEditorProps) {
  const handlers = useMemo<ScenarioEditorHandlers>(
    () => ({
      registry: APOLLO_SCENARIO_REGISTRY,
      onSetValue,
      onDeleteValue,
      searchQuery,
      defaultExpandDepth,
    }),
    [onSetValue, onDeleteValue, searchQuery, defaultExpandDepth],
  );

  return (
    <div
      data-testid="scenario-document-editor"
      className="flex h-full min-w-0 flex-col gap-2 overflow-auto bg-zinc-950/60 p-2 text-xs text-zinc-300"
    >
      <div className="min-w-0 max-w-[28rem]">
        <ScenarioNodeEditor
          node={APOLLO_SCENARIO_FILE_SCHEMA}
          value={raw}
          path={[]}
          depth={0}
          handlers={handlers}
        />
      </div>
      <ScenarioValidationSection raw={raw} />
    </div>
  );
}
