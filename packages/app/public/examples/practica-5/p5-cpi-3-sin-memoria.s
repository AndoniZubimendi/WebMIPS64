; Practica 5 - CPI, ejercicio 3: calculo de CPI
; Programa dado en el enunciado. No usa memoria de datos.
; Los registros arrancan en cero; sirve para contar instrucciones/ciclos.
;
; Fuente: Practica 5 - CPI. Atascos RAW. Forwarding..docx

        .code
        daddi $t2, $t3, 5
        dsub  $t4, $t3, $t5
        xor   $t6, $t3, $t5
        nop
        halt
