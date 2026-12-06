;; name = DAXPY
;; webmips.config.forwarding = on
;; webmips.config.branchMode = off
;; webmips.registers = convention

;
; Calculate Y=aX+Y
; Each element of y[i] is replaced with a*x[i]+y[i]
;
; This is the classic DAXPY loop as used in the Gaussian 
; elimination algorithm
;
; cycles=196
;

        .data
x:      .double  1, 2, 3, 4,  5,  6,  7,  8,  9, 10
y:      .double -2,-4,-6,-8,-10,-12,-14,-16,-18,-20
a:      .double 2
        .text
        dadd $t0,$zero,$zero     ; $t0 = i
        l.d f0,a($zero)      ; get a
foo:    l.d f2,x($t0)      ; get x[i]
        mul.d f4,f2,f0    ; calculate a.x[i]
        l.d f6,y($t0)      ; get y[i]
        add.d f6,f4,f6    ; a.x[i]+y[i]
        s.d f6,y($t0)      ; store y[i]
        daddi $t0,$t0,8     ; increment i
        slti $t1,$t0,80     ; check for finished the loop
        bnez $t1,foo
        halt

