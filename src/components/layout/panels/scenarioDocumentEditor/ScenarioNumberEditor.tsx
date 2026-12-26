import { useState } from 'react';
import type { SchemaNumberNode } from '@/io/scenario/schema';
import { formatPath, INPUT_CLASS, parseNumberInput } from './model';
import type { ScenarioTypedNodeProps } from './types';

/**
 * 数字输入：本地草稿保存中间态（`-`、`12.`、空），可完整回读的数值立即提交，
 * 其余在失焦/回车时提交或回退 —— 避免受控输入把用户正在输入的字符弹回旧值。
 */
export function ScenarioNumberEditor({
  node,
  value,
  path,
  handlers,
}: ScenarioTypedNodeProps<SchemaNumberNode>) {
  const pathKey = formatPath(path);
  const external = typeof value === 'number' && Number.isFinite(value) ? String(value) : '';
  const [draft, setDraft] = useState(external);
  const [prevExternal, setPrevExternal] = useState(external);

  // Follow external value changes during render (prev-prop pattern) instead of
  // mirroring them through a state-sync effect, which also keeps the caret in
  // place unless the value actually changed underneath the user.
  if (prevExternal !== external) {
    setPrevExternal(external);
    setDraft(external);
  }

  const handleBlur = (text: string) => {
    const parsed = parseNumberInput(text, node.integer === true);
    if (parsed === null) {
      setDraft(external);
      return;
    }
    if (parsed !== value) handlers.onSetValue(path, parsed);
    setDraft(String(parsed));
  };

  return (
    <input
      type="text"
      inputMode={node.integer === true ? 'numeric' : 'decimal'}
      data-testid={`scenario-input-${pathKey}`}
      aria-label={pathKey}
      title={node.description}
      value={draft}
      onChange={(event) => {
        const text = event.target.value;
        setDraft(text);
        const parsed = parseNumberInput(text, node.integer === true);
        if (parsed !== null && String(parsed) === text.trim() && parsed !== value) {
          handlers.onSetValue(path, parsed);
        }
      }}
      onBlur={(event) => handleBlur(event.currentTarget.value)}
      onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.blur();
      }}
      className={INPUT_CLASS}
    />
  );
}
