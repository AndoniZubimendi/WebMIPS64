.data
a: .double 1.5
b: .double 2.25
r_add: .double 0.0
r_sub: .double 0.0
r_mul: .double 0.0
r_div: .double 0.0
r_mov: .double 0.0
.text
    l.d f0, a(r0)
    l.d f1, b(r0)
    add.d f2, f0, f1
    sub.d f3, f1, f0
    mul.d f4, f0, f1
    div.d f5, f1, f0
    mov.d f6, f2
    s.d f2, r_add(r0)
    s.d f3, r_sub(r0)
    s.d f4, r_mul(r0)
    s.d f5, r_div(r0)
    s.d f6, r_mov(r0)
    halt
