import type { Tab } from '../lib/ui';

const TABS = [
  ['editor', 'Editor'],
  ['code', 'Código'],
  ['machine', 'Máquina'],
  ['events', 'Eventos'],
  ['terminal', 'Terminal'],
] as const;

interface MobileNavProps {
  tab: Tab;
  settingsOpen: boolean;
  onChangeTab: (tab: Tab) => void;
  onOpenSettings: () => void;
}

export function MobileNav({ tab, settingsOpen, onChangeTab, onOpenSettings }: MobileNavProps) {
  return (
    <nav className="bottom-nav" aria-label="Vistas">
      {TABS.map(([id, label]) => (
        <button
          type="button"
          key={id}
          className={tab === id ? 'active' : ''}
          aria-current={tab === id ? 'page' : undefined}
          onClick={() => onChangeTab(id)}
        >
          {label}
        </button>
      ))}
      <button
        type="button"
        className={settingsOpen ? 'active' : ''}
        aria-haspopup="dialog"
        onClick={onOpenSettings}
      >
        Ajustes
      </button>
    </nav>
  );
}
