;; name = CPI · sin memoria
;; author = Cátedra de Arquitectura de Computadoras - UNLP
;; date = 2025-10-24
;; url = https://weblidi.info.unlp.edu.ar/catedras/arquitectura/
;; webmips.config.forwarding = on
;; webmips.config.branchMode = off
;; webmips.registers = convention

; Practica 5 - CPI, ejercicio 3: calculo de CPI
; Programa dado en el enunciado. No usa memoria de datos.
; Los registros arrancan en cero; sirve para contar instrucciones/ciclos.
;
; Fuente: Práctica 5

        .code
        daddi $t2, $t3, 5
        dsub  $t4, $t3, $t5
        xor   $t6, $t3, $t5
        nop
        halt
