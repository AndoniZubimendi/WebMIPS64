# Oráculo de comportamiento

`webmips64-oracle` linkea el motor portable de **QtMips64**
(`QtMips64/src/core`, sin Qt ni MFC) y emite una traza de estado por ciclo.
WebMIPS64 usa esas trazas como referencia: el motor TypeScript debe producir
exactamente el mismo texto para el mismo programa y configuración.

## Compilar

Desde `webmips/`:

```sh
cmake -S tools/oracle -B build/oracle -G Ninja -DCMAKE_BUILD_TYPE=Release
cmake --build build/oracle
```

Si el repositorio de QtMips64 no está en `../QtMips64`, indicá la ruta:

```sh
cmake -S tools/oracle -B build/oracle -G Ninja \
      -DQTMIPS64_CORE_DIR=/ruta/a/QtMips64/src/core
```

## Uso

```sh
./build/oracle/webmips64-oracle ../QtMips64/examples/war.s
./build/oracle/webmips64-oracle programa.s --delayslot 1 --forwarding 0
./build/oracle/webmips64-oracle programa.s --summary
```

Opciones principales:

| Opción | Significado |
|---|---|
| `--codebits N` | bits de memoria de código (8..13) |
| `--databits N` | bits de memoria de datos (4..11) |
| `--add N` | latencia FP ADD (2..8) |
| `--mul N` | latencia FP MUL (2..8) |
| `--div N` | latencia FP DIV (10..30) |
| `--forwarding 0\|1` | forwarding |
| `--delayslot 0\|1` | delay slot |
| `--btb 0\|1` | branch target buffer |
| `--input FILE` | líneas de entrada para la terminal |
| `--max N` | máximo de ciclos |
| `--summary` | emitir solo el estado final |

## Formato de traza

La primera línea identifica el formato. Luego vienen la configuración y el
estado inicial:

```text
WEBMIPS64-TRACE 1
CFG codebits=10 databits=10 add=4 mul=7 div=24 forwarding=1 delayslot=0 btb=0 registersasnumbers=0
ASM OK
CODE <hex>
CSTAT <hex>
DATA <hex>
DSTAT <hex>
CL <i> <texto>
DL <i> <texto>
```

Cada ciclo emite:

```text
C <ciclo> STATE <estado> CPU <status> PC <hex> FCC <0|1>
R <64 valores hex16:source>
W <64 valores hex16:source>
P IF <0|1>,<hex> ID ... EX ... A ... M ... DIV ... MEM ... WB ...
S <ciclos> <instrucciones> <loads> <stores> <raw> <waw> <war> <structural> <bt> <bms>
E <kind> <unit> <status> <reg>
T <texto escapado estilo C>
MMH <fnv1a32>
MEMH <fnv1a32 code> <fnv1a32 data> <fnv1a32 dstat> <fnv1a32 screen>
```

La traza termina con:

```text
END <estado> <ciclos> <instrucciones>
```

Si el ensamblado falla:

```text
ASM ERR
ERR <texto escapado>
END ASM_ERROR 0 0
```

Los enums se emiten como enteros, usando los valores de `QtMips64/src/core/types.h`.
Los hashes son FNV-1a de 32 bits y se imprimen en hexadecimal de 8 dígitos.

## Generar todas las trazas

```sh
python3 tools/generate-golden.py
```

El manifiesto está en `testdata/manifest.json` y las trazas se escriben en
`testdata/golden/`. Las trazas se comprimen con gzip determinista (`mtime=0`).
