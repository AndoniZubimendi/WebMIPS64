.data
v: .double 3.75
.text
    l.d f0, v(r0)
    cvt.l.d f1, f0
    cvt.d.l f2, f1
    daddi r1, r0, 42
    mtc1 r1, f3
    mfc1 r2, f3
    halt
