import type { Config } from '@webmips64/core';
import { useI18n } from '../hooks/useI18n';
import { useMediaQuery } from '../hooks/useMediaQuery';
import {
  type BranchMode,
  branchModeFromConfig,
  configWithBranchMode,
} from '../lib/programMetadata';

interface OptimizationControlsProps {
  config: Config;
  disabled: boolean;
  onChange: (config: Config) => void;
}

export function OptimizationControls({ config, disabled, onChange }: OptimizationControlsProps) {
  const { t } = useI18n();
  const desktop = useMediaQuery('(min-width: 900px)');
  const forwardingState = config.forwarding ? t('config.on') : t('config.off');
  const branchMode = branchModeFromConfig(config);

  return (
    <fieldset
      className="optimization-controls m-0 flex min-w-0 shrink-0 items-center gap-1 border-0 p-0 short-landscape:gap-0.5"
      aria-label={t('config.optimizationsAria')}
    >
      <button
        type="button"
        className={`inline-flex min-h-6 items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-semibold hover:bg-surface-muted short-landscape:min-h-[22px] short-landscape:px-1 short-landscape:text-[9px] ${
          config.forwarding
            ? 'border-brand-text bg-transparent text-brand-text'
            : 'border-line bg-surface text-ink-muted'
        }`}
        aria-pressed={config.forwarding}
        aria-label={t('config.forwardingToggle', { state: forwardingState })}
        title={t('settings.forwardingHint')}
        disabled={disabled}
        onClick={() => onChange({ ...config, forwarding: !config.forwarding })}
      >
        <span className="max-[520px]:hidden">{t('settings.forwarding')}</span>
        <span className="hidden max-[520px]:inline">{t('config.forwardingShort')}</span>
        <span>{forwardingState}</span>
      </button>
      <label className="inline-flex min-h-6 items-center gap-1 rounded-full border border-line bg-surface px-1.5 py-0.5 text-[10px] font-semibold text-ink-muted short-landscape:min-h-[22px] short-landscape:px-1 short-landscape:text-[9px]">
        <span className="max-[520px]:hidden">{t('config.branch')}</span>
        <select
          className="min-h-0 rounded border-0 bg-transparent p-0 text-[10px] font-semibold text-ink short-landscape:text-[9px]"
          aria-label={t('settings.branchMode')}
          value={branchMode}
          disabled={disabled}
          onChange={(event) =>
            onChange(configWithBranchMode(config, event.target.value as BranchMode))
          }
        >
          <option value="off">{t('config.branchOff')}</option>
          <option value="btb">{t('settings.btb')}</option>
          <option value="delay-slot">
            {t(desktop ? 'config.delaySlotFull' : 'config.delaySlotShort')}
          </option>
        </select>
      </label>
    </fieldset>
  );
}
