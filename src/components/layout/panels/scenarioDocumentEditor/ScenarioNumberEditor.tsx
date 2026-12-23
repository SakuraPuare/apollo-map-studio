import type { SchemaNumberNode } from '@/io/scenario/schema';
import { formatPath, INPUT_CLASS, parseNumberInput } from './model';
import type { ScenarioTypedNodeProps } from './types';

export function ScenarioNumberEditor({
  node,
  value,
  path,
  handlers,
}: ScenarioTypedNodeProps<SchemaNumberNode>) {
  const pathKey = formatPath(path);
  const text = typeof value === 'number' && Number.isFinite(value) ? String(value) : '';

  return (
    <input
      type="number"
      data-testid={`scenario-input-${pathKey}`}
      aria-label={pathKey}
      title={node.description}
      step={node.integer === true ? 1 : 'any'}
      value={text}
      onChange={(event) => {
        const parsed = parseNumberInput(event.target.value, node.integer === true);
        if (parsed !== null) handlers.onSetValue(path, parsed);
      }}
      className={INPUT_CLASS}
    />
  );
}
