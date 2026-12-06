; Practica 5 - Parte 3, ejercicio 1: BTS en salto condicional
; Programa dado en el enunciado.
;
; Adaptacion: se agrega C en `.data`. Probar A=1/B=2 y A=2/B=1.
;
; Fuente: Practica 5 - CPI. Atascos RAW. Forwarding..docx

        .data
A:      .word 1
B:      .word 2
C:      .word 0

        .code
        ld    $t1, A($zero)
        ld    $t2, B($zero)
        bne   $t1, $t2, no
        daddi $t3, $zero, 1
        j     fin
no:
        daddi $t3, $zero, 0
fin:
        sd    $t3, C($zero)
        halt
