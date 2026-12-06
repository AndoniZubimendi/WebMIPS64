;; name = ld vs lb vs lbu
;; author = Cátedra de Arquitectura de Computadoras - UNLP
;; date = 2025-10-24
;; url = https://weblidi.info.unlp.edu.ar/catedras/arquitectura/
;; webmips.config.forwarding = on
;; webmips.config.branchMode = off
;; webmips.registers = convention

; Practica 4 - Parte 1, ejercicio 7b: ld vs lb vs lbu
; Programa dado en el enunciado. Ejecutar y comparar $t1, $t2 y $t3.
;
; Fuente: Práctica 4

        .data
datos:  .byte -2, 2, 2, 2, 2, 2

        .code
        ld  $t1, datos($zero)
        lb  $t2, datos($zero)
        lbu $t3, datos($zero)
        halt
