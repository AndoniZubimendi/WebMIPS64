# Rendimiento y dispositivos de gama media

**Contexto:** la mayoría de los estudiantes son de secundaria y de una
universidad pública. No se puede asumir que todos tengan un celular de gama
alta, pero tampoco hay que diseñar para el peor dispositivo posible: el
objetivo razonable es **gama media para arriba**, con equipos de 3–4 GB de RAM
y algunos años de uso.

WebMIPS64 se diseña para ese perfil: **liviano y predecible**, sin depender de
hardware de alta gama, pero sin recortar la experiencia educativa.

---

## 1. Perfil de dispositivo objetivo

### Primario

- Android 10 o superior.
- 3–4 GB de RAM.
- CPU de gama media (por ejemplo, un equipo de 2019–2022).
- Pantalla de 360×640 a 412×915.
- Chrome o WebView actualizado.
- Wi-Fi o 4G; datos limitados en algunos casos.

### Secundario

- iPhone con Safari 15.4 o superior.
- Tablet Android o iPad.
- Notebook de gama baja/media con Chrome o Firefox.

### Dispositivo de referencia

El equipo de referencia para las pruebas es un **Poco X4 Pro 5G** (Xiaomi):

- Snapdragon 695 5G, 8 núcleos (2× A78 2.2 GHz + 6× A55 1.7 GHz).
- Adreno 619.
- 6 u 8 GB de RAM, 128/256 GB UFS 2.2.
- Pantalla AMOLED 6.67", 1080×2400, 120 Hz.
- Android 11/MIUI 13 de fábrica; Chrome actualizado.
- 5.000 mAh.

Es un equipo de gama media sólido. La app debe funcionar con comodidad en él.
Para estimar el resto del parque, se prueba también con CPU 4× más lenta y en
un Android de 2 GB para el perfil conservador.

### Perfil conservador

No es el objetivo principal, pero conviene que la app siga siendo usable en:

- equipos de 2 GB de RAM;
- Android Go o WebView antiguo;
- conexiones 2G/3G o modo ahorro de datos.

En esos casos se activa un perfil conservador automático, con menos historial y
menos snapshots, pero sin perder las funciones esenciales.

### No objetivo inicial

- Dispositivos con menos de 1,5 GB de RAM.
- Navegadores sin soporte de Web Workers, `BigInt` o módulos ES.
- Pantallas de menos de 320 px de ancho.

---

## 2. Presupuesto de rendimiento

Los números son objetivos de ingeniería. Se miden con Lighthouse en “Slow 4G”
y CPU 4× más lenta, y en al menos un Android real de gama media.

| Métrica | Objetivo | Límite aceptable |
|---|---:|---:|
| JS inicial (shell, gzip) | ≤ 200 KB | 300 KB |
| Chunk del editor (gzip) | ≤ 150 KB | 200 KB |
| Worker del simulador (gzip) | ≤ 30 KB | 50 KB |
| Total primera carga útil (gzip) | ≤ 450 KB | 600 KB |
| Time to Interactive en Slow 4G + 4× CPU | ≤ 3,5 s | 5 s |
| Tarea larga en main thread | ≤ 50 ms | 100 ms |
| Actualización de UI durante ejecución | 30 fps | 20 fps |
| Memoria de la pestaña | ≤ 180 MB | 250 MB |
| Snapshots de máquina del tiempo | 10.000 | 10.000 |
| Entradas de historial visible | 100 | 200 |
| 10.000 ciclos | ≤ 1 s | 3 s |
| 100.000 ciclos | ≤ 10 s | 30 s |

Si no se cumple el presupuesto, se recorta funcionalidad no esencial antes que
la posibilidad de ensamblar, ejecutar y ver registros/memoria.

---

## 3. Estrategia de bundle

1. **Sin dockview en móvil.** El layout se implementa con CSS Grid/Flex y tabs.
   Dockview queda para escritorio solo si se justifica.
2. **Code splitting por panel.** El editor, ciclos, pipeline y terminal se
   cargan con `import()` cuando se abren por primera vez.
3. **Sin kit de UI pesado.** Componentes propios, CSS y pocos iconos SVG.
4. **Iconos tree-shakeados.** Solo los usados; nada de paquetes completos.
5. **Fuentes del sistema por defecto.** `system-ui` y `ui-monospace`; las
   tipografías de Vonsim son opcionales.
6. **Sin imágenes decorativas.** Logo SVG pequeño.
7. **PWA con precache del shell y los ejemplos.** No se cachean artefactos
   grandes ni todos los chunks.
8. **Brotli/gzip en el servidor.** GitHub Pages ya comprime.
9. **Sin source maps públicos** en producción (o subirlos aparte).
10. **Target de build conservador.** Apuntar a Chrome 90+/Safari 14+ y evitar
    sintaxis que requiera polyfills pesados. `BigInt` es obligatorio y está
    soportado desde Chrome 67/Safari 14.

---

## 4. Estrategia de ejecución

1. **Worker obligatorio.** La simulación corre fuera del main thread.
2. **Lotes de ciclos.** `run` ejecuta bloques (por ejemplo 5.000–20.000 ciclos)
   y cede al event loop para permitir Detener y mantener la UI viva.
3. **Actualización throttleada.** La UI se actualiza a 20–30 fps como máximo;
   no se redibuja en cada ciclo.
