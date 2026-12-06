;; name = Hola
;; webmips.config.forwarding = on
;; webmips.config.branchMode = off
;; webmips.registers = convention

; Escribe una cadena en la terminal mapeada en memoria.
; La función 4 de MMIO imprime la cadena terminada en cero cuya
; dirección está en mm[8].

.data
msg: .asciiz "Hola desde WebMips64!\n"

.text
    lui     $t0, 1           ; base de MMIO = 0x10000
    daddi   $t1, $zero, 0       ; dirección de msg
    sd      $t1, 8($t0)       ; mm[8] = puntero (antes de la función)
    daddi   $t2, $zero, 4       ; función 4: imprimir cadena
    sw      $t2, 0($t0)       ; mm[0] = función
    halt
