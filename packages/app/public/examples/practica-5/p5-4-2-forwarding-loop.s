;; name = Forwarding · lazo
;; author = Cátedra de Arquitectura de Computadoras - UNLP
;; date = 2025-10-24
;; url = https://weblidi.info.unlp.edu.ar/catedras/arquitectura/
;; webmips.config.forwarding = on
;; webmips.config.branchMode = off
;; webmips.registers = convention

; Practica 5 - Parte 4, ejercicio 2 (y Practica 6, ejercicios 1, 2 y 2.1):
; forwarding con lazos.
;
; Programa base dado en el enunciado. Probar B=3 y B=1000, con forwarding
; deshabilitado/habilitado, BTB y delay slot segun el ejercicio.
;
; Fuente: Práctica 5 y Práctica 6

        .data
A:      .word 1
B:      .word 3
C:      .word 0

        .code
        ld    $t1, A($zero)
        ld    $t2, B($zero)
loop:
        dsll  $t1, $t1, 1
        daddi $t2, $t2, -1
        bnez  $t2, loop
        sd    $t1, C($zero)
        halt
