import type { AsmError } from '@webmips64/core';
import type { ProgramView, SnapshotView } from '@webmips64/core/view';
import { useMemo } from 'react';
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels';
import { useI18n } from '../hooks/useI18n';
import { type InstructionHighlight, stageColor } from '../lib/stages';
import type {
  EventFilter,
  LayoutMode,
  LeftView,
  MachineView,
  RegisterTab,
  SideView,
  Tab,
} from '../lib/ui';
import { DesktopViewbar } from './DesktopViewbar';
import { CodePanel } from './panels/CodePanel';
import { EditorPanel } from './panels/EditorPanel';
import { EventsPanel } from './panels/EventsPanel';
import { MachinePanel } from './panels/MachinePanel';
import { TerminalPanel } from './panels/TerminalPanel';

function pipelineSlots(snapshot: SnapshotView): { addr: number; stage: string }[] {
  const pipe = snapshot.pipeline;
  const slots: { addr: number; stage: string }[] = [];
  if (pipe.if.active) slots.push({ addr: pipe.if.addr, stage: 'IF' });
  if (pipe.id.active) slots.push({ addr: pipe.id.addr, stage: 'ID' });
  if (pipe.ex.active) slots.push({ addr: pipe.ex.addr, stage: 'EX' });
  pipe.add.forEach((slot, index) => {
    if (slot.active) slots.push({ addr: slot.addr, stage: `A${index}` });
  });
  pipe.mul.forEach((slot, index) => {
    if (slot.active) slots.push({ addr: slot.addr, stage: `M${index}` });
  });
  if (pipe.div.active) slots.push({ addr: pipe.div.addr, stage: 'DIV' });
  if (pipe.mem.active) slots.push({ addr: pipe.mem.addr, stage: 'MEM' });
  if (pipe.wb.active) slots.push({ addr: pipe.wb.addr, stage: 'WB' });
  return slots;
}

function highlightedInstructions(
  snapshot: SnapshotView | null,
  program: ProgramView | null,
): InstructionHighlight[] {
  if (!snapshot?.loaded || !program) return [];

  const lineByAddr = new Map<number, number>();
  for (const codeLine of program.code) {
    if (codeLine.used && codeLine.line !== undefined) {
      lineByAddr.set(codeLine.addr, codeLine.line);
    }
  }

  const instructions: InstructionHighlight[] = [];
  const seenLines = new Set<number>();
  for (const slot of pipelineSlots(snapshot)) {
    const line = lineByAddr.get(slot.addr);
    if (line === undefined || seenLines.has(line)) continue;
    seenLines.add(line);
    instructions.push({ line, stage: slot.stage, color: stageColor(slot.stage) });
  }
  return instructions;
}

interface WorkspaceProps {
  desktop: boolean;
  layout: LayoutMode;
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
  onChangeLeftView: (view: LeftView) => void;
  onChangeSideView: (view: SideView) => void;
  onOpenSettings: () => void;
  onOpenFile: () => void;
  onSaveFile: () => void;
  onShare: () => void;
  onDropFile: (file: File) => void;
  onToggleWrap: () => void;
  onAssemble: () => void;
  onReset: () => void;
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
  onChangeLeftView,
  onChangeSideView,
  onOpenSettings,
  onOpenFile,
  onSaveFile,
  onShare,
  onDropFile,
  onToggleWrap,
  onAssemble,
  onReset,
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
    () => highlightedInstructions(snapshot, program),
    [snapshot, program],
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
      currentInstructions={currentInstructions}
      onOpenFile={onOpenFile}
      onSaveFile={onSaveFile}
      onShare={onShare}
      onDropFile={onDropFile}
      onToggleWrap={onToggleWrap}
      onAssemble={onAssemble}
      onReset={onReset}
      onLoadExample={onLoadExample}
    />
  ) : showCode ? (
    <CodePanel
      program={program}
      snapshot={snapshot}
      busy={busy}
      running={running}
      onToggleBreakpoint={onToggleBreakpoint}
    />
  ) : null;

  const machinePanel = showMachine ? (
    <MachinePanel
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
    />
  ) : null;

  const sidePanel = showEvents ? (
    <EventsPanel
      snapshot={snapshot}
      eventFilter={eventFilter}
      onEventFilterChange={onEventFilterChange}
      onGoToCycle={onGoToCycle}
    />
  ) : showTerminal ? (
    <TerminalPanel snapshot={snapshot} onSendInput={onSendInput} />
  ) : null;

  return (
    <main className={`content ${desktop ? 'desktop' : ''}`}>
      {desktop && (
        <>
          <DesktopViewbar
            leftView={leftView}
            sideView={sideView}
            onChangeLeftView={onChangeLeftView}
            onChangeSideView={onChangeSideView}
            onOpenSettings={onOpenSettings}
          />

          {layout === 'wide' ? (
            <PanelGroup
              autoSaveId="webmips.panels.wide"
              direction="horizontal"
              className="desktop-panels"
              keyboardResizeBy={2}
            >
              <Panel id="editor" order={1} defaultSize={40} minSize={20} className="desktop-panel">
                {editorPanel}
              </Panel>
              <PanelResizeHandle
                className="panel-resize-handle"
                aria-label={t('layout.resizeEditor')}
              />
              <Panel id="machine" order={2} defaultSize={33} minSize={20} className="desktop-panel">
                {machinePanel}
              </Panel>
              <PanelResizeHandle
                className="panel-resize-handle"
                aria-label={t('layout.resizeMachine')}
              />
              <Panel id="side" order={3} defaultSize={27} minSize={15} className="desktop-panel">
                {sidePanel}
              </Panel>
            </PanelGroup>
          ) : (
            <PanelGroup
              autoSaveId="webmips.panels.tablet"
              direction="horizontal"
              className="desktop-panels"
              keyboardResizeBy={2}
            >
              <Panel id="editor" order={1} defaultSize={54} minSize={25} className="desktop-panel">
                {editorPanel}
              </Panel>
              <PanelResizeHandle
                className="panel-resize-handle"
                aria-label={t('layout.resizeEditor')}
              />
              <Panel id="right" order={2} defaultSize={46} minSize={25} className="desktop-panel">
                <PanelGroup
                  autoSaveId="webmips.panels.tablet-side"
                  direction="vertical"
                  className="desktop-panels"
                  keyboardResizeBy={2}
                >
                  <Panel
                    id="machine"
                    order={1}
                    defaultSize={56}
                    minSize={20}
                    className="desktop-panel"
                  >
                    {machinePanel}
                  </Panel>
                  <PanelResizeHandle
                    className="panel-resize-handle"
                    aria-label={t('layout.resizeTabletSide')}
                  />
                  <Panel
                    id="side"
                    order={2}
                    defaultSize={44}
                    minSize={20}
                    className="desktop-panel"
                  >
                    {sidePanel}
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
