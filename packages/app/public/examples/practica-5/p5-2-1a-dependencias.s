; Practica 5 - Parte 2, ejercicio 1A: dependencias de datos
; Programa A dado en el enunciado.
;
; Adaptacion: se agrega `.data` con A y un halt para poder ejecutarlo. El
; programa original usa $t0 sin inicializar en la ultima daddi; se conserva
; para no alterar el analisis de dependencias.
;
; Fuente: Practica 5 - CPI. Atascos RAW. Forwarding..docx

        .data
A:      .word 0, 0

        .code
        daddi $t1, $zero, 5
        daddi $t2, $zero, 7
        slt   $t3, $t1, $t2
        daddi $t1, $zero, 1
        and   $t4, $t3, $t1
        daddi $t1, $t0, 8
        sd    $t4, A($t1)
        halt
