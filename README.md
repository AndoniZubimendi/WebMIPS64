# WebMIPS64

Simulador educativo de MIPS64 para navegador, basado en el motor de
[QtMips64](../QtMips64/) y en el port TypeScript de
[tsmips64](../tsmips64/). La interfaz toma como referencia visual a
[Vonsim](https://vonsim.github.io/), usado también en la misma cátedra.

## Demo pública

Cuando GitHub Pages termine de desplegar:

**https://andonizubimendi.github.io/WebMIPS64/**

Se publica automáticamente desde `main` con GitHub Actions. El workflow CI
(typecheck, lint, tests, build y E2E) debe terminar en verde; recién entonces
`pages.yml` publica el build con base `/WebMIPS64/`.

## Capturas

| Escritorio (1280×800) | Mobile (390×844) | Landscape (844×390) |
|:---:|:---:|:---:|
| <img src="docs/capturas/desktop-ciclos.png" alt="Vista de escritorio con editor, ciclos, eventos y estadísticas" width="440"> | <img src="docs/capturas/mobile-ciclos.png" alt="Vista mobile con la grilla de ciclos" width="180"> | <img src="docs/capturas/landscape-ciclos.png" alt="Vista landscape con la grilla de ciclos" width="330"> |

### Pipeline

<img src="docs/capturas/desktop-pipeline.png" alt="Diagrama de pipeline en escritorio" width="640">

Las capturas se generan con `npm run docs:capturas` (levanta Vite y Chromium
automáticamente).

## Estado

- **Core TypeScript funcionando** en `packages/core/`.
- **Paridad 91/91** contra el oráculo de QtMips64.
- **67/67 instrucciones** y **14/14 directivas** cubiertas por el corpus.
- **Worker, protocolo y cliente** listos para la UI.
- **Primera app mobile-first** en `packages/app/`: editor CodeMirror 6 con
  resaltado de las instrucciones del cauce, ensamblado automático,
  ciclo/+N/final/detener, código con breakpoints, registros con solapas y filtro
  de usados, memoria, ciclos y
  pipeline alineados, estadísticas, eventos, máquina del tiempo y terminal
  gráfica.
- **Layout de escritorio** de 2–3 columnas con **paneles redimensionables**
  (los tamaños se guardan). La columna de salida alterna **Eventos/Terminal** y
  muestra un resumen de **Estadísticas** con acceso al detalle.
- **Panel de Ajustes** con arquitectura, latencias, memorias, +N ciclos,
  snapshots, tema, fuente y nombres de registros simbólicos o numéricos.
- **Mobile**: bottom navigation, layout compacto en landscape, controles
  táctiles ampliados y botón de pantalla completa cuando el navegador lo
  permite.
- **Archivos y compartir**: abrir `.s`/`.asm`, guardar/descargar, drag & drop,
  recordar el último programa y compartir con un diálogo que incluye URL
  comprimida, copiar enlace y QR para pasar el programa al celular, sin backend.
- **PWA/offline**: manifest instalable, service worker con precache del shell,
  worker, CSS, iconos y ejemplos, aviso de actualización y funcionamiento
  offline.
- **Máquina del tiempo optimizada**: snapshots copy-on-write, registros
  compactos y perfil conservador según `navigator.deviceMemory`/núcleos.
- **Ciclos como vista principal** de la máquina, con pipeline en una pestaña
  separada y resaltado de la columna del ciclo actual.
- **Terminal pulida**: limpieza de texto/gráficos (sin tocar la simulación),
  auto-scroll de salida y entrada móvil con borrado de carácter.
- **Interfaz en español e inglés**, seleccionable desde Ajustes y persistente.
- **Accesibilidad**: atajos F7/F8/F4/F5, foco visible, trampa de foco en
  Ajustes, contraste revisado y pruebas con axe en claro/oscuro.
- **Soporte móvil** definido como requisito de primera clase.
- **Calidad**: tests unitarios/integración, paridad golden 91/91, E2E con
  Playwright, CI y lint/formato con Biome.

Documentación:

- [Guía de uso para alumnos](docs/GUIA.md)
- [Accesibilidad: revisión manual y cobertura automatizada](docs/ACCESIBILIDAD.md)
- [Relevamiento y estudio de factibilidad](docs/RELEVAMIENTO.md)
- [Diseño de soporte móvil](docs/MOVIL.md)
- [Rendimiento y dispositivos de gama media](docs/RENDIMIENTO.md)
- [Publicación en GitHub Pages](docs/DEPLOY.md)
- [Backlog e ideas para discutir](docs/BACKLOG.md)
- [Cobertura del corpus de pruebas](testdata/COVERAGE.md)
- [Oráculo de comportamiento](tools/oracle/README.md)
- [Core TypeScript](packages/core/README.md)

## Estructura

```text
WebMIPS64/
├── packages/core/        motor TypeScript (ensamblador, pipeline, memoria, E/S)
├── packages/app/         app React/Vite mobile-first
├── e2e/                  tests end-to-end con Playwright
├── tools/
│   ├── oracle/           oráculo C++ sobre QtMips64/src/core
│   └── generate-golden.py generador de trazas
├── testdata/
│   ├── manifest.json     casos de verificación
│   ├── programs/         programas propios + ejemplos heredados
│   ├── inputs/           entradas para la terminal
│   └── golden/           trazas de referencia comprimidas
├── .github/workflows/    CI y deploy a GitHub Pages
├── biome.json            lint y formato
├── playwright.config.ts  configuración E2E
├── playwright.pwa.config.ts configuración E2E PWA/offline
└── docs/                 relevamiento y documentación de diseño
```

## Comandos

```sh
npm install

# Compilar el oráculo (requiere CMake, Ninja y un compilador C++20)
npm run oracle:build

# Generar o verificar las trazas golden
npm run golden
npm run golden:check

# Tests y tipos
npm test
npm run typecheck
npm run typecheck:app
npm run typecheck:e2e

# Lint y formato
npm run lint
npm run format
npm run format:check
npm run check

# E2E (instalar Chromium una vez si hace falta)
npx playwright install chromium
npm run test:e2e
npm run test:e2e:pwa   # build + preview + service worker/offline

# Benchmark de máquina del tiempo
npm run bench:time-travel
SNAPSHOT_CAP=2000 npm run bench:time-travel

# App de desarrollo (escucha en 0.0.0.0:5173)
npm run dev

# Build de producción y preview local (0.0.0.0:4173)
npm run build:app
npm run preview
```

## Estrategia

1. Reutilizar el motor TypeScript de `tsmips64` como base.
2. Usar el core C++ de QtMips64 como oráculo de comportamiento.
3. Portar el motor a TypeScript hasta que produzca las mismas trazas.
4. Construir una interfaz nueva con React, TypeScript y Vite, mobile-first,
   inspirada en Vonsim. CSS propio al inicio y CodeMirror 6 para el editor.
5. Desplegar como aplicación estática/PWA, sin backend.

## PWA

- Manifest y service worker generados con `vite-plugin-pwa`.
- Precache del shell, worker, CSS, iconos y ejemplos.
- Aviso de disponibilidad offline y de nueva versión.
- Instalación en Android/Chrome desde el menú del navegador.
- En iOS/Safari: Compartir → Añadir a pantalla de inicio.
- Probar offline con `npm run test:e2e:pwa` (build con base `/WebMIPS64/`).

## Atajos de teclado

| Tecla | Acción |
|---|---|
| `F7` | Ciclo |
| `F8` | +N ciclos |
| `F4` | Final |
| `F5` | Detener |
| `Shift+F7` | Ciclo anterior |
| `Shift+F8` | Ciclo siguiente |
| `Escape` | Cerrar Ajustes o detener la ejecución |

En algunos teclados hay que usar `Fn` para las teclas de función.

## Accesibilidad

- Atajos de teclado en desktop.
- Foco visible en controles.
- Trampa de foco y restauración al cerrar Ajustes.
- Contraste revisado en tema claro y oscuro.
- Pruebas con axe (`e2e/a11y.spec.ts`), sin violaciones críticas/serias,
  incluidas las vistas de Ciclos y Pipeline con datos reales.
- Regiones desplazables accesibles con teclado y nombre accesible.
- Objetivos táctiles ampliados en controles principales.
- Procedimiento de revisión con lector de pantalla y teclado externo en
  [`docs/ACCESIBILIDAD.md`](docs/ACCESIBILIDAD.md).

## Rendimiento

- Los snapshots comparten arrays sin cambios (pantalla, memoria, terminal,
  código) y compactan registros en `BigUint64Array`/`Uint8Array`.
- El límite de snapshots se recomienda automáticamente:
  - 2.000 en equipos con ≤4 GB o ≤4 núcleos;
  - 5.000 con ≤6 GB;
  - 10.000 en el resto.
- El usuario puede cambiarlo en Ajustes.
- Benchmark reproducible: `npm run bench:time-travel` (`tux.s`, 6.492 ciclos).
- Medición de referencia: ~73 MB de heap con 10.000 snapshots y pantalla
  exacta (antes ~135 MB).

## Licencia

WebMIPS64 se distribuye bajo **GNU Affero General Public License v3.0**
(`LICENSE`). Es la licencia más restrictiva de los proyectos que se usan como
base o referencia:

- QtMips64 y tsmips64: Apache-2.0, compatible con AGPL-3.0.
- Vonsim: AGPL-3.0, usado como referencia visual y de experiencia de usuario.
- WinMIPS64: Apache-2.0.

Las atribuciones están en [`NOTICE`](NOTICE).
