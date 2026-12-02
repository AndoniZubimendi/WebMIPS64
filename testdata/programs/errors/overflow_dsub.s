.code
    daddi r1, r0, -1
    dsrl r1, r1, 1
    daddi r2, r0, 1
    dsll r2, r2, 31
    dsll r2, r2, 31
    dsll r2, r2, 1
    dsub r3, r1, r2
    halt
