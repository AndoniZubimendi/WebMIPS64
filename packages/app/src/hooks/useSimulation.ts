import type { AsmError, Config } from '@webmips64/core';
import { validateConfig } from '@webmips64/core';
import type { EngineClient } from '@webmips64/core/client';
import type { ProgramView, SnapshotView } from '@webmips64/core/view';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ExampleItem } from '../lib/examples';
import { type TFunction, translate } from '../lib/i18n';
import { applyProgramMetadata, parseProgramMetadata } from '../lib/programMetadata';
import {
  type AppSettings,
  DEFAULT_SETTINGS,
  integerIn,
  recommendedSnapshotCap,
} from '../lib/settings';
import { BATCH, errorText, snapshotOptions, statusLabel } from '../lib/ui';
import { createSimClient } from '../sim/client';

interface UseSimulationOptions {
  source: string;
  initialSource: string;
  onChangeSource: (source: string) => void;
  machineViewVisible: boolean;
  includeData: boolean;
  includeHistory: boolean;
  stepCount: number;
  settings: AppSettings;
  settingsDraft: AppSettings;
  t: TFunction;
  onWaitingInput: () => void;
  onScreenDrawn: () => void;
  onBreakpoint: () => void;
  onSettingsApplied: (settings: AppSettings) => void;
  onSettingsError: (error: string | null) => void;
  onSettingsClose: () => void;
}