4. **Snapshots bajo demanda.** Solo se envía al UI lo que la vista activa
   necesita; memoria y pantalla se piden al abrir el panel.
5. **Transferables.** `ArrayBuffer` para memoria/pantalla cuando se transfieran.
6. **Historial acotado.** En gama media, 100 entradas visibles y hasta 10.000 snapshots. El perfil conservador baja a 1.000.
7. **Sin ejecución en segundo plano.** Si la pestaña no está visible, no se
   simula sin acción del usuario.
8. **Límite de ciclos por corrida.** F4 tiene un tope configurable y muestra
   progreso; se puede detener siempre.
9. **Modo resumen para programas largos.** La vista de ciclos puede mostrar solo
   las últimas N instrucciones.

---

## 5. Estrategia de renderizado

1. **Listas virtualizadas** para código, memoria, registros y eventos.
2. **Canvas** para el gráfico de ciclos y la pantalla 50×50, en lugar de miles
   de nodos DOM.
3. **`content-visibility: auto`** en paneles ocultos.
4. **CSS containment** en paneles pesados.
5. **Evitar animaciones continuas** y filtros costosos.
6. **Respetar `prefers-reduced-motion`.**
7. **Fuente monoespaciada del sistema** en móvil para evitar reflow y peso de
   webfonts.
8. **Sin resaltado de sintaxis completo en cada tecla.** Validación y lint con
   debounce.

---

## 6. Perfiles automáticos

Se detecta al arrancar:

- `navigator.deviceMemory`;
- `navigator.hardwareConcurrency`;
- `navigator.connection.saveData`;
- `effectiveType` en `slow-2g`, `2g` o `3g`;
- ancho de pantalla.

| Ajuste | Conservador (2 GB / ahorro de datos) | Gama media | Escritorio |
|---|---|---|---|
| Historial visible | 50 | 100 | 200 |
| Snapshots | 1.000 | 10.000 | 10.000 |
| FPS de actualización | 20 | 30 | 60 |
| Animaciones | mínimas | normales | normales |
| Fuentes web | no | opcional | opcional |
| Pipeline | compacto | completo | completo |
| Ciclos | lista compacta | grilla | grilla |
| Memoria | solo escritas | completa | completa |
| Precarga de paneles | no | selectiva | sí |

El usuario puede cambiar el perfil en Ajustes. La detección es una ayuda, no una
restricción.

Medición de referencia con `tux.s` (6.492 ciclos completos): la máquina del
tiempo con snapshots completos de CPU/pipeline y solo el conteo de historial
retuvo 6.492 snapshots en unos 87 MB de heap y agregó ~0,27 s en Node. El límite
por defecto quedó en 10.000 snapshots y es configurable con
`setSnapshotCap`.

---

## 7. Qué no se recorta

Aunque el dispositivo sea modesto, el simulador debe seguir siendo útil para la
materia:

- ensamblar y ejecutar;
- paso a paso y multi-paso;
- ver código, PC y breakpoints;
- ver registros enteros y FP;
- ver memoria de datos;
- ver estadísticas y atascos;
- usar la terminal;
- cargar y guardar programas;
- configurar forwarding, delay slot, BTB y latencias.

Se simplifica la **presentación**, no el modelo de simulación.

---

## 8. Medición y pruebas

### Automáticas

- Lighthouse mobile: performance, accesibilidad y PWA.
- Playwright con Pixel 5 e iPhone 13, más un viewport de 360×640.
- Network throttling “Slow 4G”.
- CPU throttling 4×.
- Medición de memoria con `performance.memory` cuando esté disponible.
- Presupuesto de bundle en CI: fallar si el JS inicial supera el límite.

### Manuales

- Un Android de gama media real (3–4 GB), con Chrome actualizado.
- El Poco X4 Pro 5G como referencia principal de gama media.
- Un Android de 2 GB para el perfil conservador.
- Un iPhone.
- Un tablet.
- Prueba con datos móviles y con modo ahorro de datos.

### Benchmarks del core

- 1.000, 10.000 y 100.000 ciclos en Node y en el dispositivo.
- Programas de la cátedra: `factorial`, `gcd`, `ordenar`, `daxpy`, `tux`.
- Comparar con el oráculo para asegurar que la optimización no cambia el
  comportamiento.

---

## 9. Riesgos específicos

| Riesgo | Mitigación |
|---|---|
| Bundle inicial demasiado grande | Code splitting, sin dockview, fuentes del sistema |
| CodeMirror pesado en gama media | Carga diferida, configuración mínima, fuente del sistema |
| `BigInt` lento en CPUs modestas | Lotes, límites de ciclos, optimización futura con pares de 32 bits |
| Poca RAM | Topes de historial/snapshots, datos bajo demanda |
| Red lenta | PWA, compresión, precache del shell, ejemplos pequeños |
| WebView viejo | Target conservador, pruebas en Android real |
| Safari iOS | Fallbacks de archivos, PWA y viewport |
| Batería | Sin ejecución en segundo plano, batches, 20–30 fps |

---

## 10. Decisión de diseño

**La versión móvil no es una versión “reducida” del simulador: es la versión
principal para la mayoría de los estudiantes.** El escritorio es el caso
mejorado. El orden de implementación es mobile-first y las pruebas de
rendimiento se hacen primero en gama media real.
