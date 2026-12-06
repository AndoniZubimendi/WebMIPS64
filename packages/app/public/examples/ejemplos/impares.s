;; name = Impares
;; webmips.config.forwarding = on
;; webmips.config.branchMode = off
;; webmips.registers = convention

.data
nums: .word 1, 6, 3, 4, 7
cant: .word 5

.code
daddi $t0, $zero, nums
ld $t1, cant($zero)
dadd $t2, $zero, $zero
loop:   ld $t3, 0($t0)
        andi $t4, $t3, 1
        beqz $t4, es_par
        dadd $t2, $t2, $t3
es_par: daddi $t0, $t0, 8
        daddi $t1, $t1, -1
        bnez $t1, loop
        halt
