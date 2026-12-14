# Guía de uso para alumnos

WebMIPS64 es un simulador educativo de MIPS64 que corre en el navegador. No
necesita servidor ni instalación: alcanza con abrir la demo pública o usar la
versión local de desarrollo.

- **Demo:** https://andonizubimendi.github.io/WebMIPS64/
- **Código y documentación técnica:** [README](../README.md)
- **Ideas y decisiones pendientes:** [BACKLOG](BACKLOG.md)

## Primeros pasos

1. Abrí la demo en un navegador moderno (Chrome, Edge, Firefox o Safari
   recientes). En Android conviene Chrome; en iPhone/iPad, Safari.
2. El editor ya trae un programa de bienvenida. Podés escribir el tuyo o elegir
   un ejemplo o ejercicio en **Ejemplos…** (grupos **Ejemplos**, **Práctica 4**,
   **Práctica 5** y **Práctica 6**).
3. Tocá **Ciclo** para avanzar un ciclo, **+N Ciclos** para avanzar varios o
   **Final** para correr el programa completo. Si cambiaste el código, se
   ensambla automáticamente antes de arrancar; si hay errores, aparecen debajo
   del editor con la línea y el código del error, y la ejecución no comienza.
4. **Resetear** aplica los cambios pendientes y reinicia el programa; si el
   ensamblado falla, muestra los errores y no reinicia. **Detener** interrumpe
   la ejecución mientras corre.

El estado general se muestra arriba: `Listo`, `Ensamblado`, `Ejecutando`,
`Esperando entrada`, `Finalizado` o un mensaje de error.

En la barra de estado también están siempre visibles los controles de
**forwarding** y **modo de saltos** (`Off`, `BTB` o `Delay Slot`). Se pueden
cambiar directamente desde ahí; cada cambio reinicia la simulación. Si ya se
ejecutaron ciclos, la app pide confirmación antes de reiniciar. Los valores
configurados por la metadata de un programa se reflejan automáticamente en
estos controles.

## Vistas principales

En el celular se navega con la barra inferior; en escritorio hay una barra de
vistas con **Editor/Código** a la izquierda y **Terminal/Eventos** a la derecha.
La salida arranca en **Eventos**: se cambia a **Terminal** al elegirla, cuando el
programa espera entrada o cuando imprime texto nuevo.

### Editor

- Resaltado de sintaxis MIPS64, números de línea y ajuste de líneas.
- Las instrucciones que están en el cauce se resaltan en el editor, cada una con
  el color de su etapa (IF, ID, EX, A, M, DIV, MEM o WB).
- **Abrir** y **Guardar** archivos `.s`/`.asm`, o arrastrar un archivo al
  editor.
- **Compartir** (icono) abre un diálogo con el enlace del programa, la opción
  de copiarlo y un código QR grande para escanear desde el celular. No usa
  backend.
- **Ejemplos…** carga programas de prueba y ejercicios de práctica incluidos,
  agrupados por categoría. Los ejemplos usan nombres de registros de convención
  (`$t0`, `$a0`, `$sp`, `$ra`).

### Código

- Muestra las instrucciones ensambladas y resalta el PC actual.
- Tocá el círculo de la izquierda para poner o quitar un **breakpoint**.
- Volver a ensamblar (automáticamente al ejecutar después de editar) conserva
  los breakpoints que sigan siendo válidos.

### Máquina

Tiene cinco pestañas:

| Pestaña | Para qué sirve |
|---|---|
| **Ciclos** | Ver qué etapas ocupó cada instrucción en cada ciclo. |
| **Registros** | Ver registros enteros y de punto flotante. |
| **Memoria** | Ver la memoria de datos; se puede filtrar por palabras escritas. |
| **Pipeline** | Ver el diagrama de etapas y unidades del pipeline. |
| **Stats** | Ver contadores de instrucciones, ciclos, atascos y CPI. |

En escritorio y tablet, debajo de **Terminal/Eventos** aparece un resumen de
estadísticas. **Ver detalle** abre la pestaña **Stats** de la máquina.

En **Ciclos**, cada fila es una instrucción y cada columna un ciclo. La columna
del ciclo actual se resalta en verde. Los colores de las celdas indican la etapa
(IF, ID, EX, MEM, WB) o el atasco (RAW, WAW, WAR). La grilla muestra las últimas
60 instrucciones y se puede desplazar horizontalmente.

En **Registros** hay dos solapas, **Enteros** y **Punto flotante**, y un filtro
**Solo usados** para mostrar únicamente los registros que aparecen en el
programa o que tienen un valor distinto de cero. Se puede desactivar para ver
los 32 registros completos.

### Terminal

- Muestra la salida de texto y, si el programa dibuja, una pantalla gráfica de
  50×50.
- **Limpiar texto** y **Limpiar gráficos** solo limpian la vista: no cambian el
  estado de la simulación.
- Cuando el programa pide un número o un carácter, aparece el campo de entrada.
  En móvil se puede borrar el último carácter antes de enviar.

### Eventos

- Lista atascos, errores y otros eventos con su ciclo, unidad y registro.
- Se puede filtrar por **Todo**, **Atascos** o **Errores**.
- Tocá un evento para saltar al ciclo correspondiente si está dentro del
  historial de la máquina del tiempo.

## Disposición de escritorio

