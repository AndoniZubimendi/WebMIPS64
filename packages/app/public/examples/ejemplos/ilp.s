;; name = ILP
;; webmips.config.forwarding = on
;; webmips.config.branchMode = off
;; webmips.registers = convention

        .data
two:    .double 2.0
        .org 128
        .double 1.5
        .double 2.5
        .double 3.5
        .double 4.5

        .double 1.6
        .double 2.6
        .double 3.6
        .double 4.6

        .double 1.7
        .double 2.7
        .double 3.7
        .double 4.7

        .double 1.8
        .double 2.8
        .double 3.8
        .double 4.8

        .text
        DADDUI $t0,$zero,248
        DADDUI $t1,$zero,120
        L.D F2,two($zero)
loop:   L.D F0,0($t0)
        L.D F6,-8($t0)
        L.D F10,-16($t0)
        L.D F14,-24($t0)
        ADD.D F4,F0,F2
        ADD.D F8,F6,F2
        ADD.D F12,F10,F2
        ADD.D F16,F14,F2
        S.D F4,0($t0)
        S.D F8,-8($t0)
        S.D F12,-16($t0)
        S.D F16,-24($t0)
        DADDUI $t0,$t0,-32
        BNE $t0,$t1,loop
        HALT

