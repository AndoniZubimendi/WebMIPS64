;; name = Suma
;; webmips.config.forwarding = on
;; webmips.config.branchMode = off
;; webmips.registers = convention

; Suma los números de 10 a 1 y muestra el resultado en la terminal.

.data
.text
    daddi   $t0, $zero, 0       ; acumulador
    daddi   $t1, $zero, 10      ; contador

loop:
    dadd    $t0, $t0, $t1
    daddi   $t1, $t1, -1
    bnez    $t1, loop

    lui     $t2, 1           ; base de MMIO
    sd      $t0, 8($t2)       ; mm[8] = resultado (antes de la función)
    daddi   $t3, $zero, 2       ; función 2: imprimir entero con signo
    sw      $t3, 0($t2)
    halt
