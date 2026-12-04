import type { AsmError } from '@webmips64/core';
import type { ProgramView, SnapshotView } from '@webmips64/core/view';
import type { EventFilter, LayoutMode, LeftView, MachineView, SideView, Tab } from '../lib/ui';
import { DesktopViewbar } from './DesktopViewbar';
import { CodePanel } from './panels/CodePanel';
import { EditorPanel } from './panels/EditorPanel';
import { EventsPanel } from './panels/EventsPanel';
import { MachinePanel } from './panels/MachinePanel';
import { TerminalPanel } from './panels/TerminalPanel';

interface WorkspaceProps {
  desktop: boolean;
  layout: LayoutMode;
  tab: Tab;
  leftView: LeftView;
  sideView: SideView;
  machineView: MachineView;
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
  onShareFile: () => void;
  onShowQr: () => void;
  onDropFile: (file: File) => void;
  onToggleWrap: () => void;
  onAssemble: () => void;
  onReset: () => void;
  onLoadExample: (file: string) => void;
  onToggleBreakpoint: (address: number) => void;
  onMachineViewChange: (view: MachineView) => void;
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
  onShareFile,
  onShowQr,
  onDropFile,
  onToggleWrap,
  onAssemble,
  onReset,
  onLoadExample,
  onToggleBreakpoint,
  onMachineViewChange,
  onOnlyWrittenChange,
  onEventFilterChange,
  onGoToCycle,
  onSendInput,
}: WorkspaceProps) {
  const showEditor = desktop ? leftView === 'editor' : tab === 'editor';
  const showCode = desktop ? leftView === 'code' : tab === 'code';
  const showMachine = desktop || tab === 'machine';
  const showEvents = desktop ? sideView === 'events' : tab === 'events';
  const showTerminal = desktop ? sideView === 'terminal' : tab === 'terminal';

  return (
    <main className={`content ${desktop ? `desktop layout-${layout}` : ''}`}>
      {desktop && (
        <DesktopViewbar
          leftView={leftView}
          sideView={sideView}
          onChangeLeftView={onChangeLeftView}
          onChangeSideView={onChangeSideView}
          onOpenSettings={onOpenSettings}
        />
      )}

      {showEditor && (
        <EditorPanel
          source={source}
          onChangeSource={onChangeSource}
          readOnly={running}
          wrap={wrapLines}
          errors={errors}
          disabled={disabled}
          running={running}
          fileName={fileName}
          onOpenFile={onOpenFile}
          onSaveFile={onSaveFile}
          onShareFile={onShareFile}
          onShowQr={onShowQr}
          onDropFile={onDropFile}
          onToggleWrap={onToggleWrap}
          onAssemble={onAssemble}
          onReset={onReset}
          onLoadExample={onLoadExample}
        />
      )}

      {showCode && (
        <CodePanel
          program={program}
          snapshot={snapshot}
          busy={busy}
          running={running}
          onToggleBreakpoint={onToggleBreakpoint}
        />
      )}

      {showMachine && (
        <MachinePanel
          snapshot={snapshot}
          machineView={machineView}
          onMachineViewChange={onMachineViewChange}
          onlyWritten={onlyWritten}
          onOnlyWrittenChange={onOnlyWrittenChange}
          layout={layout}
        />
      )}

      {showEvents && (
        <EventsPanel
          snapshot={snapshot}
          eventFilter={eventFilter}
          onEventFilterChange={onEventFilterChange}
          onGoToCycle={onGoToCycle}
        />
      )}

      {showTerminal && <TerminalPanel snapshot={snapshot} onSendInput={onSendInput} />}
    </main>
  );
}
