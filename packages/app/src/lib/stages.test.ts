import { describe, expect, it } from 'vitest';
import { STAGE_COLORS, stageColor } from './stages';

describe('stageColor', () => {
  it('usa el color propio de MEM en vez del de multiplicación', () => {
    expect(stageColor('MEM')).toBe(STAGE_COLORS.MEM);
  });

  it('distingue las subetapas de suma y multiplicación', () => {
    expect(stageColor('A0')).toBe(STAGE_COLORS.A);
    expect(stageColor('A3')).toBe(STAGE_COLORS.A);
    expect(stageColor('M0')).toBe(STAGE_COLORS.M);
    expect(stageColor('M6')).toBe(STAGE_COLORS.M);
  });

  it('devuelve el color de cada etapa del cauce', () => {
    expect(stageColor('IF')).toBe(STAGE_COLORS.IF);
    expect(stageColor('ID')).toBe(STAGE_COLORS.ID);
    expect(stageColor('EX')).toBe(STAGE_COLORS.EX);
    expect(stageColor('DIV')).toBe(STAGE_COLORS.DIV);
    expect(stageColor('WB')).toBe(STAGE_COLORS.WB);
  });
});
