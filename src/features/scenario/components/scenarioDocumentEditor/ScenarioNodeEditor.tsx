import { useTranslation } from '@/i18n';
import { resolveSchemaNode } from '@/io/scenario/schema';
import { ScenarioAnyEditor } from './ScenarioAnyEditor';
import { ScenarioArrayEditor } from './ScenarioArrayEditor';
import { ScenarioBooleanEditor } from './ScenarioBooleanEditor';
import { ScenarioEnumEditor } from './ScenarioEnumEditor';
import { ScenarioNumberEditor } from './ScenarioNumberEditor';
import { ScenarioObjectEditor } from './ScenarioObjectEditor';
import { ScenarioOneOfEditor } from './ScenarioOneOfEditor';
import { ScenarioStringEditor } from './ScenarioStringEditor';
import { formatPath } from './model';
import { ScenarioNodeRendererContext } from './nodeEditorContext';
import type { ScenarioNodeEditorProps } from './types';

function ScenarioNodeEditorInner({
  node,
  value,
  path,
  depth,
  handlers,
  showAll = false,
}: ScenarioNodeEditorProps) {
  const { t } = useTranslation();
  const resolved = resolveSchemaNode(node, handlers.registry);

  if (!resolved) {
    return (
      <div
        data-testid={`scenario-unresolved-${formatPath(path)}`}
        className="rounded border border-red-500/30 bg-red-500/10 px-2 py-1 text-[10px] text-red-300"
      >
        {t('scenario.editor.unresolvedNode')}
      </div>
    );
  }

  switch (resolved.kind) {
    case 'object':
      return (
        <ScenarioObjectEditor
          node={resolved}
          value={value}
          path={path}
          depth={depth}
          handlers={handlers}
          showAll={showAll}
        />
      );
    case 'oneOf':
      return (
        <ScenarioOneOfEditor
          node={resolved}
          value={value}
          path={path}
          depth={depth}
          handlers={handlers}
          showAll={showAll}
        />
      );
    case 'array':
      return (
        <ScenarioArrayEditor
          node={resolved}
          value={value}
          path={path}
          depth={depth}
          handlers={handlers}
          showAll={showAll}
        />
      );
    case 'string':
      return <ScenarioStringEditor node={resolved} value={value} path={path} handlers={handlers} />;
    case 'number':
      return <ScenarioNumberEditor node={resolved} value={value} path={path} handlers={handlers} />;
    case 'boolean':
      return (
        <ScenarioBooleanEditor node={resolved} value={value} path={path} handlers={handlers} />
      );
    case 'enum':
      return <ScenarioEnumEditor node={resolved} value={value} path={path} handlers={handlers} />;
    case 'any':
      return <ScenarioAnyEditor node={resolved} value={value} path={path} handlers={handlers} />;
    case 'ref':
      return null;
  }
}

export function ScenarioNodeEditor(props: ScenarioNodeEditorProps) {
  return (
    <ScenarioNodeRendererContext.Provider value={ScenarioNodeEditor}>
      <ScenarioNodeEditorInner {...props} />
    </ScenarioNodeRendererContext.Provider>
  );
}
