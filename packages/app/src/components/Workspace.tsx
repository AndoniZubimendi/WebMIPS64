import type { AsmError } from '@webmips64/core';
import type { ProgramView, SnapshotView } from '@webmips64/core/view';
import { useMemo } from 'react';
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels';
import { useI18n } from '../hooks/useI18n';
import { currentCycleEntries } from '../lib/currentCycle';
import type { StagePalette } from '../lib/palettes';
import { type InstructionHighlight, stageColor } from '../lib/stages';
import type {
  EventFilter,
  LayoutMode,
  LeftView,
  MachineView,
  RegisterTab,
  SideView,
  Tab,
  UsageMode,
} from '../lib/ui';
import { DesktopViewbar } from './DesktopViewbar';
import { CodePanel } from './panels/CodePanel';
import { EditorPanel } from './panels/EditorPanel';
import { EventsPanel } from './panels/EventsPanel';
import { MachinePanel } from './panels/MachinePanel';
import { StatsSummaryPanel } from './panels/StatsSummaryPanel';
import { TerminalPanel } from './panels/TerminalPanel';

const PANEL_GROUP_CLASS = 'desktop-panels min-h-0 min-w-0 flex-1';
const PANEL_CLASS = 'desktop-panel flex min-h-0 min-w-0 overflow-hidden';
const RESIZE_HANDLE_CLASS =
  'panel-resize-handle flex-[0_0_8px] touch-none rounded bg-transparent transition-colors hover:bg-line data-[panel-group-direction=horizontal]:cursor-col-resize data-[panel-group-direction=vertical]:cursor-row-resize data-[resize-handle-state=drag]:bg-line data-[resize-handle-state=hover]:bg-line';

function highlightedInstructions(
  snapshot: SnapshotView | null,
  program: ProgramView | null,
  palette: StagePalette,
): InstructionHighlight[] {
  if (!program) return [];

  const lineByAddr = new Map<number, number>();
  for (const codeLine of program.code) {
    if (codeLine.used && codeLine.line !== undefined) {
      lineByAddr.set(codeLine.addr, codeLine.line);
    }
  }

  const instructions: InstructionHighlight[] = [];
  const seenLines = new Set<number>();
  for (const entry of currentCycleEntries(snapshot)) {
    const line = lineByAddr.get(entry.addr);
    if (line === undefined || seenLines.has(line)) continue;
    seenLines.add(line);
    instructions.push({ line, stage: entry.stage, color: stageColor(entry.stage, palette) });
  }
  return instructions;
}

interface WorkspaceProps {
  desktop: boolean;
  layout: LayoutMode;
  mode: UsageMode;
  palette: StagePalette;
  layoutRevision: number;
  tab: Tab;
  leftView: LeftView;
  sideView: SideView;
  machineView: MachineView;
  registerTab: RegisterTab;
  onlyUsedRegisters: boolean;
  onlyWritten: boolean;
  eventFilter: EventFilter;
  wrapLines: boolean;
  source: string;
  snapshot: SnapshotView | null;
  program: ProgramView | null;
  errors: AsmError[] | null;
  busy: boolean;
  running: boolean;
  disabled: boolean;
  fileName: string | null;
  onChangeSource: (value: string) => void;
  onChangeMode: (mode: UsageMode) => void;
  onChangeLeftView: (view: LeftView) => void;
  onChangeSideView: (view: SideView) => void;
  onOpenSettings: () => void;
  onOpenFile: () => void;
  onSaveFile: () => void;
  onShare: () => void;
  onDropFile: (file: File) => void;
  onToggleWrap: () => void;
  onLoadExample: (file: string) => void;
  onToggleBreakpoint: (address: number) => void;
  onMachineViewChange: (view: MachineView) => void;
  onRegisterTabChange: (tab: RegisterTab) => void;
  onOnlyUsedRegistersChange: (value: boolean) => void;
  onOnlyWrittenChange: (value: boolean) => void;
  onEventFilterChange: (filter: EventFilter) => void;
  onGoToCycle: (cycle: number) => void;
  onSendInput: (text: string) => Promise<boolean>;
}

