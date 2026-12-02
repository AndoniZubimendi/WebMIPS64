// WebMIPS64 — host del motor, independiente del worker y del DOM.
// SPDX-License-Identifier: AGPL-3.0-only

import type { Config } from './api-types';
import { DEFAULT_CONFIG } from './api-types';
import { Engine, type SnapshotOptions } from './engine';
import { errorMessage, type Request, type Response } from './protocol';

export type EngineHost = (request: Request) => Response;

/**
 * Crea un despachador de requests contra una única instancia de `Engine`.
 * Se usa igual desde un Web Worker y desde tests en proceso.
 */
export function createEngineHost(): EngineHost {
  let engine: Engine | null = null;

  return (request: Request): Response => {
    const ok = (result: unknown): Response => ({ id: request.id, ok: true, result });

    try {
      if (request.method === 'boot') {
        const config = (request.args[0] as Config | undefined) ?? DEFAULT_CONFIG;
        engine = new Engine(config);
        return ok({ ok: true });
      }

      if (engine === null) {
        throw new Error('El motor no fue inicializado.');
      }

      switch (request.method) {
        case 'load':
          return ok(engine.load(request.args[0] as string));
        case 'setConfig':
          return ok(engine.setConfig(request.args[0] as Config));
        case 'reset':
          return ok(engine.reset(request.args[0] as boolean));
        case 'step':
          return ok(engine.step());
        case 'stepN':
          return ok(engine.stepN(request.args[0] as number));
        case 'runBatch':
          return ok(engine.runBatch(request.args[0] as number));
        case 'stepBack':
          return ok(engine.stepBack());
        case 'stepForward':
          return ok(engine.stepForward());
        case 'goToSnapshot':
          return ok(engine.goToSnapshot(request.args[0] as number));
        case 'goToCycle':
          return ok(engine.goToCycle(request.args[0] as number));
        case 'setSnapshotCap':
          return ok(engine.setSnapshotCap(request.args[0] as number));
        case 'snapshot':
          return ok(engine.snapshot((request.args[0] as SnapshotOptions | undefined) ?? {}));
        case 'program':
          return ok(engine.program());
        case 'toggleBreakpoint':
          return ok(engine.toggleBreakpoint(request.args[0] as number));
        case 'setRegister':
          return ok(engine.setRegister(
            request.args[0] as number,
            request.args[1] as string,
          ));
        case 'setFRegister':
          return ok(engine.setFRegister(
            request.args[0] as number,
            request.args[1] as number,
          ));
        case 'setMemory':
          return ok(engine.setMemory(
            request.args[0] as number,
            request.args[1] as string,
          ));
        case 'setMemoryDouble':
          return ok(engine.setMemoryDouble(
            request.args[0] as number,
            request.args[1] as number,
          ));
        case 'sendInput':
          return ok(engine.sendInput(request.args[0] as string));
        default:
          throw new Error(`Método desconocido: ${String(request.method)}`);
      }
    } catch (error) {
      return { id: request.id, ok: false, error: errorMessage(error) };
    }
  };
}
