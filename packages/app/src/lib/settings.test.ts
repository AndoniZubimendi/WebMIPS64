import { afterEach, describe, expect, it, vi } from 'vitest';
import { defaultSettings, readSettings, recommendedSnapshotCap } from './settings';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('perfil de snapshots', () => {
  it('baja el límite en equipos con poca memoria o pocos núcleos', () => {
    vi.stubGlobal('navigator', { deviceMemory: 2, hardwareConcurrency: 8 });
    expect(recommendedSnapshotCap()).toBe(2_000);

    vi.stubGlobal('navigator', { deviceMemory: 4, hardwareConcurrency: 8 });
    expect(recommendedSnapshotCap()).toBe(2_000);

    vi.stubGlobal('navigator', { deviceMemory: 6, hardwareConcurrency: 8 });
    expect(recommendedSnapshotCap()).toBe(5_000);

    vi.stubGlobal('navigator', { deviceMemory: 8, hardwareConcurrency: 8 });
    expect(recommendedSnapshotCap()).toBe(10_000);

    vi.stubGlobal('navigator', { hardwareConcurrency: 2 });
    expect(recommendedSnapshotCap()).toBe(2_000);
  });

  it('usa el valor recomendado en los ajustes por defecto', () => {
    vi.stubGlobal('navigator', { deviceMemory: 2, hardwareConcurrency: 8 });
    expect(defaultSettings().snapshotCap).toBe(2_000);
    expect(defaultSettings().palette).toBe('classic');
  });

  it('lee la paleta guardada y descarta valores inválidos', () => {
    const read = (palette: unknown) => {
      vi.stubGlobal('window', {
        localStorage: {
          getItem: () => JSON.stringify({ palette }),
        },
      });
      return readSettings().palette;
    };
    expect(read('tol')).toBe('tol');
    expect(read('desconocida')).toBe('classic');
  });
});
