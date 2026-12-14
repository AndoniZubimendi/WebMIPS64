import type { Config } from '@webmips64/core';
import { useCallback, useEffect, useState } from 'react';
import { translate } from '../lib/i18n';
import type { PaletteId } from '../lib/palettes';
import {
  type AppSettings,
  defaultSettings,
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
    root.lang = settings.language;
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute('content', translate(settings.language, 'app.description'));
  }, [settings.editorFontSize, settings.language, settings.theme]);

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
    setSettingsDraft(defaultSettings());
    setSettingsError(null);
  }, []);

  const setPalette = useCallback((palette: PaletteId) => {
    setSettings((previous) => (previous.palette === palette ? previous : { ...previous, palette }));
    setSettingsDraft((previous) =>
      previous.palette === palette ? previous : { ...previous, palette },
    );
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
    setPalette,
  };
}
