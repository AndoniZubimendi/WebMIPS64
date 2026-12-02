// WebMIPS64 — contrato entre la UI y el worker de simulación.
// SPDX-License-Identifier: AGPL-3.0-only

import type {
  Config,
  LoadResult,
  OkResult,
  RunResult,
  StepResult,
} from './api-types';
import type { SnapshotOptions } from './engine';
import type { ProgramView, SnapshotView } from './view';

/**
 * Operaciones que entiende el host. El cliente las invoca por nombre y el
 * worker las despacha contra una instancia de `Engine`.
 */
export interface EngineApi {
  boot(config: Config): OkResult;
  load(source: string): LoadResult;
  setConfig(config: Config): OkResult;
  reset(full: boolean): OkResult;
  step(): StepResult;
  stepN(count: number): StepResult;
  runBatch(maxCycles: number): RunResult;
  stepBack(): SnapshotView;
  stepForward(): SnapshotView;
  goToSnapshot(index: number): SnapshotView;
  goToCycle(cycle: number): SnapshotView;
  setSnapshotCap(cap: number): OkResult;
  snapshot(options?: SnapshotOptions): SnapshotView;
  program(): ProgramView;
  toggleBreakpoint(address: number): OkResult;
  setRegister(index: number, value: string): OkResult;
  setFRegister(index: number, value: number): OkResult;
  setMemory(address: number, value: string): OkResult;
  setMemoryDouble(address: number, value: number): OkResult;
  sendInput(text: string): OkResult;
}

export type EngineMethod = keyof EngineApi;

export interface Request {
  id: number;
  method: EngineMethod;
  args: unknown[];
}

export type Response =
  | { id: number; ok: true; result: unknown }
  | { id: number; ok: false; error: string };

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
