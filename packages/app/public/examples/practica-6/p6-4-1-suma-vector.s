; Practica 6 - Parte 4, ejercicio 1: analisis de atascos con lazos
; Programa dado en el enunciado: suma el vector A y guarda en SUM.
; Verificar con forwarding desactivado/activado y con la variante de daddi.
;
; Fuente: Practica 6 - Cauce y Atascos.docx

        .data
A:      .word 2, 1, 3
SUM:    .word 0

        .code
        daddi $t2, $zero, 0
        ld    $t1, SUM($zero)
        daddi $t3, $zero, 3
loop:
        ld    $t4, A($t2)
        dadd  $t1, $t1, $t4
        daddi $t3, $t3, -1
        daddi $t2, $t2, 8
        bnez  $t3, loop
        sd    $t1, SUM($zero)
        halt
