import { describe, expect, it } from 'vitest';
import { getPalette, PALETTE_IDS, STAGE_KEYS } from './palettes';
import { stageColor, textOnStage } from './stages';

function contrast(a: string, b: string): number {
  const luminance = (color: string) => {
    const value = Number.parseInt(color.slice(1), 16);
    const channels = [(value >> 16) & 0xff, (value >> 8) & 0xff, value & 0xff].map(
      (channel) => channel / 255,
    );
    const linear = channels.map((channel) =>
      channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
    );
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
  };
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

describe('stageColor', () => {
  it('usa la paleta clásica por defecto', () => {
    const classic = getPalette('classic');
    expect(stageColor('MEM')).toBe(classic.colors.MEM);
    expect(stageColor('IF')).toBe(classic.colors.IF);
    expect(stageColor('ID')).toBe(classic.colors.ID);
    expect(stageColor('EX')).toBe(classic.colors.EX);
    expect(stageColor('DIV')).toBe(classic.colors.DIV);
    expect(stageColor('WB')).toBe(classic.colors.WB);
  });

  it('distingue las subetapas de suma y multiplicación', () => {
    const classic = getPalette('classic');
    expect(stageColor('A0')).toBe(classic.colors.A);
    expect(stageColor('A3')).toBe(classic.colors.A);
    expect(stageColor('M0')).toBe(classic.colors.M);
    expect(stageColor('M6')).toBe(classic.colors.M);
  });

  it('acepta una paleta configurable', () => {
    const tol = getPalette('tol');
    expect(stageColor('IF', tol)).toBe(tol.colors.IF);
    expect(stageColor('A2', tol)).toBe(tol.colors.A);
    expect(stageColor('M6', tol)).toBe(tol.colors.M);
    expect(stageColor('DIV', tol)).toBe(tol.colors.DIV);
  });
});

describe('paletas de etapas', () => {
  it('todas definen los 8 colores y mantienen contraste de texto', () => {
    for (const id of PALETTE_IDS) {
      const palette = getPalette(id);
      for (const key of STAGE_KEYS) {
        const color = palette.colors[key];
        expect(color).toMatch(/^#[0-9a-f]{6}$/i);
        expect(contrast(color, textOnStage(color))).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});
