import { useEffect, useReducer, useRef } from 'react';
import { FaXmark } from 'react-icons/fa6';
import { useTranslation, type TranslationKey } from '@/i18n';
import { useProjDialogStore, type ProjDialogSuggestionReason } from '@/store/projDialogStore';
import { matchUtmProj } from '@/io/proto/projection';
import {
  composeProjString,
  draftFromProj,
  initialProjDraft,
  projImpact,
  reduceProjDraft,
  type ProjectionImpact,
  type ProjDraft,
  type ProjDraftAction,
  type ProjMode,
  type ProjTextField,
} from './projPickerModel';

const IMPACT_META: Record<ProjectionImpact, { key: TranslationKey; className: string }> = {
  none: { key: 'dialogs.proj.impactNone', className: 'text-zinc-500' },
  metadata: {
    key: 'dialogs.proj.impactMetadataOnly',
    className: 'text-cyan-400/80',
  },
  reproject: {
    key: 'dialogs.proj.impactReproject',
    className: 'text-amber-400/90',
  },
};

export function ProjPickerDialog() {
  const pending = useProjDialogStore((s) => s.pending);
  const resolve = useProjDialogStore((s) => s.resolve);
  const purpose = useProjDialogStore((s) => s.purpose);
  const initialValue = useProjDialogStore((s) => s.initialValue);
  const suggestionReason = useProjDialogStore((s) => s.suggestionReason);

  const [state, dispatch] = useReducer(reduceProjDraft, initialProjDraft);
  const prevPendingRef = useRef(false);

  // Seed the editor with the current projection when switching an existing map.
  if (pending && !prevPendingRef.current) {
    dispatch({ type: 'replace', state: draftFromProj(initialValue) });
  }
  prevPendingRef.current = pending;

  if (!pending) return null;

  const computed = composeProjString(state);
  const impact = projImpact(purpose, initialValue, computed);
  const suggestedZone = suggestedUtmZoneLabel(initialValue);

  const submit = () => {
    if (!computed.valid) return;
    resolve(computed.value);
  };

  return (
    <DialogShell onCancel={() => resolve(null)}>
      <ProjectionHeader purpose={purpose} onCancel={() => resolve(null)} />
      <ProjectionBody
        state={state}
        computed={computed}
        impact={impact}
        suggestionReason={purpose === 'import' ? suggestionReason : null}
        suggestedZone={suggestedZone}
        dispatch={dispatch}
        onSubmit={submit}
      />
      <ProjectionFooter
        canSubmit={computed.valid}
        submitLabelKey={purpose === 'switch' ? 'dialogs.proj.switch' : 'dialogs.proj.use'}
        onCancel={() => resolve(null)}
        onSubmit={submit}
      />
    </DialogShell>
  );
}

function DialogShell({ children, onCancel }: { children: React.ReactNode; onCancel: () => void }) {
  const { t } = useTranslation();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="projection-dialog-title"
      className="hidden open:flex fixed inset-0 m-0 h-full w-full max-w-none max-h-none items-center justify-center border-0 bg-transparent p-0 text-inherit backdrop:bg-transparent"
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
    >
      <button
        type="button"
        tabIndex={-1}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onCancel}
        aria-label={t('dialogs.proj.closeDialog')}
      />
      <div className="relative flex max-h-[88dvh] w-[calc(100%-1rem)] max-w-lg flex-col overflow-hidden rounded-xl border border-white/10 bg-zinc-900 shadow-2xl">
        {children}
      </div>
    </dialog>
  );
}

