;; name = Convención D · error intencional
;; author = Cátedra de Arquitectura de Computadoras - UNLP
;; date = 2025-10-24
;; url = https://weblidi.info.unlp.edu.ar/catedras/arquitectura/
;; webmips.config.forwarding = on
;; webmips.config.branchMode = off
;; webmips.registers = convention

; Practica 4 - Parte 2, ejercicio 2D: salvado de registros
; Error intencional de convencion: `espar` usa $t0, que es el contador del
; lazo en el programa principal. El resto del programa esta pensado para
; ejecutar y mostrar el efecto del error.
;
; Fuente: Práctica 4

        .data
tabla: .word 1, 2, 3, 4, 5, 6, 7, 8, 9, 10
resultado: .word 0

        .code
        daddi $t0, $0, 10        ; dimension
        daddi $t1, $0, 0         ; contador
        daddi $t2, $0, 0         ; desplazamiento
loop:
        beqz  $t0, fin
        ld    $a0, tabla($t2)
        jal   espar
        bnez  $v0, seguir
        daddi $t1, $t1, 1
seguir:
        daddi $t0, $t0, -1
        daddi $t2, $t2, 8
        j     loop
fin:
        sd    $t1, resultado($0)
        halt

espar:
    andi $t0, $a0, 1
    xori $v0, $t0, 1
    jr   $ra
