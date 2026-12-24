import { Section, Value } from '@/components/ui/form-fields';
import { useTranslation } from '@/i18n';
import type {
  ClearAreaEntity,
  CrosswalkEntity,
  RSUEntity,
  SpeedBumpEntity,
  YieldSignEntity,
} from '@/types/apollo';

interface SummaryRow {
  label: string;
  value: React.ReactNode;
}

function ReadOnlyAttributes({ rows }: { rows: SummaryRow[] }) {
  const { t } = useTranslation();
  return (
    <form>
      <Section title={t('common.attributes')}>
        {rows.map((row) => (
          <Value key={row.label} label={row.label} value={row.value} />
        ))}
      </Section>
    </form>
  );
}

export function CrosswalkForm({ entity }: { entity: CrosswalkEntity }) {
  const { t } = useTranslation();
  return (
    <ReadOnlyAttributes
      rows={[
        { label: t('common.id'), value: entity.id },
        { label: t('common.vertices'), value: entity.polygon.points.length || '—' },
        { label: t('common.overlaps'), value: entity.overlapIds.length || '—' },
      ]}
    />
  );
}

export function SpeedBumpForm({ entity }: { entity: SpeedBumpEntity }) {
  const { t } = useTranslation();
  const totalSegments = entity.position.reduce((sum, c) => sum + c.segments.length, 0);
  return (
    <ReadOnlyAttributes
      rows={[
        { label: t('common.id'), value: entity.id },
        { label: t('inspector.readOnly.positionCurves'), value: entity.position.length || '—' },
        { label: t('common.segments'), value: totalSegments || '—' },
        { label: t('common.overlaps'), value: entity.overlapIds.length || '—' },
      ]}
    />
  );
}

export function YieldSignForm({ entity }: { entity: YieldSignEntity }) {
  const { t } = useTranslation();
  const totalSegments = entity.stopLines.reduce((sum, c) => sum + c.segments.length, 0);
  return (
    <ReadOnlyAttributes
      rows={[
        { label: t('common.id'), value: entity.id },
        { label: t('common.stopLines'), value: entity.stopLines.length || '—' },
        { label: t('common.segments'), value: totalSegments || '—' },
        { label: t('common.overlaps'), value: entity.overlapIds.length || '—' },
      ]}
    />
  );
}

export function ClearAreaForm({ entity }: { entity: ClearAreaEntity }) {
  const { t } = useTranslation();
  return (
    <ReadOnlyAttributes
      rows={[
        { label: t('common.id'), value: entity.id },
        { label: t('common.vertices'), value: entity.polygon.points.length || '—' },
        { label: t('common.overlaps'), value: entity.overlapIds.length || '—' },
      ]}
    />
  );
}

export function RSUForm({ entity }: { entity: RSUEntity }) {
  const { t } = useTranslation();
  return (
    <ReadOnlyAttributes
      rows={[
        { label: t('common.id'), value: entity.id },
        { label: t('common.junction'), value: entity.junctionId ?? '—' },
        { label: t('common.overlaps'), value: entity.overlapIds.length || '—' },
      ]}
    />
  );
}
