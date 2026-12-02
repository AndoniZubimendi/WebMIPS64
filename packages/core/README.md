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

### Motor directo

```ts
import { Sim, DEFAULT_CONFIG } from '@webmips64/core';

const sim = new Sim(DEFAULT_CONFIG);
const errors = sim.load(source);
sim.step();
const snapshot = sim.snapshot();
```

### Fachada para la UI

```ts
import { Engine, DEFAULT_CONFIG } from '@webmips64/core';

const engine = new Engine(DEFAULT_CONFIG);
engine.load(source);
engine.runBatch(5000);
const snapshot = engine.snapshot({ includeData: false, includeHistory: false });
```

### Worker y cliente

El paquete incluye el contrato y la implementación del worker:

- `protocol.ts`: requests, responses y métodos disponibles.
- `host.ts`: despachador testeable, sin DOM.
- `worker.ts`: entrada del Web Worker.
- `client.ts`: cliente Promise-based, transporte para worker y transporte en
  proceso para tests.

```ts
import { createWorkerClient } from '@webmips64/core/client';

const client = createWorkerClient();
await client.call('boot', DEFAULT_CONFIG);
await client.call('load', source);
const result = await client.run({ batch: 5000 });
const snapshot = await client.call('snapshot', {
  includeData: false,
  includeHistory: false,
});
```

`run()` ejecuta por lotes, cede el event loop entre lotes y acepta
`shouldStop()` para el botón Detener. En móvil el lote por defecto es más chico
(5.000 ciclos) y se elige según `deviceMemory`/`hardwareConcurrency`.

Para comparar contra el oráculo:

```ts
import { traceSource } from '@webmips64/core/trace';

const text = traceSource(source, DEFAULT_CONFIG, [], { maxCycles: 5000 });
```

## Tests

Desde la raíz de `webmips/`:

```sh
npm test
npm run typecheck
python3 tools/generate-golden.py --check
```
