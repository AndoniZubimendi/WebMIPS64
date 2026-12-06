;; name = Subrutinas C · error intencional
;; author = Cátedra de Arquitectura de Computadoras - UNLP
;; date = 2025-10-24
;; url = https://weblidi.info.unlp.edu.ar/catedras/arquitectura/
;; webmips.config.forwarding = on
;; webmips.config.branchMode = off
;; webmips.registers = convention

; Practica 4 - Parte 2, ejercicio 5C: subrutinas anidadas
; Errores intencionales de convencion: `diffvol` no preserva $ra antes de las
; llamadas anidadas a `vol` y usa $t0 (caller-saved) para conservar el primer
; volumen. Por eso no retorna al programa principal; sirve para analizar.
;
; Fuente: Práctica 4

        .data
resultado: .word 0

        .code
        daddi $sp, $0, 0x400
        daddi $a0, $0, 10
        daddi $a1, $0, 4
        jal diffvol
        sd $v0, resultado($0)
        halt


; v0: volumen de un cubo
; a0: longitud del lado del cubo
vol:
        daddi $sp, $sp, -16
        sd    $ra, 0($sp)
        sd    $s0, 8($sp)
        dadd  $s0, $0, $a0
        dmul  $s0, $a0, $a0
        dmul  $s0, $s0, $a0
        daddi $v0, $s0, 0
        ld    $ra, 0($sp)
        ld    $s0, 8($sp)
        daddi $sp, $sp, 16
        jr    $ra

; v0: diferencia de volumen de los cubos
; a0: longitud del lado del cubo mas grande
; a1: longitud del lado del cubo mas chico
diffvol:
        jal   vol
        daddi $t0, $v0, 0
        daddi $a0, $a1, 0
        jal   vol
        dsub  $v0, $t0, $v0
        jr    $ra
