import type { SnapshotView } from '@webmips64/core/view';
import { useI18n } from '../../hooks/useI18n';
import { currentPc } from '../../lib/currentCycle';
import { PANEL_CLASS } from '../../lib/panelStyles';
import { pcHex } from '../../lib/ui';
import { CHIP_CLASS } from '../../lib/uiStyles';
import { Stat } from '../Stat';

interface StatsSummaryPanelProps {
  snapshot: SnapshotView | null;
  onShowDetail: () => void;
}

export function StatsSummaryPanel({ snapshot, onShowDetail }: StatsSummaryPanelProps) {
  const { t } = useI18n();
  const stats = snapshot?.stats;
  const cpi = snapshot && snapshot.instructions > 0 ? snapshot.stats.cpi.toFixed(3) : '—';

  const items = [
    [t('machine.cycles'), snapshot?.cycles ?? 0],
    [t('machine.instructionsStat'), snapshot?.instructions ?? 0],
    ['CPI', cpi],
    ['PC', pcHex(currentPc(snapshot))],
    ['RAW', stats?.rawStalls ?? 0],
    ['BTS', stats?.branchTakenStalls ?? 0],
    ['BMS', stats?.branchMispredictionStalls ?? 0],
    [t('machine.structural'), stats?.structuralStalls ?? 0],
  ] as const;

  return (
    <section className={`${PANEL_CLASS} stats-summary-panel`} aria-label={t('stats.title')}>
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line px-2.5 py-0.5">
        <h2 className="m-0 text-[10px] uppercase tracking-[0.08em]">{t('stats.title')}</h2>
        <button type="button" className={CHIP_CLASS} onClick={onShowDetail}>
          {t('stats.detail')}
        </button>
      </div>
      <div className="grid min-h-0 flex-1 auto-rows-min grid-cols-[repeat(auto-fill,minmax(92px,1fr))] gap-1 overflow-auto p-1.5">
        {items.map(([label, value]) => (
          <Stat key={label} label={label} value={value} compact />
        ))}
      </div>
    </section>
  );
}
