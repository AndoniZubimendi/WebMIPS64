import type { TranslationKey } from './i18n';

export type ExampleGroupId = 'examples' | 'practice-4' | 'practice-5' | 'practice-6';

export interface ExampleItem {
  /** Identificador estable usado por el selector y los E2E. */
  id: string;
  /** Ruta relativa a `public/examples/`, sin extensión `.s`. */
  path: string;
  labelKey: TranslationKey;
}

export interface ExampleGroup {
  id: ExampleGroupId;
  labelKey: TranslationKey;
  items: readonly ExampleItem[];
}

function example(file: string, labelKey: TranslationKey): ExampleItem {
  return { id: file, path: `ejemplos/${file}`, labelKey };
}

function practice(
  group: Exclude<ExampleGroupId, 'examples'>,
  file: string,
  labelKey: TranslationKey,
): ExampleItem {
  const folder = group.replace('practice-', 'practica-');
  return { id: file, path: `${folder}/${file}`, labelKey };
}

export const EXAMPLE_GROUPS = [
  {
    id: 'examples',
    labelKey: 'examples.group.examples',
    items: [
      example('tux', 'examples.tux'),
      example('hola', 'examples.hello'),
      example('suma', 'examples.sum'),
      example('eco', 'examples.echo'),
      example('factorial', 'examples.factorial'),
      example('gcd', 'examples.gcd'),
      example('ordenar', 'examples.sort'),
      example('hailstone', 'examples.hailstone'),
      example('impares', 'examples.odds'),
      example('war', 'examples.war'),
      example('stall', 'examples.stall'),
      example('ilp', 'examples.ilp'),
      example('daxpy', 'examples.daxpy'),
    ],
  },
  {
    id: 'practice-4',
    labelKey: 'examples.group.practice4',
    items: [
      practice('practice-4', 'p4-7b-ld-lb-lbu', 'examples.p4.ldLbLbu'),
      practice('practice-4', 'p4-2-1-potencia', 'examples.p4.potencia'),
      practice('practice-4', 'p4-2-2a-convencion', 'examples.p4.convencionA'),
      practice('practice-4', 'p4-2-2b-convencion', 'examples.p4.convencionB'),
      practice('practice-4', 'p4-2-2c-convencion', 'examples.p4.convencionC'),
      practice('practice-4', 'p4-2-2d-convencion', 'examples.p4.convencionD'),
      practice('practice-4', 'p4-2-3-pila-push-pop', 'examples.p4.pilaPushPop'),
      practice('practice-4', 'p4-2-5a-esimpar-espar', 'examples.p4.subrutinasA'),
      practice('practice-4', 'p4-2-5b-cant0', 'examples.p4.subrutinasB'),
      practice('practice-4', 'p4-2-5c-volumen', 'examples.p4.subrutinasC'),
    ],
  },
  {
    id: 'practice-5',
    labelKey: 'examples.group.practice5',
    items: [
      practice('practice-5', 'p5-cpi-3-sin-memoria', 'examples.p5.cpiSinMemoria'),
      practice('practice-5', 'p5-cpi-4-div-mul', 'examples.p5.cpiDivMul'),
      practice('practice-5', 'p5-2-1a-dependencias', 'examples.p5.dependenciasA'),
      practice('practice-5', 'p5-2-1b-dependencias', 'examples.p5.dependenciasB'),
      practice('practice-5', 'p5-3-1-bts-condicional', 'examples.p5.btsCondicional'),
      practice('practice-5', 'p5-3-2-bts-for', 'examples.p5.btsFor'),
      practice('practice-5', 'p5-3-3-bts-while', 'examples.p5.btsWhile'),
      practice('practice-5', 'p5-4-1-forwarding-basico', 'examples.p5.forwardingBasico'),
      practice('practice-5', 'p5-4-2-forwarding-loop', 'examples.p5.forwardingLoop'),
      practice('practice-5', 'p5-4-3-copiar-vector', 'examples.p5.copiarVector'),
    ],
  },
  {
    id: 'practice-6',
    labelKey: 'examples.group.practice6',
    items: [
      practice('practice-6', 'p6-3-btb-maximo', 'examples.p6.btbMaximo'),
      practice('practice-6', 'p6-3-1-war', 'examples.p6.war'),
      practice('practice-6', 'p6-3-1-waw', 'examples.p6.waw'),
      practice('practice-6', 'p6-3-2-estructural', 'examples.p6.estructural'),
      practice('practice-6', 'p6-3-3-resto', 'examples.p6.resto'),
      practice('practice-6', 'p6-3-3-factorial', 'examples.p6.factorial'),
      practice('practice-6', 'p6-3-4a-suma-producto', 'examples.p6.sumaProducto'),
      practice('practice-6', 'p6-3-4b-promedio', 'examples.p6.promedio'),
      practice('practice-6', 'p6-4-1-suma-vector', 'examples.p6.sumaVector'),
      practice('practice-6', 'p6-4-2-busqueda-while', 'examples.p6.busquedaWhile'),
      practice('practice-6', 'p6-4-3-for-loop', 'examples.p6.lazoFor'),
    ],
  },
] as const satisfies readonly ExampleGroup[];

export const EXAMPLES = EXAMPLE_GROUPS.flatMap((group) => group.items);

export function findExample(id: string): ExampleItem | undefined {
  return EXAMPLES.find((item) => item.id === id);
}
