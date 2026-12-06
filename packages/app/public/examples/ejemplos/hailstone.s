;; name = Hailstone
;; webmips.config.forwarding = on
;; webmips.config.branchMode = off
;; webmips.registers = convention

;
; Hailstone numbers iteration
; If number is odd, multiply by 3 and add 1
; If number is even, divide it by 2
; repeat this iteration until number is 1 
;
        .data
number: .word 27          ; this is input number - change it!
max:    .word 0           ; max number so far

        .text
start:  ld $t0,number($zero)  ; program start
loop:   andi $t2,$t0,0x1      ; test odd or even
        beqz $t2,even
odd:    dadd $t1,$t0,$t0      ; times 2
        dadd $t0,$t1,$t0      ; times 3
        daddi $t0,$t0,1      ; plus 1
        j over
even:   dsrl $t0,$t0,1      ; divide by 2
over:   ld $t3,max($zero)     
        slt $t2,$t3,$t0      ; compare with max
        beqz $t2,skip
        sd $t0,max($zero)     ; new max
skip:   slti $t2,$t0,2      ; test for finished
        beqz $t2,loop
        halt
        
