.text
    daddi r1, r0, 1
    dsll r2, r1, 4
    dsrl r3, r2, 2
    daddi r4, r0, -16
    dsra r5, r4, 2
    daddi r6, r0, 3
    dsllv r7, r1, r6
    dsrlv r8, r2, r6
    dsrav r9, r4, r6
    halt
