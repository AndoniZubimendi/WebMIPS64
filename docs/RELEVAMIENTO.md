# WebMIPS64 — Relevamiento y estudio de factibilidad

**Fecha:** 2026-12-02
**Estado:** relevamiento inicial, sin código de producción.
**Objetivo:** determinar si es factible portar QtMips64 a TypeScript para navegador,
reutilizando el intento existente de `tsmips64` y tomando a Vonsim como referencia
visual.

---

## 1. Resumen ejecutivo

**Veredicto: el proyecto es factible.** No hay bloqueos técnicos. El motor de
QtMips64 ya es C++ portable sin dependencias de Qt ni MFC, y el port TypeScript de
`tsmips64` ya cubre la mayor parte del pipeline, el ensamblador, la memoria, la
terminal y el worker. La comparación preliminar muestra que los ciclos e
instrucciones coinciden en los programas probados; las diferencias están en
detalles acotados y detectables.

La recomendación es:

1. **No empezar de cero.** Usar `tsmips64/web/src/core` como base del motor
   TypeScript, no su interfaz.
2. **Usar QtMips64 como fuente de verdad.** Compilar su core como oráculo nativo
   y generar trazas de referencia para pruebas diferenciales.
3. **Construir una interfaz nueva**, inspirada en Vonsim, con React + TypeScript +
   Vite + Tailwind + CodeMirror 6.
4. **Adoptar AGPL-3.0** como licencia del proyecto, que es la más restrictiva
   de las fuentes (Vonsim) y permite reutilizar todo el código Apache-2.0 de
   QtMips64/tsmips64. La UI de Vonsim sigue siendo una referencia visual; su
   motor y su interfaz están acoplados al 8088, así que no conviene copiarlos
   enteros, pero se pueden reutilizar piezas genéricas si aportan valor.

**Esfuerzo estimado:** 8 a 12 semanas de una persona con dedicación completa para
llegar a una versión 1.0 con paridad funcional razonable. Un MVP presentable
(editor, ejecución, paneles principales, terminal, configuración, deploy estático)
es alcanzable en 4 a 6 semanas.

**Riesgo global:** medio. El riesgo principal no es el pipeline, que ya está
portado, sino la paridad fina del ensamblador, los errores fatales, la máquina del
tiempo y la calidad de la UI.

---

## 2. Método del relevamiento

Se relevaron los tres repositorios:

- `QtMips64/`: simulador C++/Qt6 de referencia, con motor portable y tests.
- `tsmips64/`: port TypeScript de WinMIPS64 1.60, con motor nativo, worker,
  frontend React, CLI y trazas golden.
- `vonsim/`: simulador 8088-like, usado como referencia de lenguaje visual y
  arquitectura de aplicación web.

Se hicieron verificaciones concretas:

| Verificación | Resultado |
|---|---|
| Build y tests de QtMips64 | `ctest`: 3/3 suites verdes |
| Tests de `tsmips64` | 235 tests verdes (Vitest) |
| Trazas golden de `tsmips64` | 196 casos |
| Build web de `tsmips64` | OK; `index` 1.10 MB (317 KB gzip), worker 71.6 KB |
| Comparación de ciclos/instrucciones | Coinciden en los ejemplos comparados |
| Comparación de atascos estructurales | Diferencias conocidas (ver §6) |
| Errores fatales | `tsmips64` no detiene la simulación igual que QtMips64 (ver §6) |
| Rendimiento | ~141.000 ciclos/s en Node para un bucle de 1.000.000 de ciclos |

---

## 3. Inventario de QtMips64

### 3.1 Motor

`QtMips64/src/core/` tiene **7.301 líneas** C++ y **no incluye headers de Qt**.
Es un motor portable con tipos de ancho fijo (`uint8_t`, `uint32_t`, `uint64_t`),
pensado explícitamente para separar simulación de interfaz.

Módulos principales:

| Archivo / grupo | Responsabilidad |
|---|---|
| `types.h` | Tipos, estados, pipeline, registros, instrucciones, constantes |
| `pipeline*.cpp` | Pipeline de 5 etapas + unidades FP ADD/MUL/DIV |
| `assembler.*`, `lexer.*`, `parser.*`, `syntax.*` | Ensamblador de dos pasadas, parser con diagnóstico por línea/columna |
| `memory.*` | Memoria de código/datos, estadísticas de escritura, pantalla 50×50 |
| `terminal.*` | Terminal MMIO, teclado, métricas, gráficos |
| `machine.*` | CPU + pipeline + memoria + terminal |
| `history.*` | Historial por instrucción/ciclo para el gráfico de ciclos |
| `simulation_stats.*` | Contadores de ciclos, instrucciones, CPI y atascos |
| `event_log.*` | Bitácora acotada de eventos |
| `run_controller.*` | Ejecución por ciclo, eventos, detección de errores fatales |
| `simulator.*` | Fachada de carga, reset, step, snapshots, time travel |
| `program_loader.*` | Carga de archivos/texto y manejo de errores |

Fortalezas del motor:

