// WebMIPS64 — cliente del worker de la app.
// SPDX-License-Identifier: AGPL-3.0-only

import { EngineClient, workerTransport } from '@webmips64/core/client';

export function createSimClient(): EngineClient {
  const worker = new Worker(new URL('./worker.ts', import.meta.url), {
    type: 'module',
  });
  return new EngineClient(workerTransport(worker));
}
