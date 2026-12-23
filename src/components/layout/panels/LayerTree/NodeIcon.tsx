import { getEntityIcon } from './constants';
import type { TreeNode } from './types';

export function NodeIcon({ data }: { data: TreeNode }) {
  const EntityIcon = data.entityType ? getEntityIcon(data.entityType) : null;

  return (
    <span className="text-xs shrink-0 w-4 text-center">
      {data.kind === 'group' && EntityIcon && (
        <EntityIcon className="size-3.5 text-zinc-500 inline" />
      )}
      {data.kind === 'section' && <span className="text-zinc-500">§</span>}
      {data.kind === 'entity' && EntityIcon && (
        <EntityIcon className="size-3.5 text-zinc-500 inline" />
      )}
    </span>
  );
}
