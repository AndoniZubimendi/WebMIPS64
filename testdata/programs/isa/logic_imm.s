.text
    daddi r1, r0, 0x1234
    andi r2, r1, 0x00ff
    ori r3, r1, 0xff00
    xori r4, r1, 0xffff
    daddi r5, r0, 50
    halt
