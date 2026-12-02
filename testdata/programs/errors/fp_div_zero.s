.data
zero: .double 0.0
one: .double 1.0
.text
    l.d f0, zero(r0)
    l.d f1, one(r0)
    div.d f2, f1, f0
    daddi r2, r0, 7
    halt
