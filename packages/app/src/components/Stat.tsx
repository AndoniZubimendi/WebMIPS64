export function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-[10px] border border-line bg-surface-muted px-2.5 py-2">
      <span className="text-[10px] uppercase tracking-[0.06em] text-ink-muted">{label}</span>
      <span className="font-mono text-sm font-bold text-ink">{value}</span>
    </div>
  );
}
