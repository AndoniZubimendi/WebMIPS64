;; name = WAR
;; webmips.config.forwarding = on
;; webmips.config.branchMode = off
;; webmips.registers = convention

    .text
    add.d f7,f7,f3
    add.d f7,f7,f4
    mul.d f4,f5,f6   ; WAR on f4
    halt