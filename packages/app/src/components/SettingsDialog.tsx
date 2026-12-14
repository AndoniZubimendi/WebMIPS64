import type { Config } from '@webmips64/core';
import { CONFIG_LIMITS } from '@webmips64/core';
import type { Dispatch, SetStateAction } from 'react';
import { useEffect, useRef } from 'react';
import { useI18n } from '../hooks/useI18n';
import { localeFor } from '../lib/i18n';
import { getPalette, PALETTE_IDS, type PaletteId, STAGE_KEYS } from '../lib/palettes';
import { branchModeFromConfig, configWithBranchMode } from '../lib/programMetadata';
import type { AppSettings, ThemeMode } from '../lib/settings';
import { recommendedSnapshotCap } from '../lib/settings';
import { textOnStage } from '../lib/stages';
import type { UsageMode } from '../lib/ui';

const PALETTE_LABEL_KEYS = {
  classic: 'palette.classic',
  ibm: 'palette.ibm',
  'okabe-ito': 'palette.okabeIto',
  tol: 'palette.tol',
} as const;

interface SettingsDialogProps {
  settings: AppSettings;
  mode: UsageMode;
  error: string | null;
  busy: boolean;
  running: boolean;
  onChangeConfig: (patch: Partial<Config>) => void;
  onChangeSettings: Dispatch<SetStateAction<AppSettings>>;
  onChangeMode: (mode: UsageMode) => void;
  onChangePalette: (palette: PaletteId) => void;
  onResetModeLayout: () => void;
  onReset: () => void;
  onApply: () => void;
  onClose: () => void;
}

