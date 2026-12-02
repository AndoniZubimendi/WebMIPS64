.text
    daddi r1, r0, 1
    beq r1, r1, target
    daddi r2, r0, 2
    daddi r3, r0, 99
target:
    j end
    daddi r4, r0, 4
    daddi r5, r0, 99
end:
    halt