function ProjectionHeader({
  purpose,
  onCancel,
}: {
  purpose: 'import' | 'switch';
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex shrink-0 items-center justify-between gap-2 px-4 py-3 border-b border-white/10 sm:px-5">
      <h2 id="projection-dialog-title" className="min-w-0 text-sm font-medium text-zinc-200">
        {t(purpose === 'switch' ? 'dialogs.proj.titleSwitch' : 'dialogs.proj.title')}
        <span className="ml-2 text-zinc-500 text-[11px] font-normal">
          {t(purpose === 'switch' ? 'dialogs.proj.subtitleSwitch' : 'dialogs.proj.subtitle')}
        </span>
      </h2>
      <button
        type="button"
        onClick={onCancel}
        aria-label={t('dialogs.proj.close')}
        className="shrink-0 p-1 hover:bg-white/10 rounded text-zinc-500 hover:text-zinc-300"
      >
        <FaXmark className="size-4" />
      </button>
    </div>
  );
}

interface ProjectionBodyProps {
  state: ProjDraft;
  computed: { value: string; valid: boolean };
  impact: ProjectionImpact | null;
  suggestionReason: ProjDialogSuggestionReason | null;
  suggestedZone: string | null;
  dispatch: React.Dispatch<ProjDraftAction>;
  onSubmit: () => void;
}

const SUGGESTION_HINT_KEYS: Record<ProjDialogSuggestionReason, TranslationKey> = {
  'local-coordinates': 'dialogs.proj.hintLocal',
  'utm-default': 'dialogs.proj.hintUtm',
  'utm-zone': 'dialogs.proj.hintUtmZone',
};

function suggestedUtmZoneLabel(projString: string | null): string | null {
  if (!projString) return null;
  const match = matchUtmProj(projString);
  return match ? `${match.zone}${match.hemisphere}` : null;
}

function ProjectionBody({
  state,
  computed,
  impact,
  suggestionReason,
  suggestedZone,
  dispatch,
  onSubmit,
}: ProjectionBodyProps) {
  const { t } = useTranslation();
  return (
    <form
      className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-5"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      {suggestionReason && (
        <p
          data-testid="projection-suggestion-hint"
          className="rounded border border-cyan-500/20 bg-cyan-500/5 px-3 py-2 text-[11px] text-cyan-200/80"
        >
          {t(
            SUGGESTION_HINT_KEYS[suggestionReason],
            suggestionReason === 'utm-zone' && suggestedZone ? { zone: suggestedZone } : undefined,
          )}
        </p>
      )}
      <MethodTabs mode={state.mode} onModeChange={(mode) => dispatch({ type: 'setMode', mode })} />
      {state.mode === 'local' && <LocalPicker />}
      {state.mode === 'utm' && (
        <UtmPicker
          zone={state.zone}
          hemisphere={state.hemisphere}
          onZoneChange={(zone) => dispatch({ type: 'setZone', zone })}
          onHemisphereChange={(hemisphere) => dispatch({ type: 'setHemisphere', hemisphere })}
        />
      )}
      {state.mode === 'tmerc' && (
        <TmercPicker
          lat0={state.lat0}
          lon0={state.lon0}
          k={state.k}
          onFieldChange={(field, value) => dispatch({ type: 'setField', field, value })}
        />
      )}
      {state.mode === 'custom' && (
        <CustomProjInput
          value={state.custom}
          onChange={(value) => dispatch({ type: 'setField', field: 'custom', value })}
        />
      )}
      {(state.mode === 'utm' || state.mode === 'tmerc') && (
        <AdvancedParams
          mode={state.mode}
          x0={state.x0}
          y0={state.y0}
          ellps={state.ellps}
          datum={state.datum}
          units={state.units}
          onFieldChange={(field, value) => dispatch({ type: 'setField', field, value })}
        />
      )}
      <ResolvedProjection value={computed.value} impact={impact} />
    </form>
  );
}

