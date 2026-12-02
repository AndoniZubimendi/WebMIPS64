// WebMIPS64 — tests del protocolo cliente/host.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG } from './api-types';
import { EngineClient, inProcessTransport } from './client';
import { createEngineHost } from './host';

const program = `.text
    daddi r1, r0, 3
    daddi r2, r1, 4
    halt
`;

describe('EngineClient + EngineHost', () => {
  it('ejecuta el ciclo completo boot/load/run/snapshot', async () => {
    const client = new EngineClient(inProcessTransport(createEngineHost()));

    const boot = await client.call('boot', DEFAULT_CONFIG);
    expect(boot.ok).toBe(true);

    const load = await client.call('load', program);
    expect(load.ok).toBe(true);

    const run = await client.run({ batch: 1_000 });
    expect(run.stoppedBy).toBe('halted');

    const snapshot = await client.call('snapshot', {
      includeData: false,
      includeHistory: false,
    });
    expect(snapshot.regs[1].value).toBe('0000000000000003');
    expect(snapshot.regs[2].value).toBe('0000000000000007');
    expect(snapshot.data).toEqual([]);
  });

  it('propaga errores si se usa antes de boot', async () => {
    const client = new EngineClient(inProcessTransport(createEngineHost()));
    await expect(client.call('load', program)).rejects.toThrow('no fue inicializado');
  });

  it('detiene una corrida larga con shouldStop', async () => {
    const client = new EngineClient(inProcessTransport(createEngineHost()));
    await client.call('boot', DEFAULT_CONFIG);
    await client.call('load', '.text\nloop:\n    j loop\n    nop\n');

    let batches = 0;
    const run = await client.run({
      batch: 50,
      shouldStop: () => batches++ >= 2,
    });
    expect(run.stoppedBy).toBe('limit');
    expect(run.cycles).toBeGreaterThan(0);
  });
});
