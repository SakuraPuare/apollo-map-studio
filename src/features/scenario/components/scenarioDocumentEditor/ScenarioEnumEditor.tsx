import type { SchemaEnumNode } from '@/io/scenario/schema';
import { formatPath, INPUT_CLASS } from './model';
import type { ScenarioTypedNodeProps } from './types';

export function ScenarioEnumEditor({
  node,
  value,
  path,
  handlers,
}: ScenarioTypedNodeProps<SchemaEnumNode>) {
  const pathKey = formatPath(path);
  const current = typeof value === 'string' ? value : '';
  const showPlaceholder = current === '';
  const showUnknown = current !== '' && !node.values.includes(current);

  return (
    <select
      data-testid={`scenario-select-${pathKey}`}
      aria-label={pathKey}
      title={node.description}
      value={current}
      onChange={(event) => handlers.onSetValue(path, event.target.value)}
      className={INPUT_CLASS}
    >
      {showPlaceholder && <option value="">—</option>}
      {showUnknown && <option value={current}>{current}</option>}
      {node.values.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  );
}
