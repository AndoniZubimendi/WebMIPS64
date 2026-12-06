import { useI18n } from '../hooks/useI18n';
import { MODE_TAB_ORDER } from '../lib/profiles';
import type { Tab, UsageMode } from '../lib/ui';
import { SettingsIcon } from './icons';

const TAB_LABELS = {
  editor: 'nav.editor',
  code: 'nav.code',
  machine: 'nav.machine',
  events: 'nav.events',
  terminal: 'nav.terminal',
} as const satisfies Record<Tab, string>;

interface MobileNavProps {
  mode: UsageMode;
  tab: Tab;
  settingsOpen: boolean;
  onChangeTab: (tab: Tab) => void;
  onOpenSettings: () => void;
}

function navButtonClass(active: boolean): string {
  return `min-h-11 rounded-[10px] border-0 px-px py-1 text-[11px] font-semibold hover:bg-surface-muted short-landscape:min-h-[34px] short-landscape:px-px short-landscape:py-0.5 short-landscape:text-[10px] ${
    active ? 'bg-surface-muted text-brand-text' : 'bg-transparent text-ink-muted'
  }`;
}

export function MobileNav({
  mode,
  tab,
  settingsOpen,
  onChangeTab,
  onOpenSettings,
}: MobileNavProps) {
  const { t } = useI18n();

  return (
    <nav
      className="bottom-nav grid grid-cols-6 gap-0.5 border-t border-line bg-surface px-2 pt-1.5 pb-[calc(6px+env(safe-area-inset-bottom))] min-[900px]:mx-auto min-[900px]:w-full min-[900px]:max-w-[520px] min-[900px]:rounded-t-[var(--radius)] min-[900px]:border min-[900px]:border-b-0 short-landscape:px-1 short-landscape:pt-0.5 short-landscape:pb-[calc(2px+env(safe-area-inset-bottom))]"
      aria-label={t('nav.views')}
    >
      {MODE_TAB_ORDER[mode].map((id) => (
        <button
          type="button"
          key={id}
          className={navButtonClass(tab === id)}
          aria-current={tab === id ? 'page' : undefined}
          onClick={() => onChangeTab(id)}
        >
          {t(TAB_LABELS[id])}
        </button>
      ))}
      <button
        type="button"
        className={`${navButtonClass(settingsOpen)} inline-flex items-center justify-center gap-1`}
        aria-haspopup="dialog"
        onClick={onOpenSettings}
      >
        <SettingsIcon width="14" height="14" className="shrink-0" />
        {t('nav.settings')}
      </button>
    </nav>
  );
}