- Sin dependencias de Qt/MFC.
- Tests de componentes, integración y referencia.
- Manejo de errores fatales bien definido.
- Soporte de delay slot, BTB, forwarding, latencias FP.
- Terminal con E/S mapeada en memoria y pantalla gráfica.
- Snapshots de máquina del tiempo.
- Parser propio con etiquetas locales y validación de `.global`.

### 3.2 Interfaz

`QtMips64/src/ui/` tiene **4.666 líneas**. Usa Qt Widgets, `QDockWidget`,
perspectivas y vistas dibujadas a mano.

Funcionalidad de UI:

- Editor integrado con resaltado, números de línea, validación en vivo y
  breakpoints.
- Vista de código ensamblado con direcciones, código máquina y colores de etapa.
- Registros enteros y FP, con edición y resaltado de fuente.
- Memoria de datos editable.
- Estadísticas, pipeline esquemático, gráfico de ciclos.
- Terminal de texto, entrada por teclado y pantalla gráfica 50×50.
- Bitácora de eventos filtrable.
- Máquina del tiempo con retroceso/avance y slider.
- Vistas vinculadas: seleccionar instrucción, registro o evento resalta el resto.
- Perspectivas: Edición, Simulación, Pipeline, E/S, Completa.
- Persistencia de layout y configuración.
- i18n inglés/español.

### 3.3 Tests y documentación

- `qtmips64_core`: integración del simulador.
- `qtmips64_components`: memoria, assembler, terminal, stats, history, pipeline.
- `qtmips64_reference`: 18 casos contra el pipeline oficial de WinMIPS64.
- Documentación amplia en `docs/`: manual, referencia de ISA, pipeline, E/S,
  tutoriales, diferencias con WinMIPS64, guía de estilo.
- Ejemplos en `examples/`: 15 programas (hola, suma, factorial, gcd, ordenar,
  hazards, FP, terminal, Tux, etc.).

---

## 4. Inventario de `tsmips64`

### 4.1 Motor TypeScript

`tsmips64/web/src/core/` tiene **6.921 líneas** TypeScript, sin dependencias de
Node en el camino del navegador. Corre dentro de un Web Worker.

| Archivo | Líneas | Rol |
|---|---:|---|
| `pipeline.ts` | 1.607 | Pipeline de 5 etapas, hazards, forwarding, FP |
| `asm.ts` | 999 | Ensamblador de dos pasadas, directivas, símbolos |
| `sim.ts` | 813 | Orquestador: carga, step, run, I/O, snapshots de UI |
| `utils.ts` | 813 | Utilidades del ensamblador, parseo, registros |
| `types.ts` | 472 | Tipos y constantes |
| `view.ts` | 459 | Vistas serializables para la UI |
| `int64.ts` | 439 | Aritmética de 64 bits con `BigInt` |
| `history.ts` | 365 | Historial de ciclos |
| `trace.ts` | 196 | Generador de trazas golden |
| `memory.ts` | 121 | Memoria y empaquetado |

Fortalezas:

- Port fiel de WinMIPS64 1.60, con *quirks* documentados.
- 196 trazas golden byte a byte contra el oráculo C++ original.
- CLI (`wmips`) para ejecutar y generar trazas.
- Worker con protocolo tipado y ejecución por lotes.
- Snapshot serializable para la UI.
- Manejo de terminal, teclado, gráficos, memoria y estadísticas.
- Tests unitarios y de integración.

Limitaciones relevantes para WebMIPS64:

- **No tiene máquina del tiempo** (no hay `stepBack`/snapshots de estado).
- **No tiene bitácora de eventos acumulada**; solo mensajes del último ciclo.
- **No tiene vista de instrucciones** ni productor de registro.
- **No tiene perspectivas**; solo layout persistido de dockview.
- **No tiene vistas vinculadas** entre código, registros, memoria, ciclos y eventos.
- **La UI es estilo WinMIPS64**, no estilo Vonsim.
- **El ensamblador es el del upstream**, con diferencias respecto de QtMips64
  (etiquetas locales, `.global`, diagnóstico).
- **Semántica de errores fatales incompleta** respecto de QtMips64.
- **Conteo de atascos estructurales distinto** (ver §6).

### 4.2 Frontend

`tsmips64/web/src/frontend/` tiene **4.413 líneas** React/TS/CSS.

- React 19 + Vite 8.
- `dockview-react` para paneles acoplables.
- Zustand para estado.
- CodeMirror 6 para el editor.
- i18next para inglés/español.
- Paneles: editor, código, registros, datos, estadísticas, pipeline, ciclos,
  terminal.
- Terminal con canvas 50×50.
- Persistencia de layout, tema y configuración en `localStorage`.
- Build estático apto para GitHub Pages/Docker.

### 4.3 Oráculo y verificación

- `tools/oracle/` compila el C++ original con un shim de MFC.
- `testdata/golden/` tiene 196 trazas: 39 programas × 5 configuraciones + un caso
  de error. Además, el test agrega un caso de E/S del oráculo
  (`tools/oracle/tests/io.s`).
- `web/src/core/golden.test.ts` exige igualdad byte a byte.
- `make e2e` levanta Docker y corre Vitest + Playwright.

