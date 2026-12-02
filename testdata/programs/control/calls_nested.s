.code
    daddi $sp, $0, 0x100
    jal outer
    daddi r8, r8, 1
    halt
outer:
    sd $ra, 0($sp)
    daddi $sp, $sp, 8
    jal inner
    daddi r9, r9, 1
    daddi $sp, $sp, -8
    ld $ra, 0($sp)
    jr $ra
    daddi r10, r10, 1
inner:
    daddi $v0, $v0, 3
    jr $ra
    daddi r11, r11, 1
