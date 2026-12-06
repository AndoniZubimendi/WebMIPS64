;; name = Ordenar
;; webmips.config.forwarding = on
;; webmips.config.branchMode = off
;; webmips.registers = convention

;
; Insertion sort algorithm
; See http://www.cs.ubc.ca/spider/harrison/Java/InsertionSortAlgorithm.java.html
;
	.data
array:  .word 0x11,0x111,0x1111111,0x11111,0x1,0x111111111,0x111111,0x111111111,0x111,0x11,0x1111,0x11111111,0x111,0x111111,0x111,0x11111111,0x111111111,0,0x1,0x1111111
len:    .word 20

        .text
        daddi $t0,$zero,8    ; $t0 = i = 8
        ld $t1,len($zero)    ; $t1 = len
        dsll $t1,$t1,3     ; $t1=len*8
for:    slt $t2,$t0,$t1	 ; i < len?
        beqz $t2,out	 ; yes - exit
        dadd $t3,$zero,$t0    ; $t3=j=i
        ld $t4,array($t0)  ; $t4=B=a[i]
loop:   slt $t2,$zero,$t3	 ; j>0 ?
        beqz $t2,over	 ; no -exit
        daddi $t5,$t3,-8	 ; $t5=j-1
        ld $t6,array($t5)	 ; get $t6=a[j-1]
        slt $t2,$t4,$t6     ; >B ?
        beqz $t2,over	 
        sd $t6,array($t3)	 ; a[j]=a[j-1]
        dadd $t3,$zero,$t5	 ; j--
        j loop

over:   sd $t4,array($t3)  ; a[j] = B
	daddi $t0,$t0,8    ; i++
        j for
out:    halt
   