Esta infraestructura es muy valiosa: se puede adaptar para comparar contra el
core de QtMips64 en lugar de (o además de) el upstream.

---

## 5. Inventario de Vonsim

### 5.1 Qué aporta como referencia

Vonsim es un simulador 8088-like, AGPL-3.0, con una UI web muy cuidada. No es
reutilizable como motor (otra arquitectura, otro ISA, otro modelo de E/S), pero
sí como referencia de:

- composición general: header con controles, editor a la izquierda, máquina a la
  derecha, footer;
- lenguaje visual: fondo `stone`, tarjetas redondeadas, bordes suaves, acento
  verde `mantis`, tipografías Chivo + JetBrains Mono;
- modo claro/oscuro y persistencia de preferencias;
- editor CodeMirror 6 con lint, números de línea, fuente ajustable;
- panel de configuración lateral;
- selector de ejemplos;
- PWA instalable y offline;
- layout responsive con tabs en móvil;
- arquitectura monorepo con `packages/assembler`, `packages/simulator`,
  `packages/app`.

### 5.2 Stack de Vonsim

- React 19, Vite 7, TypeScript 5.9.
- Tailwind CSS 4.
- CodeMirror 6.
- Jotai, Radix/Base UI, `react-resizable-panels`.
- `vite-plugin-pwa`.
- pnpm + Turborepo.
- Tests con Vitest; lint con ESLint.

### 5.3 Licencia

Vonsim es **AGPL-3.0**. Copiar código de Vonsim obligaría a que WebMIPS64 sea
AGPL y a publicar el código fuente completo. Si solo se toma inspiración visual
(paleta, disposición, tipografía, estilo de componentes) y se implementa con
código propio, no hay obligación de AGPL. **Recomendación: no copiar archivos de
Vonsim; usar el sitio y el código solo como referencia.**

---

## 6. Comparación QtMips64 vs `tsmips64`

### 6.1 Paridad observada

Se ejecutaron los mismos programas con ambos motores y configuración por defecto.
En los casos comparados, **ciclos e instrucciones coinciden**. También coinciden
RAW/WAW/WAR y branch taken/misprediction en los ejemplos probados.

Ejemplos:

| Programa | QtMips64 (referencia) | `tsmips64` | Coincide |
|---|---:|---:|---|
| `impares.s` | 62 ciclos, 37 instr. | 62, 37 | Sí |
| `factorial.s` | 8.916, 8.278 | 8.916, 8.278 | Sí |
| `gcd.s` | 45.507, 28.474 | 45.507, 28.474 | Sí |
| `war.s` | 16, 4 | 16, 4 | Sí |
| `stall.s` | 13, 5 | 13, 5 | Sí |
| `ilp.s` | 83, 60 | 83, 60 | Sí |
| `daxpy.s` | 196, 83 | 196, 83 | Sí |

Esto confirma que el pipeline TypeScript es una base sólida.

### 6.2 Diferencias detectadas

#### a) Atascos estructurales

`tsmips64` cuenta un `STALLED` en ID como estructural. QtMips64 sigue el
comportamiento oficial: no lo cuenta como estructural; solo cuenta `STALLED` en
EX, DIV, MUL y ADD cuando `MEM != RAW`.

Evidencia:

| Programa | Estructurales QtMips64 | Estructurales `tsmips64` |
|---|---:|---:|
| `impares.s` | 0 | 5 |
| `ilp.s` | 12 | 24 |
| `daxpy.s` | 10 | 40 |
| `loaduse.s` | 0 | 1 |
| `fp_store.s` | 1 | 4 |

Es una diferencia acotada y fácil de corregir en `sim.ts`/`history.ts`.

#### b) Errores fatales

QtMips64 detiene la simulación ante:

- dirección de código o datos inválida;
- acceso desalineado;
- overflow entero;
- división entera por cero (`UNPREDICTABLE`);
- transferencia de control en delay slot (`UNPREDICTABLE`).

`tsmips64` no detiene la simulación en varios de esos casos; sigue ejecutando y
solo reporta un mensaje. Ejemplo con `ddiv` por cero: QtMips64 termina en el
ciclo 5 con 1 instrucción; `tsmips64` sigue hasta el `halt` en 30 ciclos.

Esto es importante para la experiencia educativa: un error fatal debe detener y
descartar el commit de la instrucción. Hay que portar `isFatalStatus` y la
semántica de `RunController::oneCycle`.

#### c) Delay slot y `jal`/`jalr`

QtMips64:

- detecta transferencia de control dentro de un delay slot y la trata como
  `UNPREDICTABLE`;
- con delay slot activo, el link de `jal`/`jalr` apunta a `PC+8`; sin delay slot,
  a `PC+4`.

`tsmips64` no detecta la transferencia de control en delay slot y usa el `NPC`
del pipeline (`PC+4`) para el link. Hay que alinear ambos comportamientos.

#### d) División entera por cero

QtMips64 usa `UnpredictableDivision` para `ddiv`/`ddivu` por cero (fatal) y
`DivideByZero` para `div.d` por cero (evento IEEE, no fatal). `tsmips64` usa
`DIVIDE_BY_ZERO` para ambos. Hay que separar los estados y el tratamiento.

