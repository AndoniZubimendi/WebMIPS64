;; name = BTS · lazo for
;; author = Cátedra de Arquitectura de Computadoras - UNLP
;; date = 2025-10-24
;; url = https://weblidi.info.unlp.edu.ar/catedras/arquitectura/
;; webmips.config.forwarding = on
;; webmips.config.branchMode = off
;; webmips.registers = convention

; Practica 5 - Parte 3, ejercicio 2: BTS en bucle for
; Programa dado en el enunciado.
;
; Adaptacion: se unifica `res`/`RES` en un solo label. Probar N=4 y N=1000
; cambiando la primera daddi.
;
; Fuente: Práctica 5

        .data
res:    .word 0

        .code
        daddi $t1, $zero, 4
        daddi $t2, $zero, 3
        daddi $t3, $zero, 0
loop:
        dadd  $t3, $t3, $t2
        daddi $t1, $t1, -1
        bnez  $t1, loop
        sd    $t3, res($zero)
        halt
