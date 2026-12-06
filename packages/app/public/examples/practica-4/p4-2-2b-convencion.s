;; name = Convención B · error intencional
;; author = Cátedra de Arquitectura de Computadoras - UNLP
;; date = 2025-10-24
;; url = https://weblidi.info.unlp.edu.ar/catedras/arquitectura/
;; webmips.config.forwarding = on
;; webmips.config.branchMode = off
;; webmips.registers = convention

; Practica 4 - Parte 2, ejercicio 2B: salvado de registros
; Error intencional de convencion: despues de `jal subrutina` se sigue usando
; $a0, que no esta garantizado que se preserve. La subrutina queda vacia para
; que el error sea el uso del registro, no una modificacion concreta.
;
; Fuente: Práctica 4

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
