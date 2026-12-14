# Accesibilidad: revisión manual y estado automatizado

La accesibilidad se verifica con dos capas: pruebas automáticas en CI y una
revisión manual con lector de pantalla y teclado externo. Este documento deja
el procedimiento reproducible para que la revisión no dependa de memoria.

## Cobertura automatizada

## Estado de la revisión

- **2026-12-04:** revisión manual en **Linux con Orca** y en **Android**. Los
  flujos principales y los paneles probados funcionaron como se esperaba.
- **Paleta de etapas configurable:** además de la paleta clásica de WinMIPS64,
  Ajustes ofrece las paletas IBM, Okabe & Ito y Tol. El texto de las celdas se
  elige automáticamente por contraste (blanco o negro) y las pruebas unitarias
  verifican un contraste mínimo de 4.5:1 para todas las etapas de cada paleta.
  Las etiquetas de etapa siguen presentes, por lo que el color no es la única
  señal.
- No se cubrió **Windows/macOS** por falta de acceso a esos sistemas; NVDA y
  VoiceOver quedan pendientes si se consigue el entorno.
- Las pruebas automatizadas con axe sí corren en CI para desktop y mobile.

## Cobertura automatizada

`e2e/a11y.spec.ts` corre con axe en desktop y mobile:

- pantalla inicial;
- modal de Ajustes;
- tema oscuro;
- vista de **Ciclos** con datos reales;
- vista de **Pipeline** con datos reales.

El criterio es no tener violaciones `critical` ni `serious` de WCAG 2.0/2.1 A y
AA. Las regiones con scroll (máquina, ciclos y pipeline) son accesibles con
teclado y tienen nombre accesible. El control de pantalla completa tiene nombre
accesible y estado (`aria-pressed`), y se oculta si el navegador no expone la
Fullscreen API.

## Revisión con lector de pantalla

### Escritorio (NVDA + Chrome o Firefox)

1. Abrí la app y verificá que se anuncien el título y el estado (`Listo`,
   `Ensamblado`, etc.).
2. Recorré con `Tab` la barra de acciones: **Resetear**, **Ciclo**,
   **+N Ciclos**, **Final**, **Detener**.
3. Abrí el editor y comprobá que el área de edición tenga nombre accesible y se
   pueda escribir.
4. Ejecutá. Verificá que el estado final se anuncie como región viva.
5. Navegá las pestañas de **Máquina** con las flechas y verificá que se anuncie
   la pestaña activa.
6. En **Ciclos**, entrá a la región “Historial de ciclos” y desplazala con las
   flechas. En **Pipeline**, repetí con “Diagrama del pipeline”.
7. En **Terminal**, comprobá que la salida se anuncie como registro vivo y que
   el campo de entrada tenga una etiqueta clara.
8. En **Eventos**, verificá que cada evento se lea como botón y que el salto al
   ciclo sea comprensible.
9. Abrí **Ajustes**: el foco debe quedar dentro del modal, `Escape` debe cerrarlo
   y el foco debe volver al botón que lo abrió.
10. Probá el botón de pantalla completa y verificá que se pueda salir con
    `Escape` o con el mismo botón.
11. Abrí **Compartir** desde el editor: el foco debe quedar dentro del diálogo,
    `Escape` debe cerrarlo y la URL debe poder recorrerse con el teclado.

### Android (TalkBack + Chrome)

1. Recorré la barra inferior: Editor, Código, Máquina, Eventos, Terminal,
   Ajustes.
2. Verificá que los botones principales tengan objetivos táctiles cómodos y
   nombres claros.
3. Ejecutá el programa de bienvenida y comprobá que el cambio de estado se
   anuncie.
4. En **Ciclos**, verificá que se pueda llegar a la región desplazable y que no
   quede atrapado el foco.
5. En **Terminal**, probá el campo de entrada y el botón de borrar carácter.

### iOS (VoiceOver + Safari)

1. Repetí el recorrido de la barra inferior y de las pestañas de **Máquina**.
2. Verificá que el editor y la terminal no bloqueen el gesto de lectura.
3. Comprobá el aviso de instalación de la PWA y el mensaje offline.

## Revisión con teclado externo (celular/tablet)

1. Conectá un teclado Bluetooth y verificá `Tab`/`Shift+Tab` en toda la app.
2. Probá `F7`, `F8`, `F4`, `F5`, `Shift+F7`, `Shift+F8` y `Escape`. Si el
   teclado no envía teclas de función, usá `Fn`.
3. Con foco en **Ciclos** o **Pipeline**, usá las flechas para desplazar la
   región.
4. Comprobá que el foco visible se distinga en tema claro y oscuro.
5. Abrí **Ajustes** y verificá que `Tab` no salga del modal.

## Limitaciones conocidas

- La grilla de **Ciclos** es visual: un lector de pantalla recorre las filas y
  celdas en orden, pero no anuncia una tabla con relaciones fila/columna. Para
  una lectura más simple, usar **Código**, **Eventos** y **Registros**.
- El pipeline es un SVG con nombre accesible; la información detallada de cada
  etapa se lee mejor en **Ciclos** o **Stats**.
- No hay atajos para editar breakpoints con teclado; se pueden activar con
  `Tab` + `Enter`/`Espacio`.
- La revisión con lectores de pantalla reales es manual y debe repetirse cuando
  cambien los paneles principales.
