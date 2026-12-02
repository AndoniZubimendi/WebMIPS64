import type { SnapshotView } from '@webmips64/core/view';
import { useEffect, useRef, useState } from 'react';

interface TerminalPanelProps {
  snapshot: SnapshotView | null;
  onSendInput: (text: string) => Promise<boolean>;
}

export function TerminalPanel({ snapshot, onSendInput }: TerminalPanelProps) {
  const [input, setInput] = useState('');
  const screenCanvasRef = useRef<HTMLCanvasElement>(null);
  const terminalInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const canvas = screenCanvasRef.current;
    const screen = snapshot?.screen;
    if (!canvas || !screen?.pixels) return;
    const width = screen.width || 50;
    const height = screen.height || 50;
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) return;
    const binary = atob(screen.pixels);
    const image = context.createImageData(width, height);
    for (let i = 0; i < width * height; i++) {
      image.data[i * 4] = binary.charCodeAt(i * 3);
      image.data[i * 4 + 1] = binary.charCodeAt(i * 3 + 1);
      image.data[i * 4 + 2] = binary.charCodeAt(i * 3 + 2);
      image.data[i * 4 + 3] = 255;
    }
    context.putImageData(image, 0, 0);
  }, [snapshot?.screen]);

  useEffect(() => {
    if (snapshot?.status !== 'waiting_input') return;
    terminalInputRef.current?.focus();
  }, [snapshot?.status]);

  const submit = async () => {
    if (!input) return;
    const accepted = await onSendInput(input);
    if (accepted) setInput('');
  };

  return (
    <section className="panel terminal-panel">
      <div className="panel-head">
        <h2>Terminal</h2>
        <span className="hint">{snapshot?.screen.drawn ? 'gráficos' : 'texto'}</span>
      </div>
      {(!snapshot?.screen.drawn || (snapshot?.terminal ?? '').trim().length > 0) && (
        <pre className="terminal-output">{snapshot?.terminal || 'Sin salida todavía.'}</pre>
      )}
      {snapshot?.screen.drawn && (
        <div
          className={`terminal-graphics ${
            (snapshot.terminal ?? '').trim().length === 0 ? 'graphics-only' : ''
          }`}
        >
          <span className="hint">Pantalla gráfica 50×50</span>
          <canvas
            ref={screenCanvasRef}
            className="pixel-canvas"
            width={50}
            height={50}
            aria-label="Pantalla gráfica de la terminal"
          />
        </div>
      )}
      {snapshot?.status === 'waiting_input' && (
        <form
          className="terminal-input"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <label htmlFor="terminal-value">
            {snapshot.inputKind === 'char' ? 'Carácter' : 'Valor'}
          </label>
          <input
            id="terminal-value"
            ref={terminalInputRef}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            maxLength={snapshot.inputKind === 'char' ? 1 : 64}
            inputMode={snapshot.inputKind === 'char' ? 'text' : 'decimal'}
            autoCapitalize="off"
            autoCorrect="off"
          />
          <button className="primary" type="submit" disabled={!input}>
            Enviar
          </button>
        </form>
      )}
    </section>
  );
}
