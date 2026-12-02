import { readFileSync } from 'node:fs';
import { DEFAULT_CONFIG } from '../packages/core/src/api-types';
import { Sim } from '../packages/core/src/sim';

const source = readFileSync(
  new URL('../packages/app/public/examples/tux.s', import.meta.url),
  'utf8',
);
const cap = Number(process.env.SNAPSHOT_CAP ?? 10_000);
const screenStride = Number(process.env.SCREEN_STRIDE ?? '');

const sim = new Sim(DEFAULT_CONFIG);
sim.setSnapshotCap(cap);
if (Number.isFinite(screenStride) && screenStride > 0) {
  sim.setScreenSnapshotStride(screenStride);
}
const errors = sim.load(source);
if (errors.length > 0) {
  throw new Error(`No se pudo cargar tux.s: ${JSON.stringify(errors)}`);
}

if (global.gc) global.gc();
const before = process.memoryUsage().heapUsed;
const started = performance.now();
const result = sim.runTo(1_000_000);
const elapsedMs = performance.now() - started;
const after = process.memoryUsage().heapUsed;
const info = sim.timeTravelInfo();

console.log(
  JSON.stringify(
    {
      example: 'tux.s',
      snapshotCap: cap,
      screenStride: Number.isFinite(screenStride) && screenStride > 0 ? screenStride : 'default',
      cycles: sim.cycles,
      status: result.status,
      snapshots: info.length,
      lastCycle: info.lastCycle,
      heapDeltaMB: Number(((after - before) / 1024 / 1024).toFixed(2)),
      elapsedMs: Number(elapsedMs.toFixed(1)),
      gc: Boolean(global.gc),
    },
    null,
    2,
  ),
);
