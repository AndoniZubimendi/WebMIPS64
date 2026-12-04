# Backlog e ideas para discutir

Ideas que no forman parte del alcance inmediato. Se documentan para no
perderlas y para decidirlas con el equipo de cátedra.

---

## Modo sin E/S / ocultar la terminal

**Origen:** Vonsim permite desactivar la E/S. En su interfaz eso quita la carga
visual de los dispositivos y detalles que no se necesitan cuando no se estudian
interrupciones.

### Qué pasa en Vonsim

Vonsim modela dispositivos separados (teclado, pantalla, switches, LEDs,
impresora, PIC, timer, etc.). Al desactivar la E/S se reduce la complejidad
visual y también el trabajo de simulación de esos dispositivos.

### Qué pasa en WebMIPS64

La E/S de WinMIPS64/QtMips64 no es un conjunto de dispositivos con
interrupciones. Es una **terminal mapeada en memoria**:

- `CONTROL` en `0x10000`;
- `DATA` en `0x10008`;
- funciones 1–9 para imprimir, leer, dibujar y limpiar.

Por eso:

- el costo de simulación de la terminal es muy bajo;
- “desactivar la E/S” cambiaría el comportamiento de los programas que usan
  MMIO;
- no conviene convertirlo en una opción semántica si queremos mantener paridad
  con QtMips64.

### Alternativas que sí tienen sentido

1. **Ocultar la terminal cuando no se usa.** Si el programa no accede a
   `0x10000` y no espera entrada, la pestaña Terminal podría colapsarse o
   marcarse como inactiva. Es puramente visual.
2. **Auto-mostrar la terminal cuando hace falta.** Al escribir `CONTROL`, al
   dibujar o al esperar entrada, la app cambia a Terminal automáticamente.
3. **Modo concentración.** Un layout que muestra solo Editor/Código/Máquina y
   oculta Terminal, Stats y paneles secundarios. Útil para clases expositivas o
   para trabajar en pantallas chicas.
4. **Modo “sin E/S” experimental.** Solo si se quiere mostrar qué pasa cuando
   no hay dispositivo: las escrituras a MMIO no producen salida y las lecturas
   devuelven un valor definido. Debe quedar claramente separado de la
   simulación normal y no formar parte de las pruebas de paridad.

### Recomendación

No implementar “desactivar E/S” como cambio de semántica. Sí evaluar, más
adelante, un **modo de concentración** y el **auto-ocultado visual** de la
terminal. Es barato, no rompe programas y cubre la misma necesidad de reducir
carga visual.

**Prioridad:** baja/media, después de tiempo, eventos, layout de escritorio y
PWA.

### Decisión de la Fase 3 (2026-12-04)

Se evaluó para cerrar la fase de pulido y se decidió **no implementarlo
todavía**:

- en escritorio la terminal ya se oculta cambiando la salida a **Eventos**;
- en mobile la barra inferior muestra una vista a la vez;
- auto-ocultar la terminal puede sorprender a quien espera ver la salida y
  complica la grabación de clases;
- conviene esperar la prueba en celular real y decidir entre un modo
  “concentración” explícito (opt-in en Ajustes) o un botón para colapsar la
  terminal, sin cambiar de vista automáticamente.

Si se retoma, debe ser **opt-in**, persistir la preferencia y no alterar la
semántica de la simulación.

---

## Migración a TailwindCSS

Idea de baja prioridad. Si se retoma, **no hace falta que sea una migración
pixel-perfect**: el objetivo es mantener la funcionalidad, el responsive, los
temas claro/oscuro, el foco visible y los tests E2E/axe, aceptando diferencias
visuales menores. Conviene hacerlo de forma incremental (primero componentes
nuevos o un panel a la vez), no como un rewrite completo de `styles.css`.

## Otras ideas

- **Modo presentación:** tipografía más grande y menos paneles para proyectar
  en clase.
- **Compartir programa por URL:** serializar el fuente en el hash, sin backend.
- **Exportar traza:** descargar un CSV/JSON con ciclos, etapas y atascos.
- **Comparar dos corridas:** mismo programa con forwarding on/off o delay slot
  on/off, lado a lado.
- **Modo “paso a paso guiado”:** explicaciones automáticas de RAW/WAW/WAR en el
  ciclo actual.
