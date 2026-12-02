import type { AsmError } from '@webmips64/core';
import { validateConfig } from '@webmips64/core';
import type { EngineClient } from '@webmips64/core/client';
import type { ProgramView, SnapshotView } from '@webmips64/core/view';
import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_PROGRAM } from '../lib/defaultProgram';
import { type AppSettings, DEFAULT_SETTINGS, integerIn } from '../lib/settings';
import { BATCH, errorText, type MachineView, snapshotOptions, statusLabel } from '../lib/ui';
import { createSimClient } from '../sim/client';

interface UseSimulationOptions {
  source: string;
  onChangeSource: (source: string) => void;
  machineView: MachineView;
  machineViewVisible: boolean;
  stepCount: number;
  settings: AppSettings;
  settingsDraft: AppSettings;
  onWaitingInput: () => void;
  onScreenDrawn: () => void;
  onBreakpoint: () => void;
  onSettingsApplied: (settings: AppSettings) => void;
  onSettingsError: (error: string | null) => void;
  onSettingsClose: () => void;
}

export function useSimulation({
  source,
  onChangeSource,
  machineView,
  machineViewVisible,
  stepCount,
  settings,
  settingsDraft,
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
  const [status, setStatus] = useState('Iniciando…');

  const clientRef = useRef<EngineClient | null>(null);
  const stopRef = useRef(false);
  const bootSettingsRef = useRef(settings);

  const refresh = useCallback(
    async (withData = false, withHistory = false): Promise<SnapshotView> => {
      const client = clientRef.current;
      if (!client) throw new Error('El motor no está listo.');
      const next = await client.call('snapshot', snapshotOptions(withData, withHistory));
      setSnapshot(next);
      return next;
    },
    [],
  );

  const refreshForView = useCallback(
    () => refresh(machineView === 'memory', machineView === 'cycles'),
    [machineView, refresh],
  );

  useEffect(() => {
    const client = createSimClient();
    clientRef.current = client;
    let active = true;

    (async () => {
      try {
        const boot = bootSettingsRef.current;
        await client.call('boot', boot.config);
        await client.call('setSnapshotCap', boot.snapshotCap);
        const loaded = await client.call('load', DEFAULT_PROGRAM);
        if (!active) return;
        if (!loaded.ok) {
          setErrors(loaded.errors);
          setStatus('Error al ensamblar');
          setReady(true);
          return;
        }
        const nextProgram = await client.call('program');
        const next = await client.call('snapshot', snapshotOptions(false));
        if (!active) return;
        setProgram(nextProgram);
        setSnapshot(next);
        setStatus('Listo');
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
  }, []);

  useEffect(() => {
    if (!ready || !machineViewVisible) return;
    if (machineView !== 'memory' && machineView !== 'cycles') return;
    void refreshForView().catch((error) => setStatus(errorText(error)));
  }, [machineView, machineViewVisible, ready, refreshForView]);

  const assemble = useCallback(async () => {
    const client = clientRef.current;
    if (!client || busy || running) return;
    setBusy(true);
    setErrors(null);
    setStatus('Ensamblando…');
    try {
      const result = await client.call('load', source);
      if (!result.ok) {
        setErrors(result.errors);
        setStatus('Error de ensamblado');
        return;
      }
      setProgram(await client.call('program'));
      await refreshForView();
      setStatus('Ensamblado');
    } catch (error) {
      setStatus(errorText(error));
    } finally {
      setBusy(false);
    }
  }, [busy, refreshForView, running, source]);

  const loadExample = useCallback(
    async (file: string) => {
      const client = clientRef.current;
      if (!client || busy || running) return;
      setBusy(true);
      setErrors(null);
      setStatus(`Cargando ${file}.s…`);
      try {
        const response = await fetch(`${import.meta.env.BASE_URL}examples/${file}.s`);
        if (!response.ok) throw new Error(`No se pudo cargar ${file}.s`);
        const text = await response.text();
        onChangeSource(text);
        const result = await client.call('load', text);
        if (!result.ok) {
          setErrors(result.errors);
          setStatus('Error de ensamblado');
          return;
        }
        setProgram(await client.call('program'));
        await refreshForView();
        setStatus(`Ejemplo: ${file}.s`);
      } catch (error) {
        setStatus(errorText(error));
      } finally {
        setBusy(false);
      }
    },
    [busy, onChangeSource, refreshForView, running],
  );

  const stepOnce = useCallback(async () => {
    const client = clientRef.current;
    if (!client || busy || running) return;
    setBusy(true);
    try {
      const result = await client.call('step');
      const next = await refreshForView();
      setStatus(statusLabel(next, result.messages));
    } catch (error) {
      setStatus(errorText(error));
    } finally {
      setBusy(false);
    }
  }, [busy, refreshForView, running]);

  const stepMulti = useCallback(async () => {
    const client = clientRef.current;
    if (!client || busy || running) return;
    setBusy(true);
    try {
      const result = await client.call('stepN', stepCount);
      const next = await refreshForView();
      setStatus(statusLabel(next, result.messages));
    } catch (error) {
      setStatus(errorText(error));
    } finally {
      setBusy(false);
    }
  }, [busy, refreshForView, running, stepCount]);

  const runEngine = useCallback(async () => {
    const client = clientRef.current;
    if (!client || busy || running) return;
    setRunning(true);
    stopRef.current = false;
    setStatus('Ejecutando…');
    try {
      const result = await client.run({
        batch: BATCH,
        shouldStop: () => stopRef.current,
      });
      const next = await client.call(
        'snapshot',
        snapshotOptions(machineView === 'memory', machineView === 'cycles'),
      );
      setSnapshot(next);
      if (next.screen.drawn) onScreenDrawn();
      if (next.status === 'waiting_input') {
        onWaitingInput();
        setStatus('Esperando entrada');
      } else if (next.status === 'halted') {
        setStatus('Finalizado');
      } else if (result.stoppedBy === 'breakpoint') {
        onBreakpoint();
        setStatus('Breakpoint');
      } else if (result.stoppedBy === 'limit') {
        setStatus('Pausado');
      } else {
        setStatus('Listo');
      }
    } catch (error) {
      setStatus(errorText(error));
    } finally {
      setRunning(false);
    }
  }, [busy, machineView, onBreakpoint, onScreenDrawn, onWaitingInput, running]);

  const stop = useCallback(() => {
    stopRef.current = true;
    setStatus('Deteniendo…');
  }, []);

  const reset = useCallback(async () => {
    const client = clientRef.current;
    if (!client || busy || running) return;
    setBusy(true);
    try {
      await client.call('reset', false);
      await refreshForView();
      setErrors(null);
      setStatus('Reset');
    } catch (error) {
      setStatus(errorText(error));
    } finally {
      setBusy(false);
    }
  }, [busy, refreshForView, running]);

  const applySettings = useCallback(async () => {
    const client = clientRef.current;
    if (!client || busy || running) return;
    setBusy(true);
    onSettingsError(null);
    setStatus('Aplicando ajustes…');
    try {
      const next: AppSettings = {
        config: { ...settingsDraft.config },
        stepCount: integerIn(settingsDraft.stepCount, 1, 1_000, DEFAULT_SETTINGS.stepCount),
        snapshotCap: integerIn(
          settingsDraft.snapshotCap,
          100,
          50_000,
          DEFAULT_SETTINGS.snapshotCap,
        ),
        theme: settingsDraft.theme,
        editorFontSize: integerIn(
          settingsDraft.editorFontSize,
          11,
          24,
          DEFAULT_SETTINGS.editorFontSize,
        ),
      };
      const invalid = validateConfig(next.config);
      if (invalid) {
        onSettingsError(invalid);
        setStatus('Configuración inválida');
        return;
      }
      const configured = await client.call('setConfig', next.config);
      if (!configured.ok) {
        onSettingsError(configured.error ?? 'Configuración inválida');
        setStatus('Configuración inválida');
        return;
      }
      await client.call('setSnapshotCap', next.snapshotCap);
      const loaded = await client.call('load', source);
      if (!loaded.ok) {
        setErrors(loaded.errors);
        setStatus('Error de ensamblado');
      } else {
        setErrors(null);
        setProgram(await client.call('program'));
        const snap = await client.call(
          'snapshot',
          snapshotOptions(machineView === 'memory', machineView === 'cycles'),
        );
        setSnapshot(snap);
        setStatus('Ajustes aplicados');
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
    machineView,
    onSettingsApplied,
    onSettingsClose,
    onSettingsError,
    running,
    settingsDraft,
    source,
  ]);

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
      setStatus(`Ciclo ${next.timeTravel.cycle}`);
    } catch (error) {
      setStatus(errorText(error));
    } finally {
      setBusy(false);
    }
  }, [busy, running]);

  const stepForward = useCallback(async () => {
    const client = clientRef.current;
    if (!client || busy || running) return;
    setBusy(true);
    try {
      const next = await client.call('stepForward');
      setSnapshot(next);
      setStatus(`Ciclo ${next.timeTravel.cycle}`);
    } catch (error) {
      setStatus(errorText(error));
    } finally {
      setBusy(false);
    }
  }, [busy, running]);

  const goToSnapshot = useCallback(
    async (index: number) => {
      const client = clientRef.current;
      if (!client || busy || running) return;
      setBusy(true);
      try {
        const next = await client.call('goToSnapshot', index);
        setSnapshot(next);
        setStatus(`Ciclo ${next.timeTravel.cycle}`);
      } catch (error) {
        setStatus(errorText(error));
      } finally {
        setBusy(false);
      }
    },
    [busy, running],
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
          next.timeTravel.cycle === cycle ? `Ciclo ${cycle}` : `Ciclo ${cycle} fuera del historial`,
        );
      } catch (error) {
        setStatus(errorText(error));
      } finally {
        setBusy(false);
      }
    },
    [busy, running],
  );

  const sendInput = useCallback(
    async (text: string): Promise<boolean> => {
      const client = clientRef.current;
      if (!client || busy || !text) return false;
      try {
        const result = await client.call('sendInput', text);
        if (!result.ok) {
          setStatus(result.error ?? 'Entrada inválida');
          return false;
        }
        await runEngine();
        return true;
      } catch (error) {
        setStatus(errorText(error));
        return false;
      }
    },
    [busy, runEngine],
  );

  return {
    snapshot,
    program,
    errors,
    ready,
    busy,
    running,
    status,
    assemble,
    loadExample,
    stepOnce,
    stepMulti,
    runEngine,
    stop,
    reset,
    applySettings,
    toggleBreakpoint,
    stepBack,
    stepForward,
    goToSnapshot,
    goToCycle,
    sendInput,
  };
}
