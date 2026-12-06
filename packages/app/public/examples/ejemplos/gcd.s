;; name = MCD
;; webmips.config.forwarding = on
;; webmips.config.branchMode = off
;; webmips.registers = convention

;int gcd(int a,int b)
;{
; while (a !=b)do
; {
;  if (a >b)
;  a =a -b;
;  else
;  b =b -a;
; }
; return a;
;}

        .data 
    u:  .word 0xdeadbeefdeadbee
    v:  .word 0xdead1B57C17008
        .text

	ld $t0,u($zero)
	ld $t1,v($zero)

loop:	beq $t0,$t1,out

	slt $t2,$t0,$t1
	bnez $t2,over
	dsub $t0,$t0,$t1
	j loop
over:	dsub $t1,$t1,$t0
	j loop

out:    halt