export function SettingsDialog({
  settings,
  mode,
  error,
  busy,
  running,
  onChangeConfig,
  onChangeSettings,
  onChangeMode,
  onChangePalette,
  onResetModeLayout,
  onReset,
  onApply,
  onClose,
}: SettingsDialogProps) {
  const { language, t } = useI18n();
  const selectedPalette = getPalette(settings.palette);
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const dialog = dialogRef.current;
    if (!dialog) return;

    const focusables = () =>
      Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.offsetParent !== null);

    const first = focusables()[0];
    (first ?? dialog).focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const nodes = focusables();
      if (nodes.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }
      const firstNode = nodes[0];
      const lastNode = nodes[nodes.length - 1];
      if (document.activeElement === dialog) {
        event.preventDefault();
        (event.shiftKey ? lastNode : firstNode).focus();
      } else if (event.shiftKey && document.activeElement === firstNode) {
        event.preventDefault();
        lastNode.focus();
      } else if (!event.shiftKey && document.activeElement === lastNode) {
        event.preventDefault();
        firstNode.focus();
      }
    };

    dialog.addEventListener('keydown', onKeyDown);
    return () => {
      dialog.removeEventListener('keydown', onKeyDown);
      previousFocusRef.current?.focus();
    };
  }, []);

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: el backdrop solo cierra al hacer click fuera del diálogo.
    <div
      className="modal-backdrop fixed inset-0 z-[100] flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="settings-dialog flex max-h-[min(86vh,760px)] w-[min(680px,100%)] flex-col overflow-hidden rounded-[var(--radius)] border border-line bg-surface shadow-[0_24px_64px_rgba(0,0,0,0.35)]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        ref={dialogRef}
        tabIndex={-1}
      >
        <div className="settings-head flex items-center justify-between gap-2 border-b border-line px-4 py-3">
          <h2 id="settings-title" className="m-0 text-[15px] uppercase tracking-[0.08em]">
            {t('settings.title')}
          </h2>
          <button
            type="button"
            className="settings-close h-[34px] min-h-[34px] w-[34px] border-0 bg-transparent p-0 text-[22px] leading-none"
            aria-label={t('settings.close')}
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <div className="settings-body min-h-0 flex-1 overflow-auto px-4 pb-3 pt-1">
          <section className="settings-section border-b border-line py-2.5 pb-3 last:border-b-0">
            <h3 className="mx-0 mb-2 mt-1 text-[11px] uppercase tracking-[0.08em] text-ink-muted">
              {t('settings.interface')}
            </h3>
            <div className="settings-grid grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-2.5">
              <label className="settings-field flex flex-col gap-[5px] text-[11px] text-ink-muted">
                <span>{t('settings.usageMode')}</span>
                <select
                  className="min-h-9 rounded-lg border border-line bg-canvas px-[9px] py-1.5 text-[13px] text-ink"
                  value={mode}
                  onChange={(event) => onChangeMode(event.target.value as UsageMode)}
                >
                  <option value="programming">{t('mode.programming')}</option>
                  <option value="pipeline">{t('mode.pipeline')}</option>
                </select>
              </label>
              <div className="settings-field flex flex-col gap-[5px] text-[11px] text-ink-muted">
                <span>{t('settings.layout')}</span>
                <button
                  type="button"
                  className="min-h-9 rounded-lg border border-line bg-canvas px-[9px] py-1.5 text-[13px] text-ink"
                  onClick={onResetModeLayout}
                >
                  {t('settings.resetLayout')}
                </button>
              </div>
            </div>
            <p className="hint">{t('settings.modeHint')}</p>
          </section>

          <section className="settings-section border-b border-line py-2.5 pb-3 last:border-b-0">
            <h3 className="mx-0 mb-2 mt-1 text-[11px] uppercase tracking-[0.08em] text-ink-muted">
              {t('settings.architecture')}
            </h3>
            <label className="settings-toggle flex cursor-pointer items-center justify-between gap-4 py-[7px]">
              <span className="flex flex-col gap-0.5">
                <strong>{t('settings.forwarding')}</strong>
                <small className="text-[11px] text-ink-muted">{t('settings.forwardingHint')}</small>
              </span>
              <input
                type="checkbox"
                className="size-[18px] flex-none accent-brand-text"
                checked={settings.config.forwarding}
                onChange={(event) => onChangeConfig({ forwarding: event.target.checked })}
              />
            </label>
            <label className="settings-field flex flex-col gap-[5px] text-[11px] text-ink-muted">
              <span>{t('settings.branchMode')}</span>
              <select
                className="min-h-9 rounded-lg border border-line bg-canvas px-[9px] py-1.5 text-[13px] text-ink"
                value={branchModeFromConfig(settings.config)}
                onChange={(event) =>
                  onChangeConfig(
                    configWithBranchMode(
                      settings.config,
                      event.target.value as 'off' | 'btb' | 'delay-slot',
                    ),
                  )
                }
              >
                <option value="off">{t('settings.branchModeOff')}</option>
                <option value="btb">{t('settings.btb')}</option>
                <option value="delay-slot">{t('settings.delaySlot')}</option>
              </select>
              <small className="text-[11px] text-ink-muted">{t('settings.branchModeHint')}</small>
            </label>
          </section>

          <section className="settings-section border-b border-line py-2.5 pb-3 last:border-b-0">
            <h3 className="mx-0 mb-2 mt-1 text-[11px] uppercase tracking-[0.08em] text-ink-muted">
              {t('settings.unitsMemory')}
            </h3>
            <div className="settings-grid grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-2.5">
              <label className="settings-field flex flex-col gap-[5px] text-[11px] text-ink-muted">
                <span>{t('settings.addLatency')}</span>
                <input
                  className="min-h-9 rounded-lg border border-line bg-canvas px-[9px] py-1.5 text-[13px] text-ink"
                  type="number"
                  min={CONFIG_LIMITS.addLatency[0]}
                  max={CONFIG_LIMITS.addLatency[1]}
                  value={settings.config.addLatency}
                  onChange={(event) => {
                    if (event.target.value !== '') {
                      onChangeConfig({ addLatency: Number(event.target.value) });
                    }
                  }}
                />
              </label>
              <label className="settings-field flex flex-col gap-[5px] text-[11px] text-ink-muted">
                <span>{t('settings.mulLatency')}</span>
                <input
                  className="min-h-9 rounded-lg border border-line bg-canvas px-[9px] py-1.5 text-[13px] text-ink"
                  type="number"
                  min={CONFIG_LIMITS.mulLatency[0]}
                  max={CONFIG_LIMITS.mulLatency[1]}
                  value={settings.config.mulLatency}
                  onChange={(event) => {
                    if (event.target.value !== '') {
                      onChangeConfig({ mulLatency: Number(event.target.value) });
                    }
                  }}
                />
              </label>
              <label className="settings-field flex flex-col gap-[5px] text-[11px] text-ink-muted">
                <span>{t('settings.divLatency')}</span>
                <input
                  className="min-h-9 rounded-lg border border-line bg-canvas px-[9px] py-1.5 text-[13px] text-ink"
                  type="number"
                  min={CONFIG_LIMITS.divLatency[0]}
                  max={CONFIG_LIMITS.divLatency[1]}
                  value={settings.config.divLatency}
                  onChange={(event) => {
                    if (event.target.value !== '') {
                      onChangeConfig({ divLatency: Number(event.target.value) });
                    }
                  }}
                />
              </label>
              <label className="settings-field flex flex-col gap-[5px] text-[11px] text-ink-muted">
                <span>{t('settings.codeMemory')}</span>
                <select
                  className="min-h-9 rounded-lg border border-line bg-canvas px-[9px] py-1.5 text-[13px] text-ink"
                  value={settings.config.codeBits}
                  onChange={(event) => onChangeConfig({ codeBits: Number(event.target.value) })}
                >
                  {Array.from(
                    {
                      length: CONFIG_LIMITS.codeBits[1] - CONFIG_LIMITS.codeBits[0] + 1,
                    },
                    (_, index) => CONFIG_LIMITS.codeBits[0] + index,
                  ).map((bits) => (
                    <option key={bits} value={bits}>
                      {2 ** bits} B ({bits} bits)
                    </option>
                  ))}
                </select>
              </label>
              <label className="settings-field flex flex-col gap-[5px] text-[11px] text-ink-muted">
                <span>{t('settings.dataMemory')}</span>
                <select
                  className="min-h-9 rounded-lg border border-line bg-canvas px-[9px] py-1.5 text-[13px] text-ink"
                  value={settings.config.dataBits}
                  onChange={(event) => onChangeConfig({ dataBits: Number(event.target.value) })}
                >
                  {Array.from(
                    {
                      length: CONFIG_LIMITS.dataBits[1] - CONFIG_LIMITS.dataBits[0] + 1,
                    },
                    (_, index) => CONFIG_LIMITS.dataBits[0] + index,
                  ).map((bits) => (
                    <option key={bits} value={bits}>
                      {2 ** bits} B ({bits} bits)
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </section>

          <section className="settings-section border-b border-line py-2.5 pb-3 last:border-b-0">
            <h3 className="mx-0 mb-2 mt-1 text-[11px] uppercase tracking-[0.08em] text-ink-muted">
              {t('settings.execution')}
            </h3>
            <div className="settings-grid grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-2.5">
              <label className="settings-field flex flex-col gap-[5px] text-[11px] text-ink-muted">
                <span>{t('settings.instructionsPerStep')}</span>
                <input
                  className="min-h-9 rounded-lg border border-line bg-canvas px-[9px] py-1.5 text-[13px] text-ink"
                  type="number"
                  min={1}
                  max={1_000}
                  value={settings.stepCount}
                  onChange={(event) => {
                    if (event.target.value !== '') {
                      onChangeSettings((draft) => ({
                        ...draft,
                        stepCount: Number(event.target.value),
                      }));
                    }
                  }}
                />
              </label>
              <label className="settings-field flex flex-col gap-[5px] text-[11px] text-ink-muted">
                <span>{t('settings.snapshotLimit')}</span>
                <input
                  className="min-h-9 rounded-lg border border-line bg-canvas px-[9px] py-1.5 text-[13px] text-ink"
                  type="number"
                  min={100}
                  max={50_000}
                  step={100}
                  value={settings.snapshotCap}
                  onChange={(event) => {
                    if (event.target.value !== '') {
                      onChangeSettings((draft) => ({
                        ...draft,
                        snapshotCap: Number(event.target.value),
                      }));
                    }
                  }}
                />
              </label>
            </div>
            <p className="hint">
              {t('settings.snapshotHint', {
                recommended: recommendedSnapshotCap().toLocaleString(localeFor(language)),
              })}
            </p>
          </section>

          <section className="settings-section border-b border-line py-2.5 pb-3 last:border-b-0">
            <h3 className="mx-0 mb-2 mt-1 text-[11px] uppercase tracking-[0.08em] text-ink-muted">
              {t('settings.appearance')}
            </h3>
            <div className="settings-grid grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-2.5">
              <label className="settings-field flex flex-col gap-[5px] text-[11px] text-ink-muted">
                <span>{t('settings.language')}</span>
                <select
                  className="min-h-9 rounded-lg border border-line bg-canvas px-[9px] py-1.5 text-[13px] text-ink"
                  value={settings.language}
                  aria-label={t('settings.language')}
                  onChange={(event) =>
                    onChangeSettings((draft) => ({
                      ...draft,
                      language: event.target.value === 'en' ? 'en' : 'es',
                    }))
                  }
                >
                  <option value="es">{t('settings.spanish')}</option>
                  <option value="en">{t('settings.english')}</option>
                </select>
              </label>
              <label className="settings-field flex flex-col gap-[5px] text-[11px] text-ink-muted">
                <span>{t('settings.theme')}</span>
                <select
                  className="min-h-9 rounded-lg border border-line bg-canvas px-[9px] py-1.5 text-[13px] text-ink"
                  value={settings.theme}
                  onChange={(event) =>
                    onChangeSettings((draft) => ({
                      ...draft,
                      theme: event.target.value as ThemeMode,
                    }))
                  }
                >
                  <option value="system">{t('settings.themeSystem')}</option>
                  <option value="light">{t('settings.themeLight')}</option>
                  <option value="dark">{t('settings.themeDark')}</option>
                </select>
              </label>
              <label className="settings-field flex flex-col gap-[5px] text-[11px] text-ink-muted">
                <span>{t('settings.editorFont')}</span>
                <input
                  className="min-h-9 rounded-lg border border-line bg-canvas px-[9px] py-1.5 text-[13px] text-ink"
                  type="number"
                  min={11}
                  max={24}
                  value={settings.editorFontSize}
                  onChange={(event) => {
                    if (event.target.value !== '') {
                      onChangeSettings((draft) => ({
                        ...draft,
                        editorFontSize: Number(event.target.value),
                      }));
                    }
                  }}
                />
              </label>
              <label className="settings-field flex flex-col gap-[5px] text-[11px] text-ink-muted">
                <span>{t('settings.palette')}</span>
                <select
                  className="min-h-9 rounded-lg border border-line bg-canvas px-[9px] py-1.5 text-[13px] text-ink"
                  aria-label={t('settings.palette')}
                  value={settings.palette}
                  onChange={(event) => onChangePalette(event.target.value as PaletteId)}
                >
                  {PALETTE_IDS.map((id) => (
                    <option key={id} value={id}>
                      {t(PALETTE_LABEL_KEYS[id])}
                    </option>
                  ))}
                </select>
                <small className="text-[11px] text-ink-muted">{t('settings.paletteHint')}</small>
              </label>
            </div>
            <div className="palette-preview mt-2 flex flex-wrap gap-1" aria-hidden="true">
              {STAGE_KEYS.map((key) => {
                const color = selectedPalette.colors[key];
                return (
                  <span
                    key={key}
                    className="rounded-[4px] px-1.5 py-0.5 text-[10px] font-bold"
                    style={{ backgroundColor: color, color: textOnStage(color) }}
                  >
                    {key}
                  </span>
                );
              })}
            </div>
            <label className="settings-toggle flex cursor-pointer items-center justify-between gap-4 py-[7px]">
              <span className="flex flex-col gap-0.5">
                <strong>{t('settings.registersAsNumbers')}</strong>
                <small className="text-[11px] text-ink-muted">
                  {t('settings.registersAsNumbersHint')}
                </small>
              </span>
              <input
                type="checkbox"
                className="size-[18px] flex-none accent-brand-text"
                checked={settings.config.registersAsNumbers}
                onChange={(event) => onChangeConfig({ registersAsNumbers: event.target.checked })}
              />
            </label>
          </section>
        </div>

        {error && (
          <p className="settings-error m-0 border-t border-line bg-danger-bg px-4 py-2 text-xs text-danger-fg">
            {error}
          </p>
        )}

        <div className="settings-actions flex items-center gap-2.5 border-t border-line px-4 py-3">
          <button type="button" onClick={onReset} disabled={busy || running}>
            {t('settings.reset')}
          </button>
          <span className="hint settings-note flex-1 text-right">{t('settings.applyHint')}</span>
          <button type="button" className="primary" onClick={onApply} disabled={busy || running}>
            {t('settings.apply')}
          </button>
        </div>
      </div>
    </div>
  );
}
