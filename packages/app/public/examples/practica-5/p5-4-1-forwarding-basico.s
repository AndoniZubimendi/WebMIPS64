;; name = Forwarding · básico
;; author = Cátedra de Arquitectura de Computadoras - UNLP
;; date = 2025-10-24
;; url = https://weblidi.info.unlp.edu.ar/catedras/arquitectura/
;; webmips.config.forwarding = on
;; webmips.config.branchMode = off
;; webmips.registers = convention

; Practica 5 - Parte 4, ejercicio 1: forwarding basico
; Programa dado en el enunciado.
; Ejecutar con forwarding deshabilitado y habilitado, y comparar RAW/CPI.
;
; Fuente: Práctica 5

        .data
A:      .word 1
B:      .word 2

        .code
        ld    $t1, A($zero)
        ld    $t2, B($zero)
        sd    $t2, A($zero)
        sd    $t1, B($zero)
        halt
