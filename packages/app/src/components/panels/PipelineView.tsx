// biome-ignore-all lint/a11y/noNoninteractiveTabindex: las regiones con scroll deben ser enfocables para poder desplazarlas con teclado.
import type { SnapshotView } from '@webmips64/core/view';
import { useI18n } from '../../hooks/useI18n';
import { currentPipeline } from '../../lib/currentCycle';
import { STAGE_COLORS } from '../../lib/stages';
import { SvgStage } from '../SvgStage';

interface PipelineViewProps {
  snapshot: SnapshotView | null;
}

export function PipelineView({ snapshot }: PipelineViewProps) {
  const { t } = useI18n();
  const pipe = currentPipeline(snapshot);
  const addLatency = snapshot?.config.addLatency ?? 4;
  const mulLatency = snapshot?.config.mulLatency ?? 7;
  const addUnit = 100 / Math.max(1, addLatency);
  const mulUnit = 100 / Math.max(1, mulLatency);
  const addShift = addUnit / 2;
  const mulShift = mulUnit / 2;
  const addLastX = -150 + (2 + 3 * (addLatency - 1)) * addUnit + addShift;
  const mulLastX = -150 + (2 + 3 * (mulLatency - 1)) * mulUnit + mulShift;

  return (
    <>
      <div className="pipeline-heading flex flex-wrap items-baseline justify-between gap-2 px-3 pb-1 pt-2.5">
        <h3 className="section-title m-0 text-[11px] uppercase tracking-[0.08em] text-ink-muted">
          {t('pipeline.title')}
        </h3>
        <span className="hint text-right">
          ADD {addLatency} · MUL {mulLatency} · DIV {snapshot?.config.divLatency ?? 24}
        </span>
      </div>
      <section
        className="pipeline-view overflow-x-auto px-3 py-2"
        aria-label={t('pipeline.aria')}
        tabIndex={0}
      >
        <svg
          className="pipeline-svg mx-auto block h-auto w-full max-w-[560px]"
          viewBox="-550 -350 1100 800"
          role="img"
          aria-label={t('pipeline.aria')}
        >
          <g stroke="var(--fg)" strokeWidth={6} fill="none" opacity={0.55}>
            <line x1={-350} y1={0} x2={-300} y2={0} />
            <line x1={-200} y1={60} x2={-50} y2={300} />
            <line x1={50} y1={300} x2={200} y2={60} />
            <line x1={300} y1={0} x2={350} y2={0} />

            <line x1={-200} y1={-40} x2={-150 + addShift} y2={-60} />
            <line x1={addLastX} y1={-60} x2={200} y2={-40} />
            {Array.from({ length: Math.max(0, addLatency - 1) }, (_, i) => (
              <line
                key={`add-line-${i}`}
                x1={-150 + (2 + 3 * i) * addUnit + addShift}
                y1={-60}
                x2={-150 + (3 + 3 * i) * addUnit + addShift}
                y2={-60}
              />
            ))}

            <line x1={-200} y1={40} x2={-150 + mulShift} y2={80} />
            <line x1={mulLastX} y1={80} x2={200} y2={40} />
            {Array.from({ length: Math.max(0, mulLatency - 1) }, (_, i) => (
              <line
                key={`mul-line-${i}`}
                x1={-150 + (2 + 3 * i) * mulUnit + mulShift}
                y1={80}
                x2={-150 + (3 + 3 * i) * mulUnit + mulShift}
                y2={80}
              />
            ))}

            <line x1={-200} y1={-60} x2={-100} y2={-210} />
            <line x1={100} y1={-210} x2={200} y2={-60} />
          </g>

          <SvgStage
            x={-450}
            y={-100}
            w={100}
            h={200}
            label="IF"
            slot={pipe?.if}
            color={STAGE_COLORS.IF}
          />
          <SvgStage
            x={-300}
            y={-100}
            w={100}
            h={200}
            label="ID"
            slot={pipe?.id}
            color={STAGE_COLORS.ID}
          />
          <SvgStage
            x={-50}
            y={200}
            w={100}
            h={200}
            label="EX"
            slot={pipe?.ex}
            color={STAGE_COLORS.EX}
          />
          <SvgStage
            x={200}
            y={-100}
            w={100}
            h={200}
            label="MEM"
            slot={pipe?.mem}
            color={STAGE_COLORS.MEM}
          />
          <SvgStage
            x={350}
            y={-100}
            w={100}
            h={200}
            label="WB"
            slot={pipe?.wb}
            color={STAGE_COLORS.WB}
          />

          {Array.from({ length: addLatency }, (_, i) => (
            <SvgStage
              key={`add-${i}`}
              x={-150 + 3 * i * addUnit + addShift}
              y={-60}
              w={2 * addUnit}
              h={80}
              label={`A${i}`}
              slot={pipe?.add?.[i]}
              color={STAGE_COLORS.A}
              labelSize={22}
              mnemonicSize={12}
              showLabelWhenInactive={false}
            />
          ))}
          {Array.from({ length: mulLatency }, (_, i) => (
            <SvgStage
              key={`mul-${i}`}
              x={-150 + 3 * i * mulUnit + mulShift}
              y={80}
              w={2 * mulUnit}
              h={80}
              label={`M${i}`}
              slot={pipe?.mul?.[i]}
              color={STAGE_COLORS.M}
              labelSize={22}
              mnemonicSize={12}
              showLabelWhenInactive={false}
            />
          ))}
          <SvgStage
            x={-100}
            y={-330}
            w={200}
            h={120}
            label="DIV"
            slot={pipe?.div}
            color={STAGE_COLORS.DIV}
            labelSize={40}
            mnemonicSize={20}
          />

          <text x={-50} y={180} textAnchor="middle" fontSize={26} fill="var(--muted)">
            {t('pipeline.multiplier')}
          </text>
          <text x={-75} y={-85} textAnchor="middle" fontSize={26} fill="var(--muted)">
            {t('pipeline.fpAdder')}
          </text>
        </svg>
      </section>
    </>
  );
}
