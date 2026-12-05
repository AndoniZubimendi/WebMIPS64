# Soporte móvil

**Requisito:** WebMIPS64 debe poder usarse en un celular, con las limitaciones
propias de pantalla, teclado táctil, memoria y batería. No se busca que la
experiencia móvil sea idéntica a la de escritorio, sino que sea **usable y
didáctica** para las prácticas de la cátedra.

Vonsim es la referencia: su layout cambia a tabs en pantallas chicas y mantiene
los controles principales siempre accesibles. WebMIPS64 va a seguir la misma
idea, adaptada a un simulador de pipeline con más paneles.

**Supuesto de dispositivo:** la mayoría de los estudiantes usa un Android de
gama media o superior (3–4 GB de RAM, CPU de gama media, pantalla chica, red
limitada). No se asume gama alta, pero tampoco se diseña para el peor equipo
posible. El equipo de referencia es un **Poco X4 Pro 5G** (Snapdragon 695,
6–8 GB de RAM). Los presupuestos concretos de bundle, memoria y rendimiento
están en [`RENDIMIENTO.md`](RENDIMIENTO.md).

---

## 1. Principios

1. **Una cosa a la vez.** En pantallas chicas no se muestran todos los paneles
   juntos: se navega por tabs/secciones.
2. **Controles grandes y siempre visibles.** Ciclo, +N ciclos, final, detener y
   resetear deben estar a un toque, sin menús profundos.
3. **El worker hace el trabajo pesado.** La UI nunca se bloquea mientras corre
   la simulación.
4. **Datos bajo demanda.** No se envía memoria, pantalla ni historial completo
   en cada ciclo.
5. **Degradación elegante.** En dispositivos lentos se reducen animaciones,
   frecuencia de actualización y cantidad de snapshots, sin perder funciones.
6. **Táctil, no “hover”.** Ninguna acción crítica depende de hover, doble clic
   o clic derecho.
7. **PWA y offline.** La aplicación se instala y funciona sin conexión.

---

## 2. Layout propuesto

### 2.1 Estructura general

```text
┌─────────────────────────────────────┐
│ ☰  WebMIPS64        ▶  ⏭  ⏹   ⋯    │  App bar
├─────────────────────────────────────┤
│                                     │
│                                     │
│        Contenido de la tab          │
│                                     │
│                                     │
├─────────────────────────────────────┤
│  Editor   Código   Máquina   Terminal│  Bottom navigation
└─────────────────────────────────────┘
```

- **App bar fija** con nombre del archivo, estado de modificación y controles
  de ejecución.
- **Bottom navigation** con 4–5 destinos: Editor, Código, Máquina, Terminal,
  Ajustes.
- **Safe areas** de iOS (`env(safe-area-inset-*)`) para que nada quede debajo
  del notch o de la barra de gestos.
- **Teclado virtual:** se usa `visualViewport` para recalcular la altura y
  mantener visible el cursor o el input de terminal.

### 2.2 Pantallas

#### Editor

- CodeMirror 6 a pantalla completa.
- Números de línea, resaltado MIPS64 y lint.
- Barra inferior con errores/advertencias; el programa se ensambla
  automáticamente al ejecutar.
- Fuente ajustable (10–24 px) y `inputmode` adecuado.
- El teclado virtual no tapa el cursor: se hace `scrollIntoView` al enfocar.
- Guardar/compartir con Web Share API o descarga; en iOS no hay File System
  Access API.

#### Código

- Lista desensamblada virtualizada.
- Instrucciones del cauce resaltadas y auto-scroll.
- **Breakpoint:** toque en el gutter o botón explícito en el menú contextual
  (long-press). No se usa doble toque, porque compite con el zoom.
- Dirección, palabra de código y mnemónico en una fila compacta; el texto
  completo se puede expandir.

#### Máquina

Un **segmented control** con:

- **Registros**: pestañas R/F, filas compactas, edición al toque.
- **Memoria**: lista virtualizada, “solo escritas” activado por defecto,
  edición al toque.
- **Pipeline**: diagrama compacto, scroll horizontal y zoom; las unidades
  ADD/MUL se pueden plegar.
- **Ciclos**: grilla con pinch-zoom y pan; en pantallas muy chicas, modo
  “una instrucción por fila” con chips de etapas.
- **Estadísticas**: tarjetas con ciclos, instrucciones, CPI y atascos.

#### Terminal

- Salida de texto con scroll y fuente monoespaciada.
- Input adaptado al modo (número/carácter) y botón Enviar.
- Pantalla gráfica 50×50 en canvas, escalada a un cuadrado.
- Al esperar entrada, el foco va al input y el teclado virtual se abre.
- Botón **Detener** siempre accesible para cancelar la espera.

#### Ajustes

- Arquitectura y latencias.
- Forwarding, delay slot, BTB.
- Nombres de registros como números.
- Tema claro/oscuro/sistema.
- Idioma.
- Tamaño de fuente del editor.
- Restaurar layout.

### 2.3 Tablet y landscape

- En tablet o landscape se muestran dos paneles: editor/código a la izquierda y
  máquina/terminal a la derecha.
- En landscape angosto se prioriza el código y se colapsa la máquina a tabs.
- Se reutiliza el mismo modelo de paneles que en escritorio, con puntos de
  corte.

### 2.4 Escritorio

- La versión de escritorio conserva el layout completo con paneles
  redimensionables y perspectivas.
- El mismo código de UI se adapta por CSS/estado; no hay una app móvil aparte.

---

## 3. Rendimiento y memoria

### 3.1 Worker

- La simulación corre en un Web Worker.
- La UI envía comandos y recibe snapshots.
- `run` se ejecuta en lotes (por ejemplo 10.000 ciclos) y cede al event loop
  entre lotes para permitir **Detener**.
