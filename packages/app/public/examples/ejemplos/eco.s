;; name = Eco (entrada)
;; webmips.config.forwarding = on
;; webmips.config.branchMode = off
;; webmips.registers = convention

; Lee un entero desde la terminal y lo vuelve a imprimir.
; La función 8 espera un entero terminado en Enter.

.data
.text
    lui     $t0, 1           ; base de MMIO
    daddi   $t1, $zero, 8       ; función 8: leer entero por teclado
    sw      $t1, 0($t0)

    ld      $t2, 8($t0)       ; valor ingresado

    sd      $t2, 8($t0)       ; mm[8] = valor (antes de la función)
    daddi   $t1, $zero, 2       ; función 2: imprimir entero con signo
    sw      $t1, 0($t0)
    halt
