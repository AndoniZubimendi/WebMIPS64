import type { Config } from '@webmips64/core';
import { useCallback, useEffect, useState } from 'react';
import {
  type AppSettings,
  DEFAULT_SETTINGS,
  readSettings,
  SETTINGS_STORAGE_KEY,
} from '../lib/settings';

export function useSettings() {
  const [settings, setSettings] = useState<AppSettings>(readSettings);
  const [settingsDraft, setSettingsDraft] = useState<AppSettings>(settings);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignorar fallos de persistencia.
    }
  }, [settings]);

  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'system') delete root.dataset.theme;
    else root.dataset.theme = settings.theme;
    root.style.setProperty('--editor-font-size', `${settings.editorFontSize}px`);
  }, [settings.editorFontSize, settings.theme]);

  const openSettings = useCallback(() => {
    setSettingsDraft(settings);
    setSettingsError(null);
    setSettingsOpen(true);
  }, [settings]);

  const updateDraftConfig = useCallback((patch: Partial<Config>) => {
    setSettingsDraft((draft) => ({
      ...draft,
      config: { ...draft.config, ...patch },
    }));
  }, []);

  const resetSettingsDraft = useCallback(() => {
    setSettingsDraft({ ...DEFAULT_SETTINGS, config: { ...DEFAULT_SETTINGS.config } });
    setSettingsError(null);
  }, []);

  return {
    settings,
    setSettings,
    settingsDraft,
    setSettingsDraft,
    settingsOpen,
    setSettingsOpen,
    settingsError,
    setSettingsError,
    openSettings,
    updateDraftConfig,
    resetSettingsDraft,
  };
}
