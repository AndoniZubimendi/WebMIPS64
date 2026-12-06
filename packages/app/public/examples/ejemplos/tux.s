;; name = Tux (gráficos)
;; author = Emanuel Borda
;; webmips.config.forwarding = on
;; webmips.config.branchMode = off
;; webmips.registers = convention

;          PROGRAMA REALIZADO POR 
;               EMANUEL BORDA 
;COMO EJERCICIO EXTRA A LA PRACTICA 6 DEL CURSO 2010
;        ARQUITECTURA DE COMPUTADORAS
;	    Facultad de Informática
;		    UNLP
;Originalmente para simulador WinMIPS64
;
	.data
coorX:	.byte 24 		; coordenada X de un punto
coorY:	.byte 46 		; coordenada Y de un punto
colorA: .byte 0, 0, 0, 0 	; color negro
colorB: .byte 255, 255, 0, 0 	; color amarillo
CONTROL: .word32 0x10000
DATA: 	.word32 0x10008
autor:	.asciiz "Emanuel Borda - 2010"

;------------------------------------------------------------------------------------
	.text
	lwu $s0, DATA($zero)  	; $s0 = dirección de DATA
	lbu $a0, coorX($zero) 	; $a0 = valor de coordenada X
	lbu $a1, coorY($zero) 	; $a1 = valor de coordenada Y

;CONTORNO DEL CUERPO

	daddi $s1,$zero,-1
	daddi $s2,$zero,2
loop:	lwu $t4, colorA($zero) 	; $t4 = valor de color a pintar
	sw $t4, 0($s0) 	   	; DATA recibe el valor del color a pintar         

	daddi $a2,$zero,13  
	jal lineaVertical 

	daddi $a2,$zero,7 
	dadd $a0,$a0,$s1
	jal lineaVertical

	daddi $s3,$zero,3	
rep:	daddi $a2,$zero,6 
	dadd $a0,$a0,$s1
	daddi $s3,$s3,-1
	jal lineaVertical
	bnez $s3,rep
	
	daddi $s3,$zero,2
rep2:	daddi $a2,$zero,5 
	daddi $s3,$s3,-1
	jal dibujar
	bnez $s3,rep2

	daddi $a2,$zero,5 
	jal dibujar

	daddi $a2,$zero,15 
	dadd $a0,$a0,$s1
	jal lineaVertical

	daddi $a2,$zero,15 
	jal dibujar

	daddi $a2,$zero,28 
	dadd $a0,$a0,$s1
	jal lineaVertical

	daddi $a2,$zero,27 
	jal dibujar
	
	daddi $a2,$zero,18 
	daddi $a1,$zero,35
        dadd $a0,$a0,$s1
	jal lineaVertical
	
	daddi $a2,$zero,14 
	daddi $a1,$a1,-2
        dadd $a0,$a0,$s1
	jal lineaVertical	
	
	daddi $a2,$zero,10 
	daddi $a1,$a1,-2
        dadd $a0,$a0,$s1
	jal lineaVertical	

	daddi $a2,$zero,8 
	daddi $a1,$a1,-2
        dadd $a0,$a0,$s1
	jal lineaVertical

	daddi $a2,$zero,8 
	jal dibujar

	daddi $a2,$zero,7 
	jal dibujar

	daddi $a2,$zero,7 
	jal dibujar

	
	daddi $a2,$zero,7 
	jal dibujar

	daddi $a2,$zero,7 
	jal dibujar

	daddi $a2,$zero,6 
	jal dibujar

	daddi $a2,$zero,4 
	daddi $a1,$a1,-2
        dadd $a0,$a0,$s1
	jal lineaVertical

	daddi $a2,$zero,2 
	daddi $a1,$a1,-2
        dadd $a0,$a0,$s1
	jal lineaVertical

		
	daddi $a1,$zero,46
	daddi $a0,$zero,25
	daddi $s1,$s1,2
	daddi $s2,$s2,-1	
	bnez $s2,loop

;ojo izquierdo
	
 	daddi $a0,$zero,21
	daddi $a1,$zero,37
	daddi $a2,$zero,3
	jal lineaVertical

	daddi $a0,$zero,20
	daddi $a1,$zero,37
	daddi $a2,$zero,3
	jal lineaVertical

	
	daddi $a1,$zero,33
	daddi $a2,$zero,1
	jal lineaVertical
	
	daddi $a0,$zero,19
	daddi $a1,$zero,33
	daddi $a2,$zero,2
	jal lineaVertical

	daddi $a0,$zero,18
	daddi $a1,$zero,33
	daddi $a2,$zero,3
	jal lineaVertical

	daddi $a0,$zero,17
	daddi $a1,$zero,33
	daddi $a2,$zero,4
	jal lineaVertical	

;ojo derecho

	daddi $a0,$zero,28
	daddi $a1,$zero,37
	daddi $a2,$zero,3
	jal lineaVertical
	
	daddi $a0,$zero,29
	daddi $a1,$zero,37
	daddi $a2,$zero,3
	jal lineaVertical
	
	daddi $a1,$zero,33
	daddi $a2,$zero,1
	jal lineaVertical

	daddi $a0,$zero,30
	daddi $a1,$zero,33
	daddi $a2,$zero,2
	jal lineaVertical

	daddi $a0,$zero,31
	daddi $a1,$zero,33
	daddi $a2,$zero,3
	jal lineaVertical

	daddi $a0,$zero,32
	daddi $a1,$zero,33
	daddi $a2,$zero,4
	jal lineaVertical

