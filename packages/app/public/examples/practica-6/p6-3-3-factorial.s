;; name = Factorial con lazo
;; author = Cátedra de Arquitectura de Computadoras - UNLP
;; date = 2025-10-24
;; url = https://weblidi.info.unlp.edu.ar/catedras/arquitectura/
;; webmips.config.forwarding = on
;; webmips.config.branchMode = off
;; webmips.registers = convention

; Practica 6 - Parte 3, ejercicio 3: analisis de atascos (factorial)
; Programa dado en el enunciado: calcula en $t2 el factorial de $t1.
; Ejecutar con forwarding activado.
;
; Fuente: Práctica 6

        .code
        daddi $t1, $zero, 5        ; n = 5
        daddi $t2, $zero, 1        ; f = 1
loop:
        dmul  $t2, $t2, $t1     ; f = f*n
        daddi $t1, $t1, -1      ; n = n-1
        bnez  $t1, loop
        halt