function MethodTabs({
  mode,
  onModeChange,
}: {
  mode: ProjMode;
  onModeChange: (mode: ProjMode) => void;
}) {
  const { t } = useTranslation();
  const methods: readonly { mode: ProjMode; labelKey: TranslationKey }[] = [
    { mode: 'local', labelKey: 'dialogs.proj.mode.local' },
    { mode: 'utm', labelKey: 'dialogs.proj.mode.utm' },
    { mode: 'tmerc', labelKey: 'dialogs.proj.mode.tmerc' },
    { mode: 'custom', labelKey: 'dialogs.proj.mode.custom' },
  ];
  return (
    <div className="flex flex-wrap items-center gap-2">
      {methods.map((method) => (
        <button
          key={method.mode}
          type="button"
          aria-pressed={mode === method.mode}
          onClick={() => onModeChange(method.mode)}
          className={`px-3 py-1 text-xs rounded ${
            mode === method.mode
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
              : 'text-zinc-500 border border-white/10 hover:text-zinc-300 hover:border-white/20'
          }`}
        >
          {t(method.labelKey)}
        </button>
      ))}
    </div>
  );
}

function LocalPicker() {
  const { t } = useTranslation();
  return (
    <div className="rounded border border-white/10 bg-zinc-900/40 px-3 py-2">
      <p className="text-zinc-400 text-xs leading-relaxed">{t('dialogs.proj.localHint')}</p>
    </div>
  );
}

