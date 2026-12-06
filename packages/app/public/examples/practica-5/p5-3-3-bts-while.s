; Practica 5 - Parte 3, ejercicio 3: BTS en bucle while
; Programa dado en el enunciado.
;
; Adaptacion: se inicializa `res` en 0 y se usa el mismo label en mayusculas
; y minusculas de forma consistente.
;
; Fuente: Practica 5 - CPI. Atascos RAW. Forwarding..docx

        .data
A:      .word 1, 3, 2, 0
res:    .word 0

        .code
        daddi $t1, $zero, 0
        daddi $t2, $zero, 0
loop:
        ld    $t3, A($t1)
        beqz  $t3, fin
        dadd  $t2, $t2, $t3
        daddi $t1, $t1, 8
        j     loop
fin:
        sd    $t2, res($zero)
        halt
