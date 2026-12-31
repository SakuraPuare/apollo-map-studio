import { useFormContext, Controller } from 'react-hook-form';
import { clsx } from 'clsx';
import { Input as SharedInput } from '@apollo-frontend/ui';
import { getEnumLabel, type EnumCategory } from '@/utils/enumLabels';
import { useTranslation } from '@/i18n';

// ─── Form Field Wrapper ────────────────────────────────────

interface FieldProps {
  name: string;
  label: string;
  children: React.ReactNode;
}

function Field({ name, label, children }: FieldProps) {
  const {
    formState: { errors },
  } = useFormContext();
  const error = errors[name]?.message as string | undefined;

  return (
    <div className="@container min-w-0">
      <div className="flex flex-col gap-0.5 py-1 @min-[170px]:flex-row @min-[170px]:items-center @min-[170px]:gap-2">
        <label className="min-w-0 text-[11px] text-fg-muted @min-[170px]:w-20 @min-[170px]:shrink-0 @min-[240px]:w-24">
          {label}
        </label>
        <div className="flex-1 min-w-0">
          {children}
          {error && <p className="text-[10px] text-danger mt-0.5">{error}</p>}
        </div>
      </div>
    </div>
  );
}

// ─── Text Input ────────────────────────────────────────────

interface InputProps {
  name: string;
  label: string;
  type?: 'text' | 'number';
  min?: number;
  max?: number;
  step?: number;
}

export function Input({ name, label, type = 'text', min, max, step }: InputProps) {
  const { register } = useFormContext();

  return (
    <Field name={name} label={label}>
      <SharedInput
        type={type}
        min={min}
        max={max}
        step={step}
        {...register(name, { valueAsNumber: type === 'number' })}
        className={clsx(
          'h-auto min-w-0 px-2 py-1 rounded text-xs',
          'bg-surface-hover border-border text-fg',
          'placeholder:text-fg-disabled',
          'focus:ring-0 transition-colors',
        )}
      />
    </Field>
  );
}

// ─── Select Input ──────────────────────────────────────────

interface SelectProps {
  name: string;
  label: string;
  options: readonly string[];
  /**
   * Optional enum category for label lookup. When provided, option
   * text is resolved via `getEnumLabel(enumCategory, value)` so the
   * raw proto enum string (kept as the `value`) is shown to the user
   * as a localized label. Missing entries fall back to the value.
   */
  enumCategory?: EnumCategory;
}

export function Select({ name, label, options, enumCategory }: SelectProps) {
  // Subscribe to locale changes so enum option labels re-render.
  useTranslation();
  const { control } = useFormContext();

  return (
    <Field name={name} label={label}>
      <Controller
        name={name}
        control={control}
        render={({ field }) => (
          <select
            {...field}
            className={clsx(
              'w-full min-w-0 px-2 py-1 rounded text-xs cursor-pointer',
              'bg-surface-hover border border-border',
              'text-fg',
              'focus:border-primary focus:outline-none',
              'transition-colors',
            )}
          >
            {options.map((opt) => (
              <option key={opt} value={opt} className="bg-surface">
                {enumCategory ? getEnumLabel(enumCategory, opt) : opt}
              </option>
            ))}
          </select>
        )}
      />
    </Field>
  );
}

// ─── Section ───────────────────────────────────────────────

interface SectionProps {
  title: string;
  children: React.ReactNode;
}

export function Section({ title, children }: SectionProps) {
  return (
    <div className="mb-4 min-w-0">
      <div className="flex items-center gap-2 mb-2">
        <div className="w-[2px] h-3 shrink-0 rounded-full bg-primary/50" />
        <h3 className="min-w-0 truncate text-[10px] font-mono uppercase tracking-widest text-fg-muted">
          {title}
        </h3>
      </div>
      <div className="min-w-0 pl-2 border-l border-border-subtle">{children}</div>
    </div>
  );
}

// ─── Read-only Value ───────────────────────────────────────

interface ValueProps {
  label: string;
  value: React.ReactNode;
}

export function Value({ label, value }: ValueProps) {
  return (
    <div className="@container min-w-0">
      <div className="flex flex-col gap-0.5 py-1 @min-[170px]:flex-row @min-[170px]:items-center @min-[170px]:gap-2">
        <span className="min-w-0 text-[11px] text-fg-muted @min-[170px]:w-20 @min-[170px]:shrink-0 @min-[240px]:w-24">
          {label}
        </span>
        <span className="min-w-0 flex-1 break-all text-[11px] font-mono text-fg-secondary select-text">
          {value}
        </span>
      </div>
    </div>
  );
}
