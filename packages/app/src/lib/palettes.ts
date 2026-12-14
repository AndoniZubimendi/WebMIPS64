export type StageKey = 'IF' | 'ID' | 'EX' | 'MEM' | 'WB' | 'A' | 'M' | 'DIV';
export type PaletteId = 'classic' | 'ibm' | 'okabe-ito' | 'tol';

export interface StagePalette {
  id: PaletteId;
  colors: Record<StageKey, string>;
}

export const STAGE_KEYS: readonly StageKey[] = ['IF', 'ID', 'EX', 'MEM', 'WB', 'A', 'M', 'DIV'];

export const PALETTE_IDS: readonly PaletteId[] = ['classic', 'ibm', 'okabe-ito', 'tol'];

export const DEFAULT_PALETTE: PaletteId = 'classic';

export const STAGE_PALETTES: Record<PaletteId, StagePalette> = {
  // Colores originales de WinMIPS64/QtMips64.
  classic: {
    id: 'classic',
    colors: {
      IF: '#ffff00',
      ID: '#00ffff',
      EX: '#ff0000',
      MEM: '#00ff00',
      WB: '#ff00ff',
      A: '#008000',
      M: '#008080',
      DIV: '#808000',
    },
  },
  // IBM Design Library (5 colores) para las etapas principales; A/M/DIV se
  // completan con tres tonos de apoyo para cubrir las 8 categorías.
  ibm: {
    id: 'ibm',
    colors: {
      IF: '#648FFF',
      ID: '#785EF0',
      EX: '#DC267F',
      MEM: '#FE6100',
      WB: '#FFB000',
      A: '#009E73',
      M: '#6A3D9A',
      DIV: '#6B7280',
    },
  },
  'okabe-ito': {
    id: 'okabe-ito',
    colors: {
      IF: '#56B4E9',
      ID: '#F0E442',
      EX: '#D55E00',
      MEM: '#009E73',
      WB: '#CC79A7',
      A: '#0072B2',
      M: '#E69F00',
      DIV: '#000000',
    },
  },
  tol: {
    id: 'tol',
    colors: {
      IF: '#88CCEE',
      ID: '#DDCC77',
      EX: '#CC6677',
      MEM: '#117733',
      WB: '#AA4499',
      A: '#44AA99',
      M: '#332288',
      DIV: '#882255',
    },
  },
};

export function isPaletteId(value: unknown): value is PaletteId {
  return typeof value === 'string' && (PALETTE_IDS as readonly string[]).includes(value);
}

export function getPalette(id: PaletteId): StagePalette {
  return STAGE_PALETTES[id] ?? STAGE_PALETTES[DEFAULT_PALETTE];
}

export function stagePaletteColor(stage: string, palette: StagePalette): string {
  if (/^A\d*$/.test(stage)) return palette.colors.A;
  if (/^M\d*$/.test(stage)) return palette.colors.M;
  if (stage in palette.colors) return palette.colors[stage as StageKey];
  return '#808080';
}
