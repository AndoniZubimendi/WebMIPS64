import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG } from './api-types';
import { unpack } from './memory';
import { Sim } from './sim';
import { colWHITE } from './types';

describe('funciones MMIO de limpieza', () => {
  it('la función 6 limpia el texto y las líneas', () => {
    const sim = new Sim(DEFAULT_CONFIG);
    sim.load('.text\n halt\n');
    sim.cpu.Terminal = new TextEncoder().encode('hola\nmundo\n');
    sim.cpu.nlines = 2;

    unpack(6n, sim.cpu.mm, 0);
    sim.updateIO();

    expect(sim.cpu.Terminal.length).toBe(0);
    expect(sim.cpu.nlines).toBe(0);
  });

  it('la función 7 limpia la pantalla gráfica', () => {
    const sim = new Sim(DEFAULT_CONFIG);
    sim.load('.text\n halt\n');
    sim.cpu.screen.fill(0);
    sim.cpu.drawit = true;

    unpack(7n, sim.cpu.mm, 0);
    sim.updateIO();

    expect(sim.cpu.drawit).toBe(false);
    expect(sim.cpu.screen.every((pixel) => pixel === colWHITE)).toBe(true);
  });
});
