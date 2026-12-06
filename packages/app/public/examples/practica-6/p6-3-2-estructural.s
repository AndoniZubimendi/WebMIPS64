;; name = Atasco estructural
;; author = Cátedra de Arquitectura de Computadoras - UNLP
;; date = 2025-10-24
;; url = https://weblidi.info.unlp.edu.ar/catedras/arquitectura/
;; webmips.config.forwarding = on
;; webmips.config.branchMode = off
;; webmips.registers = convention

; Practica 6 - Parte 3, ejercicio 2: atasco estructural
; Programa dado en el enunciado.
;
; Adaptacion: se agrega halt al final. Probar con 2, 3 y 4 NOP.
;
; Fuente: Práctica 6

        .code
        dmul  $t1, $zero, $zero
        nop
        nop
        nop
        halt