#### e) Ensamblador y parser

QtMips64 tiene parser propio con:

- etiquetas locales que empiezan con `.`, con ámbito por etiqueta global;
- diagnóstico por línea y columna;
- `.global` que no cambia de sección y valida que el símbolo exista;
- `.code` como alias de `.text`;
- `.org` en código y datos;
- mensajes y validaciones más estrictas.

`tsmips64` hereda el ensamblador del upstream:

- no tiene etiquetas locales;
- `.global` se comporta como `.data` (cambia de sección), lo cual es un bug
  respecto de QtMips64;
- los errores son códigos con línea, sin columna;
- algunas validaciones y mensajes difieren.

No es un bloqueo, pero es el trabajo más delicado para lograr paridad. Se puede
portar el parser de QtMips64 (`lexer.cpp`, `syntax.cpp`, `parser.cpp`) a TS y
reutilizar de `tsmips64` la codificación de instrucciones, las expresiones y la
memoria.

#### f) Funciones de UI ausentes en `tsmips64`

- Máquina del tiempo.
- Bitácora de eventos.
- Vistas vinculadas.
- Productor de registro.
- Perspectivas.
- Editor con validación en vivo equivalente (tiene lint, pero no la misma
  semántica).
- Vista de instrucciones.

Todas son implementables sobre el snapshot y el worker actuales.

---

## 7. Factibilidad técnica en navegador

### 7.1 Lo que ya funciona

`tsmips64` demuestra que el motor TypeScript corre en un Web Worker, que el
frontend es estático y que se puede desplegar en GitHub Pages o Docker sin
backend. No hace falta WebAssembly ni servidor.

### 7.2 Rendimiento

Medición en Node (incluye arranque del proceso):

- `gcd.s` (45.507 ciclos): 0.44 s.
- bucle de 1.000.000 de ciclos: 7.09 s, ~141.000 ciclos/s, ~98 MB de RSS.

En el navegador el rendimiento será similar o algo menor. Para F4 (ejecutar
hasta halt/breakpoint) conviene:

- ejecutar en lotes dentro del worker;
- ceder al event loop entre lotes para permitir Detener;
- no enviar un snapshot completo al UI en cada ciclo;
- actualizar la UI a 30–60 fps como máximo.

Para programas educativos típicos (miles a decenas de miles de ciclos) el
rendimiento es más que suficiente. Si se detectan cuellos de botella, se puede
optimizar el uso de `BigInt` en las rutas calientes, pero no es un requisito
inicial.

### 7.3 Memoria y máquina del tiempo

Un snapshot de estado completo ronda las decenas de KB. QtMips64 estima
25–35 KB por snapshot sin el historial completo, y limita a 1.000 snapshots
(~25–35 MB). En TypeScript, con arrays tipados y sin serializar a JSON, el orden
de magnitud es similar. Es viable mantener los snapshots en el worker y enviar
al UI solo el snapshot solicitado.

### 7.4 Archivos y persistencia

- Apertura/guardado con File System Access API en Chromium.
- Fallback con `<input type="file">` y descarga para otros navegadores.
- Persistencia de preferencias, layout y último programa en `localStorage` /
  IndexedDB.
- Ejemplos servidos como JSON estático generado en el build.

### 7.5 Terminal y gráficos

- Terminal de texto: DOM.
- Entrada por teclado: input controlado y envío de caracteres/líneas al worker.
- Pantalla gráfica 50×50: `<canvas>` con `ImageData`, como ya hace `tsmips64`.
- Sin necesidad de plugins ni permisos especiales.

### 7.6 Despliegue

- Build estático con Vite.
- GitHub Pages, Netlify, Cloudflare Pages o Docker.
- PWA con `vite-plugin-pwa` para uso offline.
- Sin backend obligatorio.

**Conclusión técnica: no hay bloqueos.**

---

## 8. Riesgos y mitigaciones

| Riesgo | Probabilidad | Impacto | Mitigación |
|---|---|---|---|
| Divergencia fina del ensamblador | Alta | Medio | Portar parser de QtMips64; corpus de programas; tests diferenciales |
| Divergencia del pipeline en casos borde | Media | Alto | Trazas golden generadas desde QtMips64; comparación por ciclo |
| Errores fatales mal implementados | Media | Alto | Portar `isFatalStatus` y tests específicos |
| Máquina del tiempo costosa o incompleta | Media | Medio | Snapshots binarios en worker, límite configurable, tests de restore |
| UI con demasiados paneles y complejidad | Media | Medio | Perspectivas, paneles colapsables, layout responsive, MVP por fases |
| Rendimiento en bucles largos | Media | Bajo/Medio | Lotes, throttling de UI, optimización de `BigInt` si hace falta |
| Dispositivos de gama media | Alta | Alto | Presupuesto conservador, code splitting, topes de historial/snapshots, pruebas en Android de gama media |
| Licencia AGPL de Vonsim | Baja si no se copia código | Alto | Inspiración visual, código propio, revisión legal |
| Licencia del fork de Andoni | Media | Alto | Confirmar autoría/permiso; conservar NOTICE y atribuciones |
| Deriva entre QtMips64 y WebMIPS64 | Alta a largo plazo | Medio | Oráculo C++ y suite de paridad en CI |
| Accesibilidad | Media | Medio | Navegación por teclado, contraste, ARIA, tests con axe |

