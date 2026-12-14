// biome-ignore-all lint/a11y/noNoninteractiveTabindex: las regiones con scroll deben ser enfocables para poder desplazarlas con teclado.
import type { SnapshotView } from '@webmips64/core/view';
import { useI18n } from '../../hooks/useI18n';
import { currentPipeline } from '../../lib/currentCycle';
import type { StagePalette } from '../../lib/palettes';
import { SvgStage } from '../SvgStage';

interface PipelineViewProps {
  palette: StagePalette;
  snapshot: SnapshotView | null;
}

const MAIN_Y = -60;
const MAIN_H = 160;
const MAIN_W = 96;
const MAIN_CENTER_Y = MAIN_Y + MAIN_H / 2;
const IF_X = -480;
const ID_X = -320;
const MEM_X = 224;
const WB_X = 368;

const EX_X = -48;
const EX_Y = 200;
const EX_W = 96;
const EX_H = 140;

const DIV_X = -100;
const DIV_Y = -300;
const DIV_W = 200;
const DIV_H = 100;

const UNIT_START = -180;
const UNIT_END = 180;
const UNIT_GAP = 8;
const ADD_Y = -44;
const ADD_H = 64;
const MUL_Y = 60;
const MUL_H = 64;

function unitBoxes(latency: number, y: number, h: number) {
  const gap = Math.min(UNIT_GAP, (UNIT_END - UNIT_START) / Math.max(1, latency * 4));
  const width = (UNIT_END - UNIT_START - gap * Math.max(0, latency - 1)) / Math.max(1, latency);
  return Array.from({ length: latency }, (_, index) => ({
    x: UNIT_START + index * (width + gap),
    y,
    w: width,
    h,
  }));
}

export function PipelineView({ palette, snapshot }: PipelineViewProps) {
  const { t } = useI18n();
  const pipe = currentPipeline(snapshot);
  const addLatency = snapshot?.config.addLatency ?? 4;
  const mulLatency = snapshot?.config.mulLatency ?? 7;
  const addBoxes = unitBoxes(addLatency, ADD_Y, ADD_H);
  const mulBoxes = unitBoxes(mulLatency, MUL_Y, MUL_H);
  const addStart = addBoxes[0]?.x ?? UNIT_START;
  const addEnd = (addBoxes.at(-1)?.x ?? UNIT_END) + (addBoxes.at(-1)?.w ?? 0);
  const mulStart = mulBoxes[0]?.x ?? UNIT_START;
  const mulEnd = (mulBoxes.at(-1)?.x ?? UNIT_END) + (mulBoxes.at(-1)?.w ?? 0);
  const addCenterY = ADD_Y + ADD_H / 2;
  const mulCenterY = MUL_Y + MUL_H / 2;
  const unitLabelSize = (width: number) => Math.max(12, Math.min(20, width * 0.42));
  const unitMnemonicSize = (width: number) => Math.max(8, Math.min(10, width * 0.16));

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
          className="pipeline-svg mx-auto block h-auto w-full max-w-[760px]"
          viewBox="-510 -330 1004 700"
          role="img"
          aria-label={t('pipeline.aria')}
        >
          <defs>
            <filter id="pipeline-stage-shadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#000" floodOpacity="0.16" />
            </filter>
          </defs>

          <g
            stroke="var(--muted)"
            strokeWidth={3}
            fill="none"
            opacity={0.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1={IF_X + MAIN_W} y1={MAIN_CENTER_Y} x2={ID_X} y2={MAIN_CENTER_Y} />
            <line x1={MEM_X + MAIN_W} y1={MAIN_CENTER_Y} x2={WB_X} y2={MAIN_CENTER_Y} />

            <line x1={ID_X + 72} y1={MAIN_Y} x2={DIV_X} y2={DIV_Y + DIV_H / 2} />
            <line x1={DIV_X + DIV_W} y1={DIV_Y + DIV_H / 2} x2={MEM_X + 24} y2={MAIN_Y} />

            <line x1={ID_X + MAIN_W} y1={-10} x2={addStart} y2={addCenterY} />
            <line x1={addEnd} y1={addCenterY} x2={MEM_X} y2={20} />

            <line x1={ID_X + MAIN_W} y1={70} x2={mulStart} y2={mulCenterY} />
            <line x1={mulEnd} y1={mulCenterY} x2={MEM_X} y2={40} />

            <line x1={ID_X + 72} y1={MAIN_Y + MAIN_H} x2={EX_X} y2={EX_Y + EX_H / 2} />
            <line x1={EX_X + EX_W} y1={EX_Y + EX_H / 2} x2={MEM_X + 24} y2={MAIN_Y + MAIN_H} />
          </g>

          <text
            x={0}
            y={ADD_Y - 14}
            textAnchor="middle"
            fontSize={13}
            fontWeight={600}
            letterSpacing={0.8}
            fill="var(--muted)"
          >
            {t('pipeline.fpAdder')}
          </text>
          <text
            x={0}
            y={MUL_Y + MUL_H + 26}
            textAnchor="middle"
            fontSize={13}
            fontWeight={600}
            letterSpacing={0.8}
            fill="var(--muted)"
          >
            {t('pipeline.multiplier')}
          </text>

          <SvgStage
            x={IF_X}
            y={MAIN_Y}
            w={MAIN_W}
            h={MAIN_H}
            label="IF"
            slot={pipe?.if}
            color={palette.colors.IF}
            labelSize={30}
            mnemonicSize={13}
          />
          <SvgStage
            x={ID_X}
            y={MAIN_Y}
            w={MAIN_W}
            h={MAIN_H}
            label="ID"
            slot={pipe?.id}
            color={palette.colors.ID}
            labelSize={30}
            mnemonicSize={13}
          />
          <SvgStage
            x={EX_X}
            y={EX_Y}
            w={EX_W}
            h={EX_H}
            label="EX"
            slot={pipe?.ex}
            color={palette.colors.EX}
            labelSize={30}
            mnemonicSize={13}
          />
          <SvgStage
            x={MEM_X}
            y={MAIN_Y}
            w={MAIN_W}
            h={MAIN_H}
            label="MEM"
            slot={pipe?.mem}
            color={palette.colors.MEM}
            labelSize={26}
            mnemonicSize={13}
          />
          <SvgStage
            x={WB_X}
            y={MAIN_Y}
            w={MAIN_W}
            h={MAIN_H}
            label="WB"
            slot={pipe?.wb}
            color={palette.colors.WB}
            labelSize={30}
            mnemonicSize={13}
          />

          {addBoxes.map((box, index) => (
            <SvgStage
              key={`add-${index}`}
              x={box.x}
              y={box.y}
              w={box.w}
              h={box.h}
              label={`A${index}`}
              slot={pipe?.add?.[index]}
              color={palette.colors.A}
              labelSize={unitLabelSize(box.w)}
              mnemonicSize={unitMnemonicSize(box.w)}
            />
          ))}
          {mulBoxes.map((box, index) => (
            <SvgStage
              key={`mul-${index}`}
              x={box.x}
              y={box.y}
              w={box.w}
              h={box.h}
              label={`M${index}`}
              slot={pipe?.mul?.[index]}
              color={palette.colors.M}
              labelSize={unitLabelSize(box.w)}
              mnemonicSize={unitMnemonicSize(box.w)}
            />
          ))}

          <SvgStage
            x={DIV_X}
            y={DIV_Y}
            w={DIV_W}
            h={DIV_H}
            label="DIV"
            slot={pipe?.div}
            color={palette.colors.DIV}
            labelSize={26}
            mnemonicSize={13}
          />
        </svg>
      </section>
    </>
  );
}
