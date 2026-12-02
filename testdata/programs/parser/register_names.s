.text
    daddi $t0, $0, 5
    daddi $t1, $0, 7
    dadd $t2, $t0, $t1
    daddi $sp, $0, 256
    daddi $ra, $0, 0
    daddi $v0, $0, 3
    daddi $a0, $0, 4
    daddi $s0, $0, 6
    daddi r31, r0, 1
    daddi r1, r0, 0
    mtc1 r1, f0
    halt
