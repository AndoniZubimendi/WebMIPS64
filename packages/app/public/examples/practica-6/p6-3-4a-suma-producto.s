; Practica 6 - Parte 3, ejercicio 4a: etapas y atascos (suma y producto)
; Fragmento de programa dado en el enunciado.
;
; Adaptacion: se agrega `.data` con A, B, MULT y SUMA para poder ejecutarlo;
; los valores son de prueba. El ejercicio pide completar las etapas a mano.
;
; Fuente: Practica 6 - Cauce y Atascos.docx

        .data
A:      .word 7
B:      .word 6
MULT:   .word 0
SUMA:   .word 0

        .code
        ld    $t1, A($zero)
        ld    $t2, B($zero)
        dmul  $t3, $t1, $t2
        sd    $t3, MULT($zero)
        dadd  $t3, $t1, $t2
        sd    $t3, SUMA($zero)
        halt