export function Workspace({
  desktop,
  layout,
  mode,
  palette,
  layoutRevision,
  tab,
  leftView,
  sideView,
  machineView,
  registerTab,
  onlyUsedRegisters,
  onlyWritten,
  eventFilter,
  wrapLines,
  source,
  snapshot,
  program,
  errors,
  busy,
  running,
  disabled,
  fileName,
  onChangeSource,
  onChangeMode,
  onChangeLeftView,
  onChangeSideView,
  onOpenSettings,
  onOpenFile,
  onSaveFile,
  onShare,
  onDropFile,
  onToggleWrap,
  onLoadExample,
  onToggleBreakpoint,
  onMachineViewChange,
  onRegisterTabChange,
  onOnlyUsedRegistersChange,
  onOnlyWrittenChange,
  onEventFilterChange,
  onGoToCycle,
  onSendInput,
}: WorkspaceProps) {
  const { t } = useI18n();
  const showEditor = desktop ? leftView === 'editor' : tab === 'editor';
  const showCode = desktop ? leftView === 'code' : tab === 'code';
  const showMachine = desktop || tab === 'machine';
  const showEvents = desktop ? sideView === 'events' : tab === 'events';
  const showTerminal = desktop ? sideView === 'terminal' : tab === 'terminal';

  const currentInstructions = useMemo(
    () => highlightedInstructions(snapshot, program, palette),
    [snapshot, program, palette],
  );

  const editorPanel = showEditor ? (
    <EditorPanel
      source={source}
      onChangeSource={onChangeSource}
      readOnly={running}
      wrap={wrapLines}
      errors={errors}
      disabled={disabled}
      running={running}
      fileName={fileName}
      codeSize={snapshot?.stats.codeSize ?? 0}
      dataSize={snapshot?.stats.dataSize ?? 0}
      currentInstructions={currentInstructions}
      onOpenFile={onOpenFile}
      onSaveFile={onSaveFile}
      onShare={onShare}
      onDropFile={onDropFile}
      onToggleWrap={onToggleWrap}
      onLoadExample={onLoadExample}
    />
  ) : showCode ? (
    <CodePanel
      palette={palette}
      program={program}
      snapshot={snapshot}
      busy={busy}
      running={running}
      onToggleBreakpoint={onToggleBreakpoint}
    />
  ) : null;

  const machinePanel = showMachine ? (
    <MachinePanel
      palette={palette}
      snapshot={snapshot}
      program={program}
      machineView={machineView}
      onMachineViewChange={onMachineViewChange}
      registerTab={registerTab}
      onRegisterTabChange={onRegisterTabChange}
      onlyUsedRegisters={onlyUsedRegisters}
      onOnlyUsedRegistersChange={onOnlyUsedRegistersChange}
      onlyWritten={onlyWritten}
      onOnlyWrittenChange={onOnlyWrittenChange}
      layout={layout}
      showDataSplit={layout === 'wide'}
      fallbackView={mode === 'programming' ? (layout === 'wide' ? 'data' : 'regs') : 'cycles'}
    />
  ) : null;

  const sidePanel = showEvents ? (
    <EventsPanel
      palette={palette}
      snapshot={snapshot}
      eventFilter={eventFilter}
      onEventFilterChange={onEventFilterChange}
      onGoToCycle={onGoToCycle}
    />
  ) : showTerminal ? (
    <TerminalPanel snapshot={snapshot} onSendInput={onSendInput} />
  ) : null;

  const statsSummaryPanel = <StatsSummaryPanel snapshot={snapshot} />;

  return (
    <main
      className={`content flex min-h-0 flex-1 overflow-hidden ${
        desktop ? 'flex-col gap-2.5 p-2.5' : 'p-2 short-landscape:p-1'
      }`}
    >
      {desktop && (
        <>
          <DesktopViewbar
            mode={mode}
            leftView={leftView}
            sideView={sideView}
            onChangeMode={onChangeMode}
            onChangeLeftView={onChangeLeftView}
            onChangeSideView={onChangeSideView}
            onOpenSettings={onOpenSettings}
          />

          {layout === 'wide' ? (
            <PanelGroup
              key={`${mode}-${layoutRevision}`}
              autoSaveId={`webmips.panels.wide.${mode}`}
              direction="horizontal"
              className={PANEL_GROUP_CLASS}
              keyboardResizeBy={2}
            >
              <Panel id="editor" order={1} defaultSize={40} minSize={20} className={PANEL_CLASS}>
                {editorPanel}
              </Panel>
              <PanelResizeHandle
                className={RESIZE_HANDLE_CLASS}
                aria-label={t('layout.resizeEditor')}
              />
              <Panel id="machine" order={2} defaultSize={33} minSize={20} className={PANEL_CLASS}>
                {machinePanel}
              </Panel>
              <PanelResizeHandle
                className={RESIZE_HANDLE_CLASS}
                aria-label={t('layout.resizeMachine')}
              />
              <Panel id="side" order={3} defaultSize={27} minSize={15} className={PANEL_CLASS}>
                <PanelGroup
                  autoSaveId={`webmips.panels.wide-side.${mode}`}
                  direction="vertical"
                  className={PANEL_GROUP_CLASS}
                  keyboardResizeBy={2}
                >
                  <Panel
                    id="side-view"
                    order={1}
                    defaultSize={66}
                    minSize={30}
                    className={PANEL_CLASS}
                  >
                    {sidePanel}
                  </Panel>
                  <PanelResizeHandle
                    className={RESIZE_HANDLE_CLASS}
                    aria-label={t('layout.resizeSideStats')}
                  />
                  <Panel
                    id="side-stats"
                    order={2}
                    defaultSize={34}
                    minSize={18}
                    className={PANEL_CLASS}
                  >
                    {statsSummaryPanel}
                  </Panel>
                </PanelGroup>
              </Panel>
            </PanelGroup>
          ) : (
            <PanelGroup
              key={`${mode}-${layoutRevision}`}
              autoSaveId={`webmips.panels.tablet.${mode}`}
              direction="horizontal"
              className={PANEL_GROUP_CLASS}
              keyboardResizeBy={2}
            >
              <Panel id="editor" order={1} defaultSize={54} minSize={25} className={PANEL_CLASS}>
                {editorPanel}
              </Panel>
              <PanelResizeHandle
                className={RESIZE_HANDLE_CLASS}
                aria-label={t('layout.resizeEditor')}
              />
              <Panel id="right" order={2} defaultSize={46} minSize={25} className={PANEL_CLASS}>
                <PanelGroup
                  autoSaveId={`webmips.panels.tablet-side.${mode}`}
                  direction="vertical"
                  className={PANEL_GROUP_CLASS}
                  keyboardResizeBy={2}
                >
                  <Panel
                    id="machine"
                    order={1}
                    defaultSize={50}
                    minSize={20}
                    className={PANEL_CLASS}
                  >
                    {machinePanel}
                  </Panel>
                  <PanelResizeHandle
                    className={RESIZE_HANDLE_CLASS}
                    aria-label={t('layout.resizeTabletSide')}
                  />
                  <Panel id="side" order={2} defaultSize={50} minSize={20} className={PANEL_CLASS}>
                    <PanelGroup
                      autoSaveId={`webmips.panels.tablet-side-stats.${mode}`}
                      direction="vertical"
                      className={PANEL_GROUP_CLASS}
                      keyboardResizeBy={2}
                    >
                      <Panel
                        id="side-view"
                        order={1}
                        defaultSize={62}
                        minSize={35}
                        className={PANEL_CLASS}
                      >
                        {sidePanel}
                      </Panel>
                      <PanelResizeHandle
                        className={RESIZE_HANDLE_CLASS}
                        aria-label={t('layout.resizeSideStats')}
                      />
                      <Panel
                        id="side-stats"
                        order={2}
                        defaultSize={38}
                        minSize={25}
                        className={PANEL_CLASS}
                      >
                        {statsSummaryPanel}
                      </Panel>
                    </PanelGroup>
                  </Panel>
                </PanelGroup>
              </Panel>
            </PanelGroup>
          )}
        </>
      )}

      {!desktop && (
        <>
          {editorPanel}
          {machinePanel}
          {sidePanel}
        </>
      )}
    </main>
  );
}
