.data
msg: .asciiz "Hola\n"
d: .double 3.5
.text
    lui r3, 1
    daddi r4, r3, 8
    daddi r1, r0, 42
    sd r1, 0(r4)
    daddi r2, r0, 1
    sw r2, 0(r3)
    daddi r1, r0, -7
    sd r1, 0(r4)
    daddi r2, r0, 2
    sw r2, 0(r3)
    l.d f0, d(r0)
    s.d f0, 0(r4)
    daddi r2, r0, 3
    sw r2, 0(r3)
    daddi r1, r0, msg
    sd r1, 0(r4)
    daddi r2, r0, 4
    sw r2, 0(r3)
    halt
