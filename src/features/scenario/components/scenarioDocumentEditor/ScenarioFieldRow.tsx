import type { ReactNode } from 'react';
import { FaTrash } from 'react-icons/fa6';
import { useTranslation } from '@/i18n';
import { formatPath } from './model';
import type { ScenarioPath } from './types';

interface ScenarioFieldRowProps {
  label: string;
  path: ScenarioPath;
  required: boolean;
  tooltip?: string;
  protoName?: string;
  onRemove?: () => void;
  children: ReactNode;
}

export function ScenarioFieldRow({
  label,
  path,
  required,
  tooltip,
  protoName,
  onRemove,
  children,
}: ScenarioFieldRowProps) {
  const { t } = useTranslation();
  const pathKey = formatPath(path);

  return (
    <div
      data-testid={`scenario-field-${pathKey}`}
      className="rounded px-1 py-0.5 hover:bg-surface-hover"
    >
      <div className="flex min-w-0 items-center gap-1">
        <span className="min-w-0 truncate text-[11px] text-fg-secondary" title={tooltip}>
          {label}
        </span>
        {required && (
          <span className="text-[10px] text-danger" title={t('scenario.editor.required')}>
            *
          </span>
        )}
        {protoName && protoName !== label && (
          <span
            className="min-w-0 truncate text-[9px] text-fg-disabled"
            title={`proto: ${protoName}`}
          >
            {protoName}
          </span>
        )}
        {onRemove && (
          <button
            type="button"
            aria-label={t('scenario.editor.remove', { field: label })}
            data-testid={`scenario-remove-${pathKey}`}
            onClick={onRemove}
            className="ml-auto rounded p-0.5 text-fg-muted hover:bg-danger/15 hover:text-danger"
          >
            <FaTrash className="size-2.5" />
          </button>
        )}
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
