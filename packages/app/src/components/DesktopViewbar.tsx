import { useI18n } from '../hooks/useI18n';
import type { LeftView, SideView } from '../lib/ui';

interface DesktopViewbarProps {
  leftView: LeftView;
  sideView: SideView;
  onChangeLeftView: (view: LeftView) => void;
  onChangeSideView: (view: SideView) => void;
  onOpenSettings: () => void;
}

export function DesktopViewbar({
  leftView,
  sideView,
  onChangeLeftView,
  onChangeSideView,
  onOpenSettings,
}: DesktopViewbarProps) {
  const { t } = useI18n();

  return (
    <div className="desktop-viewbar" role="toolbar" aria-label={t('viewbar.viewsAria')}>
      <fieldset className="viewbar-group viewbar-program" aria-label={t('viewbar.programAria')}>
        <span className="viewbar-label">{t('viewbar.program')}</span>
        <button
          type="button"
          className={leftView === 'editor' ? 'active' : ''}
          aria-pressed={leftView === 'editor'}
          onClick={() => onChangeLeftView('editor')}
        >
          {t('nav.editor')}
        </button>
        <button
          type="button"
          className={leftView === 'code' ? 'active' : ''}
          aria-pressed={leftView === 'code'}
          onClick={() => onChangeLeftView('code')}
        >
          {t('nav.code')}
        </button>
      </fieldset>
      <fieldset className="viewbar-group viewbar-output" aria-label={t('viewbar.outputAria')}>
        <span className="viewbar-label">{t('viewbar.output')}</span>
        <button
          type="button"
          className={sideView === 'terminal' ? 'active' : ''}
          aria-pressed={sideView === 'terminal'}
          onClick={() => onChangeSideView('terminal')}
        >
          {t('nav.terminal')}
        </button>
        <button
          type="button"
          className={sideView === 'events' ? 'active' : ''}
          aria-pressed={sideView === 'events'}
          onClick={() => onChangeSideView('events')}
        >
          {t('nav.events')}
        </button>
      </fieldset>
      <button
        type="button"
        className="viewbar-settings"
        aria-label={t('viewbar.settings')}
        title={t('viewbar.settings')}
        onClick={onOpenSettings}
      >
        ⚙ {t('viewbar.settings')}
      </button>
    </div>
  );
}
