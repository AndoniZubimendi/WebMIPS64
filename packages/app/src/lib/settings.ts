import type { Config } from '@webmips64/core';
import { DEFAULT_CONFIG, sanitizeConfig } from '@webmips64/core';
import { isLanguage, type Language } from './i18n';
import { DEFAULT_PALETTE, isPaletteId, type PaletteId } from './palettes';

export type ThemeMode = 'system' | 'light' | 'dark';

export interface AppSettings {
  config: Config;
  stepCount: number;
  snapshotCap: number;
  theme: ThemeMode;
  editorFontSize: number;
  language: Language;
  palette: PaletteId;
}

export const SETTINGS_STORAGE_KEY = 'webmips.settings.v1';

export const DEFAULT_SETTINGS: AppSettings = {
  config: { ...DEFAULT_CONFIG },
  stepCount: 5,
  snapshotCap: 10_000,
  theme: 'system',
  editorFontSize: 14,
  language: 'es',
  palette: DEFAULT_PALETTE,
};

export function recommendedSnapshotCap(): number {
  if (typeof navigator === 'undefined') return DEFAULT_SETTINGS.snapshotCap;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  const cores = navigator.hardwareConcurrency ?? 8;
  if ((memory !== undefined && memory <= 4) || cores <= 4) return 2_000;
  if (memory !== undefined && memory <= 6) return 5_000;
  return DEFAULT_SETTINGS.snapshotCap;
}

export function defaultSettings(): AppSettings {
  return {
    ...DEFAULT_SETTINGS,
    config: { ...DEFAULT_CONFIG },
    snapshotCap: recommendedSnapshotCap(),
  };
}

export function integerIn(value: unknown, min: number, max: number, fallback: number): number {
  const number = typeof value === 'number' ? Math.trunc(value) : Number.NaN;
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

export function readSettings(): AppSettings {
  const defaults = defaultSettings();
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
      language: isLanguage(parsed.language) ? parsed.language : defaults.language,
      palette: isPaletteId(parsed.palette) ? parsed.palette : defaults.palette,
    };
  } catch {
    return defaults;
  }
}