---

## 9. Licencias y propiedad intelectual

**Decisión del proyecto (2026-12-02):** WebMIPS64 se distribuye bajo
**GNU Affero General Public License v3.0**. Es la licencia más restrictiva de
las fuentes usadas (Vonsim) y es compatible con el código Apache-2.0 de
QtMips64, tsmips64 y WinMIPS64. El proyecto será software libre y se publicará
en GitHub.

### QtMips64

- Apache License 2.0 (`LICENSE`, `NOTICE`).
- Deriva de WinMIPS64 (Mike Scott, Apache 2.0) y del fork de Andoni Zubimendi.
- El fork de Andoni **no declara licencia** en su repositorio. `tsmips64` ya
  advierte sobre esto. Si WebMIPS64 es continuado por el mismo autor, el riesgo
  es bajo; si lo continúa otra persona, conviene obtener permiso explícito o
  reimplementar esas contribuciones.

### `tsmips64`

- Apache License 2.0, con `NOTICE` que atribuye a WinMIPS64 y al fork de Andoni.
- Se puede reutilizar manteniendo avisos, licencia y marcas de modificación.

### Vonsim

- AGPL-3.0, la misma licencia elegida para WebMIPS64.
- Es legalmente posible reutilizar código de Vonsim; aun así, su motor y su UI
  están acoplados al 8088, por lo que se recomienda usarlo como referencia
  visual y reutilizar solo piezas genéricas (por ejemplo, utilidades de UI) si
  aportan valor.
- Fonts: Chivo y JetBrains Mono son OFL; Lucide es ISC; Tailwind es MIT.

### Ejemplos y documentación

- Los ejemplos y documentos de WinMIPS64 son Apache 2.0.
- Los documentos propios de QtMips64 son Apache 2.0.
- Mantener `NOTICE`, atribuciones y avisos de modificación en archivos derivados.

---

## 10. Arquitectura propuesta para WebMIPS64

### 10.1 Estructura de repositorio

```
webmips/
├── package.json                 # pnpm workspace
├── pnpm-workspace.yaml
├── packages/
│   ├── core/                    # motor TypeScript puro (sin DOM)
│   │   ├── src/
│   │   │   ├── types.ts
│   │   │   ├── int64.ts
│   │   │   ├── memory.ts
│   │   │   ├── assembler/
│   │   │   │   ├── lexer.ts
│   │   │   │   ├── parser.ts
│   │   │   │   ├── syntax.ts
│   │   │   │   └── encoder.ts
│   │   │   ├── pipeline/
│   │   │   │   ├── stages.ts
│   │   │   │   ├── hazards.ts
│   │   │   │   └── units.ts
│   │   │   ├── machine.ts
│   │   │   ├── terminal.ts
│   │   │   ├── history.ts
│   │   │   ├── stats.ts
│   │   │   ├── events.ts
│   │   │   ├── snapshot.ts
│   │   │   └── sim.ts
│   │   └── test/
│   ├── app/                     # React + Vite + Tailwind
│   │   ├── src/
│   │   │   ├── components/
│   │   │   ├── panels/
│   │   │   ├── editor/
│   │   │   ├── state/
│   │   │   ├── sim/             # worker client
│   │   │   ├── i18n/
│   │   │   └── styles/
│   │   └── public/
│   └── cli/                     # opcional: run/trace para tests y docentes
├── tools/
│   └── oracle/                  # C++ que linkea qtmips64_core y emite trazas
├── testdata/
│   ├── programs/
│   └── golden/
├── docs/
└── .github/workflows/
```

### 10.2 Flujo de datos

```
UI (React)  ── comandos ──▶  Web Worker (core)
   ▲                              │
   └──── snapshots/eventos ◀──────┘
```

- El worker es la única fuente de verdad del estado simulado.
- La UI envía comandos: `load`, `assemble`, `step`, `stepN`, `run`, `stop`,
  `reset`, `setConfig`, `setReg`, `setMem`, `toggleBreakpoint`, `input`,
  `gotoCycle`, `stepBack`, `stepForward`.
- El worker responde con snapshots compactos y, cuando corresponde, con eventos
  nuevos.
- Las operaciones largas (`run`) se ejecutan en lotes y se puede cancelar.
- Los datos grandes (memoria, pantalla) se transfieren con `ArrayBuffer`/
  `Transferable` o se piden bajo demanda.

### 10.3 API del worker (borrador)

