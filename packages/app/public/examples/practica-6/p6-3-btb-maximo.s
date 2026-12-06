; Practica 6 - Parte 1, ejercicio 3 (y Parte 2, ejercicio 2):
; utilidad del BTB / correccion con delay slot.
;
; Programa dado en el enunciado: calcula el maximo de A.
; Ejecutar con/sin BTB y con delay slot segun corresponda.
;
; Fuente: Practica 6 - Cauce y Atascos.docx

        .data
A:      .word 2, 1, 3, 1, 4, 1
MAX:    .word -1

        .code
        ld    $t1, MAX($zero)
        daddi $t2, $zero, 0
        daddi $t3, $zero, 6
loop:
        ld    $t4, A($t2)
        slt   $t5, $t1, $t4
        beqz  $t5, chico
        daddi $t1, $t4, 0
chico:
        daddi $t2, $t2, 8
        daddi $t3, $t3, -1
        bnez  $t3, loop
        sd    $t1, MAX($zero)
        halt
