; Practica 4 - Parte 2, ejercicio 2B: salvado de registros
; Error intencional de convencion: despues de `jal subrutina` se sigue usando
; $a0, que no esta garantizado que se preserve. La subrutina queda vacia para
; que el error sea el uso del registro, no una modificacion concreta.
;
; Fuente: Practica 4 - MIPS. Pila, Subrutina y Convencion.docx

        .data
tabla: .word 1, 6, 3, 8, 5, 6, 10, 2, 4, 1

        .code
        daddi $a0, $0, tabla
        jal   subrutina
        daddi $t0, $0, 10
        daddi $t1, $0, 0
loop:
        beqz  $t0, fin
        ld    $t2, 0($a0)
        dadd  $t1, $t1, $t2
        daddi $t0, $t0, -1
        daddi $a0, $a0, 8
        j     loop
fin:
        halt


subrutina:
        ld $v0, 0($a0)
        jr $ra
