import type { TranslationKey } from './i18n';

// Ejemplos incluidos en `public/examples/`.
export const EXAMPLES = [
  { file: 'tux', labelKey: 'examples.tux' },
  { file: 'hola', labelKey: 'examples.hello' },
  { file: 'suma', labelKey: 'examples.sum' },
  { file: 'eco', labelKey: 'examples.echo' },
  { file: 'factorial', labelKey: 'examples.factorial' },
  { file: 'gcd', labelKey: 'examples.gcd' },
  { file: 'ordenar', labelKey: 'examples.sort' },
  { file: 'hailstone', labelKey: 'examples.hailstone' },
  { file: 'impares', labelKey: 'examples.odds' },
  { file: 'war', labelKey: 'examples.war' },
  { file: 'stall', labelKey: 'examples.stall' },
  { file: 'ilp', labelKey: 'examples.ilp' },
  { file: 'daxpy', labelKey: 'examples.daxpy' },
] as const satisfies ReadonlyArray<{ file: string; labelKey: TranslationKey }>;
