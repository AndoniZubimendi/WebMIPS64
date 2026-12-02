// WebMIPS64 — cliente tipado para el worker de simulación.
// SPDX-License-Identifier: AGPL-3.0-only

import type { RunResult } from './api-types';
import type { EngineApi, EngineMethod, Request, Response } from './protocol';

export interface Transport {
  send(request: Request): void;
  onMessage(callback: (response: Response) => void): void;
  terminate?(): void;
}

export interface RunOptions {
  /** Se consulta entre lotes para permitir el botón Detener. */
  shouldStop?: () => boolean;
  /** Ciclos por lote. En móvil conviene un valor chico. */
  batch?: number;
  onBatch?: (result: RunResult) => void | Promise<void>;
}

const MOBILE_BATCH = 5_000;
const DESKTOP_BATCH = 20_000;

function defaultBatch(): number {
  if (typeof navigator === 'undefined') return DESKTOP_BATCH;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  const cores = navigator.hardwareConcurrency ?? 8;
  if ((memory !== undefined && memory <= 4) || cores <= 4) return MOBILE_BATCH;
  return DESKTOP_BATCH;
}

function yieldToEventLoop(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

/**
 * Cliente Promise-based sobre un `Transport`. Mantiene el estado de la UI
 * desacoplado de la implementación del worker y permite tests en proceso.
 */
export class EngineClient {
  private nextId = 1;
  private readonly pending = new Map<
    number,
    { resolve: (value: unknown) => void; reject: (error: Error) => void }
  >();

  constructor(private readonly transport: Transport) {
    transport.onMessage((response) => {
      const pending = this.pending.get(response.id);
      if (!pending) return;
      this.pending.delete(response.id);
      if (response.ok) pending.resolve(response.result);
      else pending.reject(new Error(response.error));
    });
  }

  call<M extends EngineMethod>(
    method: M,
    ...args: Parameters<EngineApi[M]>
  ): Promise<ReturnType<EngineApi[M]>> {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, {
        resolve: resolve as (value: unknown) => void,
        reject,
      });
      this.transport.send({ id, method, args });
    });
  }

  /**
   * Ejecuta hasta que el motor deja de devolver `limit` o `shouldStop()`
   * indica que hay que cortar. Cada lote cede el event loop.
   */
  async run(options: RunOptions = {}): Promise<RunResult> {
    const batch = options.batch ?? defaultBatch();
    let total = 0;

    for (;;) {
      const result = await this.call('runBatch', batch);
      total += result.cycles;
      await options.onBatch?.(result);

      if (result.stoppedBy !== 'limit' || options.shouldStop?.()) {
        return { ...result, cycles: total };
      }
      await yieldToEventLoop();
    }
  }

  terminate(): void {
    this.transport.terminate?.();
  }
}

export function workerTransport(worker: Worker): Transport {
  return {
    send: (request) => worker.postMessage(request),
    onMessage: (callback) => {
      worker.onmessage = (event: MessageEvent<Response>) => callback(event.data);
    },
    terminate: () => worker.terminate(),
  };
}

/** Transporte en proceso para tests, sin Web Worker. */
export function inProcessTransport(
  handle: (request: Request) => Response | Promise<Response>,
): Transport {
  let listener: ((response: Response) => void) | null = null;
  let queue = Promise.resolve();

  return {
    send(request) {
      queue = queue.then(async () => {
        const response = await handle(request);
        listener?.(response);
      });
    },
    onMessage(callback) {
      listener = callback;
    },
  };
}

export function createWorkerClient(): EngineClient {
  const worker = new Worker(new URL('./worker.ts', import.meta.url), {
    type: 'module',
  });
  return new EngineClient(workerTransport(worker));
}
