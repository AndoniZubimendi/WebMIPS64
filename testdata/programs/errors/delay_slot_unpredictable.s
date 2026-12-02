.code
    j target
    j other
other:
    daddi r4, r0, 77
    halt
target:
    daddi r5, r0, 5
    halt
