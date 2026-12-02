.data
val: .word 7
.text
    dmul r1, r2, r3
    ld r1, val(r0)
    halt
