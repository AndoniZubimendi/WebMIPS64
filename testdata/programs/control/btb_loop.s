.data
n: .word 5
.text
    ld r1, n(r0)
    daddi r2, r0, 0
loop:
    dadd r2, r2, r1
    daddi r1, r1, -1
    bnez r1, loop
    halt
