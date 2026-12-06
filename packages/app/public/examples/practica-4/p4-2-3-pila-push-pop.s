;; name = Pila · push/pop (completar)
;; author = Cátedra de Arquitectura de Computadoras - UNLP
;; date = 2025-10-24
;; url = https://weblidi.info.unlp.edu.ar/catedras/arquitectura/
;; webmips.config.forwarding = on
;; webmips.config.branchMode = off
;; webmips.registers = convention

; Practica 4 - Parte 2, ejercicio 3: uso de la pila
; Modelo para el alumno: implementar push/pop con daddi/sd/ld en los lugares
; indicados. El programa esta incompleto a proposito.
;
; Fuente: Práctica 4

        .code
        daddi $sp, $0, 0x400
        daddi $t0, $0, 5
        daddi $t1, $0, 8
        ; reemplazar por: push  $t0
        ; reemplazar por: push  $t1
        ; reemplazar por: pop   $t0
        ; reemplazar por: pop   $t1
        halt
