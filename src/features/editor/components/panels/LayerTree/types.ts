import type { ParentTarget } from '@/core/entityOps';

export type DropKind = 'junction' | 'road' | 'roadSection' | 'unparented' | 'none';

export interface TreeNode {
  id: string;
  name: string;
  kind: 'group' | 'section' | 'entity';
  entityType?: string;
  entityId?: string;
  parentTarget?: ParentTarget;
  dropKind: DropKind;
  /** Number of children when `children` is lazily not materialized yet. */
  childCount?: number;
  children?: TreeNode[];
}
