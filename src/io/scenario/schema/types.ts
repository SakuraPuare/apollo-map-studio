/**
 * Apollo 场景 JSON 的通用 schema 描述系统。
 *
 * 设计目标：
 * - 描述 Apollo scenario JSON（camelCase）与 proto（snake_case）之间的字段映射，
 *   每个字段可通过 `protoName` 取回 proto 原名，供导出/表单提示使用。
 * - 提供与 UI 无关的校验/默认值/路径访问原语；具体 schema 在
 *   `apolloScenario.ts`、`gradingSchema.ts` 等文件里组装。
 */

export type SchemaSeverity = 'error' | 'warning';

export interface SchemaDiagnostic {
  severity: SchemaSeverity;
  code: string;
  path: string;
  message: string;
}

export interface SchemaCustomContext {
  path: string;
  root: unknown;
  registry: SchemaRegistry;
}

export type SchemaCustomValidator = (
  value: unknown,
  context: SchemaCustomContext,
) => SchemaDiagnostic[];

export interface SchemaNodeBase {
  required?: boolean;
  default?: unknown;
  description?: string;
  /** 对应的 proto 字段名（snake_case），作为元数据供编辑/导出使用。 */
  protoName?: string;
  custom?: SchemaCustomValidator;
}

export interface SchemaStringNode extends SchemaNodeBase {
  kind: 'string';
  default?: string;
}

export interface SchemaNumberNode extends SchemaNodeBase {
  kind: 'number';
  default?: number;
  integer?: boolean;
}

export interface SchemaBooleanNode extends SchemaNodeBase {
  kind: 'boolean';
  default?: boolean;
}

export interface SchemaEnumNode extends SchemaNodeBase {
  kind: 'enum';
  values: readonly string[];
  default?: string;
}

export interface SchemaAnyNode extends SchemaNodeBase {
  kind: 'any';
}

export interface SchemaRefNode extends SchemaNodeBase {
  kind: 'ref';
  ref: string;
}

export interface SchemaArrayNode extends SchemaNodeBase {
  kind: 'array';
  items: SchemaNode;
  default?: readonly unknown[];
  minItems?: number;
}

export interface SchemaObjectNode extends SchemaNodeBase {
  kind: 'object';
  fields: Readonly<Record<string, SchemaNode>>;
}

export interface SchemaOneOfNode extends SchemaNodeBase {
  kind: 'oneOf';
  variants: Readonly<Record<string, SchemaNode>>;
  /** 与 oneOf 分支并存的公共字段（例如 GradingCondition.gradePlanning）。 */
  fields?: Readonly<Record<string, SchemaNode>>;
  /** defaultValueFor 时选择的分支 key。 */
  defaultVariant?: string;
}

export type SchemaNode =
  | SchemaStringNode
  | SchemaNumberNode
  | SchemaBooleanNode
  | SchemaEnumNode
  | SchemaAnyNode
  | SchemaRefNode
  | SchemaArrayNode
  | SchemaObjectNode
  | SchemaOneOfNode;

export type SchemaRegistry = Readonly<Record<string, SchemaNode>>;

export type SchemaPathSegment = string | number;
export type SchemaPath = string | readonly SchemaPathSegment[];

export { resolveSchemaNode, validateSchema } from './validation';
export { defaultValueFor } from './defaults';
export { getNodeAtPath, getValueAtPath, setAtPath, unsetAtPath } from './valuePaths';
export { createDefaultDocument } from './apolloScenario';
