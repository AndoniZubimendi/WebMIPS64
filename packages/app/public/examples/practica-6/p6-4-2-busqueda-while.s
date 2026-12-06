;; name = Búsqueda while
;; author = Cátedra de Arquitectura de Computadoras - UNLP
;; date = 2025-10-24
;; url = https://weblidi.info.unlp.edu.ar/catedras/arquitectura/
;; webmips.config.forwarding = on
;; webmips.config.branchMode = off
;; webmips.registers = convention

; Practica 6 - Parte 4, ejercicio 2: CPI con lazo while
; Adaptacion: se reemplaza $t10 por $t9, porque WinMIPS64 no tiene alias
; $t10. Probar forwarding activado, BTB desactivado/activado y la variante
; con DS.
;
; Fuente: Práctica 6

        .data
tabla:  .word 20, 1, 14, 7, 12, 11
num:    .word 7
long:   .word 6
res:    .word 0

        .code
        ld    $t1, long($zero)
        ld    $t2, num($zero)
        dadd  $t3, $zero, $zero
        dadd  $t9, $zero, $zero
loop:
        ld    $t4, tabla($t3)
        beq   $t4, $t2, listo
        daddi $t1, $t1, -1
        daddi $t3, $t3, 8
        bnez  $t1, loop
        j     fin
listo:
        daddi $t9, $zero, 1
fin:
        sd    $t9, res($zero)
        halt