En escritorio y tablet, los paneles tienen separadores: arrastralos para dar
más espacio al editor/código, a la máquina o a la terminal/eventos. El tamaño
se guarda en el navegador y se recupera al volver a abrir la app. En tablet, el
panel derecho también se puede dividir verticalmente entre máquina y salida.
En mobile no hay separadores: se sigue usando la barra inferior.

## Pantalla completa

El botón **⛶** de la barra de estado activa el modo pantalla completa cuando el
navegador lo permite. En Android/Chrome oculta las barras del sistema para
aprovechar toda la pantalla; en escritorio hace lo mismo que `F11`. Volvé a
tocarlo (o usá `Esc`) para salir.

En iPhone/iPad, Safari no permite pantalla completa para páginas web. La
alternativa es instalar la PWA y abrirla desde la pantalla de inicio; se verá en
modo standalone, sin la barra del navegador (aunque puede quedar visible la barra
de estado de iOS).

## Máquina del tiempo

La barra superior permite retroceder y avanzar por la ejecución:

- **Ciclo anterior / siguiente** (o `Shift+F7` / `Shift+F8`).
- El **slider** salta a un ciclo del historial.
- Si retrocedés y volvés a ejecutar, se descarta el futuro que ya no
  corresponde.

La cantidad de snapshots se ajusta en **Ajustes**. En equipos modestos conviene
dejar el valor recomendado automáticamente.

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

En algunos teclados hay que usar `Fn` para las teclas de función. Los atajos se
ignoran mientras el foco está en un campo de texto.

## Ajustes

El modal de **Ajustes** permite cambiar:

- latencias de ADD, MUL y DIV;
- tamaño de memoria de código y datos;
- ciclos por «+N»;
- límite de snapshots de la máquina del tiempo;
- idioma de la interfaz: español o inglés;
- tema del sistema, claro u oscuro;
- tamaño de fuente del editor;
- paleta de colores de las etapas: **Clásica (WinMIPS64)**, **IBM**, **Okabe & Ito** o **Tol**; el cambio se aplica en vivo sin reiniciar la simulación;
- nombres de registros: simbólicos (`$zero`, `$at`, …) o numéricos (`R0`, `R1`, …).

Los ajustes y las vistas elegidas se guardan en el navegador. El botón
**Restablecer** vuelve a los valores recomendados.

## Archivos, enlaces y PWA

- **Abrir/Guardar** usan el selector nativo del navegador cuando está
  disponible; si no, se descarga o se sube el archivo.
- El último programa se guarda en el navegador. Al volver a abrir la app se
  recupera, salvo que la URL traiga un programa compartido.
- Un enlace **Compartir** contiene el programa comprimido en el hash de la URL. Para
  programas muy grandes el enlace puede quedar demasiado largo para algunos
  navegadores o chats.
- El diálogo **Compartir** incluye un QR escaneable para pasar el programa al
  celular. Si el programa es demasiado grande para la capacidad de un QR, se
  muestra el enlace y el aviso correspondiente; el enlace se puede copiar
  igualmente.
- La app es instalable como PWA. En Android/Chrome usá el menú del navegador →
  **Instalar aplicación**; en iOS/Safari, **Compartir → Añadir a pantalla de
  inicio**.
- Después de la primera visita funciona offline. Cuando hay una versión nueva,
  la app muestra un aviso con el botón **Actualizar**.

## Limitaciones actuales

- La memoria y los registros se pueden ver, pero todavía no editar desde la UI.
- La interfaz está disponible en español e inglés. El contenido de los
  programas de ejemplo (comentarios y mensajes) sigue en español.
- La grilla de ciclos muestra las últimas 60 instrucciones y no está
  virtualizada.
- El historial de la máquina del tiempo tiene un límite configurable; si se
  supera, se descartan los snapshots más viejos.
- La terminal implementa la E/S mapeada en memoria de WinMIPS64/QtMips64
  (funciones 1–9). No modela dispositivos con interrupciones como Vonsim.
- “Desactivar E/S” no existe como opción semántica para no romper la paridad con
  QtMips64.
- El camino nativo de File System Access puede variar según el navegador; el
  fallback de descarga/subida siempre está disponible.
- En iOS la instalación de la PWA es manual y el comportamiento offline depende
  de la versión de Safari.

## Problemas frecuentes

**No pasan los atajos de función.** Probá con `Fn` o cambiá el modo de las teclas
de función del teclado.

**El programa queda en “Esperando entrada”.** Abrí **Terminal**, escribí el
valor y tocá **Enviar**. El tipo de entrada (número o carácter) lo define el
programa.

**No veo la salida.** En móvil, cambiá a la pestaña **Terminal**. Si usaste
**Limpiar texto**, la simulación conserva la salida: volvé a ejecutar o
recargá para verla de nuevo.

**La app quedó con una versión vieja.** Cerrá y abrí de nuevo, o usá el aviso de
actualización de la PWA. Si sigue igual, recargá con `Ctrl+Shift+R`.

**Un enlace compartido no abre el programa.** Verificá que el enlace esté
completo; algunos clientes de mensajería cortan URLs muy largas.

## Para docentes

- Los ejemplos y el corpus de pruebas están en `testdata/` y
  `packages/app/public/examples/` (`ejemplos/`, `practica-4/`, `practica-5/`,
  `practica-6/`).
- La paridad con QtMips64 se verifica con las trazas golden (`91/91`).
- La app no envía datos a ningún servidor: todo corre en el navegador.
- Si se necesita proyectar en clase, se puede usar el layout de escritorio o el
  modo landscape en tablet/celular; evaluar un “modo concentración” queda en el
  backlog.
