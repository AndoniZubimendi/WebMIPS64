export function Stat({
  label,
  value,
  compact = false,
}: {
  label: string;
  value: string | number;
  compact?: boolean;
}) {
  return (
    <div
      className={`flex flex-col rounded-[8px] border border-line bg-surface-muted ${
        compact ? 'gap-0 px-1.5 py-0.5' : 'gap-0.5 rounded-[10px] px-2.5 py-2'
      }`}
    >
      <span
        className={`uppercase tracking-[0.06em] text-ink-muted ${
          compact ? 'text-[8px] leading-none' : 'text-[10px]'
        }`}
      >
        {label}
      </span>
      <span
        className={`font-mono font-bold leading-tight text-ink ${
          compact ? 'text-[11px]' : 'text-sm'
        }`}
      >
        {value}
      </span>
    </div>
  );
}