export function useSimulation({
  source,
  initialSource,
  onChangeSource,
  machineViewVisible,
  includeData,
  includeHistory,
  stepCount,
  settings,
  settingsDraft,
  t,
  onWaitingInput,
  onScreenDrawn,
  onBreakpoint,
  onSettingsApplied,
  onSettingsError,
  onSettingsClose,
}: UseSimulationOptions) {
  const [snapshot, setSnapshot] = useState<SnapshotView | null>(null);
  const [program, setProgram] = useState<ProgramView | null>(null);
  const [errors, setErrors] = useState<AsmError[] | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState(() => t('app.starting'));

  const clientRef = useRef<EngineClient | null>(null);
  const stopRef = useRef(false);
  const bootSettingsRef = useRef(settings);
  const bootSourceRef = useRef(initialSource);
  const assembledSourceRef = useRef<string | null>(null);

  const refresh = useCallback(
    async (withData = false, withHistory = false): Promise<SnapshotView> => {
      const client = clientRef.current;
      if (!client) throw new Error(t('app.engineNotReady'));
      const next = await client.call('snapshot', snapshotOptions(withData, withHistory));
      setSnapshot(next);
      return next;
    },
    [t],
  );

  const refreshForView = useCallback(
    () => refresh(includeData, includeHistory),
    [includeData, includeHistory, refresh],
  );

  useEffect(() => {
    const client = createSimClient();
    clientRef.current = client;
    let active = true;

    (async () => {
      try {
        const boot = bootSettingsRef.current;
        const parsedMetadata = parseProgramMetadata(bootSourceRef.current);
        const applied = applyProgramMetadata(boot.config, parsedMetadata.metadata);
        await client.call('boot', applied.config);
        await client.call('setSnapshotCap', boot.snapshotCap);
        const loaded = await client.call('load', bootSourceRef.current);
        if (!active) return;
        if (!loaded.ok) {
          setErrors(loaded.errors);
          setStatus(translate(boot.language, 'app.bootAssemblyError'));
          setReady(true);
          return;
        }
        const nextProgram = await client.call('program');
        const next = await client.call('snapshot', snapshotOptions(false));
        if (!active) return;
        assembledSourceRef.current = bootSourceRef.current;
        setProgram(nextProgram);
        setSnapshot(next);
        if (applied.changed) {
          onSettingsApplied({ ...boot, config: applied.config });
          setStatus(translate(boot.language, 'app.readyMetadata'));
        } else {
          setStatus(translate(boot.language, 'app.ready'));
        }
        setReady(true);
      } catch (error) {
        if (active) {
          setStatus(errorText(error));
          setReady(true);
        }
      }
    })();

    return () => {
      active = false;
      client.terminate();
      if (clientRef.current === client) clientRef.current = null;
    };
  }, [onSettingsApplied]);

  useEffect(() => {
    if (!ready) return;
    if (!includeData && !includeHistory) return;
    if (!machineViewVisible && !includeHistory) return;
    void refreshForView().catch((error) => setStatus(errorText(error)));
  }, [includeData, includeHistory, machineViewVisible, ready, refreshForView]);

  const loadProgram = useCallback(
    async (text: string, label: string, applyMetadata = false): Promise<boolean> => {
      const client = clientRef.current;
      if (!client || busy || running) return false;
      setBusy(true);
      setErrors(null);
      setStatus(t('app.loading'));
      try {
        let metadataApplied = false;
        if (applyMetadata) {
          const parsed = parseProgramMetadata(text);
          const applied = applyProgramMetadata(settings.config, parsed.metadata);
          if (applied.changed) {
            const configured = await client.call('setConfig', applied.config);
            if (configured.ok) {
              onSettingsApplied({ ...settings, config: applied.config });
              metadataApplied = true;
            }
          }
        }

        const result = await client.call('load', text);
        if (!result.ok) {
          setErrors(result.errors);
          setStatus(t('app.assemblyError'));
          return false;
        }
        assembledSourceRef.current = text;
        setProgram(await client.call('program'));
        await refreshForView();
        setStatus(metadataApplied ? `${label} · ${t('app.metadataApplied')}` : label);
        return true;
      } catch (error) {
        setStatus(errorText(error));
        return false;
      } finally {
        setBusy(false);
      }
    },
    [busy, onSettingsApplied, refreshForView, running, settings, t],
  );

  // Ensambla solo cuando el código cambió desde la última carga. Así "Ciclo",
  // "+N Ciclos" y "Final" aplican ediciones sin reiniciar el programa en cada toque.
  const ensureAssembled = useCallback(async (): Promise<boolean> => {
    if (assembledSourceRef.current === source) return true;
    return loadProgram(source, t('app.assembled'));
  }, [loadProgram, source, t]);

  const loadExample = useCallback(
    async (example: ExampleItem) => {
      if (busy || running) return;
      setStatus(t('app.loadingExample', { file: example.id }));
      try {
        const response = await fetch(`${import.meta.env.BASE_URL}examples/${example.path}.s`);
        if (!response.ok) throw new Error(t('app.loadExampleFailed', { file: example.id }));
        const text = await response.text();
        onChangeSource(text);
        await loadProgram(text, t('app.example', { file: example.id }), true);
      } catch (error) {
        setStatus(errorText(error));
      }
    },
    [busy, loadProgram, onChangeSource, running, t],
  );

  const stepOnce = useCallback(async () => {
    const client = clientRef.current;
    if (!client || busy || running) return;
    if (!(await ensureAssembled())) return;
    setBusy(true);
    try {
      const result = await client.call('step');
      const next = await refreshForView();
      setStatus(statusLabel(next, result.messages, t));
    } catch (error) {
      setStatus(errorText(error));
    } finally {
      setBusy(false);
    }
  }, [busy, ensureAssembled, refreshForView, running, t]);

  const stepMulti = useCallback(async () => {
    const client = clientRef.current;
    if (!client || busy || running) return;
    if (!(await ensureAssembled())) return;
    setBusy(true);
    try {
      const result = await client.call('stepN', stepCount);
      const next = await refreshForView();
      setStatus(statusLabel(next, result.messages, t));
    } catch (error) {
      setStatus(errorText(error));
    } finally {
      setBusy(false);
    }
  }, [busy, ensureAssembled, refreshForView, running, stepCount, t]);

  const runEngine = useCallback(async () => {
    const client = clientRef.current;
    if (!client || busy || running) return;
    if (!(await ensureAssembled())) return;
    setRunning(true);
    stopRef.current = false;
    setStatus(t('app.running'));
    try {
      const result = await client.run({
        batch: BATCH,
        shouldStop: () => stopRef.current,
      });
      const next = await client.call('snapshot', snapshotOptions(includeData, includeHistory));
      setSnapshot(next);
      if (next.screen.drawn) onScreenDrawn();
      if (next.status === 'waiting_input') {
        onWaitingInput();
        setStatus(t('app.waitingInput'));
      } else if (next.status === 'halted') {
        setStatus(t('app.halted'));
      } else if (result.stoppedBy === 'breakpoint') {
        onBreakpoint();
        setStatus(t('app.breakpoint'));
      } else if (result.stoppedBy === 'limit') {
        setStatus(t('app.paused'));
      } else {
        setStatus(t('app.ready'));
      }
    } catch (error) {
      setStatus(errorText(error));
    } finally {
      setRunning(false);
    }
  }, [
    busy,
    ensureAssembled,
    includeData,
    includeHistory,
    onBreakpoint,
    onScreenDrawn,
    onWaitingInput,
    running,
    t,
  ]);

  const stop = useCallback(() => {
    stopRef.current = true;
    setStatus(t('app.stopping'));
  }, [t]);

  const reset = useCallback(async () => {
    const client = clientRef.current;
    if (!client || busy || running) return;
    const hasPendingChanges = assembledSourceRef.current !== source;
    if (!(await ensureAssembled())) return;
    setBusy(true);
    try {
      // `load` ya deja la máquina en cero; solo hace falta `reset` si no hubo
      // cambios pendientes que ensamblar.
      if (!hasPendingChanges) {
        await client.call('reset', false);
        await refreshForView();
      }
      setErrors(null);
      setStatus(t('app.reset'));
    } catch (error) {
      setStatus(errorText(error));
    } finally {
      setBusy(false);
    }
  }, [busy, ensureAssembled, refreshForView, running, source, t]);

  const applySettings = useCallback(async () => {
    const client = clientRef.current;
    if (!client || busy || running) return;
    setBusy(true);
    onSettingsError(null);
    setStatus(t('app.applyingSettings'));
    try {
      const next: AppSettings = {
        config: { ...settingsDraft.config },
        stepCount: integerIn(settingsDraft.stepCount, 1, 1_000, DEFAULT_SETTINGS.stepCount),
        snapshotCap: integerIn(settingsDraft.snapshotCap, 100, 50_000, recommendedSnapshotCap()),
        theme: settingsDraft.theme,
        editorFontSize: integerIn(
          settingsDraft.editorFontSize,
          11,
          24,
          DEFAULT_SETTINGS.editorFontSize,
        ),
        language: settingsDraft.language,
        palette: settingsDraft.palette,
      };
      const invalid = validateConfig(next.config);
      if (invalid) {
        onSettingsError(invalid);
        setStatus(translate(next.language, 'app.invalidConfig'));
        return;
      }
      const configured = await client.call('setConfig', next.config);
      if (!configured.ok) {
        onSettingsError(configured.error ?? translate(next.language, 'app.invalidConfig'));
        setStatus(translate(next.language, 'app.invalidConfig'));
        return;
      }
      await client.call('setSnapshotCap', next.snapshotCap);
      const loaded = await client.call('load', source);
      if (!loaded.ok) {
        setErrors(loaded.errors);
        setStatus(translate(next.language, 'app.assemblyError'));
      } else {
        setErrors(null);
        assembledSourceRef.current = source;
        setProgram(await client.call('program'));
        const snap = await client.call('snapshot', snapshotOptions(includeData, includeHistory));
        setSnapshot(snap);
        setStatus(translate(next.language, 'app.settingsApplied'));
      }
      onSettingsApplied(next);
      onSettingsClose();
    } catch (error) {
      onSettingsError(errorText(error));
      setStatus(errorText(error));
    } finally {
      setBusy(false);
    }
  }, [
    busy,
    includeData,
    includeHistory,
    onSettingsApplied,
    onSettingsClose,
    onSettingsError,
    running,
    settingsDraft,
    source,
    t,
  ]);

  const applyConfig = useCallback(
    async (config: Config) => {
      const client = clientRef.current;
      if (!client || busy || running) return;
      const invalid = validateConfig(config);
      if (invalid) {
        setStatus(translate(settings.language, 'app.invalidConfig'));
        return;
      }
      setBusy(true);
      setStatus(t('app.applyingSettings'));
      try {
        const configured = await client.call('setConfig', { ...config });
        if (!configured.ok) {
          setStatus(configured.error ?? translate(settings.language, 'app.invalidConfig'));
          return;
        }
        const loaded = await client.call('load', source);
        if (!loaded.ok) {
          setErrors(loaded.errors);
          setStatus(translate(settings.language, 'app.assemblyError'));
        } else {
          setErrors(null);
          assembledSourceRef.current = source;
          setProgram(await client.call('program'));
          const snap = await client.call('snapshot', snapshotOptions(includeData, includeHistory));
          setSnapshot(snap);
          setStatus(t('app.configApplied'));
        }
        onSettingsApplied({ ...settings, config: { ...config } });
      } catch (error) {
        setStatus(errorText(error));
      } finally {
        setBusy(false);
      }
    },
    [busy, includeData, includeHistory, onSettingsApplied, running, settings, source, t],
  );

  const toggleBreakpoint = useCallback(
    async (address: number) => {
      const client = clientRef.current;
      if (!client || busy || running) return;
      setBusy(true);
      try {
        await client.call('toggleBreakpoint', address);
        await refreshForView();
      } catch (error) {
        setStatus(errorText(error));
      } finally {
        setBusy(false);
      }
    },
    [busy, refreshForView, running],
  );

  const stepBack = useCallback(async () => {
    const client = clientRef.current;
    if (!client || busy || running) return;
    setBusy(true);
    try {
      const next = await client.call('stepBack');
      setSnapshot(next);
      setStatus(t('app.cycle', { cycle: next.timeTravel.cycle }));
    } catch (error) {
      setStatus(errorText(error));
    } finally {
      setBusy(false);
    }
  }, [busy, running, t]);

  const stepForward = useCallback(async () => {
    const client = clientRef.current;
    if (!client || busy || running) return;
    setBusy(true);
    try {
      const next = await client.call('stepForward');
      setSnapshot(next);
      setStatus(t('app.cycle', { cycle: next.timeTravel.cycle }));
    } catch (error) {
      setStatus(errorText(error));
    } finally {
      setBusy(false);
    }
  }, [busy, running, t]);

  const goToSnapshot = useCallback(
    async (index: number) => {
      const client = clientRef.current;
      if (!client || busy || running) return;
      setBusy(true);
      try {
        const next = await client.call('goToSnapshot', index);
        setSnapshot(next);
        setStatus(t('app.cycle', { cycle: next.timeTravel.cycle }));
      } catch (error) {
        setStatus(errorText(error));
      } finally {
        setBusy(false);
      }
    },
    [busy, running, t],
  );

  const goToCycle = useCallback(
    async (cycle: number) => {
      const client = clientRef.current;
      if (!client || busy || running) return;
      setBusy(true);
      try {
        const next = await client.call('goToCycle', cycle);
        setSnapshot(next);
        setStatus(
          next.timeTravel.cycle === cycle
            ? t('app.cycle', { cycle })
            : t('app.cycleOutOfHistory', { cycle }),
        );
      } catch (error) {
        setStatus(errorText(error));
      } finally {
        setBusy(false);
      }
    },
    [busy, running, t],
  );

  const sendInput = useCallback(
    async (text: string): Promise<boolean> => {
      const client = clientRef.current;
      if (!client || busy || !text) return false;
      try {
        const result = await client.call('sendInput', text);
        if (!result.ok) {
          setStatus(result.error ?? t('app.invalidInput'));
          return false;
        }
        await runEngine();
        return true;
      } catch (error) {
        setStatus(errorText(error));
        return false;
      }
    },
    [busy, runEngine, t],
  );

  return {
    snapshot,
    program,
    errors,
    ready,
    busy,
    running,
    status,
    setStatus,
    loadProgram,
    loadExample,
    stepOnce,
    stepMulti,
    runEngine,
    stop,
    reset,
    applySettings,
    applyConfig,
    toggleBreakpoint,
    stepBack,
    stepForward,
    goToSnapshot,
    goToCycle,
    sendInput,
  };
}
