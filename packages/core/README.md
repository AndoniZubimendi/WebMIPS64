# @webmips64/core

Motor de simulación MIPS64 de WebMIPS64: ensamblador de dos pasadas, pipeline
de 5 etapas con unidades FP, memoria, terminal MMIO, historial y estadísticas.

El paquete no depende del DOM ni de Node: corre en un Web Worker, en Node o en
tests. Esa separación es la base del soporte móvil: la simulación no bloquea
la interfaz y la UI puede pedir snapshots bajo demanda.

## Estado

- **Paridad:** 91/91 casos del corpus contra el oráculo de QtMips64.
- **Tests:** Vitest, incluyendo comparación byte a byte de las trazas.
  Los casos de error de ensamblado se comparan por resultado y número de
  línea; los textos exactos del parser todavía pueden diferir.
- **Cobertura:** 67/67 instrucciones y 14/14 directivas.

## Origen y modificaciones

El punto de partida es el motor TypeScript de
[`tsmips64`](https://github.com/Tahuri/tk-winmips64) (Apache-2.0), a su vez
derivado de WinMIPS64 (Apache-2.0). Sobre esa base se hicieron cambios para
igualar el comportamiento de QtMips64:

- instrucción `nor`;
- errores fatales con el mismo corte de pipeline y sin escritura del destino;
- división entera por cero como `UNPREDICTABLE` y división FP por cero como
  evento IEEE no fatal;
- conteo de atascos estructurales sin contar el `STALLED` de ID;
- detección de transferencia de control en delay slot;
- link de `jal`/`jalr` a `PC+8` con delay slot y `PC+4` sin delay slot;
- parser con etiquetas locales por ámbito, `.global` que no cambia de sección y
  validación de símbolos globales;
- líneas fuente sin padding y con UTF-8;
- escapes completos en cadenas (`\n`, `\t`, `\r`, `\0`, `\"`, `\\`);
- quirk de `.space` (avanza etiquetas en la primera pasada pero no reserva bytes
  en la segunda) y de `.double` con enteros negativos;
- traza compatible con `tools/oracle`.

Cada archivo conserva su cabecera de origen y licencia. La obra combinada se
distribuye bajo AGPL-3.0.

## API

```ts
import { Sim, DEFAULT_CONFIG } from '@webmips64/core';
import { traceSource } from '@webmips64/core/trace';

const sim = new Sim(DEFAULT_CONFIG);
const errors = sim.load(source);
sim.step();
const snapshot = sim.snapshot();
```

Para comparar contra el oráculo:

```ts
const text = traceSource(source, DEFAULT_CONFIG, [], { maxCycles: 5000 });
```

## Tests

Desde la raíz de `webmips/`:

```sh
npm test
npm run typecheck
python3 tools/generate-golden.py --check
```
