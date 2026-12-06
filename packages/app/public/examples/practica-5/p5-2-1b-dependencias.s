; Practica 5 - Parte 2, ejercicio 1B: dependencias de datos
; Programa B dado en el enunciado.
;
; Adaptacion: se agregan A, B, C y R en `.data` con valores de prueba, mas un
; halt, para poder ejecutarlo.
;
; Fuente: Practica 5 - CPI. Atascos RAW. Forwarding..docx

        .data
A:      .word 1
B:      .word 2
C:      .word 3
R:      .word 0

        .code
        ld    $t1, A($zero)
        dsll  $t1, $t1, 2
        ld    $t2, B($zero)
        dsub  $t1, $t1, $t2
        ld    $t3, C($zero)
        dadd  $t1, $t1, $t3
        sd    $t1, R($zero)
        halt
