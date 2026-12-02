.text
    lui r3, 1
    daddi r4, r3, 8
    daddi r2, r0, 9
    sw r2, 0(r3)
    ld r5, 0(r4)
    daddi r2, r0, 1
    sd r5, 0(r4)
    sw r2, 0(r3)
    halt
