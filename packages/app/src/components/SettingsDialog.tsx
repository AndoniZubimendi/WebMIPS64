import type { Config } from '@webmips64/core';
import { CONFIG_LIMITS } from '@webmips64/core';
import type { Dispatch, SetStateAction } from 'react';
import { useEffect, useRef } from 'react';
import { useI18n } from '../hooks/useI18n';
import { localeFor } from '../lib/i18n';
import type { AppSettings, ThemeMode } from '../lib/settings';
import { recommendedSnapshotCap } from '../lib/settings';

interface SettingsDialogProps {
  settings: AppSettings;
  error: string | null;
  busy: boolean;
  running: boolean;
  onChangeConfig: (patch: Partial<Config>) => void;
  onChangeSettings: Dispatch<SetStateAction<AppSettings>>;
  onReset: () => void;
  onApply: () => void;
  onClose: () => void;
}

export function SettingsDialog({
  settings,
  error,
  busy,
  running,
  onChangeConfig,
  onChangeSettings,
  onReset,
  onApply,
  onClose,
}: SettingsDialogProps) {
  const { language, t } = useI18n();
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
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="settings-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        ref={dialogRef}
        tabIndex={-1}
      >
        <div className="settings-head">
          <h2 id="settings-title">{t('settings.title')}</h2>
          <button
            type="button"
            className="settings-close"
            aria-label={t('settings.close')}
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <div className="settings-body">
          <section className="settings-section">
            <h3>{t('settings.architecture')}</h3>
            <label className="settings-toggle">
              <span>
                <strong>{t('settings.forwarding')}</strong>
                <small>{t('settings.forwardingHint')}</small>
              </span>
              <input
                type="checkbox"
                checked={settings.config.forwarding}
                onChange={(event) => onChangeConfig({ forwarding: event.target.checked })}
              />
            </label>
            <label className="settings-toggle">
              <span>
                <strong>{t('settings.delaySlot')}</strong>
                <small>{t('settings.delaySlotHint')}</small>
              </span>
              <input
                type="checkbox"
                checked={settings.config.delaySlot}
                onChange={(event) =>
                  onChangeConfig({
                    delaySlot: event.target.checked,
                    btb: event.target.checked ? false : settings.config.btb,
                  })
                }
              />
            </label>
            <label className="settings-toggle">
              <span>
                <strong>{t('settings.btb')}</strong>
                <small>{t('settings.btbHint')}</small>
              </span>
              <input
                type="checkbox"
                checked={settings.config.btb}
                disabled={settings.config.delaySlot}
                onChange={(event) => onChangeConfig({ btb: event.target.checked })}
              />
            </label>
            {settings.config.delaySlot && <p className="hint">{t('settings.exclusive')}</p>}
          </section>

          <section className="settings-section">
            <h3>{t('settings.unitsMemory')}</h3>
            <div className="settings-grid">
              <label className="settings-field">
                <span>{t('settings.addLatency')}</span>
                <input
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
              <label className="settings-field">
                <span>{t('settings.mulLatency')}</span>
                <input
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
              <label className="settings-field">
                <span>{t('settings.divLatency')}</span>
                <input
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
              <label className="settings-field">
                <span>{t('settings.codeMemory')}</span>
                <select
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
              <label className="settings-field">
                <span>{t('settings.dataMemory')}</span>
                <select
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

          <section className="settings-section">
            <h3>{t('settings.execution')}</h3>
            <div className="settings-grid">
              <label className="settings-field">
                <span>{t('settings.instructionsPerStep')}</span>
                <input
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
              <label className="settings-field">
                <span>{t('settings.snapshotLimit')}</span>
                <input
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

          <section className="settings-section">
            <h3>{t('settings.appearance')}</h3>
            <div className="settings-grid">
              <label className="settings-field">
                <span>{t('settings.language')}</span>
                <select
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
              <label className="settings-field">
                <span>{t('settings.theme')}</span>
                <select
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
              <label className="settings-field">
                <span>{t('settings.editorFont')}</span>
                <input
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
            </div>
            <label className="settings-toggle">
              <span>
                <strong>{t('settings.registersAsNumbers')}</strong>
                <small>{t('settings.registersAsNumbersHint')}</small>
              </span>
              <input
                type="checkbox"
                checked={settings.config.registersAsNumbers}
                onChange={(event) => onChangeConfig({ registersAsNumbers: event.target.checked })}
              />
            </label>
          </section>
        </div>

        {error && <p className="settings-error">{error}</p>}

        <div className="settings-actions">
          <button type="button" onClick={onReset} disabled={busy || running}>
            {t('settings.reset')}
          </button>
          <span className="hint settings-note">{t('settings.applyHint')}</span>
          <button type="button" className="primary" onClick={onApply} disabled={busy || running}>
            {t('settings.apply')}
          </button>
        </div>
      </div>
    </div>
  );
}
