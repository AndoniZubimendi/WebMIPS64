# @webmips64/app

Aplicación web mobile-first de WebMIPS64. React + Vite + TypeScript, con el
motor en un Web Worker.

## Estado

Primera versión navegable:

- editor CodeMirror 6 con resaltado MIPS64, números de línea y diagnóstico del
  ensamblador;
- ensamblado automático, ciclo, +N ciclos, final y detener;
- barra de estado con ciclos, instrucciones y PC;
- pestaña **Máquina** con Registros, Memoria, Ciclos y Estadísticas;
- memoria de datos con filtro “solo escritas” y valores hexadecimales;
- estadísticas de ciclos, instrucciones, CPI, atascos y accesos a memoria;
- vista compacta de pipeline y de ciclos por instrucción, con RAW/WAW/WAR,
  BTS y BMS;
- terminal de texto con entrada por teclado;
- terminal gráfica 50×50 en canvas, probada con el ejemplo `tux.s`;
- selector de ejemplos incluidos en `public/examples/`;
- máquina del tiempo con retroceso/avance y slider de ciclos;
- bitácora de eventos filtrable por atascos y errores, con salto al ciclo;
- layout mobile-first con bottom navigation;
- ajuste de líneas para leer comentarios largos en celular;
- altura adaptada a `visualViewport` y safe areas.

## Arquitectura

```text
App.tsx
 ├── CodeEditor.tsx   CodeMirror cargado en un chunk aparte
 ├── sim/client.ts    EngineClient + worker
 └── sim/worker.ts    createEngineHost + Engine
```

El worker es la única fuente de verdad. La UI envía comandos, recibe snapshots
livianos y actualiza la vista sin bloquear el hilo principal.

## Bundle actual

| Artefacto | Tamaño | Gzip |
|---|---:|---:|
| JS del shell | 250 KB | 77,8 KB |
| Chunk del editor | 404 KB | 131,5 KB |
| Worker | 67 KB | ~21 KB |
| CSS | 12,7 KB | 3,3 KB |

El editor se carga con `import()` después del shell. El total ronda los
210 KB gzip, dentro del presupuesto de gama media.

## Comandos

Desde la raíz de `webmips/`:

```sh
npm run dev        # Vite en 0.0.0.0:5173
npm run build:app  # build de producción
npm run preview    # preview del build en 0.0.0.0:4173
```

## Próximos pasos

- Layout de escritorio con dos o tres columnas.
- PWA y precache.
- Pruebas E2E en dispositivos.
- Modo de concentración / ocultar E/S (ver `docs/BACKLOG.md`).
- Ajustes de rendimiento de la máquina del tiempo en gama media.