```ts
interface EngineApi {
  boot(): void;
  load(source: string, fileName?: string): LoadResult;
  assemble(source: string): AsmResult;
  setConfig(config: Config): void;
  reset(full: boolean): void;
  step(): StepResult;
  stepN(n: number): StepResult;
  runTo(maxCycles: number): RunResult;
  stop(): void;
  toggleBreakpoint(addr: number): void;
  setRegister(index: number, value: bigint): void;
  setMemory(addr: number, value: bigint): void;
  sendInput(text: string): void;
  snapshot(): Snapshot;
  stepBack(): Snapshot;
  stepForward(): Snapshot;
  gotoCycle(cycle: number): Snapshot;
  eventLog(): EventLogEntry[];
  program(): ProgramView;
}
```

---

## 11. UI/UX propuesta inspirada en Vonsim

### 11.1 Lenguaje visual

- Tipografía sans: **Chivo**; mono: **JetBrains Mono**.
- Paleta base: `stone` para fondos y bordes; **mantis** como acento primario;
  rojo para errores; ámbar para advertencias.
- Tarjetas con bordes de 1 px, esquinas redondeadas (8–12 px), sombras muy
  suaves y separación de 8 px.
- Modo claro/oscuro y detección de preferencia del sistema.
- Iconografía Lucide.
- Estados vacíos claros y textos breves.

### 11.2 Composición de escritorio

```
┌─────────────────────────────────────────────────────────────┐
│ Header: WebMIPS64   [Step] [Run] [Stop]   [Ejemplos] [⚙]  │
├───────────────────────────────┬─────────────────────────────┤
│ Editor / Código               │ Pipeline / Ciclos           │
│ (tabs, CodeMirror)            │                             │
│                               ├──────────────┬──────────────┤
│                               │ Registros    │ Memoria      │
│                               ├──────────────┴──────────────┤
│                               │ Terminal / Eventos / Stats  │
├───────────────────────────────┴─────────────────────────────┤
│ Status bar: estado · ciclo · PC · CPI · historial           │
└─────────────────────────────────────────────────────────────┘
```

- Paneles redimensionables con `react-resizable-panels`.
- Tabs para agrupar vistas relacionadas.
- Perspectivas: **Edición**, **Simulación**, **Pipeline**, **E/S**, **Completa**.
- Menú de vistas para mostrar/ocultar paneles.
- Persistencia del layout por perspectiva.

### 11.3 Header y controles

- Logo/nombre a la izquierda.
- Controles centrales tipo Vonsim: paso, multi-paso, ejecutar, detener, con
  atajos F7/F8/F4/F5 visibles.
- Botones secundarios: abrir, guardar, ensamblar, reset, recargar.
- Derecha: ejemplos, documentación, configuración, tema, idioma.

### 11.4 Editor

- CodeMirror 6 con resaltado MIPS64.
- Números de línea y gutter de breakpoints.
- Lint con diagnósticos del ensamblador, subrayado y tooltip.
- Línea activa y resaltado de la instrucción actual.
- Validación al escribir (debounce corto) y al ensamblar.
- Barra inferior con posición, errores/advertencias y estado de modificación.
- Abrir/guardar con File System Access API y fallback.
- Arrastrar y soltar archivos `.s`/`.asm`.

### 11.5 Paneles

- **Código**: direcciones, palabra de código, mnemónico, breakpoints, colores de
  etapa, seguimiento del PC.
- **Registros**: R0–R31 y F0–F31, valores hex/dec, fuente (EX/MEM/WB), edición,
  resaltado de productor.
- **Memoria**: palabras de 64 bits, hex/dec/double, etiquetas, solo escritas.
- **Estadísticas**: ciclos, instrucciones, CPI, atascos, branch stalls.
- **Pipeline**: diagrama esquemático con IF/ID/EX/ADD/MUL/DIV/MEM/WB.
- **Ciclos**: grilla virtualizada por instrucción y ciclo, con RAW/WAW/WAR/BTS/
  BMS/structural.
- **Terminal**: texto, entrada por teclado, pantalla 50×50.
- **Eventos**: tabla filtrable con ciclo, tipo, unidad, registro, detalle;
  doble clic para saltar al ciclo/instrucción.
- **Instrucciones** (opcional): lista de instrucciones ejecutadas.

### 11.6 Máquina del tiempo

- Botones retroceder/avanzar (`Shift+F7`/`Shift+F8`).
- Slider de historial en la barra de estado.
- Indicador `Historial: actual/último`.
- Al retroceder y ejecutar un paso nuevo, se descarta el futuro.
- Límite configurable (por ejemplo 1.000 snapshots).
- Restauración de CPU, pipeline, memoria, pantalla, terminal, estadísticas,
  historial y eventos hasta el ciclo.

### 11.7 Responsive y móvil

El soporte móvil es un requisito de primera clase. El diseño detallado está en
[`MOVIL.md`](MOVIL.md) y los presupuestos de rendimiento para gama media en
[`RENDIMIENTO.md`](RENDIMIENTO.md).

Supuesto principal: la mayoría de los estudiantes usa Android de gama media,
con 3–4 GB de RAM y conectividad limitada; no se asume gama alta. El orden de
implementación y las pruebas es **mobile-first**, con un perfil conservador
para equipos de 2 GB o modo ahorro de datos.

