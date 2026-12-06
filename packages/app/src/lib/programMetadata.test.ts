import { DEFAULT_CONFIG } from '@webmips64/core';
import { describe, expect, it } from 'vitest';
import {
  applyProgramMetadata,
  branchModeFromConfig,
  configWithBranchMode,
  hasConfigMetadata,
  parseProgramMetadata,
} from './programMetadata';

describe('metadatos de programa', () => {
  it('parsea claves webmips y ignora comentarios comunes', () => {
    const result = parseProgramMetadata(`
; comentario normal
;; webmips.name = Prueba
;; webmips.author = Cátedra
;; webmips.date = 2026-12-06
;; webmips.url = https://example.com/programa
;; webmips.config.forwarding = on
;; webmips.config.branchMode = delay-slot
;; webmips.registers = convention
;; otra.clave = ignorada
`);

    expect(result.metadata).toEqual({
      name: 'Prueba',
      author: 'Cátedra',
      date: '2026-12-06',
      url: 'https://example.com/programa',
      forwarding: true,
      branchMode: 'delay-slot',
      registers: 'convention',
    });
    expect(result.warnings).toEqual([]);
  });

  it('acepta las claves planas de Vonsim', () => {
    const result = parseProgramMetadata(`
;; name = Ejemplo Vonsim
;; author = Facundo Quiroga
;; date = 2025-08-25
;; url = https://vonsim.github.io/
;; webmips.config.forwarding = off
`);

    expect(result.metadata).toMatchObject({
      name: 'Ejemplo Vonsim',
      author: 'Facundo Quiroga',
      date: '2025-08-25',
      url: 'https://vonsim.github.io/',
      forwarding: false,
    });
    expect(result.warnings).toEqual([]);
  });

  it('usa la última aparición y tolera espacios', () => {
    const result = parseProgramMetadata(`
;;   webmips.config.forwarding   = off
;; webmips.config.forwarding=true
;; webmips.config.branchMode = btb
`);

    expect(result.metadata.forwarding).toBe(true);
    expect(result.metadata.branchMode).toBe('btb');
  });

  it('ignora valores inválidos y los reporta', () => {
    const result = parseProgramMetadata(`
;; webmips.date = 06/12/2026
;; webmips.url = no-es-una-url
;; webmips.config.forwarding = quizas
;; webmips.config.branchMode = branch
;; webmips.registers = mixed
`);

    expect(result.metadata).toEqual({});
    expect(result.warnings).toHaveLength(5);
  });

  it('detecta si hay configuración además de metadatos descriptivos', () => {
    expect(hasConfigMetadata({ name: 'Ejemplo', author: 'Cátedra' })).toBe(false);
    expect(hasConfigMetadata({ branchMode: 'off' })).toBe(true);
    expect(hasConfigMetadata({ forwarding: false })).toBe(true);
    expect(hasConfigMetadata({ registers: 'convention' })).toBe(true);
  });

  it('mapea branchMode al config de la máquina', () => {
    const off = configWithBranchMode(DEFAULT_CONFIG, 'off');
    expect(off).toMatchObject({ delaySlot: false, btb: false });
    expect(branchModeFromConfig(off)).toBe('off');

    const btb = configWithBranchMode(DEFAULT_CONFIG, 'btb');
    expect(btb).toMatchObject({ delaySlot: false, btb: true });
    expect(branchModeFromConfig(btb)).toBe('btb');

    const delaySlot = configWithBranchMode(DEFAULT_CONFIG, 'delay-slot');
    expect(delaySlot).toMatchObject({ delaySlot: true, btb: false });
    expect(branchModeFromConfig(delaySlot)).toBe('delay-slot');
  });

  it('aplica solo las claves presentes y conserva el resto', () => {
    const result = applyProgramMetadata(DEFAULT_CONFIG, {
      forwarding: false,
      branchMode: 'btb',
      registers: 'numbers',
    });

    expect(result.changed).toBe(true);
    expect(result.warnings).toEqual([]);
    expect(result.config).toMatchObject({
      forwarding: false,
      delaySlot: false,
      btb: true,
      registersAsNumbers: true,
    });
  });

  it('no marca cambios si la metadata coincide con la configuración actual', () => {
    const result = applyProgramMetadata(DEFAULT_CONFIG, {
      forwarding: DEFAULT_CONFIG.forwarding,
      branchMode: branchModeFromConfig(DEFAULT_CONFIG),
      registers: 'convention',
    });

    expect(result.changed).toBe(false);
    expect(result.config).toEqual(DEFAULT_CONFIG);
  });
});
