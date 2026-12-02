.data
buf: .byte 0x88,0x77,0x66,0x55,0x44,0x33,0x22,0x11
out: .space 32
.text
    daddi r20, r0, out
    ld r1, buf(r0)
    lw r2, buf(r0)
    lwu r3, buf(r0)
    lh r4, buf(r0)
    lhu r5, buf(r0)
    lb r6, buf(r0)
    lbu r7, buf(r0)
    sd r1, 0(r20)
    sw r2, 8(r20)
    sh r4, 12(r20)
    sb r7, 14(r20)
    ld r8, 0(r20)
    lwu r9, 8(r20)
    lhu r10, 12(r20)
    lbu r11, 14(r20)
    halt
