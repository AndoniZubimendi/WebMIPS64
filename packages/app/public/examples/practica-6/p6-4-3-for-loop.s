;; name = Lazo for
;; author = Cátedra de Arquitectura de Computadoras - UNLP
;; date = 2025-10-24
;; url = https://weblidi.info.unlp.edu.ar/catedras/arquitectura/
;; webmips.config.forwarding = on
;; webmips.config.branchMode = off
;; webmips.registers = convention

; Practica 6 - Parte 4, ejercicio 3: CPI con lazo for
; Programa dado en el enunciado: multiplica por 2 los valores de datos.
;
; Adaptacion: `res` se declara con .space 64 porque se escriben 8 palabras;
; el enunciado lo declara como .word 0 y desbordaria.
;
; Fuente: Práctica 6

        .data
cant:   .word 8
datos:  .word 1, 2, 3, 4, 5, 6, 7, 8
res:    .space 64

        .code
        dadd  $t1, $zero, $zero
        ld    $t2, cant($zero)
loop:
        ld    $t3, datos($t1)
        daddi $t2, $t2, -1
        dsll  $t3, $t3, 1
        sd    $t3, res($t1)
        daddi $t1, $t1, 8
        bnez  $t2, loop
        halt
