import type { SchemaStringNode } from '@/io/scenario/schema';
import { formatPath, INPUT_CLASS } from './model';
import type { ScenarioTypedNodeProps } from './types';

export function ScenarioStringEditor({
  node,
  value,
  path,
  handlers,
}: ScenarioTypedNodeProps<SchemaStringNode>) {
  const pathKey = formatPath(path);
  const text =
    typeof value === 'string' ? value : value === null || value === undefined ? '' : String(value);

  return (
    <input
      type="text"
      data-testid={`scenario-input-${pathKey}`}
      aria-label={pathKey}
      title={node.description}
      value={text}
      onChange={(event) => handlers.onSetValue(path, event.target.value)}
      className={INPUT_CLASS}
    />
  );
}
