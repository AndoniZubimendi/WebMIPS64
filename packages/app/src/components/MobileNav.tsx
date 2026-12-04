import { useI18n } from '../hooks/useI18n';
import type { Tab } from '../lib/ui';

const TABS = [
  ['editor', 'nav.editor'],
  ['code', 'nav.code'],
  ['machine', 'nav.machine'],
  ['events', 'nav.events'],
  ['terminal', 'nav.terminal'],
] as const;

interface MobileNavProps {
  tab: Tab;
  settingsOpen: boolean;
  onChangeTab: (tab: Tab) => void;
  onOpenSettings: () => void;
}

export function MobileNav({ tab, settingsOpen, onChangeTab, onOpenSettings }: MobileNavProps) {
  const { t } = useI18n();

  return (
    <nav className="bottom-nav" aria-label={t('nav.views')}>
      {TABS.map(([id, labelKey]) => (
        <button
          type="button"
          key={id}
          className={tab === id ? 'active' : ''}
          aria-current={tab === id ? 'page' : undefined}
          onClick={() => onChangeTab(id)}
        >
          {t(labelKey)}
        </button>
      ))}
      <button
        type="button"
        className={settingsOpen ? 'active' : ''}
        aria-haspopup="dialog"
        onClick={onOpenSettings}
      >
        {t('nav.settings')}
      </button>
    </nav>
  );
}
