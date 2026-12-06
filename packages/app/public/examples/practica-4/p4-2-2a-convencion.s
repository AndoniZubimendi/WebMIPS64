;; name = Convención A · error intencional
;; author = Cátedra de Arquitectura de Computadoras - UNLP
;; date = 2025-10-24
;; url = https://weblidi.info.unlp.edu.ar/catedras/arquitectura/
;; webmips.config.forwarding = on
;; webmips.config.branchMode = off
;; webmips.registers = convention

; Practica 4 - Parte 2, ejercicio 2A: salvado de registros
; Error intencional de convencion: la subrutina modifica $t0/$t1 y devuelve
; el resultado en $t2 sin preservar registros. Sirve como ejemplo ejecutable
; de uso incorrecto para comparar con la convencion correcta.
;
; Fuente: Práctica 4
        .data
        variable: .word 0

        .code
        daddi $t0, $0, 5
        daddi $t1, $0, 7
        jal   subrutina
        sd    $t2, variable($0)
        halt

subrutina:
        daddi $t4, $0, 2
        dmul  $t0, $t0, $t4
        dmul  $t1, $t1, $t4
        dadd  $t2, $t1, $t0
        jr    $ra
