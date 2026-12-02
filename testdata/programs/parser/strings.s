.data
msg: .asciiz "a\nb\t\"c\\d"
.text
    lui r3, 1
    daddi r2, r0, msg
    sd r2, 8(r3)
    daddi r1, r0, 4
    sw r1, 0(r3)
    halt
