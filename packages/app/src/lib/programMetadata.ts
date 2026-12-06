import type { Config } from '@webmips64/core';
import { validateConfig } from '@webmips64/core';

export type BranchMode = 'off' | 'btb' | 'delay-slot';
export type RegisterStyle = 'convention' | 'numbers';

export interface ProgramMetadata {
  name?: string;
  author?: string;
  date?: string;
  url?: string;
  forwarding?: boolean;
  branchMode?: BranchMode;
  registers?: RegisterStyle;
}

export interface ProgramMetadataResult {
  metadata: ProgramMetadata;
  warnings: string[];
}

export interface MetadataConfigResult {
  config: Config;
  changed: boolean;
  warnings: string[];
}

const METADATA_LINE = /^;;\s*(?<key>[\w.-]+)\s*=\s*(?<value>.*)$/;
const BOOLEAN_VALUES = new Map<string, boolean>([
  ['true', true],
  ['on', true],
  ['1', true],
  ['false', false],
  ['off', false],
  ['0', false],
]);

function parseBoolean(value: string): boolean | undefined {
  return BOOLEAN_VALUES.get(value.trim().toLowerCase());
}

function parseBranchMode(value: string): BranchMode | undefined {
  const normalized = value.trim().toLowerCase();
  if (normalized === 'off' || normalized === 'btb' || normalized === 'delay-slot') {
    return normalized;
  }
  return undefined;
}

function parseRegisterStyle(value: string): RegisterStyle | undefined {
  const normalized = value.trim().toLowerCase();
  if (normalized === 'convention' || normalized === 'numbers') {
    return normalized;
  }
  return undefined;
}

function metadataValue(
  values: Map<string, string>,
  key: 'name' | 'author' | 'date' | 'url',
): string | undefined {
  return values.get(`webmips.${key}`) ?? values.get(key);
}

function parseDate(value: string): string | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  return Number.isNaN(Date.parse(`${value}T00:00:00Z`)) ? undefined : value;
}

function parseUrl(value: string): string | undefined {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:' ? value : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Extrae las claves `;; webmips.* = valor` del fuente.
 *
 * - Solo acepta líneas que empiezan exactamente con `;;`.
 * - Si una clave se repite, gana la última.
 * - Las claves desconocidas se ignoran.
 * - Los valores inválidos se ignoran y se registra un warning.
 */
export function parseProgramMetadata(source: string): ProgramMetadataResult {
  const values = new Map<string, string>();

  for (const line of source.split('\n')) {
    const match = METADATA_LINE.exec(line);
    if (!match?.groups) continue;
    const key = match.groups.key;
    const value = match.groups.value.trim();
    if (value.length > 0) values.set(key, value);
  }

  const metadata: ProgramMetadata = {};
  const warnings: string[] = [];

  const name = metadataValue(values, 'name');
  if (name !== undefined) metadata.name = name;

  const author = metadataValue(values, 'author');
  if (author !== undefined) metadata.author = author;

  const date = metadataValue(values, 'date');
  if (date !== undefined) {
    const parsed = parseDate(date);
    if (parsed === undefined) {
      warnings.push(`date: valor inválido "${date}"`);
    } else {
      metadata.date = parsed;
    }
  }

  const url = metadataValue(values, 'url');
  if (url !== undefined) {
    const parsed = parseUrl(url);
    if (parsed === undefined) {
      warnings.push(`url: valor inválido "${url}"`);
    } else {
      metadata.url = parsed;
    }
  }

  const forwarding = values.get('webmips.config.forwarding');
  if (forwarding !== undefined) {
    const parsed = parseBoolean(forwarding);
    if (parsed === undefined) {
      warnings.push(`webmips.config.forwarding: valor inválido "${forwarding}"`);
    } else {
      metadata.forwarding = parsed;
    }
  }

  const branchMode = values.get('webmips.config.branchMode');
  if (branchMode !== undefined) {
    const parsed = parseBranchMode(branchMode);
    if (parsed === undefined) {
      warnings.push(`webmips.config.branchMode: valor inválido "${branchMode}"`);
    } else {
      metadata.branchMode = parsed;
    }
  }

  const registers = values.get('webmips.registers');
  if (registers !== undefined) {
    const parsed = parseRegisterStyle(registers);
    if (parsed === undefined) {
      warnings.push(`webmips.registers: valor inválido "${registers}"`);
    } else {
      metadata.registers = parsed;
    }
  }

  return { metadata, warnings };
}

export function hasConfigMetadata(metadata: ProgramMetadata): boolean {
  return (
    metadata.forwarding !== undefined ||
    metadata.branchMode !== undefined ||
    metadata.registers !== undefined
  );
}

export function branchModeFromConfig(config: Config): BranchMode {
  if (config.delaySlot) return 'delay-slot';
  if (config.btb) return 'btb';
  return 'off';
}

export function configWithBranchMode(config: Config, mode: BranchMode): Config {
  return {
    ...config,
    delaySlot: mode === 'delay-slot',
    btb: mode === 'btb',
  };
}

export function applyProgramMetadata(
  config: Config,
  metadata: ProgramMetadata,
): MetadataConfigResult {
  let next: Config = { ...config };
  let changed = false;

  if (metadata.forwarding !== undefined && next.forwarding !== metadata.forwarding) {
    next.forwarding = metadata.forwarding;
    changed = true;
  }

  if (metadata.branchMode !== undefined) {
    const branchConfig = configWithBranchMode(next, metadata.branchMode);
    if (next.delaySlot !== branchConfig.delaySlot || next.btb !== branchConfig.btb) {
      next = branchConfig;
      changed = true;
    }
  }

  if (metadata.registers !== undefined) {
    const registersAsNumbers = metadata.registers === 'numbers';
    if (next.registersAsNumbers !== registersAsNumbers) {
      next.registersAsNumbers = registersAsNumbers;
      changed = true;
    }
  }

  const invalid = validateConfig(next);
  if (invalid !== null) {
    return { config, changed: false, warnings: [invalid] };
  }

  return { config: next, changed, warnings: [] };
}
