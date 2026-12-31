import { useState } from 'react';
import { ScenarioDocumentEditor } from '@/features/scenario/components/scenarioDocumentEditor/ScenarioDocumentEditor';
import { useScenarioStore } from '@/stores/scenarioStore';
import type { EditorStrings } from '../strings';

/** Schema tree + validation view of the live scenario document. */
export function SchemaPanel({ strings }: { strings: EditorStrings }) {
  const raw = useScenarioStore((s) => s.current?.doc.raw ?? null);
  const setDocumentValue = useScenarioStore((s) => s.setDocumentValue);
  const deleteDocumentValue = useScenarioStore((s) => s.deleteDocumentValue);
  const [searchQuery, setSearchQuery] = useState('');

  return (
    <div
      className="flex h-full min-w-0 flex-col overflow-hidden"
      data-testid="apollo-scenario-schema-panel"
    >
      <div className="shrink-0 border-b border-ams-border-strong p-2">
        <input
          type="search"
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          placeholder={`${strings.schemaTab}…`}
          aria-label={`${strings.schemaTab} search`}
          data-testid="apollo-scenario-schema-search"
          className="h-7 w-full rounded border border-ams-border-strong bg-ams-bg-base px-2 text-[11px] text-ams-text-primary placeholder:text-ams-text-disabled focus:border-ams-accent focus:outline-none"
        />
      </div>
      <div className="min-h-0 min-w-0 flex-1 overflow-hidden">
        {raw ? (
          <ScenarioDocumentEditor
            raw={raw}
            onSetValue={setDocumentValue}
            onDeleteValue={deleteDocumentValue}
            searchQuery={searchQuery}
          />
        ) : (
          <div className="p-3 text-center text-xs text-ams-text-disabled">
            {strings.noSelection}
          </div>
        )}
      </div>
    </div>
  );
}