- Escritorio: layout completo con paneles.
- Tablet: dos columnas; paneles inferiores colapsables.
- Móvil: bottom navigation con **Editor / Código / Máquina / Terminal /
  Ajustes**, como Vonsim.
- Controles táctiles, fuentes ajustables y safe areas.
- Worker obligatorio para que la UI no se bloquee.
- Snapshots e historial con topes adaptativos según el dispositivo.
- Terminal con teclado virtual y `visualViewport`.
- Pruebas en Pixel, iPhone y tablet con Playwright, más pruebas manuales en
  dispositivos de gama media.

### 11.8 PWA y offline

- Instalable.
- Cachea el shell y los ejemplos.
- Funciona sin conexión.
- Actualización con aviso al usuario.

---

## 12. Plan de trabajo propuesto

### Fase 0 — Fundaciones (3–5 días)

- Crear workspace pnpm, `packages/core`, `packages/app`, `packages/cli`.
- Configurar TypeScript estricto, ESLint, Prettier, Vitest, Playwright.
- CI de lint/test/build.
- Licencia AGPL-3.0, NOTICE y atribuciones.
- Documento de arquitectura y contratos.
- Presupuesto de rendimiento y target de navegadores (`RENDIMIENTO.md`).

### Fase 1 — Motor y paridad (2–3 semanas)

- Copiar/adaptar el core de `tsmips64`.
- Portar diferencias de QtMips64:
  - errores fatales;
  - conteo de estructurales;
  - delay slot y `jal`/`jalr`;
  - división entera por cero;
  - parser con etiquetas locales, `.global`, `.org`, `.code`;
  - diagnósticos con línea/columna.
- Construir el oráculo C++ (`tools/oracle`) contra `qtmips64_core`.
- Generar trazas golden desde QtMips64.
- Tests diferenciales byte a byte o campo a campo.
- Tests unitarios del assembler y del pipeline.

### Fase 2 — Worker y estado (completada)

- Protocolo worker tipado.
- Host testeable, worker y cliente Promise-based.
- Ejecución por lotes y cancelación entre lotes.
- Snapshots livianos para móvil (sin memoria/historial completo).
- API de programa, registros, memoria y terminal.
- Perfil conservador: lotes más chicos según `deviceMemory` y
  `hardwareConcurrency`.
- Pendiente para la UI: máquina del tiempo y bitácora de eventos acumulada.

### Fase 3 — Shell y editor (1,5–2 semanas)

- Layout mobile-first inspirado en Vonsim.
- Bottom navigation en móvil; paneles redimensionables en escritorio.
- Header, controles, barra de estado.
- Tema claro/oscuro, tipografías, tokens.
- CodeMirror 6 con lenguaje MIPS64, lint, breakpoints.
- Carga diferida del editor y de los paneles pesados.
- Abrir/guardar/arrastrar archivos con fallback para iOS.
- Ejemplos y configuración.

### Fase 4 — Paneles (2–3 semanas)

- Código, registros, memoria, estadísticas.
- Pipeline y ciclos.
- Terminal y gráficos.
- Eventos.
- Vistas vinculadas y productor de registro.
- Perspectivas y persistencia de layout.

### Fase 5 — Calidad y despliegue (1–2 semanas)

- i18n en/es completa.
- Accesibilidad.
- PWA.
- Tests E2E.
- Documentación de usuario.
- Deploy en GitHub Pages.
- Pruebas cross-browser.
- Lighthouse mobile y prueba real en Android de gama media (referencia: Poco
  X4 Pro 5G) más un equipo de 2 GB para el perfil conservador.

### Fase 6 — Endurecimiento (1 semana)

- Paridad amplia con QtMips64.
- Optimización de rendimiento en gama media (incluido `BigInt` si hace falta).
- Corrección de bugs.
- Release 1.0.

**Total:** 8–12 semanas a tiempo completo; 3–4 meses a tiempo parcial.

---

## 13. Estrategia de verificación

### 13.1 Oráculo C++

Agregar a `tools/oracle` un ejecutable que linkee `qtmips64_core` y emita, por
ciclo:

- PC, estado de CPU;
- registros y `wreg`;
- pipeline (IF/ID/EX/ADD/MUL/DIV/MEM/WB);
- estadísticas;
- terminal y pantalla (hash);
- memoria (hash);
- eventos.

El mismo formato debe poder emitirlo el motor TypeScript. La comparación puede
ser byte a byte para las partes estables y campo a campo para lo que incluya
presentación.

### 13.2 Suites

- **Unitarias**: assembler, lexer, parser, int64, memoria, terminal, stats,
  history.
- **Integración**: programas completos, E/S, FP, hazards, resets, breakpoints,
  configuración.
- **Diferenciales**: QtMips64 vs TypeScript, con corpus de `examples/` y casos
  borde.
- **E2E**: Playwright sobre la app real: cargar ejemplo, ensamblar, step, run,
  breakpoint, time travel, terminal, tema, idioma, abrir/guardar.
- **Accesibilidad**: axe en las vistas principales.
- **Rendimiento**: benchmark de 10k/100k/1M ciclos.

### 13.3 Corpus

