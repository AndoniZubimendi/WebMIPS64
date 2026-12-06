; Practica 4 - Parte 2, ejercicio 2C: salvado de registros
; Programa de ejemplo con uso correcto: la subrutina recibe $a0/$a1 y retorna
; el resultado en $v0.
;
; Fuente: Practica 4 - MIPS. Pila, Subrutina y Convencion.docx
        .data
variable: .word 0

        .code
        daddi $a0, $0, 5
        daddi $a1, $0, 7
        jal   subrutina
        dmul  $t2, $a0, $v0
        sd    $t2, variable($0)
        halt

subrutina:
        dadd $v0, $a0, $a1
        jr $ra

