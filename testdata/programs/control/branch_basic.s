.text
    daddi r1, r0, 1
    daddi r2, r0, 2
    beq r1, r2, bad1
    daddi r3, r0, 10
    bne r1, r2, ok1
bad1:
    daddi r3, r0, 99
ok1:
    beqz r0, ok2
    daddi r4, r0, 99
ok2:
    daddi r5, r0, 1
    bnez r5, ok3
    daddi r6, r0, 99
ok3:
    j ok4
    daddi r7, r0, 99
ok4:
    jal sub
    daddi r8, r0, 1
    halt
sub:
    daddi r9, r0, 5
    jr r31
    daddi r10, r0, 1
