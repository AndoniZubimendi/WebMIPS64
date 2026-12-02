import type { Config } from '@webmips64/core';
import { DEFAULT_CONFIG, sanitizeConfig } from '@webmips64/core';

export type ThemeMode = 'system' | 'light' | 'dark';

export interface AppSettings {
  config: Config;
  stepCount: number;
  snapshotCap: number;
  theme: ThemeMode;
  editorFontSize: number;
}

export const SETTINGS_STORAGE_KEY = 'webmips.settings.v1';

export const DEFAULT_SETTINGS: AppSettings = {
  config: { ...DEFAULT_CONFIG },
  stepCount: 5,
  snapshotCap: 10_000,
  theme: 'system',
  editorFontSize: 14,
};

export function integerIn(value: unknown, min: number, max: number, fallback: number): number {
  const number = typeof value === 'number' ? Math.trunc(value) : Number.NaN;
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

export function readSettings(): AppSettings {
  const defaults: AppSettings = { ...DEFAULT_SETTINGS, config: { ...DEFAULT_CONFIG } };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    const theme: ThemeMode =
      parsed.theme === 'light' || parsed.theme === 'dark' ? parsed.theme : 'system';
    return {
      config: sanitizeConfig({ ...DEFAULT_CONFIG, ...(parsed.config ?? {}) }),
      stepCount: integerIn(parsed.stepCount, 1, 1_000, defaults.stepCount),
      snapshotCap: integerIn(parsed.snapshotCap, 100, 50_000, defaults.snapshotCap),
      theme,
      editorFontSize: integerIn(parsed.editorFontSize, 11, 24, defaults.editorFontSize),
    };
  } catch {
    return defaults;
  }
}
