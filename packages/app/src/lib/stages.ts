import {
  DEFAULT_PALETTE,
  getPalette,
  type PaletteId,
  type StagePalette,
  stagePaletteColor,
} from './palettes';

export interface InstructionHighlight {
  /** Línea 1-based del fuente original. */
  line: number;
  /** Etapa del cauce (IF, ID, EX, A0, M0, DIV, MEM o WB). */
  stage: string;
  /** Color asociado a la etapa. */
  color: string;
}

export function stageColor(
  stage: string,
  palette: PaletteId | StagePalette = DEFAULT_PALETTE,
): string {
  return stagePaletteColor(stage, typeof palette === 'string' ? getPalette(palette) : palette);
}

function relativeLuminance(color: string): number | null {
  const match = /^#([0-9a-f]{6})$/i.exec(color);
  if (!match) return null;
  const value = Number.parseInt(match[1], 16);
  const channels = [(value >> 16) & 0xff, (value >> 8) & 0xff, value & 0xff].map(
    (channel) => channel / 255,
  );
  const linear = channels.map((channel) =>
    channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

export function textOnStage(color: string): string {
  const luminance = relativeLuminance(color);
  if (luminance === null) return '#000000';
  const contrastBlack = (luminance + 0.05) / 0.05;
  const contrastWhite = 1.05 / (luminance + 0.05);
  return contrastBlack >= contrastWhite ? '#000000' : '#ffffff';
}

export function causeLabel(cause: string): string {
  switch (cause) {
    case 'branch_taken':
      return 'BTS';
    case 'branch_mispredicted':
      return 'BMS';
    case 'structural':
      return 'STR';
    default:
      return cause.toUpperCase();
  }
}
