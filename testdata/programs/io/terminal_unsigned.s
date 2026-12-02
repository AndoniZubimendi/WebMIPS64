.text
    lui r3, 1
    daddi r4, r3, 8
    daddi r1, r0, -1
    sd r1, 0(r4)
    daddi r2, r0, 1
    sw r2, 0(r3)
    halt
