# Rendimiento y dispositivos de gama baja

**Contexto:** la mayoría de los estudiantes son de secundaria y de una
universidad pública. El dispositivo típico no es una laptop nueva ni un iPhone
de gama alta: es un Android de gama baja o media, con 2–3 GB de RAM, CPU
modesta, pantalla chica y conectividad limitada.

Por eso WebMIPS64 se diseña **low-end first**: primero se garantiza una
experiencia usable en ese dispositivo; después se agregan mejoras para
escritorio.

---

## 1. Perfil de dispositivo objetivo

### Primario

- Android 9 o superior.
- 2–3 GB de RAM.
- CPU de 4 u 8 núcleos de gama baja/media.
- Pantalla de 360×640 a 412×915.
- Chrome o WebView actualizado.
- Red 3G/4G lenta o Wi-Fi compartida; datos limitados.

### Secundario

- iPhone con Safari 15.4 o superior.
- Tablet Android o iPad.
- Notebook de gama baja con Chrome/Firefox.

### No objetivo inicial

- Dispositivos con menos de 1,5 GB de RAM.
- Navegadores sin soporte de Web Workers, `BigInt` o módulos ES.
- Pantallas de menos de 320 px de ancho.

---

## 2. Presupuesto de rendimiento

Los números son objetivos de ingeniería, no promesas. Se miden con Lighthouse
en “Slow 4G” y CPU 4× más lenta, y en al menos un dispositivo Android real de
2 GB.

| Métrica | Objetivo | Límite aceptable |
|---|---:|---:|
| JS inicial (shell, gzip) | ≤ 150 KB | 250 KB |
| Chunk del editor (gzip) | ≤ 120 KB | 180 KB |
| Worker del simulador (gzip) | ≤ 30 KB | 50 KB |
| Total primera carga útil (gzip) | ≤ 350 KB | 500 KB |
| Time to Interactive en Slow 4G + 4× CPU | ≤ 4 s | 6 s |
| Tarea larga en main thread | ≤ 50 ms | 100 ms |
| Actualización de UI durante ejecución | 30 fps | 20 fps |
| Memoria de la pestaña | ≤ 80 MB | 150 MB |
| Snapshots de máquina del tiempo | 100 | 300 |
| Entradas de historial visible | 50 | 200 |
| 10.000 ciclos | ≤ 1 s | 3 s |
| 100.000 ciclos | ≤ 10 s | 30 s |

Si no se cumple el presupuesto, se recorta funcionalidad no esencial antes que
la posibilidad de ensamblar, ejecutar y ver registros/memoria.

---

## 3. Estrategia de bundle

1. **Sin dockview en móvil.** El layout se implementa con CSS Grid/Flex y tabs.
   Dockview agrega peso y complejidad que no se justifican en pantallas chicas.
2. **Code splitting por panel.** El editor, ciclos, pipeline y terminal se
   cargan con `import()` cuando se abren por primera vez.
3. **Sin kit de UI pesado.** Componentes propios, CSS y unos pocos iconos SVG.
4. **Iconos tree-shakeados.** Solo los iconos usados; nada de paquetes completos.
5. **Fuentes del sistema por defecto.** `system-ui` y `ui-monospace`; las
   tipografías de Vonsim son opcionales y se cargan solo si el usuario lo pide o
   si hay buena conexión.
6. **Sin imágenes decorativas.** Logo SVG pequeño.
7. **PWA con precache del shell y los ejemplos.** No se cachean artefactos
   grandes ni todos los chunks.
8. **Brotli/gzip en el servidor.** GitHub Pages ya comprime; el build debe
   producir tamaños razonables.
9. **Sin source maps públicos** en producción (o subirlos aparte).
10. **Target de build conservador.** Apuntar a Chrome 80+/Safari 14+ y evitar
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
6. **Historial acotado.** En gama baja, 50 entradas visibles y 100 snapshots.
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

## 6. Perfil “gama baja” automático

Se detecta al arrancar:

- `navigator.deviceMemory <= 2`;
- `navigator.hardwareConcurrency <= 4`;
- `navigator.connection.saveData === true`;
- `effectiveType` en `slow-2g`, `2g` o `3g`;
- ancho de pantalla < 480 px.

Si se detecta gama baja, se aplica un perfil conservador:

| Ajuste | Gama baja | Escritorio |
|---|---|---|
| Historial visible | 50 | 200 |
| Snapshots | 100 | 1.000 |
| FPS de actualización | 20 | 60 |
| Animaciones | mínimas | normales |
| Fuentes web | no | opcional |
| Pipeline | compacto | completo |
| Ciclos | lista compacta | grilla completa |
| Memoria | solo escritas | completa |
| Precarga de paneles | no | sí |

El usuario puede cambiar el perfil en Ajustes. La detección es una ayuda, no una
condena: un dispositivo con poca RAM puede seguir usando el modo completo si el
usuario lo elige.

---

## 7. Qué no se recorta

Aunque el dispositivo sea de gama baja, el simulador debe seguir siendo útil
para la materia:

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

- Al menos un Android de 2 GB real, con Chrome actualizado.
- Un Android de gama media.
- Un iPhone.
- Un tablet.
- Prueba con datos móviles y con modo ahorro de datos.

### Benchmarks del core

- 1.000, 10.000 y 100.000 ciclos en Node y en el dispositivo.
- Programas de la cátedra: `factorial`, `gcd`, `ordenar`, `haxpy`, `tux`.
- Comparar con el oráculo para asegurar que la optimización no cambia el
  comportamiento.

---

## 9. Riesgos específicos

| Riesgo | Mitigación |
|---|---|
| Bundle inicial demasiado grande | Code splitting, sin dockview, fuentes del sistema |
| CodeMirror pesado en gama baja | Carga diferida, configuración mínima, fuente del sistema |
| `BigInt` lento en CPUs viejas | Lotes, límites de ciclos, optimización futura con pares de 32 bits |
| Poca RAM | Topes de historial/snapshots, datos bajo demanda |
| Red lenta | PWA, compresión, precache del shell, ejemplos pequeños |
| WebView viejo | Target conservador, pruebas en Android real |
| Safari iOS | Fallbacks de archivos, PWA y viewport |
| Batería | Sin ejecución en segundo plano, batches, 20–30 fps |

---

## 10. Decisión de diseño

**La versión móvil no es una versión “reducida” del simulador: es la versión
principal para la mayoría de los estudiantes.** El escritorio es el caso
mejorado. Por eso el orden de implementación será mobile-first y las pruebas de
rendimiento se hacen primero en el perfil de gama baja.
