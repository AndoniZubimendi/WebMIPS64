import type { SnapshotView } from '@webmips64/core/view';
import { useI18n } from '../../hooks/useI18n';

interface MemoryViewProps {
  snapshot: SnapshotView | null;
  onlyWritten: boolean;
  onOnlyWrittenChange: (value: boolean) => void;
}

export function MemoryView({ snapshot, onlyWritten, onOnlyWrittenChange }: MemoryViewProps) {
  const { t } = useI18n();
  const memoryRows = (snapshot?.data ?? []).filter(
    (word) => !onlyWritten || word.written || word.label || word.text,
  );

  return (
    <>
      <div className="memory-toolbar flex items-center justify-between gap-2 border-b border-line px-3 py-2">
        <label className="inline-flex items-center gap-[7px] text-xs text-ink-muted">
          <input
            type="checkbox"
            className="size-4 accent-brand-text"
            checked={onlyWritten}
            onChange={(event) => onOnlyWrittenChange(event.target.checked)}
          />
          {t('machine.onlyWritten')}
        </label>
        <span className="text-[11px] text-ink-muted">
          {t('machine.words', { count: memoryRows.length })}
        </span>
      </div>
      {memoryRows.length === 0 ? (
        <div className="px-3 py-6 text-center text-xs text-ink-muted">{t('machine.noWritten')}</div>
      ) : (
        <div className="flex flex-col">
          {memoryRows.map((word) => (
            <div
              className="mem-row grid grid-cols-[62px_136px_minmax(0,1fr)] items-baseline gap-2 px-3 py-1 even:bg-surface-muted"
              key={word.addr}
            >
              <span className="font-mono mem-addr text-[11px] text-ink-muted">
                0x{word.addr.toString(16).padStart(4, '0')}
              </span>
              <span className="font-mono mem-val truncate text-[11px]">{word.value}</span>
              <span className="mem-text truncate text-[11px] text-ink-muted">
                {word.text || (word.label ? `${word.label}:` : '')}
              </span>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
