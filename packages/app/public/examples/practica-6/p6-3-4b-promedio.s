; Practica 6 - Parte 3, ejercicio 4b: etapas y atascos (promedio)
; Fragmento de programa dado en el enunciado.
;
; Adaptacion: se agrega `.data` con suma, cant y prom; los valores son de
; prueba. El ejercicio pide completar las etapas a mano.
;
; Fuente: Practica 6 - Cauce y Atascos.docx

        .data
suma:   .word 10
cant:   .word 4
prom:   .word 0

        .code
        ld    $t1, suma($zero)
        ld    $t2, cant($zero)
        ddiv  $t3, $t1, $t2
        sd    $t3, prom($zero)
        halt
