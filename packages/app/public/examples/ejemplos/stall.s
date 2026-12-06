;; name = Stall
;; webmips.config.forwarding = on
;; webmips.config.branchMode = off
;; webmips.registers = convention

        .data
mike:   .word 4

        .text
        lw      $t0,mike($zero)
        xor     $t1,$t0,$t2
        lw      $t2,mike($zero)
        bnez    $t2,loop
        nop
        nop
loop:   halt

