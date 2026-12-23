import type { SchemaBooleanNode } from '@/io/scenario/schema';
import { formatPath } from './model';
import type { ScenarioTypedNodeProps } from './types';

export function ScenarioBooleanEditor({
  node,
  value,
  path,
  handlers,
}: ScenarioTypedNodeProps<SchemaBooleanNode>) {
  const pathKey = formatPath(path);

  return (
    <input
      type="checkbox"
      data-testid={`scenario-checkbox-${pathKey}`}
      aria-label={pathKey}
      title={node.description}
      checked={value === true}
      onChange={(event) => handlers.onSetValue(path, event.target.checked)}
      className="size-3 accent-cyan-500"
    />
  );
}
