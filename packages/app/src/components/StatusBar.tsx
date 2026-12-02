import type { SnapshotView } from '@webmips64/core/view';
import { pcHex } from '../lib/ui';

interface StatusBarProps {
  snapshot: SnapshotView | null;
  status: string;
  onFocusTerminal: () => void;
}

export function StatusBar({ snapshot, status, onFocusTerminal }: StatusBarProps) {
  return (
    <div className="statusline">
      <span
        className={`status-pill ${snapshot?.status ?? 'idle'}`}
        role="status"
        aria-live="polite"
      >
        {status}
      </span>
      <span>{snapshot?.cycles ?? 0} ciclos</span>
      <span>{snapshot?.instructions ?? 0} instr.</span>
      <span className="mono">{pcHex(snapshot?.pc)}</span>
      {snapshot?.status === 'waiting_input' && (
        <button type="button" className="link" onClick={onFocusTerminal}>
          Ir a terminal
        </button>
      )}
    </div>
  );
}
