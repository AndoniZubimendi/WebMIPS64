; Practica 6 - Parte 3, ejercicio 1: atasco WAW
; Programa dado en el enunciado.
;
; Fuente: Practica 6 - Cauce y Atascos.docx

        .code
        dmul  $t1, $zero, $zero
        dmul  $t3, $t1, $t2
        dadd  $t2, $zero, $zero
        halt
