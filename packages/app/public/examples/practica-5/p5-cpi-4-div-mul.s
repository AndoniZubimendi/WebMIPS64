;; name = CPI · div/mul
;; author = Cátedra de Arquitectura de Computadoras - UNLP
;; date = 2025-10-24
;; url = https://weblidi.info.unlp.edu.ar/catedras/arquitectura/
;; webmips.config.forwarding = on
;; webmips.config.branchMode = off
;; webmips.registers = convention

; Practica 5 - CPI, ejercicio 4: CPI con division y multiplicacion
; Programa dado en el enunciado.
;
; Nota: los registros arrancan en cero, asi que `ddiv` divide por cero y el
; simulador reporta el evento. Para observar las latencias con valores reales
; habria que inicializar $t3 y $t5 (la UI todavia no permite editar registros).
;
; Fuente: Práctica 5

        .code
        ddiv  $t6, $t3, $t5
        dmul  $t4, $t3, $t5
        daddi $t2, $t3, 5
        halt
