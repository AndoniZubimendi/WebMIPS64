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
  const stalls = stats
    ? stats.rawStalls +
      stats.wawStalls +
      stats.warStalls +
      stats.structuralStalls +
      stats.branchTakenStalls +
      stats.branchMispredictionStalls
    : 0;
  const accesses = stats ? stats.loads + stats.stores : 0;
  const cpi = snapshot && snapshot.instructions > 0 ? snapshot.stats.cpi.toFixed(3) : '—';

  const items = [
    [t('machine.cycles'), snapshot?.cycles ?? 0],
    [t('machine.instructionsStat'), snapshot?.instructions ?? 0],
    ['CPI', cpi],
    ['PC', pcHex(currentPc(snapshot))],
    [t('machine.stalls'), stalls],
    [t('stats.accesses'), accesses],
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
