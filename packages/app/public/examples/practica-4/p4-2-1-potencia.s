;; name = Potencia
;; author = Cátedra de Arquitectura de Computadoras - UNLP
;; date = 2025-10-24
;; url = https://weblidi.info.unlp.edu.ar/catedras/arquitectura/
;; webmips.config.forwarding = on
;; webmips.config.branchMode = off
;; webmips.registers = convention

; Practica 4 - Parte 2, ejercicio 1: subrutina potencia
; Programa completo dado en el enunciado.
;
; Fuente: Práctica 4

        .data
base:      .word 5
exponente: .word 4
result:    .word 0

        .code
        ld   $a0, base($zero)
        ld   $a1, exponente($zero)
        jal  potencia
        sd   $v0, result($zero)
        halt

potencia:
        daddi $v0, $zero, 1
lazo:
        beqz  $a1, terminar
        daddi $a1, $a1, -1
        dmul  $v0, $v0, $a0
        j     lazo
terminar:
        jr    $ra