- Ejemplos de QtMips64.
- Programas de `tsmips64/testdata/programs`.
- Casos borde:
  - `.global`;
  - etiquetas locales repetidas;
  - `.org` y `.code`;
  - delay slot con branch/jump;
  - `jal`/`jalr` con y sin delay slot;
  - `ddiv`/`ddivu` por cero;
  - overflow entero;
  - acceso desalineado;
  - memoria no inicializada;
  - FP div by zero;
  - terminal funciones 1–9;
  - gráficos 50×50.

---

## 14. Decisiones tomadas y pendientes

### Tomadas

1. **Licencia:** AGPL-3.0, software libre, repositorio público en GitHub.
2. **Continuidad:** QtMips64 y tsmips64 son proyectos del mismo autor, así que
   WebMIPS64 puede derivar de ambos sin un conflicto de autoría.
3. **Estilo visual:** VonSim, porque ambos simuladores se usan en la misma
   cátedra y conviene que los alumnos encuentren un entorno familiar.
4. **Alcance inicial:** empezar por el core del simulador y su verificación,
   sin apuro por tener un producto completo.
5. **Verificación:** oráculo C++ sobre QtMips64 + trazas golden + comparación
   diferencial con el motor TypeScript.

### Pendientes

1. **Stack de layout.** ¿Dockview (más potente, más IDE) o
   `react-resizable-panels` + tabs (más VonSim, más simple)? Recomendación:
   empezar con resizable panels y perspectivas; evaluar dockview si se necesita
   docking libre.
2. **Alcance del MVP.** Recomendación: motor + verificación, luego editor,
   ejecución, código, registros, memoria, stats, pipeline, ciclos, terminal,
   configuración y ejemplos; time travel y eventos en v1.0.
3. **Idiomas.** Inglés/español desde el inicio; estructura preparada para más.
4. **Documentación.** ¿Reutilizar y adaptar el sitio MkDocs de QtMips64 o migrar
   a VitePress/Astro? Recomendación: VitePress/Astro para integrar con el sitio
   web y mantener búsqueda/SEO.
5. **Persistencia.** `localStorage` para preferencias; IndexedDB para programas
   recientes y snapshots si hace falta.

---

## 15. Conclusión

El port es **técnicamente factible y recomendable**. La existencia de
`tsmips64` reduce el trabajo de motor de meses a semanas, y QtMips64 ofrece un
oráculo nativo y una especificación de comportamiento con tests. La interfaz
está al nivel de una reescritura, pero es una reescritura acotada y con una guía
visual clara (Vonsim).

El camino más seguro es:

1. congelar el comportamiento de QtMips64 con trazas;
2. adaptar el motor TypeScript hasta que coincida;
3. construir la UI nueva sobre un worker estable;
4. agregar time travel, eventos y vistas vinculadas;
5. desplegar como PWA estática.

Con ese plan, WebMIPS64 puede quedar como la versión principal para alumnos sin
depender de Qt, WebAssembly ni instalación local.

---

## 16. Estado de implementación (2026-12-02)

El plan se puso en marcha:

- oráculo C++ compilando contra `QtMips64/src/core`;
- corpus de **91 casos** con **67/67 instrucciones** y **14/14 directivas**;
- trazas golden generadas y comprimidas de forma determinista;
- core TypeScript en `packages/core/` con **91/91 casos de paridad**;
- worker, host, protocolo y cliente Promise-based;
- ejecución por lotes con cancelación y lotes adaptados a móvil;
- primera app mobile-first en `packages/app/` con editor CodeMirror 6 (cargado
  en un chunk aparte), ensamblado, ejecución/paso/detención, código con
  breakpoints, registros, memoria, ciclos y pipeline alineados, estadísticas,
  eventos, máquina del tiempo y terminal gráfica 50×50;
- tests de Vitest y comandos `npm run golden:check`, `npm test`,
  `npm run dev` y `npm run build:app`;
- licencia AGPL-3.0 y atribuciones en `NOTICE`.

El siguiente hito es el layout de escritorio con varias columnas, la PWA y la
prueba E2E en dispositivos reales. La máquina del tiempo y los eventos ya están
implementados.

---

## Anexo A — Comandos usados en el relevamiento

```sh
# QtMips64
cmake --build build -j4
ctest --test-dir build --output-on-failure

# tsmips64
cd tsmips64/web
npm install
npm test
npm run build:web
npm run build:node
node dist-node/cli.js run ../../QtMips64/examples/gcd.s
```

## Anexo B — Referencias internas

- `QtMips64/src/core/` — motor portable.
- `QtMips64/src/ui/` — interfaz Qt.
- `QtMips64/tests/` — tests y suite de referencia.
- `QtMips64/docs/` — manual, referencia, pipeline, E/S.
- `tsmips64/web/src/core/` — motor TypeScript.
- `tsmips64/web/src/frontend/` — frontend React.
- `tsmips64/tools/oracle/` — oráculo C++.
- `tsmips64/testdata/golden/` — trazas golden.
- `vonsim/app/src/` — referencia visual y de arquitectura.
- `vonsim/packages/` — separación assembler/simulator/app.
