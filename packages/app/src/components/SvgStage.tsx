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
  return (
    <g>
      <title>{active ? `${label}: ${slot?.mnemonic} @ 0x${slot?.addr.toString(16)}` : label}</title>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={8}
        fill={fill}
        stroke="var(--border)"
        strokeWidth={4}
      />
      {showLabel && (
        <text
          x={x + w / 2}
          y={y + h / 2 - 8}
          textAnchor="middle"
          fontSize={labelSize}
          fontWeight={700}
          fill={text}
        >
          {label}
        </text>
      )}
      <text
        x={x + w / 2}
        y={y + h / 2 + mnemonicSize + 4}
        textAnchor="middle"
        fontSize={mnemonicSize}
        fill={text}
      >
        {active ? (slot?.mnemonic ?? '') : ''}
      </text>
    </g>
  );
}
