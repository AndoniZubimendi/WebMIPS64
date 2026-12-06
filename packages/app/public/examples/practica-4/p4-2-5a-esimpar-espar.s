;; name = Subrutinas A · error intencional
;; author = Cátedra de Arquitectura de Computadoras - UNLP
;; date = 2025-10-24
;; url = https://weblidi.info.unlp.edu.ar/catedras/arquitectura/
;; webmips.config.forwarding = on
;; webmips.config.branchMode = off
;; webmips.registers = convention

; Practica 4 - Parte 2, ejercicio 5A: subrutinas anidadas
; Errores intencionales de convencion: `espar` no preserva $ra antes de
; llamar a `esimpar` y usa $s0 sin guardarlo. Por eso no retorna correctamente
; al programa principal; sirve para analizar el error.
;
; Fuente: Práctica 4
        .data
numero: .word 7
es_par: .word 0

        .code
        ld $a0, numero($0)
        jal espar
        sd $v0, es_par($0)
        halt

; v0: devuelve 1 si a0 es impar y 0 en caso contrario
; a0: numero entero cualquiera
esimpar:
        andi  $v0, $a0, 1
        jr    $ra

; v0: devuelve 1 si a0 es par y 0 en caso contrario
; a0: numero entero cualquiera
espar:
        jal   esimpar
        ; truco: espar = 1 - esimpar
        daddi $s0, $0, 1
        dsub  $v0, $s0, $v0
        jr    $ra