- La UI actualiza como máximo a 30–60 fps; no se redibuja en cada ciclo.

### 3.2 Snapshots

- El worker es la única fuente de verdad.
- Se envía al UI solo lo que la vista activa necesita.
- Memoria y pantalla se transfieren con `ArrayBuffer`/`Transferable` o se piden
  bajo demanda.
- En móvil se reduce el historial visible (por ejemplo 100–200 instrucciones)
  y la cantidad de snapshots de la máquina del tiempo.

### 3.3 Máquina del tiempo adaptativa

- Escritorio: hasta 1.000 snapshots.
- Móvil: 200–500 según `navigator.deviceMemory` y el tamaño de pantalla.
- Si no hay `deviceMemory`, se usa un valor conservador.
- Los snapshots se guardan en el worker; el UI solo recibe el estado actual.
- En ejecuciones largas se pueden guardar snapshots cada N ciclos.

### 3.4 Animaciones y batería

- Respetar `prefers-reduced-motion`.
- Evitar filtros, sombras costosas y animaciones continuas en móvil.
- Pausar animaciones cuando la pestaña no está visible.
- No ejecutar la simulación en segundo plano sin acción del usuario.

---

## 4. Compatibilidad de navegadores

| Navegador | Soporte esperado | Notas |
|---|---|---|
| Chrome Android | Completo | PWA instalable, File System Access, workers |
| Safari iOS 15.4+ | Alto | Sin File System Access; PWA con “Agregar a inicio”; `dvh` y safe areas |
| Samsung Internet | Alto | Basado en Chromium; probar teclado y PWA |
| Firefox Android | Medio/alto | Sin File System Access; probar workers y CodeMirror |
| Chrome/Firefox/Safari escritorio | Completo | Referencia de desarrollo |

Puntos a verificar en implementación:

- **Workers:** Vite puede emitir el worker como módulo o como clásico. Si algún
  navegador objetivo no soporta module workers, se usa el bundle clásico.
- **Viewport:** usar `100dvh` con fallback a `100vh` y a `visualViewport` para
  el teclado virtual.
- **Archivos:** File System Access API en Chromium; `<input type="file">` +
  descarga/Web Share API en el resto.
- **PWA:** instalación automática donde se pueda; instrucciones manuales en
  iOS.
- **Almacenamiento:** `localStorage` para preferencias; IndexedDB para
  programas y, si hace falta, snapshots.

---

## 5. Limitaciones esperadas

| Limitación | Impacto | Mitigación |
|---|---|---|
| Pantalla chica | Menos paneles visibles | Tabs, drawers, modo compacto |
| Teclado virtual | Tapa contenido | `visualViewport`, scroll al cursor |
| CPU limitada | Ejecución lenta | Worker, lotes, throttling, modo resumen |
| Memoria limitada | Snapshots/historial | Topes adaptativos, datos bajo demanda |
| iOS Safari | Sin File System Access API | Web Share API, descarga, input file |
| iOS Safari | PWA con limitaciones | Fallback web, cache, instrucciones de instalación |
| Gestos | Zoom vs. doble toque | Acciones explícitas, long-press |
| Batería | Ejecuciones largas | Batches, pausa, reducción de FPS |
| Orientación | Layout cambia | Breakpoints y safe areas |

---

## 6. Pruebas

### 5.1 Playwright

Proyectos:

- Desktop Chrome 1280×800.
- Pixel 5 (393×851, touch).
- iPhone 13 (390×844, touch).
- Tablet 768×1024.

Casos:

- cargar ejemplo, ensamblar y ejecutar;
- ciclo y +N ciclos;
- breakpoint por toque;
- edición de registro y memoria;
- terminal con teclado virtual;
- cambio de tema e idioma;
- apertura/guardado de archivo;
- orientación portrait/landscape;
- PWA offline.

### 5.2 Rendimiento

- Lighthouse mobile: performance, accesibilidad y PWA.
- Medición de 10k/100k ciclos en un dispositivo de gama media.
- Presupuesto de bundle: mantener el core y el worker chicos; code splitting
  para CodeMirror y paneles pesados.

### 5.3 Pruebas manuales

- Android de gama media/baja con Chrome.
- iPhone con Safari.
- Tablet Android/iPad.
- Uso con una mano y con teclado externo.

---

## 7. Alcance móvil

### MVP móvil

- Editor con ensamblado automático.
- Ciclo, +N ciclos, final, detener y resetear.
- Código, registros, memoria, estadísticas.
- Terminal de texto y entrada.
- Configuración básica.
- Ejemplos.
- Tema claro/oscuro.
- PWA instalable y offline.

### v1.0 móvil

- Pipeline y ciclos con zoom/pan.
- Terminal gráfica.
- Eventos.
- Máquina del tiempo adaptativa.
- Vistas vinculadas.
- Persistencia de layout por orientación.
- Accesibilidad completa.

---

## 8. Decisiones pendientes

1. **Navegación:** bottom navigation de 4–5 tabs vs. tabs superiores + menú.
   Recomendación: bottom navigation, como Vonsim.
2. **Ciclos en móvil:** grilla con zoom vs. lista de instrucciones con chips.
   Recomendación: lista compacta por defecto y grilla opcional.
3. **Editor:** CodeMirror completo vs. modo simplificado. Recomendación:
   CodeMirror completo, con fuente ajustable y teclado controlado.
4. **PWA:** instalación prompt vs. instalación manual. Recomendación: prompt
   cuando el navegador lo permita y ayuda contextual en iOS.
5. **Prioridad de dispositivos:** Android gama media, iPhone, tablet. Falta
   confirmar cuál es el parque real de la cátedra.
