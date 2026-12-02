# Cobertura del corpus de verificación

**Fecha:** 2026-12-02
**Casos:** 91
**Programas:** 70 (56 propios + 14 ejemplos heredados)
**Trazas golden:** 91
**Instrucciones cubiertas:** 67/67
**Directivas cubiertas:** 14/14
**Paridad actual:** 91/91 casos contra el oráculo (`npm test`)

El corpus vive en `testdata/`:

- `programs/`: programas fuente.
- `inputs/`: entradas para la terminal.
- `manifest.json`: casos, configuración, entrada y límite de ciclos.
- `golden/`: trazas generadas por el oráculo de QtMips64.

Para regenerar:

```sh
python3 tools/generate-golden.py
```

---

## 1. Cobertura por categoría

| Categoría | Programas | Qué ejercita |
|---|---|---|
| `isa/` | 8 | Aritmética entera, lógica, shifts, comparaciones, multiplicación/división, `movz`/`movn`, inmediatas lógicas |
| `memory/` | 1 | `lb/lbu/lh/lhu/lw/lwu/ld`, `sb/sh/sw/sd`, extensión de signo, little-endian, escritura/lectura |
| `fp/` | 3 | `add.d/sub.d/mul.d/div.d/mov.d`, comparaciones, `bc1t/bc1f`, `cvt`, `mtc1/mfc1` |
| `control/` | 5 | Branches, saltos, `jal/jalr/jr`, llamadas anidadas, delay slot, BTB |
| `hazards/` | 4 | RAW, WAW, WAR, estructural, load-use, ID/WB overlap, forwarding on/off |
| `errors/` | 12 | Overflow, división por cero, accesos desalineados, direcciones inválidas, memoria no inicializada, FP div by zero, delay slot impredecible |
| `parser/` | 4 + 11 errores | Etiquetas locales, `.global`, directivas, literales, strings, alias de registros, errores de ensamblado |
| `io/` | 9 | Funciones 1–9 de la terminal, entrada por teclado, gráficos, clear, out-of-bounds |
| `examples/` | 14 | Programas completos de QtMips64 con traza resumida |

---

## 2. Instrucciones

El corpus usa las **67 instrucciones** de `QtMips64/src/core/instruction_set.h`.
No hay mnemónicos sin cubrir.

Grupos principales:

- **Memoria:** `lb`, `lbu`, `lh`, `lhu`, `lw`, `lwu`, `ld`, `sb`, `sh`, `sw`,
  `sd`, `l.d`, `s.d`.
- **Inmediatas:** `daddi`, `daddui`, `andi`, `ori`, `xori`, `lui`, `slti`,
  `sltiu`.
- **Branches/saltos:** `beq`, `bne`, `beqz`, `bnez`, `j`, `jal`, `jr`, `jalr`,
  `bc1f`, `bc1t`.
- **Shifts:** `dsll`, `dsrl`, `dsra`, `dsllv`, `dsrlv`, `dsrav`.
- **Lógicas/aritmética:** `and`, `or`, `nor`, `xor`, `slt`, `sltu`, `dadd`,
  `daddu`, `dsub`, `dsubu`, `dmul`, `dmulu`, `ddiv`, `ddivu`, `movz`, `movn`.
- **Punto flotante:** `add.d`, `sub.d`, `mul.d`, `div.d`, `mov.d`, `cvt.d.l`,
  `cvt.l.d`, `c.lt.d`, `c.le.d`, `c.eq.d`, `mtc1`, `mfc1`.
- **Control:** `nop`, `halt`.

Las instrucciones se ejercitan en programas propios y en los ejemplos
heredados. La lista exacta se puede recalcular con el script de cobertura
incluido en el repositorio o con un `grep` sobre `testdata/programs/`.

---

## 3. Directivas

El corpus usa las **14 directivas** del ensamblador:

`.text`, `.code`, `.data`, `.word`, `.word32`, `.word16`, `.byte`, `.double`,
`.ascii`, `.asciiz`, `.space`, `.align`, `.org`, `.global`.

Casos destacados:

- `parser/directives.s`: todas las directivas de datos, alineación y espacio.
- `parser/global_directive.s`: `.global` no cambia de sección.
- `parser/local_labels.s`: etiquetas locales repetidas en distintos ámbitos.
- `parser/strings.s`: escapes en cadenas (`\n`, `\t`, `\"`, `\\`).
- `parser/register_names.s`: alias `$t0`, `$sp`, `$ra`, `$v0`, `$a0`, `$s0`,
  `r31`, `f0`.

---

## 4. Configuración

