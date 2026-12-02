.data
one: .double 1.0
two: .double 2.0
.text
    l.d f0, one(r0)
    l.d f1, two(r0)
    c.lt.d f0, f1
    bc1t less
    daddi r1, r0, 99
less:
    daddi r1, r0, 1
    c.eq.d f0, f1
    bc1f notequal
    daddi r2, r0, 99
notequal:
    daddi r2, r0, 2
    c.le.d f1, f0
    bc1f notle
    daddi r3, r0, 99
notle:
    daddi r3, r0, 3
    halt
