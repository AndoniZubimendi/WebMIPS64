// WebMIPS64 — fachada del motor para la UI y el worker.
// SPDX-License-Identifier: AGPL-3.0-only

import type {
  Config,
  LoadResult,
  OkResult,
  RunResult,
  StepResult,
} from './api-types';
import { DEFAULT_CONFIG } from './api-types';
import { Sim, sanitizeConfig } from './sim';
import type { ProgramView, SnapshotView } from './view';

export interface SnapshotOptions {
  /**
   * En móvil conviene pedir snapshots sin memoria completa. El snapshot
   * liviano mantiene registros, pipeline, estadísticas y terminal.
   */
  includeData?: boolean;
  includeHistory?: boolean;
}

/**
 * Envoltorio estable alrededor de `Sim` para que la UI no dependa de detalles
 * internos del simulador. Es la API que expone el worker.
 */
export class Engine {
  private readonly sim: Sim;

  constructor(config: Config = DEFAULT_CONFIG) {
    this.sim = new Sim(sanitizeConfig(config));
  }

  get config(): Config {
    return this.sim.cfg;
  }

  get loaded(): boolean {
    return this.sim.loaded;
  }

  load(source: string): LoadResult {
    const errors = this.sim.load(source);
    return {
      ok: errors.length === 0,
      errors: errors.length === 0 ? null : errors,
    };
  }

  setConfig(config: Config): OkResult {
    const error = this.sim.setConfig(sanitizeConfig(config));
    return error === null ? { ok: true } : { ok: false, error };
  }

  reset(full: boolean): OkResult {
    return this.sim.reset(full);
  }

  step(): StepResult {
    return this.sim.step();
  }

  stepN(count: number): StepResult {
    return this.sim.stepN(count);
  }

  runBatch(maxCycles: number): RunResult {
    return this.sim.runTo(maxCycles);
  }

  stepBack(): SnapshotView {
    this.sim.stepBack();
    return this.snapshot();
  }

  stepForward(): SnapshotView {
    this.sim.stepForward();
    return this.snapshot();
  }

  goToSnapshot(index: number): SnapshotView {
    this.sim.goToSnapshot(index);
    return this.snapshot();
  }

  goToCycle(cycle: number): SnapshotView {
    this.sim.goToCycle(cycle);
    return this.snapshot();
  }

  setSnapshotCap(cap: number): OkResult {
    this.sim.setSnapshotCap(cap);
    return { ok: true };
  }

  snapshot(options: SnapshotOptions = {}): SnapshotView {
    const snapshot = this.sim.snapshot();
    if (options.includeData === false) snapshot.data = [];
    if (options.includeHistory === false) snapshot.history = [];
    return snapshot;
  }

  program(): ProgramView {
    return this.sim.program();
  }

  toggleBreakpoint(address: number): OkResult {
    return this.sim.toggleBreakpoint(address);
  }

  setRegister(index: number, value: string): OkResult {
    return this.sim.setReg(index, value);
  }

  setFRegister(index: number, value: number): OkResult {
    return this.sim.setFReg(index, value);
  }

  setMemory(address: number, value: string): OkResult {
    return this.sim.setMem(address, value);
  }

  setMemoryDouble(address: number, value: number): OkResult {
    return this.sim.setMemDouble(address, value);
  }

  sendInput(text: string): OkResult {
    return this.sim.sendInput(text);
  }
}