| Dimensión | Valores cubiertos |
|---|---|
| Forwarding | on/off en hazards y ejemplos |
| Delay slot | on/off en branches, saltos, llamadas y casos impredecibles |
| BTB | on/off, con y sin forwarding |
| Latencias FP | mínimo (`2/2/10`), default (`4/7/24`), máximo (`8/8/30`) |
| Memoria de código | 8 bits y 13 bits |
| Memoria de datos | 4 bits y 11 bits |
| Entrada de terminal | entero positivo, entero negativo, double, carácter |

Los ejemplos `impares` se ejecutan con forwarding on/off, BTB on/off y delay
slot on/off para cubrir combinaciones representativas.

---

## 5. Errores y eventos

Se cubren los dos tipos de error:

**Fatales** (detienen la simulación y no escriben el destino):

- overflow en `dadd`, `daddi`, `dsub`;
- `ddiv`/`ddivu` por cero;
- load/store desalineado (`ld`, `sd`, `lh`);
- dirección de datos inválida;
- dirección de código inválida;
- transferencia de control en delay slot.

**No fatales** (se registran y la ejecución continúa):

- lectura de memoria no inicializada;
- división FP por cero;
- stalls RAW/WAW/WAR/estructurales;
- branch taken / misprediction.

Cada caso deja en la traza la línea `E <kind> <unit> <status> <reg>` y el
contador correspondiente en `S`.

---

## 6. E/S

| Función | Programa |
|---|---|
| 1: entero sin signo | `io/terminal_unsigned.s`, `io/terminal_output.s` |
| 2: entero con signo | `io/terminal_output.s`, `io/terminal_input_int.s` |
| 3: double | `io/terminal_output.s`, `io/terminal_input_double.s` |
| 4: cadena | `io/terminal_output.s`, `parser/strings.s` |
| 5: píxel | `io/graphics.s`, `io/graphics_oob.s` |
| 6: limpiar texto | `io/terminal_clear_text.s` |
| 7: limpiar gráficos | `io/terminal_clear_graphics.s` |
| 8: leer línea | `io/terminal_input_int.s`, `io/terminal_input_double.s` |
| 9: leer carácter | `io/terminal_input_char.s` |

---

## 7. Huecos conocidos

No es necesario cubrir exhaustivamente todas las combinaciones (3 flags
booleanos × latencias × tamaños de memoria), pero quedan casos que conviene
agregar cuando se implemente la UI o cuando aparezca un bug:

1. **Archivos CRLF y BOM.** QtMips64 los soporta y hay un test nativo; el
   corpus golden no incluye un archivo con esas características para no
   depender de la normalización de line endings de Git. Agregar como test
   unitario del ensamblador TypeScript.
2. **Backspace en la terminal.** `Terminal::inputChar` maneja el código 8; no
   hay un caso golden con un archivo de entrada que lo incluya.
3. **Reset simple, reset completo, breakpoints y máquina del tiempo.** Son
   operaciones de `Simulator`, no del pipeline; se verifican mejor con tests
   de integración TypeScript que con trazas de un solo programa.
4. **Cambio de arquitectura después de cargar.** Cubierto parcialmente por
   `smallmem`/`bigmem`, pero no por un cambio en caliente.
5. **Líneas largas y límites del parser.** Hay errores de `.org`, `.align`,
   `.space`, inmediatos, registros y operandos, pero no un caso de línea
   excesivamente larga.
6. **`$f0` como alias.** QtMips64 acepta `f0` pero no `$f0`; conviene
   documentarlo como diferencia/limitación.
7. **División `INT64_MIN / -1`.** El C++ original tiene comportamiento
   indefinido; no se incluye como golden hasta definir la semántica esperada.
8. **Casos de UI.** Layout, perspectivas, temas, i18n, accesibilidad y
   terminal interactiva se verifican con Playwright, no con el oráculo.

---

## 8. Cómo agregar un caso

1. Crear el programa en `testdata/programs/<categoría>/<nombre>.s`.
2. Si necesita entrada, crear `testdata/inputs/<nombre>.txt`.
3. Agregar una entrada en `testdata/manifest.json`:

```json
{
  "name": "categoria/nombre.variante",
  "program": "testdata/programs/categoria/nombre.s",
  "flags": ["--forwarding", "0"],
  "input": null,
  "max": 2000
}
```

4. Regenerar:

```sh
python3 tools/generate-golden.py --case categoria/nombre
```

5. Revisar la traza y confirmar que el caso hace lo esperado.

Para programas largos, agregar `--summary` a `flags` para guardar solo el
estado final.
