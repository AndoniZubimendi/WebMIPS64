;; name = Subrutinas B · error intencional
;; author = Cátedra de Arquitectura de Computadoras - UNLP
;; date = 2025-10-24
;; url = https://weblidi.info.unlp.edu.ar/catedras/arquitectura/
;; webmips.config.forwarding = on
;; webmips.config.branchMode = off
;; webmips.registers = convention

; Practica 4 - Parte 2, ejercicio 5B: subrutinas anidadas
; Errores intencionales de convencion: `jal espar` pierde $ra y $t0 se usa
; como acumulador a traves de la llamada. Sirve para analizar el error.
;
; Fuente: Práctica 4
        .data
        resultado: .word 0

        .code
        daddi $a0, $0, 5
        jal cant0
        sd $v0, resultado($0)
        halt

; v0: devuelve la cantidad de bits 0 que tiene un numero de 64 bits
; a0: numero entero cualquiera
cant0:
        daddi $t0, $0, 0
        daddi $t1, $0, 64
loop:
        jal   espar
        dadd  $t0, $t0, $v0
        ; desplazo a la derecha para quitar el ultimo bit
        dsrl  $a0, $a0, 1
        daddi $t1, $t1, -1
        bnez  $t1, loop
        jr    $ra

espar:
    andi $t0, $a0, 1
    xori $v0, $t0, 1
    jr   $ra
