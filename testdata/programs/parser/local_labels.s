.text
main:
    daddi r1, r0, 2
    j func1
func1:
.loop:
    daddi r1, r1, -1
    bnez r1, .loop
    j func2
func2:
    daddi r2, r0, 3
.loop:
    daddi r2, r2, -1
    bnez r2, .loop
    halt
