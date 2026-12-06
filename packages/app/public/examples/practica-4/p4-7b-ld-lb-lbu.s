; Practica 4 - Parte 1, ejercicio 7b: ld vs lb vs lbu
; Programa dado en el enunciado. Ejecutar y comparar $t1, $t2 y $t3.
;
; Fuente: Practica 4 - MIPS. Pila, Subrutina y Convencion.docx

        .data
datos:  .byte -2, 2, 2, 2, 2, 2

        .code
        ld  $t1, datos($zero)
        lb  $t2, datos($zero)
        lbu $t3, datos($zero)
        halt