function UtmPicker({
  zone,
  hemisphere,
  onZoneChange,
  onHemisphereChange,
}: {
  zone: number;
  hemisphere: 'N' | 'S';
  onZoneChange: (zone: number) => void;
  onHemisphereChange: (hemisphere: 'N' | 'S') => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="space-y-3">
      <div>
        <label htmlFor="utm-zone" className="block text-zinc-400 text-xs mb-1">
          {t('dialogs.proj.utmZone')}
        </label>
        <input
          id="utm-zone"
          type="number"
          min={1}
          max={60}
          value={zone}
          onChange={(e) => onZoneChange(Number(e.target.value) || 1)}
          className="w-full px-2 py-1 rounded bg-zinc-800/50 border border-white/10 text-zinc-200 text-xs outline-none focus:border-cyan-500/50"
        />
      </div>
      <div>
        <span className="block text-zinc-400 text-xs mb-1">{t('dialogs.proj.hemisphere')}</span>
        <div className="flex gap-2">
          {(['N', 'S'] as const).map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => onHemisphereChange(h)}
              className={`px-3 py-1 text-xs rounded border ${
                hemisphere === h
                  ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30'
                  : 'text-zinc-500 border-white/10 hover:border-white/20'
              }`}
            >
              {h === 'N' ? t('dialogs.proj.northern') : t('dialogs.proj.southern')}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function TmercPicker({
  lat0,
  lon0,
  k,
  onFieldChange,
}: {
  lat0: string;
  lon0: string;
  k: string;
  onFieldChange: (field: ProjTextField, value: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <ProjInput
        id="tmerc-lat0"
        label={t('dialogs.proj.lat0')}
        value={lat0}
        placeholder="37.413082"
        onChange={(value) => onFieldChange('lat0', value)}
      />
      <ProjInput
        id="tmerc-lon0"
        label={t('dialogs.proj.lon0')}
        value={lon0}
        placeholder="-122.013332"
        onChange={(value) => onFieldChange('lon0', value)}
      />
      <ProjInput
        id="tmerc-k"
        label={t('dialogs.proj.k')}
        value={k}
        placeholder="1"
        onChange={(value) => onFieldChange('k', value)}
      />
    </div>
  );
}

function AdvancedParams({
  mode,
  x0,
  y0,
  ellps,
  datum,
  units,
  onFieldChange,
}: {
  mode: 'utm' | 'tmerc';
  x0: string;
  y0: string;
  ellps: string;
  datum: string;
  units: string;
  onFieldChange: (field: ProjTextField, value: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <details className="rounded border border-white/10 bg-zinc-900/40 px-3 py-2">
      <summary className="cursor-pointer select-none text-xs text-zinc-400">
        {t('dialogs.proj.advanced')}
      </summary>
      <div className="mt-3 space-y-3">
        {mode === 'tmerc' && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <ProjInput
              id="tmerc-x0"
              label={t('dialogs.proj.x0')}
              value={x0}
              placeholder="0"
              onChange={(value) => onFieldChange('x0', value)}
            />
            <ProjInput
              id="tmerc-y0"
              label={t('dialogs.proj.y0')}
              value={y0}
              placeholder="0"
              onChange={(value) => onFieldChange('y0', value)}
            />
          </div>
        )}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <ProjInput
            id="proj-ellps"
            label={t('dialogs.proj.ellps')}
            value={ellps}
            placeholder="WGS84"
            onChange={(value) => onFieldChange('ellps', value)}
          />
          <ProjInput
            id="proj-datum"
            label={t('dialogs.proj.datum')}
            value={datum}
            placeholder="WGS84"
            onChange={(value) => onFieldChange('datum', value)}
          />
          <ProjInput
            id="proj-units"
            label={t('dialogs.proj.units')}
            value={units}
            placeholder="m"
            onChange={(value) => onFieldChange('units', value)}
          />
        </div>
        <p className="text-[10px] text-zinc-600">{t('dialogs.proj.advancedHint')}</p>
      </div>
    </details>
  );
}

function ProjInput({
  id,
  label,
  value,
  placeholder,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  placeholder?: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block text-zinc-400 text-xs mb-1">
        {label}
      </label>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full min-w-0 px-2 py-1 rounded bg-zinc-800/50 border border-white/10 text-zinc-200 text-xs outline-none focus:border-cyan-500/50"
      />
    </div>
  );
}

function CustomProjInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="min-w-0">
      <label htmlFor="custom-proj" className="block text-zinc-400 text-xs mb-1">
        {t('dialogs.proj.customLabel')}
      </label>
      <textarea
        id="custom-proj"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="+proj=utm +zone=50 +ellps=WGS84 +datum=WGS84 +units=m +no_defs"
        rows={3}
        className="w-full min-w-0 px-2 py-1 rounded bg-zinc-800/50 border border-white/10 text-zinc-200 text-xs font-mono outline-none focus:border-cyan-500/50 resize-none"
      />
      <p className="mt-1 text-zinc-600 text-[10px]">
        {t('dialogs.proj.customHintPrefix')} <code>+lat_0={'{37.4}'}</code>{' '}
        {t('dialogs.proj.customHintSuffix')}
      </p>
    </div>
  );
}

function ResolvedProjection({ value, impact }: { value: string; impact: ProjectionImpact | null }) {
  const { t } = useTranslation();
  const impactMeta = impact ? IMPACT_META[impact] : null;
  return (
    <div className="pt-2 border-t border-white/5">
      <div className="text-zinc-500 text-[10px] uppercase tracking-widest mb-1">
        {t('dialogs.proj.resolved')}
      </div>
      <div
        className="px-2 py-1.5 rounded bg-zinc-800/50 border border-white/5 text-zinc-300 text-[11px] font-mono break-all select-text"
        data-testid="projection-resolved-value"
      >
        {value || t('dialogs.proj.empty')}
      </div>
      {impactMeta && (
        <p className={`mt-1.5 text-[10px] ${impactMeta.className}`} data-testid="projection-impact">
          {t(impactMeta.key)}
        </p>
      )}
    </div>
  );
}

function ProjectionFooter({
  canSubmit,
  submitLabelKey,
  onCancel,
  onSubmit,
}: {
  canSubmit: boolean;
  submitLabelKey: TranslationKey;
  onCancel: () => void;
  onSubmit: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-white/10 bg-zinc-950/50 px-4 py-3 sm:flex-row sm:items-center sm:justify-end sm:px-5">
      <button
        type="button"
        onClick={onCancel}
        className="w-full px-3 py-1 text-xs rounded text-zinc-400 hover:text-zinc-200 hover:bg-white/5 sm:w-auto"
      >
        {t('common.cancel')}
      </button>
      <button
        type="button"
        onClick={onSubmit}
        disabled={!canSubmit}
        className={`w-full px-3 py-1 text-xs rounded sm:w-auto ${
          canSubmit
            ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/30'
            : 'text-zinc-600 border border-white/5 cursor-not-allowed'
        }`}
      >
        {t(submitLabelKey)}
      </button>
    </div>
  );
}
