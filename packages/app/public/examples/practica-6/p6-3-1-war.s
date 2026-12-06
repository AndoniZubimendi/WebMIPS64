;; name = Atasco WAR
;; author = Cátedra de Arquitectura de Computadoras - UNLP
;; date = 2025-10-24
;; url = https://weblidi.info.unlp.edu.ar/catedras/arquitectura/
;; webmips.config.forwarding = on
;; webmips.config.branchMode = off
;; webmips.registers = convention

; Practica 6 - Parte 3, ejercicio 1: atasco WAR
; Programa dado en el enunciado.
;
; Nota: los registros arrancan en cero, por lo que ddiv divide por cero y el
; simulador reporta el evento. Se conserva el programa original para analizar
; el WAR; para un resultado concreto habria que inicializar $t2 y $t3.
;
; Fuente: Práctica 6

        .code
        ddiv  $t1, $t2, $t3
        dadd  $t1, $t2, $t3
        halt
