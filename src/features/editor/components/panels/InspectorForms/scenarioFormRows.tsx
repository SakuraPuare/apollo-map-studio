import { useId, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { parseNumberInput } from '@/features/scenario/components/scenarioDocumentEditor/model';

/**
 * Scenario inspector 共享表单原语（受控输入、行布局），供 obstacle/ego/light
 * 等表单复用。样式与字段密度保持一致 —— 字段少、无校验，受控输入比 RHF 更直接。
 */

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-w-0 border-b border-border-subtle px-2 py-2 @min-[240px]:px-3">
      <div className="mb-1 truncate text-[10px] font-medium uppercase tracking-wider text-fg-muted">
        {title}
      </div>
      {children}
    </div>
  );
}

export function Row({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-0.5 py-0.5 @min-[190px]:flex-row @min-[190px]:items-center @min-[190px]:gap-2">
      <label
        htmlFor={htmlFor}
        className="min-w-0 text-[11px] text-fg-muted @min-[190px]:w-20 @min-[190px]:shrink-0"
      >
        {label}
      </label>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export const inputCls =
  'w-full min-w-0 rounded border border-border bg-surface-hover px-2 py-1 text-xs text-fg focus:border-primary focus:outline-none';

interface UseDraftNumberOptions {
  value: number | undefined;
  optional?: boolean;
  integer?: boolean;
  onCommit: (value: number | undefined) => void;
}

function formatNumberValue(value: number | undefined): string {
  return typeof value === 'number' && Number.isFinite(value) ? String(value) : '';
}

function parseDraftNumber(
  text: string,
  integer: boolean,
  optional: boolean,
): number | undefined | null {
  const trimmed = text.trim();
  if (trimmed === '') return optional ? undefined : null;
  return parseNumberInput(trimmed, integer);
}

/**
 * 数字输入的本地草稿状态机（`-`、`12.`、空等中间态不写 store）。
 * 完整且规范的数值（`String(parsed) === text`）立即提交，其余在失焦/回车提交或回退；
 * 失焦时的非法文本回退到最近一次已提交值，Escape 恢复到聚焦前的值。
 */
function useDraftNumber({
  value,
  optional = false,
  integer = false,
  onCommit,
}: UseDraftNumberOptions) {
  const external = formatNumberValue(value);
  const [draft, setDraftState] = useState(external);
  const [prevExternal, setPrevExternal] = useState(external);
  const draftRef = useRef(external);
  const externalRef = useRef(external);
  const valueRef = useRef(value);
  const focusValueRef = useRef(value);
  const onCommitRef = useRef(onCommit);

  // react-doctor-disable-next-line react-doctor/no-ref-current-in-render -- latest-value refs for draft input handlers.
  externalRef.current = external;
  // react-doctor-disable-next-line react-doctor/no-ref-current-in-render
  valueRef.current = value;
  // react-doctor-disable-next-line react-doctor/no-ref-current-in-render
  onCommitRef.current = onCommit;

  // The store value is authoritative: when it changes externally, re-seed the
  // draft during render (prev-prop pattern) rather than through a sync effect.
  if (prevExternal !== external) {
    setPrevExternal(external);
    // react-doctor-disable-next-line react-doctor/no-ref-current-in-render -- keep the ref in sync with the re-seeded draft.
    draftRef.current = external;
    setDraftState(external);
  }

  const setDraft = (text: string) => {
    draftRef.current = text;
    setDraftState(text);
  };

  const commitValue = (next: number | undefined) => {
    if (next === valueRef.current) return;
    valueRef.current = next;
    onCommitRef.current(next);
  };

  const commitDraft = () => {
    const parsed = parseDraftNumber(draftRef.current, integer, optional);
    if (parsed === null) {
      setDraft(externalRef.current);
      return;
    }
    setDraft(formatNumberValue(parsed));
    commitValue(parsed);
  };

  return {
    draft,
    handleFocus: () => {
      focusValueRef.current = valueRef.current;
    },
    handleChange: (text: string) => {
      setDraft(text);
      const parsed = parseDraftNumber(text, integer, optional);
      if (parsed === null) return;
      if (parsed === undefined) {
        commitValue(undefined);
        return;
      }
      if (String(parsed) === text.trim()) commitValue(parsed);
    },
    handleBlur: commitDraft,
    handleKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        event.stopPropagation();
        commitDraft();
        return;
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        const original = focusValueRef.current;
        setDraft(formatNumberValue(original));
        commitValue(original);
      }
    },
  };
}

