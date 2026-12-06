import { useI18n } from '../hooks/useI18n';
import type { LeftView, SideView, UsageMode } from '../lib/ui';
import { SettingsIcon } from './icons';

interface DesktopViewbarProps {
  mode: UsageMode;
  leftView: LeftView;
  sideView: SideView;
  onChangeMode: (mode: UsageMode) => void;
  onChangeLeftView: (view: LeftView) => void;
  onChangeSideView: (view: SideView) => void;
  onOpenSettings: () => void;
}

function viewButtonClass(active: boolean): string {
  return `min-h-7 rounded-[7px] border-0 px-2.5 py-[3px] text-xs font-semibold hover:bg-surface-muted ${
    active ? 'bg-surface-muted text-brand-text' : 'bg-transparent text-ink-muted'
  }`;
}

export function DesktopViewbar({
  mode,
  leftView,
  sideView,
  onChangeMode,
  onChangeLeftView,
  onChangeSideView,
  onOpenSettings,
}: DesktopViewbarProps) {
  const { t } = useI18n();

  return (
    <div
      className="desktop-viewbar flex min-w-0 items-center gap-2"
      role="toolbar"
      aria-label={t('viewbar.viewsAria')}
    >
      <fieldset
        className="viewbar-group viewbar-mode m-0 flex min-w-0 items-center gap-0.5 rounded-[10px] border border-line bg-surface p-[3px]"
        aria-label={t('viewbar.modeAria')}
      >
        <span className="viewbar-label px-1.5 text-[10px] uppercase tracking-[0.06em] text-ink-muted">
          {t('viewbar.mode')}
        </span>
        <button
          type="button"
          className={viewButtonClass(mode === 'programming')}
          aria-pressed={mode === 'programming'}
          onClick={() => onChangeMode('programming')}
        >
          {t('mode.programming')}
        </button>
        <button
          type="button"
          className={viewButtonClass(mode === 'pipeline')}
          aria-pressed={mode === 'pipeline'}
          onClick={() => onChangeMode('pipeline')}
        >
          {t('mode.pipeline')}
        </button>
      </fieldset>
      <fieldset
        className="viewbar-group viewbar-program m-0 flex min-w-0 items-center gap-0.5 rounded-[10px] border border-line bg-surface p-[3px]"
        aria-label={t('viewbar.programAria')}
      >
        <span className="viewbar-label px-1.5 text-[10px] uppercase tracking-[0.06em] text-ink-muted">
          {t('viewbar.program')}
        </span>
        <button
          type="button"
          className={viewButtonClass(leftView === 'editor')}
          aria-pressed={leftView === 'editor'}
          onClick={() => onChangeLeftView('editor')}
        >
          {t('nav.editor')}
        </button>
        <button
          type="button"
          className={viewButtonClass(leftView === 'code')}
          aria-pressed={leftView === 'code'}
          onClick={() => onChangeLeftView('code')}
        >
          {t('nav.code')}
        </button>
      </fieldset>
      <fieldset
        className="viewbar-group viewbar-output ml-auto m-0 flex min-w-0 items-center gap-0.5 rounded-[10px] border border-line bg-surface p-[3px]"
        aria-label={t('viewbar.outputAria')}
      >
        <span className="viewbar-label px-1.5 text-[10px] uppercase tracking-[0.06em] text-ink-muted">
          {t('viewbar.output')}
        </span>
        <button
          type="button"
          className={viewButtonClass(sideView === 'terminal')}
          aria-pressed={sideView === 'terminal'}
          onClick={() => onChangeSideView('terminal')}
        >
          {t('nav.terminal')}
        </button>
        <button
          type="button"
          className={viewButtonClass(sideView === 'events')}
          aria-pressed={sideView === 'events'}
          onClick={() => onChangeSideView('events')}
        >
          {t('nav.events')}
        </button>
      </fieldset>
      <button
        type="button"
        className="viewbar-settings inline-flex min-h-[34px] items-center gap-1.5 px-3 py-1 text-xs"
        aria-label={t('viewbar.settings')}
        title={t('viewbar.settings')}
        onClick={onOpenSettings}
      >
        <SettingsIcon className="shrink-0" />
        {t('viewbar.settings')}
      </button>
    </div>
  );
}
