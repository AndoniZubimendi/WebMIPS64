; Practica 6 - Parte 3, ejercicio 1: atasco WAR
; Programa dado en el enunciado.
;
; Nota: los registros arrancan en cero, por lo que ddiv divide por cero y el
; simulador reporta el evento. Se conserva el programa original para analizar
; el WAR; para un resultado concreto habria que inicializar $t2 y $t3.
;
; Fuente: Practica 6 - Cauce y Atascos.docx

        .code
        ddiv  $t1, $t2, $t3
        dadd  $t1, $t2, $t3
        halt
