; Practica 5 - CPI, ejercicio 4: CPI con division y multiplicacion
; Programa dado en el enunciado.
;
; Nota: los registros arrancan en cero, asi que `ddiv` divide por cero y el
; simulador reporta el evento. Para observar las latencias con valores reales
; habria que inicializar $t3 y $t5 (la UI todavia no permite editar registros).
;
; Fuente: Practica 5 - CPI. Atascos RAW. Forwarding..docx

        .code
        ddiv  $t6, $t3, $t5
        dmul  $t4, $t3, $t5
        daddi $t2, $t3, 5
        halt
