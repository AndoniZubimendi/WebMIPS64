.data
a: .word 0x1122334455667788
b: .word32 0x99aabbcc
c: .word16 0x1234
d: .byte 1,2,3,4
e: .double 2.5
f: .ascii "AB"
g: .asciiz "CD"
h: .space 8
i: .align 8
j: .byte 0x7f
.text
    ld r1, a(r0)
    lwu r2, b(r0)
    lhu r3, c(r0)
    lbu r4, d(r0)
    l.d f0, e(r0)
    lbu r5, f(r0)
    lbu r6, g(r0)
    lbu r7, j(r0)
    halt
