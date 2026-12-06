import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { EXAMPLE_GROUPS, EXAMPLES, findExample } from './examples';

const examplesRoot = join(process.cwd(), 'packages/app/public/examples');

describe('catálogo de ejemplos y prácticas', () => {
  it('mantiene los ejemplos actuales bajo el grupo Ejemplos', () => {
    const group = EXAMPLE_GROUPS.find((item) => item.id === 'examples');

    expect(group?.items.map((item) => item.id)).toEqual(
      expect.arrayContaining(['tux', 'hola', 'stall', 'war', 'daxpy']),
    );
    expect(group?.items.every((item) => item.path.startsWith('ejemplos/'))).toBe(true);
  });

  it('agrupa las prácticas 4, 5 y 6', () => {
    expect(EXAMPLE_GROUPS.map((group) => group.id)).toEqual([
      'examples',
      'practice-4',
      'practice-5',
      'practice-6',
    ]);
    expect(EXAMPLE_GROUPS.find((group) => group.id === 'practice-4')?.items).toHaveLength(10);
    expect(EXAMPLE_GROUPS.find((group) => group.id === 'practice-5')?.items).toHaveLength(10);
    expect(EXAMPLE_GROUPS.find((group) => group.id === 'practice-6')?.items).toHaveLength(11);
  });

  it('tiene ids y rutas únicas y todos los archivos existen', () => {
    const ids = EXAMPLES.map((item) => item.id);
    const paths = EXAMPLES.map((item) => item.path);

    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(paths).size).toBe(paths.length);

    for (const item of EXAMPLES) {
      expect(existsSync(join(examplesRoot, `${item.path}.s`)), item.path).toBe(true);
    }
  });

  it('encuentra ejemplos por id', () => {
    expect(findExample('tux')?.path).toBe('ejemplos/tux');
    expect(findExample('p5-4-2-forwarding-loop')?.path).toBe('practica-5/p5-4-2-forwarding-loop');
    expect(findExample('no-existe')).toBeUndefined();
  });
});
