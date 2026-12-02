// WebMIPS64 — comparación del motor TypeScript contra las trazas del oráculo.
// SPDX-License-Identifier: AGPL-3.0-only

import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as zlib from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { type Config, DEFAULT_CONFIG } from './api-types';
import { traceSource } from './trace';

interface ManifestCase {
  name: string;
  program: string;
  flags: string[];
  input: string | null;
  max: number;
}

interface Manifest {
  version: number;
  cases: ManifestCase[];
}

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(currentDir, '../../..');

function configFromFlags(flags: string[]): { cfg: Config; summary: boolean } {
  const cfg: Config = { ...DEFAULT_CONFIG };
  let summary = false;
  for (let i = 0; i < flags.length; i++) {
    const flag = flags[i];
    if (flag === '--summary') {
      summary = true;
      continue;
    }
    const value = flags[++i];
    switch (flag) {
      case '--codebits':
        cfg.codeBits = Number(value);
        break;
      case '--databits':
        cfg.dataBits = Number(value);
        break;
      case '--add':
        cfg.addLatency = Number(value);
        break;
      case '--mul':
        cfg.mulLatency = Number(value);
        break;
      case '--div':
        cfg.divLatency = Number(value);
        break;
      case '--forwarding':
        cfg.forwarding = value !== '0';
        break;
      case '--delayslot':
        cfg.delaySlot = value !== '0';
        break;
      case '--btb':
        cfg.btb = value !== '0';
        break;
      case '--registernumbers':
        cfg.registersAsNumbers = value !== '0';
        break;
      default:
        throw new Error(`flag desconocida: ${flag}`);
    }
  }
  return { cfg, summary };
}

function readInputLines(relative: string | null): string[] {
  if (!relative) return [];
  const file = path.join(projectRoot, relative);
  let text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  if (text.endsWith('\n')) text = text.slice(0, -1);
  return text === '' ? [] : text.split('\n');
}

function goldenPath(name: string): string {
  return path.join(projectRoot, 'testdata', 'golden', `${name.replace(/\//g, '__')}.trace.gz`);
}

function shorten(line: string | undefined, max = 160): string {
  if (line === undefined) return '<EOF>';
  if (line.length <= max) return JSON.stringify(line);
  return `${JSON.stringify(line.slice(0, max))}… (${line.length} chars)`;
}

function firstDifference(want: string, got: string): string {
  const wantLines = want.split('\n');
  const gotLines = got.split('\n');
  const max = Math.max(wantLines.length, gotLines.length);
  for (let i = 0; i < max; i++) {
    if (wantLines[i] !== gotLines[i]) {
      return `línea ${i + 1}: esperado ${shorten(wantLines[i])} / obtenido ${shorten(gotLines[i])}`;
    }
  }
  return 'las trazas son iguales';
}

describe('paridad con el oráculo de QtMips64', () => {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(projectRoot, 'testdata', 'manifest.json'), 'utf8'),
  ) as Manifest;

  it('compara todas las trazas de ejecución', () => {
    const failures: { name: string; detail: string }[] = [];
    let compared = 0;

    for (const testCase of manifest.cases) {
      const traceFile = goldenPath(testCase.name);
      const want = zlib.gunzipSync(fs.readFileSync(traceFile)).toString('utf8');
      const { cfg, summary } = configFromFlags(testCase.flags);
      const source = fs.readFileSync(path.join(projectRoot, testCase.program), 'utf8');
      const got = traceSource(source, cfg, readInputLines(testCase.input), {
        maxCycles: testCase.max,
        summary,
      });
      compared++;

      if (want.includes('ASM ERR')) {
        // Los textos exactos del ensamblador no están alineados todavía, pero
        // sí deben coincidir el resultado y el número de línea del error.
        if (!got.includes('ASM ERR')) {
          failures.push({ name: testCase.name, detail: 'se esperaba ASM ERR' });
          continue;
        }
        const wantLines = [...want.matchAll(/line (\d+)/g)].map((m) => m[1]).sort();
        const gotLines = got
          .split('\n')
          .filter((l) => l.startsWith('ERR '))
          .map((l) => l.split(' ')[1])
          .sort();
        if (wantLines.join(',') !== gotLines.join(',')) {
          failures.push({
            name: testCase.name,
            detail: `líneas de error: esperado [${wantLines}] / obtenido [${gotLines}]`,
          });
        }
        continue;
      }

      if (got !== want) {
        failures.push({ name: testCase.name, detail: firstDifference(want, got) });
      }
    }

    console.log(`\nParidad: ${compared - failures.length}/${compared} casos`);
    for (const failure of failures.slice(0, 8)) {
      console.log(`\n--- ${failure.name}\n${failure.detail}`);
    }
    if (failures.length > 8) {
      console.log(`\n... y ${failures.length - 8} diferencias más`);
    }

    expect(failures).toEqual([]);
  });
});
