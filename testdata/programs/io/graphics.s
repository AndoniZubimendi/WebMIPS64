.text
    lui r3, 1
    daddi r5, r0, 1
    dsll r5, r5, 20
    dsll r5, r5, 20
    daddi r6, r0, 2
    dsll r6, r6, 16
    dsll r6, r6, 16
    or r5, r5, r6
    lui r6, 255
    or r5, r5, r6
    sd r5, 8(r3)
    daddi r1, r0, 5
    sw r1, 0(r3)
    daddi r5, r0, 3
    dsll r5, r5, 20
    dsll r5, r5, 20
    daddi r6, r0, 4
    dsll r6, r6, 16
    dsll r6, r6, 16
    or r5, r5, r6
    lui r6, 0x00ff
    or r5, r5, r6
    sd r5, 8(r3)
    daddi r1, r0, 5
    sw r1, 0(r3)
    halt
