// WebMIPS64 — entrada del Web Worker de simulación.
// SPDX-License-Identifier: AGPL-3.0-only

import { createEngineHost } from './host';
import type { Request, Response } from './protocol';

interface WorkerScope {
  onmessage: ((event: MessageEvent<Request>) => void) | null;
  postMessage(message: Response): void;
}

const scope = globalThis as unknown as WorkerScope;
const host = createEngineHost();

scope.onmessage = (event: MessageEvent<Request>) => {
  scope.postMessage(host(event.data));
};
