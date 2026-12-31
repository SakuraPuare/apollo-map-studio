import { createElement, useMemo } from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { getEntityColor, getEntityIcon, getEntityLabel } from '@/core/entityRegistry';
import { useTranslation, type TranslationKey } from '@/i18n';
import { useMapStore } from '@/stores/mapStore';
import { MapMetadataForm } from './MapMetadataForm';
import { computeStats } from './panelData';

// Read-only structural outline of the current map: per-type counts +
// orphan checks (entities whose FK targets are missing). Useful for
// quickly auditing what's in the document before exporting.

const OUTLINE_GROUPS = [
  {
    titleKey: 'panels.outline.group.roadNetwork',
    types: ['road', 'junction', 'lane'],
  },
  {
    titleKey: 'panels.outline.group.trafficControl',
    types: ['signal', 'stopSign', 'yieldSign', 'speedControl', 'barrierGate', 'rsu'],
  },
  {
    titleKey: 'panels.outline.group.areasFacilities',
    types: [
      'crosswalk',
      'parkingSpace',
      'parkingLot',
      'clearArea',
      'speedBump',
      'area',
      'pncJunction',
    ],
  },
  {
    titleKey: 'panels.outline.group.relationships',
    types: ['overlap'],
  },
] satisfies ReadonlyArray<{ titleKey: TranslationKey; types: readonly string[] }>;

export function MapOutline() {
  const { t } = useTranslation();
  const entities = useMapStore((s) => s.entities);
  const stats = useMemo(() => computeStats(entities), [entities]);
  const apolloTotal = useMemo(
    () => [...stats.apolloCounts.values()].reduce((sum, n) => sum + n, 0),
    [stats],
  );
  const issueCount = stats.unparentedLanes + stats.orphanedJunctionRefs;

  const hasAnything = entities.size > 0;

  return (
    <ScrollArea className="h-full min-w-0 text-xs text-zinc-300 @container">
      <div className="min-w-0 p-3 border-b border-white/[0.07]">
        <div
          className="grid grid-cols-2 gap-1.5 @min-[220px]:grid-cols-3"
          data-testid="outline-summary"
        >
          <SummaryMetric label={t('panels.outline.summary.map')} value={apolloTotal} />
          <SummaryMetric label={t('panels.outline.summary.sketch')} value={stats.drawingCount} />
          <SummaryMetric
            label={t('panels.outline.summary.check')}
            value={issueCount}
            tone={issueCount > 0 ? 'warn' : 'ok'}
          />
        </div>
      </div>

      <div className="min-w-0 p-3">
        {!hasAnything ? (
          <EmptyState />
        ) : (
          <>
            {OUTLINE_GROUPS.map((group) => (
              <EntitySection
                key={group.titleKey}
                title={t(group.titleKey)}
                types={group.types}
                counts={stats.apolloCounts}
              />
            ))}

            {stats.drawingCount > 0 && (
              <Section title={t('panels.outline.section.sketchElements')}>
                <Row
                  label={t('panels.outline.row.temporaryDrawingObjects')}
                  value={stats.drawingCount}
                />
              </Section>
            )}

            <Section title={t('panels.outline.section.structuralChecks')}>
              {issueCount === 0 ? (
                <CheckPassed />
              ) : (
                <>
                  <Row
                    label={t('panels.outline.row.unassignedLanes')}
                    value={stats.unparentedLanes}
                    warn={stats.unparentedLanes > 0}
                  />
                  <Row
                    label={t('panels.outline.row.invalidJunctionReferences')}
                    value={stats.orphanedJunctionRefs}
                    warn={stats.orphanedJunctionRefs > 0}
                  />
                </>
              )}
            </Section>
          </>
        )}
      </div>

      <div className="border-t border-white/[0.07]">
        <MapMetadataForm />
      </div>
    </ScrollArea>
  );
}

function SummaryMetric({
  label,
  value,
  tone = 'default',
}: {
  label: string;
  value: number;
  tone?: 'default' | 'ok' | 'warn';
}) {
  useTranslation();
  const valueClass =
    tone === 'warn' ? 'text-amber-300' : tone === 'ok' ? 'text-emerald-300' : 'text-cyan-300';

  return (
    <div className="min-w-0 rounded border border-white/[0.07] bg-white/[0.03] px-2 py-1.5">
      <div className="truncate text-[10px] text-zinc-500 leading-none mb-1">{label}</div>
      <div className={`font-mono text-sm leading-none ${valueClass}`}>{value}</div>
    </div>
  );
}

function EmptyState() {
  const { t } = useTranslation();
  return (
    <div className="min-w-0 break-words rounded border border-dashed border-white/[0.08] bg-white/[0.02] px-3 py-4 text-[11px] leading-5 text-zinc-500">
      {t('panels.outline.empty')}
    </div>
  );
}

function EntitySection({
  title,
  types,
  counts,
}: {
  title: string;
  types: readonly string[];
  counts: ReadonlyMap<string, number>;
}) {
  useTranslation();
  const rows: { type: string; count: number }[] = [];
  for (const type of types) {
    const count = counts.get(type) ?? 0;
    if (count > 0) rows.push({ type, count });
  }

  if (rows.length === 0) return null;

  return (
    <Section title={title}>
      {rows.map(({ type, count }) => (
        <EntityRow key={type} type={type} value={count} />
      ))}
    </Section>
  );
}

function EntityRow({ type, value }: { type: string; value: number }) {
  useTranslation();
  const entityIcon = getEntityIcon(type);
  const color = getEntityColor(type) ?? '#a1a1aa';

  return (
    <div className="group flex min-w-0 items-center gap-2 rounded px-1.5 py-1 hover:bg-white/[0.04]">
      {createElement(entityIcon, { className: 'size-3.5 shrink-0 opacity-90', style: { color } })}
      <span className="min-w-0 flex-1 truncate text-zinc-400 group-hover:text-zinc-200">
        {getEntityLabel(type)}
      </span>
      <span className="shrink-0 font-mono text-[11px] text-cyan-300 tabular-nums">{value}</span>
    </div>
  );
}

function CheckPassed() {
  const { t } = useTranslation();
  return (
    <div className="flex min-w-0 items-center justify-between gap-2 rounded px-1.5 py-1 text-[11px]">
      <span className="min-w-0 truncate text-zinc-500">
        {t('panels.outline.check.laneOwnership')}
      </span>
      <span className="shrink-0 text-emerald-300">{t('panels.outline.check.ok')}</span>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  useTranslation();
  return (
    <div className="mb-4 min-w-0 last:mb-0">
      <div className="mb-1.5 flex min-w-0 items-center gap-2">
        <div className="h-3 w-[2px] shrink-0 rounded-full bg-cyan-400/60" />
        <div className="min-w-0 break-words text-[10px] font-mono uppercase tracking-widest text-zinc-500">
          {title}
        </div>
      </div>
      <div className="min-w-0 space-y-0.5">{children}</div>
    </div>
  );
}

function Row({ label, value, warn }: { label: string; value: number; warn?: boolean }) {
  useTranslation();
  return (
    <div className="flex min-w-0 items-center justify-between gap-2 rounded px-1.5 py-1 hover:bg-white/[0.04]">
      <span className="min-w-0 truncate text-zinc-400">{label}</span>
      <span
        className={warn ? 'shrink-0 font-mono text-amber-300' : 'shrink-0 font-mono text-cyan-300'}
      >
        {value}
      </span>
    </div>
  );
}
