;; name = Resto con div/mul
;; author = Cátedra de Arquitectura de Computadoras - UNLP
;; date = 2025-10-24
;; url = https://weblidi.info.unlp.edu.ar/catedras/arquitectura/
;; webmips.config.forwarding = on
;; webmips.config.branchMode = off
;; webmips.registers = convention

; Practica 6 - Parte 3, ejercicio 3: analisis de atascos (resto)
; Programa dado en el enunciado: calcula en $t4 el resto de $t1 div $t2.
; Ejecutar con forwarding activado.
;
; Fuente: Práctica 6

        .code
        daddi $t1, $zero, 30       ; a = 30
        daddi $t2, $zero, 4        ; b = 4
        ddiv  $t3, $t1, $t2     ; c = a div b = 7
        dmul  $t3, $t3, $t2     ; c*b = 7*4 = 28
        dsub  $t4, $t1, $t3     ; resto = a - c*b = 2
        halt
