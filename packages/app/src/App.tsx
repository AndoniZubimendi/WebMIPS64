import type { Config } from '@webmips64/core';
import { type ChangeEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { ConfirmDialog } from './components/ConfirmDialog';
import { MobileNav } from './components/MobileNav';
import { PwaUpdatePrompt } from './components/PwaUpdatePrompt';
import { SettingsDialog } from './components/SettingsDialog';
import { ShareQrDialog } from './components/ShareQrDialog';
import { StatusBar } from './components/StatusBar';
import { Timeline } from './components/Timeline';
import { Workspace } from './components/Workspace';
import { useFullscreen } from './hooks/useFullscreen';
import { I18nProvider } from './hooks/useI18n';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { useMediaQuery } from './hooks/useMediaQuery';
import { useSettings } from './hooks/useSettings';
import { useSimulation } from './hooks/useSimulation';
import { useUiPreferences } from './hooks/useUiPreferences';
import { findExample } from './lib/examples';
import { translator } from './lib/i18n';
import { DEFAULT_PALETTE, getPalette } from './lib/palettes';
import {
  buildShareUrl,
  decodeProgramFromHash,
  openProgramWithPicker,
  readInitialProgram,
  saveProgramFile,
  suggestedFileName,
  writeFileSession,
} from './lib/programFiles';
import { parseProgramMetadata } from './lib/programMetadata';
import { errorText, type LayoutMode } from './lib/ui';

export function App() {
  const {
    mode,
    setMode,
    resetModeLayout,
    layoutRevision,
    tab,
    setTab,
    leftView,
    setLeftView,
    sideView,
    setSideView,
    machineView,
    setMachineView,
    registerTab,
    setRegisterTab,
    onlyUsedRegisters,
    setOnlyUsedRegisters,
    onlyWritten,
    setOnlyWritten,
    eventFilter,
    setEventFilter,
    wrapLines,
    setWrapLines,
  } = useUiPreferences();
  const {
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
  } = useSettings();

  const [initialProgram] = useState(readInitialProgram);
  const [source, setSource] = useState(initialProgram.source);
  const [fileName, setFileName] = useState<string | null>(initialProgram.name);
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [qrWarnings, setQrWarnings] = useState<string[]>([]);
  const [pendingConfig, setPendingConfig] = useState<Config | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const lastTerminalRef = useRef('');

  const wide = useMediaQuery('(min-width: 1200px)');
  const desktop = useMediaQuery('(min-width: 900px)');
  const layout: LayoutMode = wide ? 'wide' : desktop ? 'tablet' : 'mobile';
  const fullscreen = useFullscreen();
  const t = useMemo(() => translator(settings.language), [settings.language]);
  const palette = useMemo(() => getPalette(settings.palette), [settings.palette]);

  // El editor, la vista de código, Ciclos y Pipeline necesitan el historial
  // aunque la pestaña activa de la máquina no sea Ciclos.
  const includeHistory =
    desktop ||
    tab === 'editor' ||
    tab === 'code' ||
    machineView === 'cycles' ||
    machineView === 'pipeline';
  // La vista dividida de Datos muestra Memoria y Registros a la vez en wide.
  // En tablet/mobile Memoria sigue siendo una pestaña independiente.
  const includeData = machineView === 'memory' || (machineView === 'data' && layout === 'wide');

  const focusTerminal = useCallback(() => {
    if (desktop) setSideView('terminal');
    else setTab('terminal');
  }, [desktop, setSideView, setTab]);

  const focusCode = useCallback(() => {
    if (desktop) setLeftView('code');
    else setTab('code');
  }, [desktop, setLeftView, setTab]);

  const closeSettings = useCallback(() => setSettingsOpen(false), [setSettingsOpen]);

  const simulation = useSimulation({
    source,
    initialSource: initialProgram.source,
    onChangeSource: setSource,
    machineViewVisible: desktop || tab === 'machine',
    includeData,
    includeHistory,
    stepCount: settings.stepCount,
    settings,
    settingsDraft,
    t,
    onWaitingInput: focusTerminal,
    onScreenDrawn: focusTerminal,
    onBreakpoint: focusCode,
    onSettingsApplied: setSettings,
    onSettingsError: setSettingsError,
    onSettingsClose: closeSettings,
  });

  const {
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
  } = simulation;

  // La altura visible cambia con la barra de direcciones y el teclado virtual.
  useEffect(() => {
    const viewport = window.visualViewport;
    const update = () => {
      const height = viewport?.height ?? window.innerHeight;
      document.documentElement.style.setProperty('--app-height', `${height}px`);
    };
    update();
    viewport?.addEventListener('resize', update);
    window.addEventListener('resize', update);
    return () => {
      viewport?.removeEventListener('resize', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  useKeyboardShortcuts({
    enabled: !settingsOpen && pendingConfig === null,
    running,
    onStep: stepOnce,
    onStepMulti: stepMulti,
    onRun: runEngine,
    onStop: stop,
    onStepBack: stepBack,
    onStepForward: stepForward,
  });

  // Recordar el último programa editado/abierto entre sesiones.
  useEffect(() => {
    const timeout = window.setTimeout(() => {
      writeFileSession({ name: fileName, source });
    }, 400);
    return () => window.clearTimeout(timeout);
  }, [fileName, source]);

  // Si el usuario edita un programa compartido, el hash deja de representarlo.
  useEffect(() => {
    const shared = decodeProgramFromHash(window.location.hash);
    if (shared !== null && shared !== source) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, [source]);

  // Al esperar entrada, llevar al usuario a la terminal correspondiente.
  useEffect(() => {
    if (snapshot?.status === 'waiting_input') focusTerminal();
  }, [focusTerminal, snapshot?.status]);

  // En escritorio/tablet, cuando el programa imprime texto nuevo, mostrar la
  // terminal en el panel de salida. En mobile no cambiamos de pestaña.
  useEffect(() => {
    const terminal = snapshot?.terminal ?? '';
    if (desktop && terminal.length > lastTerminalRef.current.length) focusTerminal();
    lastTerminalRef.current = terminal;
  }, [desktop, focusTerminal, snapshot?.terminal]);

  useEffect(() => {
    if (!settingsOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSettingsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [settingsOpen, setSettingsOpen]);

  const disabled = !ready || busy;

  const openProgramText = useCallback(
    async (name: string | null, text: string) => {
      setSource(text);
      setFileName(name);
      writeFileSession({ name, source: text });
      await loadProgram(text, name ? t('app.file', { name }) : t('app.programOpened'), true);
    },
    [loadProgram, t],
  );

  const openFile = useCallback(async () => {
    if (busy || running) return;
    const result = await openProgramWithPicker(settings.language);
    if (result.kind === 'file') {
      await openProgramText(result.name, result.text);
      return;
    }
    if (result.kind === 'cancelled') return;
    if (result.kind === 'error') setStatus(result.message);
    fileInputRef.current?.click();
  }, [busy, openProgramText, running, setStatus, settings.language]);

  const onFileInputChange = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (!file) return;
      try {
        await openProgramText(file.name, await file.text());
      } catch (error) {
        setStatus(errorText(error));
      }
    },
    [openProgramText, setStatus],
  );

  const saveFile = useCallback(async () => {
    if (running) return;
    const name = suggestedFileName(fileName, t('file.defaultName'));
    const result = await saveProgramFile(source, name, settings.language);
    if (result === 'cancelled') {
      setStatus(t('app.saveCancelled'));
      return;
    }
    setFileName(name);
    writeFileSession({ name, source });
    const message = t(result === 'saved' ? 'app.saved' : 'app.downloaded', { name });
    const warnings = parseProgramMetadata(source).warnings;
    setStatus(
      warnings.length > 0
        ? `${message} · ${t('app.metadataWarnings', { count: warnings.length })}`
        : message,
    );
  }, [fileName, running, settings.language, source, setStatus, t]);

  const requestConfigChange = useCallback(
    (config: Config) => {
      if (
        config.forwarding === settings.config.forwarding &&
        config.delaySlot === settings.config.delaySlot &&
        config.btb === settings.config.btb
      ) {
        return;
      }
      if ((snapshot?.cycles ?? 0) > 0) {
        setPendingConfig(config);
        return;
      }
      void applyConfig(config);
    },
    [applyConfig, settings.config, snapshot?.cycles],
  );

  const confirmConfigChange = useCallback(() => {
    const config = pendingConfig;
    setPendingConfig(null);
    if (config) void applyConfig(config);
  }, [applyConfig, pendingConfig]);

  const cancelConfigChange = useCallback(() => setPendingConfig(null), []);

  const showQr = useCallback(() => {
    const url = buildShareUrl(source, window.location.href);
    window.history.replaceState(null, '', url);
    setQrWarnings(parseProgramMetadata(source).warnings);
    setQrUrl(url);
  }, [source]);

  const dropFile = useCallback(
    async (file: File) => {
      try {
        await openProgramText(file.name, await file.text());
      } catch (error) {
        setStatus(errorText(error));
      }
    },
    [openProgramText, setStatus],
  );

  const timeTravel = snapshot?.timeTravel;
  const canStepBack = (timeTravel?.position ?? 0) > 0;
  const canStepForward = timeTravel !== undefined && timeTravel.position + 1 < timeTravel.length;

  return (
    <I18nProvider language={settings.language}>
      <div className="app mx-auto flex h-[var(--app-height,100dvh)] min-h-0 w-full max-w-[1680px] flex-col overflow-hidden pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]">
        <input
          ref={fileInputRef}
          type="file"
          accept=".s,.asm,text/plain"
          hidden
          aria-label={t('app.openFileAria')}
          onChange={(event) => void onFileInputChange(event)}
        />
        <AppHeader
          disabled={disabled}
          running={running}
          stepCount={settings.stepCount}
          onStep={stepOnce}
          onStepMulti={stepMulti}
          onRun={runEngine}
          onStop={stop}
          onReset={reset}
        />

        <StatusBar
          snapshot={snapshot}
          status={status}
          config={snapshot?.config ?? settings.config}
          disabled={disabled || running}
          fullscreenAvailable={fullscreen.supported}
          fullscreenActive={fullscreen.active}
          onChangeConfig={requestConfigChange}
          onFocusTerminal={focusTerminal}
          onToggleFullscreen={() => void fullscreen.toggle()}
        />

        <Timeline
          timeTravel={timeTravel}
          canStepBack={canStepBack}
          canStepForward={canStepForward}
          busy={busy}
          running={running}
          onStepBack={() => void stepBack()}
          onStepForward={() => void stepForward()}
          onGoToSnapshot={(index) => void goToSnapshot(index)}
        />

        <Workspace
          desktop={desktop}
          layout={layout}
          mode={mode}
          palette={palette}
          layoutRevision={layoutRevision}
          tab={tab}
          leftView={leftView}
          sideView={sideView}
          machineView={machineView}
          registerTab={registerTab}
          onRegisterTabChange={setRegisterTab}
          onlyUsedRegisters={onlyUsedRegisters}
          onOnlyUsedRegistersChange={setOnlyUsedRegisters}
          onlyWritten={onlyWritten}
          eventFilter={eventFilter}
          wrapLines={wrapLines}
          source={source}
          snapshot={snapshot}
          program={program}
          errors={errors}
          busy={busy}
          running={running}
          disabled={disabled}
          fileName={fileName}
          onChangeSource={setSource}
          onChangeMode={setMode}
          onChangeLeftView={setLeftView}
          onChangeSideView={setSideView}
          onOpenSettings={openSettings}
          onOpenFile={openFile}
          onSaveFile={saveFile}
          onShare={showQr}
          onDropFile={(file) => void dropFile(file)}
          onToggleWrap={() => setWrapLines((value) => !value)}
          onLoadExample={(id) => {
            const example = findExample(id);
            if (!example) return;
            setFileName(`${example.id}.s`);
            void loadExample(example);
          }}
          onToggleBreakpoint={(address) => void toggleBreakpoint(address)}
          onMachineViewChange={setMachineView}
          onOnlyWrittenChange={setOnlyWritten}
          onEventFilterChange={setEventFilter}
          onGoToCycle={(cycle) => void goToCycle(cycle)}
          onSendInput={sendInput}
        />

        {desktop && (
          <footer className="desktop-footer flex shrink-0 justify-center border-t border-line bg-canvas px-2.5 py-1 text-[10px] tracking-[0.04em] text-ink-muted">
            <a
              className="text-inherit no-underline hover:text-brand-text hover:underline"
              href="https://github.com/AndoniZubimendi/WebMIPS64"
              target="_blank"
              rel="noopener noreferrer"
            >
              {t('footer.github')} <span aria-hidden="true">↗</span>
            </a>
          </footer>
        )}

        {!desktop && (
          <MobileNav
            mode={mode}
            tab={tab}
            settingsOpen={settingsOpen}
            onChangeTab={setTab}
            onOpenSettings={openSettings}
          />
        )}

        {settingsOpen && (
          <SettingsDialog
            settings={settingsDraft}
            mode={mode}
            error={settingsError}
            busy={busy}
            running={running}
            onChangeConfig={updateDraftConfig}
            onChangeSettings={setSettingsDraft}
            onChangeMode={setMode}
            onChangePalette={setPalette}
            onResetModeLayout={resetModeLayout}
            onReset={() => {
              resetSettingsDraft();
              setPalette(DEFAULT_PALETTE);
            }}
            onApply={() => void applySettings()}
            onClose={closeSettings}
          />
        )}

        {pendingConfig && (
          <ConfirmDialog
            title={t('config.confirmTitle')}
            body={t('config.confirmBody')}
            confirmLabel={t('config.confirmApply')}
            cancelLabel={t('config.confirmCancel')}
            onConfirm={confirmConfigChange}
            onCancel={cancelConfigChange}
          />
        )}

        {qrUrl && (
          <ShareQrDialog
            url={qrUrl}
            warnings={qrWarnings}
            onClose={() => {
              setQrUrl(null);
              setQrWarnings([]);
            }}
          />
        )}

        {import.meta.env.PROD && <PwaUpdatePrompt />}
      </div>
    </I18nProvider>
  );
}
