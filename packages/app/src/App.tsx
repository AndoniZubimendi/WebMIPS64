import { useCallback, useEffect, useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { MobileNav } from './components/MobileNav';
import { SettingsDialog } from './components/SettingsDialog';
import { StatusBar } from './components/StatusBar';
import { Timeline } from './components/Timeline';
import { Workspace } from './components/Workspace';
import { useMediaQuery } from './hooks/useMediaQuery';
import { useSettings } from './hooks/useSettings';
import { useSimulation } from './hooks/useSimulation';
import { useUiPreferences } from './hooks/useUiPreferences';
import { DEFAULT_PROGRAM } from './lib/defaultProgram';
import type { LayoutMode } from './lib/ui';

export function App() {
  const {
    tab,
    setTab,
    leftView,
    setLeftView,
    sideView,
    setSideView,
    machineView,
    setMachineView,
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
  } = useSettings();

  const [source, setSource] = useState(DEFAULT_PROGRAM);

  const wide = useMediaQuery('(min-width: 1200px)');
  const desktop = useMediaQuery('(min-width: 900px)');
  const layout: LayoutMode = wide ? 'wide' : desktop ? 'tablet' : 'mobile';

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
    onChangeSource: setSource,
    machineView,
    machineViewVisible: desktop || tab === 'machine',
    stepCount: settings.stepCount,
    settings,
    settingsDraft,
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

  // Al esperar entrada, llevar al usuario a la terminal correspondiente.
  useEffect(() => {
    if (snapshot?.status === 'waiting_input') focusTerminal();
  }, [focusTerminal, snapshot?.status]);

  useEffect(() => {
    if (!settingsOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSettingsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [settingsOpen, setSettingsOpen]);

  const disabled = !ready || busy;

  const timeTravel = snapshot?.timeTravel;
  const canStepBack = (timeTravel?.position ?? 0) > 0;
  const canStepForward = timeTravel !== undefined && timeTravel.position + 1 < timeTravel.length;

  return (
    <div className="app">
      <AppHeader
        disabled={disabled}
        running={running}
        stepCount={settings.stepCount}
        onStep={stepOnce}
        onStepMulti={stepMulti}
        onRun={runEngine}
        onStop={stop}
      />

      <StatusBar snapshot={snapshot} status={status} onFocusTerminal={focusTerminal} />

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
        tab={tab}
        leftView={leftView}
        sideView={sideView}
        machineView={machineView}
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
        onChangeSource={setSource}
        onChangeLeftView={setLeftView}
        onChangeSideView={setSideView}
        onOpenSettings={openSettings}
        onToggleWrap={() => setWrapLines((value) => !value)}
        onAssemble={assemble}
        onReset={reset}
        onLoadExample={(file) => void loadExample(file)}
        onToggleBreakpoint={(address) => void toggleBreakpoint(address)}
        onMachineViewChange={setMachineView}
        onOnlyWrittenChange={setOnlyWritten}
        onEventFilterChange={setEventFilter}
        onGoToCycle={(cycle) => void goToCycle(cycle)}
        onSendInput={sendInput}
      />

      {!desktop && (
        <MobileNav
          tab={tab}
          settingsOpen={settingsOpen}
          onChangeTab={setTab}
          onOpenSettings={openSettings}
        />
      )}

      {settingsOpen && (
        <SettingsDialog
          settings={settingsDraft}
          error={settingsError}
          busy={busy}
          running={running}
          onChangeConfig={updateDraftConfig}
          onChangeSettings={setSettingsDraft}
          onReset={resetSettingsDraft}
          onApply={() => void applySettings()}
          onClose={closeSettings}
        />
      )}
    </div>
  );
}
