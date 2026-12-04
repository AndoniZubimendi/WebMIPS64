import type { SnapshotView } from '@webmips64/core/view';
import { textOnStage } from '../lib/stages';

export type StageSlotView = SnapshotView['pipeline']['if'];

export function SvgStage({
  x,
  y,
  w,
  h,
  label,
  slot,
  color,
  labelSize = 48,
  mnemonicSize = 28,
  showLabelWhenInactive = true,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  slot: StageSlotView | undefined;
  color: string;
  labelSize?: number;
  mnemonicSize?: number;
  showLabelWhenInactive?: boolean;
}) {
  const active = Boolean(slot?.active);
  const fill = active ? color : 'var(--panel)';
  const text = active ? textOnStage(color) : 'var(--muted)';
  const showLabel = active || showLabelWhenInactive;
  const hasMnemonic = active && Boolean(slot?.mnemonic);
  const labelY = hasMnemonic ? y + h / 2 - Math.max(7, mnemonicSize * 0.7) : y + h / 2;
  const mnemonicY = y + h / 2 + Math.max(8, labelSize * 0.5);
  return (
    <g>
      <title>{active ? `${label}: ${slot?.mnemonic} @ 0x${slot?.addr.toString(16)}` : label}</title>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={10}
        fill={fill}
        stroke={active ? 'rgba(0, 0, 0, 0.2)' : 'var(--border)'}
        strokeWidth={active ? 2.5 : 1.8}
        filter={active ? 'url(#pipeline-stage-shadow)' : undefined}
      />
      {showLabel && (
        <text
          x={x + w / 2}
          y={labelY}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={labelSize}
          fontWeight={700}
          fill={text}
        >
          {label}
        </text>
      )}
      {hasMnemonic && (
        <text
          x={x + w / 2}
          y={mnemonicY}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={mnemonicSize}
          fill={text}
        >
          {slot?.mnemonic}
        </text>
      )}
    </g>
  );
}
