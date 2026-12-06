; Practica 5 - Parte 4, ejercicio 1: forwarding basico
; Programa dado en el enunciado.
; Ejecutar con forwarding deshabilitado y habilitado, y comparar RAW/CPI.
;
; Fuente: Practica 5 - CPI. Atascos RAW. Forwarding..docx

        .data
A:      .word 1
B:      .word 2

        .code
        ld    $t1, A($zero)
        ld    $t2, B($zero)
        sd    $t2, A($zero)
        sd    $t1, B($zero)
        halt
