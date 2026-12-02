// WebMIPS64 core — motor de simulación MIPS64.
// SPDX-License-Identifier: AGPL-3.0-only

export * from './api-types';
export * from './client';
export * from './engine';
export * from './host';
export * from './int64';
export * from './memory';
export * from './pipeline';
export * from './protocol';
export * from './sim';
export * from './types';
export * from './utils';
export { trace, traceSource } from './trace';
export type { TraceOptions } from './trace';

// `asm`, `history` and `view` se exportan por subpath para evitar colisiones
// de nombres con los tipos de la API pública (AsmError, RegView, etc.).
