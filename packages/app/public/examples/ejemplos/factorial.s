;; name = Factorial
;; webmips.config.forwarding = on
;; webmips.config.branchMode = off
;; webmips.registers = convention

;
; Factorial example
; Returns number! in $v0.
;

        .data
number: .word 10
        .text

start:  daddi $sp,$zero,0x400 ; position the stack in data memory
        ld $a0,number($zero)  ; argument: number
        jal factorial
        halt

;
; Multiply the integers in $a0 and $a1.
; Returns the product in $v0.
;

mul:    daddi $t0,$zero,64    ; $t0 = 64 bits
        daddi $t1,$zero,63    ; $t1 = shift amount
        daddu $t2,$zero,$zero ; $t2 = low part of the result
        daddu $t3,$zero,$zero ; $t3 = high part of the result
        andi $t4,$a0,1        ; check LSB of the multiplier
        dsrl $a0,$a0,1        ; shift it right
again:  daddu $t5,$zero,$zero
        movn $t5,$a1,$t4
        daddu $t2,$t2,$t5
        sltu $t6,$t2,$t5      ; did it overflow?
        dsllv $t6,$t6,$t1     ; move the overflowed bit
        andi $t3,$t2,1        ; get LSB of $t2
        dsllv $t3,$t3,$t1     ; it becomes MSB of $a0
        dsrl $t2,$t2,1        ; 64-bit shift of the result
        or $t2,$t2,$t6        ; insert the overflowed bit
        andi $t4,$a0,1        ; catch LSB
        daddi $t0,$t0,-1      ; here to avoid a stall
        dsrl $a0,$a0,1
        or $a0,$a0,$t3        ; shift right and set MSB
        bnez $t0,again

        dadd $v0,$zero,$a0
        jr $ra
        nop

;
; Factorial(n) with n in $a0 and result in $v0.
;
factorial:
        daddi $v0,$zero,1
        slti $t0,$a0,2
        bnez $t0,out          ; 0! = 1! = 1

        daddi $sp,$sp,-16
        sd $ra,0($sp)         ; save the return address
        sd $a0,8($sp)         ; save n

        daddi $a0,$a0,-1      ; n = n - 1
        jal factorial         ; recursively compute (n-1)!

        dadd $a1,$zero,$v0    ; second operand of the multiplication
        ld $a0,8($sp)         ; recover n
        jal mul               ; n * (n-1)!

        ld $ra,0($sp)         ; restore the return address
        daddi $sp,$sp,16
out:    jr $ra
