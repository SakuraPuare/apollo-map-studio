import { current } from 'immer';
import { isTaskEditingBlocked } from '@/stores/editableGuard';
import type { ScenarioDoc, ScenarioFormat } from '@/types/scenario';
import { deepClone } from '@/io/scenario/detect';
import { captureUidSnapshot, rederiveScenarioDoc, syncScenarioDoc } from '@/io/scenario/rawSync';

function assignDoc(draft: ScenarioDoc, plain: ScenarioDoc): void {
  draft.raw = plain.raw;
  draft.meta = plain.meta;
  draft.ego = plain.ego;
  draft.obstacles = plain.obstacles;
  draft.trafficLights = plain.trafficLights;
}

/**
 * 对 immer draft 做语义编辑：在 plain 副本上修改 → 写回 raw → 重派生 → uid 重映射 → 赋回 draft。
 * 返回 false 表示编辑未发生（无效 uid/index），不产生历史记录。
 */
export function mutateScenarioDoc(draft: ScenarioDoc, run: (doc: ScenarioDoc) => boolean): boolean {
  if (isTaskEditingBlocked()) return false;
  const plain = deepClone(current(draft));
  if (!run(plain)) return false;
  const snapshot = captureUidSnapshot(plain);
  syncScenarioDoc(plain, snapshot);
  assignDoc(draft, plain);
  return true;
}

/**
 * 对 immer draft 的 raw 做路径编辑（set/delete）：修改 raw → 重派生归一化字段 → uid 重映射 → 赋回 draft。
 * 返回 false 表示路径无效/未变更，不产生历史记录。
 */
export function mutateScenarioRaw(
  draft: ScenarioDoc,
  run: (raw: Record<string, unknown>) => boolean,
): boolean {
  if (isTaskEditingBlocked()) return false;
  const plain = deepClone(current(draft));
  if (!run(plain.raw)) return false;
  const snapshot = captureUidSnapshot(plain);
  rederiveScenarioDoc(plain, snapshot);
  assignDoc(draft, plain);
  return true;
}

/**
 * 用整份 JSON 替换 raw（原始 JSON 编辑器）：更新格式 → 重派生归一化字段 → uid 重映射。
 * 调用方保证 raw 已通过格式检测与对象校验。
 */
export function replaceScenarioRaw(
  draft: ScenarioDoc,
  raw: Record<string, unknown>,
  format: ScenarioFormat,
): boolean {
  if (isTaskEditingBlocked()) return false;
  const plain = deepClone(current(draft));
  const snapshot = captureUidSnapshot(plain);
  plain.raw = deepClone(raw);
  plain.format = format;
  rederiveScenarioDoc(plain, snapshot);
  assignDoc(draft, plain);
  return true;
}
