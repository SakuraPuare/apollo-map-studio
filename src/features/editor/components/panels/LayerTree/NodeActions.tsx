import type { MouseEvent } from 'react';
import { EntityActions } from './EntityActions';
import { GroupActions } from './GroupActions';
import type { TreeNode } from './types';

interface NodeActionsProps {
  kind: TreeNode['kind'];
  isVisible: boolean;
  isLocked: boolean;
  onVisibilityToggle: (e: MouseEvent) => void;
  onLockToggle: (e: MouseEvent) => void;
  onUnparent: (e: MouseEvent) => void;
  onDelete: (e: MouseEvent) => void;
}

export function NodeActions(props: NodeActionsProps) {
  return (
    <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100 pointer-coarse:opacity-100">
      {props.kind === 'group' && (
        <GroupActions
          isVisible={props.isVisible}
          isLocked={props.isLocked}
          onVisibilityToggle={props.onVisibilityToggle}
          onLockToggle={props.onLockToggle}
        />
      )}
      {props.kind === 'entity' && (
        <EntityActions
          disabled={props.isLocked}
          onUnparent={props.onUnparent}
          onDelete={props.onDelete}
        />
      )}
    </div>
  );
}
