// Programa de bienvenida. Sirve para probar el flujo completo en el celular.
export const DEFAULT_PROGRAM = `; WebMIPS64 — programa de bienvenida
; Ensamblá, ejecutá y mirá los registros y la terminal.

.data
msg: .asciiz "Hola WebMIPS64!\\n"

.text
    lui     r3, 1           ; base de MMIO
    daddi   r2, r0, msg
    sd      r2, 8(r3)       ; puntero a la cadena
    daddi   r1, r0, 4       ; función 4: imprimir cadena
    sw      r1, 0(r3)

    daddi   r4, r0, 0       ; suma
    daddi   r5, r0, 5       ; contador
loop:
    dadd    r4, r4, r5
    daddi   r5, r5, -1
    bnez    r5, loop
    halt
`;
