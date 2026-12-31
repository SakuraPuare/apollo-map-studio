import { createElement } from 'react';
import { getEntityIcon } from './constants';
import type { TreeNode } from './types';

export function NodeIcon({ data }: { data: TreeNode }) {
  const entityIcon = data.entityType ? getEntityIcon(data.entityType) : null;

  return (
    <span className="text-xs shrink-0 w-4 text-center">
      {data.kind === 'group' &&
        entityIcon &&
        createElement(entityIcon, { className: 'size-3.5 text-zinc-500 inline' })}
      {data.kind === 'section' && <span className="text-zinc-500">§</span>}
      {data.kind === 'entity' &&
        entityIcon &&
        createElement(entityIcon, { className: 'size-3.5 text-zinc-500 inline' })}
    </span>
  );
}
