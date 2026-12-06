;; name = Atasco WAW
;; author = Cátedra de Arquitectura de Computadoras - UNLP
;; date = 2025-10-24
;; url = https://weblidi.info.unlp.edu.ar/catedras/arquitectura/
;; webmips.config.forwarding = on
;; webmips.config.branchMode = off
;; webmips.registers = convention

; Practica 6 - Parte 3, ejercicio 1: atasco WAW
; Programa dado en el enunciado.
;
; Fuente: Práctica 6

        .code
        dmul  $t1, $zero, $zero
        dmul  $t3, $t1, $t2
        dadd  $t2, $zero, $zero
        halt