;ENTREPIERNA
	
	daddi $s3,$zero,6
	daddi $s4,$zero,22
saltoi:	dadd $a0,$zero,$s4
	daddi $a1,$zero,10
	daddi $a2,$zero,2
	daddi $s3,$s3,-1
	daddi $s4,$s4,1
	jal lineaVertical
	bnez $s3,saltoi

	lwu $t4, colorB($zero) 	; $t4 = valor de color a pintar
	sw $t4, 0($s0) 	   	; DATA recibe el valor del color a pintar 

;PICO izq
	
	daddi $a1,$zero,33
	daddi $a0,$zero,21
	daddi $a2,$zero,1
	jal lineaVertical

	daddi $a1,$zero,33
	daddi $a0,$zero,22
	daddi $a2,$zero,2
	jal lineaVertical
	
	daddi $a1,$zero,33
	daddi $a0,$zero,23
	daddi $a2,$zero,3
	jal lineaVertical

	daddi $a1,$zero,33
	daddi $a0,$zero,24
	daddi $a2,$zero,4
	jal lineaVertical

;PICO der

	daddi $a1,$zero,33
	daddi $a0,$zero,25
	daddi $a2,$zero,4
	jal lineaVertical

	daddi $a1,$zero,33
	daddi $a0,$zero,26
	daddi $a2,$zero,3
	jal lineaVertical
	
	daddi $a1,$zero,33
	daddi $a0,$zero,27
	daddi $a2,$zero,2
	jal lineaVertical

	daddi $a1,$zero,33
	daddi $a0,$zero,28
	daddi $a2,$zero,1
	jal lineaVertical

;pie izquierdo

 	daddi $a0,$zero,21
	daddi $a1,$zero,11
	daddi $a2,$zero,4
	jal lineaVertical

	daddi $a0,$zero,20
	daddi $a1,$zero,12
	daddi $a2,$zero,5
	jal lineaVertical

	daddi $a0,$zero,19
	daddi $a1,$zero,13
	daddi $a2,$zero,6
	jal lineaVertical

	daddi $a0,$zero,18
	daddi $a1,$zero,14
	daddi $a2,$zero,7
	jal lineaVertical
	
	daddi $s4,$zero,17
	daddi $s3,$zero,5
	
paint:	dadd $a0,$zero,$s4
	daddi $a1,$zero,14
	daddi $a2,$zero,7
	daddi $s3,$s3,-1
	jal lineaVertical
	daddi $s4,$s4,-1
	bnez $s3,paint

	daddi $a0,$zero,12
	daddi $a1,$zero,14
	daddi $a2,$zero,7
	jal lineaVertical

	daddi $a0,$zero,11
	daddi $a1,$zero,13
	daddi $a2,$zero,6
	jal lineaVertical	

;pie derecho

	daddi $a0,$zero,28
	daddi $a1,$zero,11
	daddi $a2,$zero,4
	jal lineaVertical

	daddi $a0,$zero,29
	daddi $a1,$zero,12
	daddi $a2,$zero,5
	jal lineaVertical

	daddi $a0,$zero,30
	daddi $a1,$zero,13
	daddi $a2,$zero,6
	jal lineaVertical

	daddi $a0,$zero,31
	daddi $a1,$zero,14
	daddi $a2,$zero,7
	jal lineaVertical

	daddi $s4,$zero,32
	daddi $s3,$zero,5
	
paint2:	dadd $a0,$zero,$s4
	daddi $a1,$zero,14
	daddi $a2,$zero,7
	daddi $s3,$s3,-1
	jal lineaVertical
	daddi $s4,$s4,1
	bnez $s3,paint2

	daddi $a0,$zero,37
	daddi $a1,$zero,14
	daddi $a2,$zero,7
	jal lineaVertical

	daddi $a0,$zero,38
	daddi $a1,$zero,13
	daddi $a2,$zero,6
	jal lineaVertical

	j fin

; LINEA VERTICAL: recibe como parametros: $a0(x),$a1(y),$a2(pixels a pintar)
; el color ya está cargado 
; PINTA DE ARRIBA HACIA ABAJO

lineaVertical:
	dadd $t2,$zero,$a1
	sb $a0, 5($s0) 		; DATA+5 recibe el valor de coordenada X     	
salto:	sb $a1, 4($s0) 		; DATA+4 recibe el valor de coordenada Y	
	daddi $a1,$a1,-1	
	lwu $t0, CONTROL($zero) 	; $t0 = dirección de CONTROL
	daddi $t1, $zero, 5 	; $t1 = 5, función 5 = salida gráfica
	daddi $a2,$a2,-1
	sd $t1, 0($t0) 		; CONTROL recibe 5 y produce el dibujo del punto
	bne $a2,$zero,salto
	dadd $a1,$zero,$t2
	jr $ra

dibujar:	
	dadd $t3,$zero,$ra	
	daddi $a1,$a1,-1
        dadd $a0,$a0,$s1
	jal lineaVertical
	jr $t3
                
fin: 	halt
