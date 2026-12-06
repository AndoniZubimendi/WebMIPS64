;; name = Copiar vector
;; author = Cátedra de Arquitectura de Computadoras - UNLP
;; date = 2025-10-24
;; url = https://weblidi.info.unlp.edu.ar/catedras/arquitectura/
;; webmips.config.forwarding = on
;; webmips.config.branchMode = off
;; webmips.registers = convention

; Practica 5 - Parte 4, ejercicio 3: optimizacion de CPI
; Programa dado en el enunciado: copia src a dest.
;
; Nota: el enunciado usa `daddi $t0,$zero,12` aunque src tiene 8 elementos.
; Se conserva el valor original para no alterar el ejercicio.
;
; Fuente: Práctica 5

        .data
src:    .word 1, 2, 3, 4, 5, 6, 7, 8
dest:   .space 64

        .text
        daddi $t0, $zero, 12
        daddi $t3, $zero, src
        daddi $t2, $zero, dest
loop:
        ld    $t1, 0($t3)
        sd    $t1, 0($t2)
        daddi $t3, $t3, 8
        daddi $t2, $t2, 8
        daddi $t0, $t0, -1
        bnez  $t0, loop
        halt
