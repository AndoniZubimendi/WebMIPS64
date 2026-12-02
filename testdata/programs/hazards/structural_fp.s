.data
val: .double 1.5
.text
    l.d f0, val(r0)
    l.d f1, val(r0)
    add.d f2, f0, f1
    s.d f2, val(r0)
    halt
