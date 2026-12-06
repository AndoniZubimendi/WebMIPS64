;; name = Promedio
;; author = Cátedra de Arquitectura de Computadoras - UNLP
;; date = 2025-10-24
;; url = https://weblidi.info.unlp.edu.ar/catedras/arquitectura/
;; webmips.config.forwarding = on
;; webmips.config.branchMode = off
;; webmips.registers = convention

; Practica 6 - Parte 3, ejercicio 4b: etapas y atascos (promedio)
; Fragmento de programa dado en el enunciado.
;
; Adaptacion: se agrega `.data` con suma, cant y prom; los valores son de
; prueba. El ejercicio pide completar las etapas a mano.
;
; Fuente: Práctica 6

        .data
suma:   .word 10
cant:   .word 4
prom:   .word 0

        .code
        ld    $t1, suma($zero)
        ld    $t2, cant($zero)
        ddiv  $t3, $t1, $t2
        sd    $t3, prom($zero)
        halt