export function DraftNumberInput({
  id,
  ariaLabel,
  value,
  optional,
  integer,
  step,
  placeholder,
  title,
  className = inputCls,
  onChange,
}: {
  id?: string;
  ariaLabel: string;
  value: number | undefined;
  optional?: boolean;
  integer?: boolean;
  step?: number;
  placeholder?: string;
  title?: string;
  className?: string;
  onChange: (v: number | undefined) => void;
}) {
  const field = useDraftNumber({ value, optional, integer, onCommit: onChange });
  return (
    <input
      id={id}
      type="text"
      inputMode={integer ? 'numeric' : 'decimal'}
      aria-label={ariaLabel}
      step={step}
      placeholder={placeholder}
      title={title}
      value={field.draft}
      onChange={(e) => field.handleChange(e.target.value)}
      onFocus={field.handleFocus}
      onBlur={field.handleBlur}
      onKeyDown={field.handleKeyDown}
      className={className}
      spellCheck={false}
      autoComplete="off"
    />
  );
}

export function NumRow({
  label,
  value,
  step,
  onChange,
}: {
  label: string;
  value: number;
  step?: number;
  onChange: (v: number) => void;
}) {
  const id = useId();
  return (
    <Row label={label} htmlFor={id}>
      <DraftNumberInput
        id={id}
        ariaLabel={label}
        value={Number.isFinite(value) ? value : 0}
        step={step ?? 0.1}
        onChange={(v) => {
          if (v !== undefined) onChange(v);
        }}
      />
    </Row>
  );
}

export function OptionalNumRow({
  label,
  value,
  step,
  placeholder,
  onChange,
}: {
  label: string;
  value: number | undefined;
  step?: number;
  placeholder?: string;
  onChange: (v: number | undefined) => void;
}) {
  const id = useId();
  return (
    <Row label={label} htmlFor={id}>
      <DraftNumberInput
        id={id}
        ariaLabel={label}
        value={value}
        optional
        step={step ?? 0.1}
        placeholder={placeholder}
        onChange={onChange}
      />
    </Row>
  );
}

export function CheckboxRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  const id = useId();
  return (
    <Row label={label} htmlFor={id}>
      <input
        id={id}
        type="checkbox"
        aria-label={label}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="size-3.5 rounded border-border-strong bg-surface-hover accent-primary"
      />
    </Row>
  );
}

export function TextRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const id = useId();
  return (
    <Row label={label} htmlFor={id}>
      <input
        id={id}
        type="text"
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={inputCls}
      />
    </Row>
  );
}

export type SelectRowOption = string | { value: string; label: string };

export function SelectRow({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly SelectRowOption[];
  onChange: (v: string) => void;
}) {
  const id = useId();
  return (
    <Row label={label} htmlFor={id}>
      <select
        id={id}
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={inputCls}
      >
        {options.map((o) => {
          const optionValue = typeof o === 'string' ? o : o.value;
          const optionLabel = typeof o === 'string' ? o : o.label;
          return (
            <option key={optionValue} value={optionValue}>
              {optionLabel}
            </option>
          );
        })}
      </select>
    </Row>
  );
}

export function ReadRow({ label, value }: { label: string; value: string | number }) {
  return (
    <Row label={label}>
      <span className="text-[11px] text-fg-secondary">{value}</span>
    </Row>
  );
}
