.data
val: .word 7
.text
    ld r1, val(r0)
    nop
    nop
    dadd r2, r1, r1
    halt
