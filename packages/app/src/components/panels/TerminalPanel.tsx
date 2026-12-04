import type { SnapshotView } from '@webmips64/core/view';
import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../../hooks/useI18n';
import { PANEL_CLASS, PANEL_HEAD_CLASS, PANEL_TITLE_CLASS } from '../../lib/panelStyles';
import { CHIP_CLASS } from '../../lib/uiStyles';

interface TerminalPanelProps {
  snapshot: SnapshotView | null;
  onSendInput: (text: string) => Promise<boolean>;
}

export function TerminalPanel({ snapshot, onSendInput }: TerminalPanelProps) {
  const { t } = useI18n();
  const [input, setInput] = useState('');
  const [textCleared, setTextCleared] = useState(false);
  const [graphicsCleared, setGraphicsCleared] = useState(false);
  const screenCanvasRef = useRef<HTMLCanvasElement>(null);
  const terminalInputRef = useRef<HTMLInputElement>(null);
  const outputRef = useRef<HTMLPreElement>(null);
  const textAtClearRef = useRef('');
  const graphicsAtClearRef = useRef('');

  const terminal = snapshot?.terminal ?? '';
  const screen = snapshot?.screen;
  const pixels = screen?.pixels ?? '';
  const width = screen?.width ?? 50;
  const height = screen?.height ?? 50;

  useEffect(() => {
    const canvas = screenCanvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext('2d');
    if (!context) return;
    canvas.width = width;
    canvas.height = height;
    if (graphicsCleared) {
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, width, height);
      return;
    }
    if (!pixels) return;
    const binary = atob(pixels);
    const image = context.createImageData(width, height);
    for (let i = 0; i < width * height; i++) {
      image.data[i * 4] = binary.charCodeAt(i * 3);
      image.data[i * 4 + 1] = binary.charCodeAt(i * 3 + 1);
      image.data[i * 4 + 2] = binary.charCodeAt(i * 3 + 2);
      image.data[i * 4 + 3] = 255;
    }
    context.putImageData(image, 0, 0);
  }, [graphicsCleared, height, pixels, width]);

  useEffect(() => {
    if (snapshot?.status !== 'waiting_input') return;
    terminalInputRef.current?.focus();
  }, [snapshot?.status]);

  useEffect(() => {
    if (!textCleared) return;
    if (terminal !== textAtClearRef.current) setTextCleared(false);
  }, [terminal, textCleared]);

  useEffect(() => {
    if (!graphicsCleared) return;
    if (pixels !== graphicsAtClearRef.current) setGraphicsCleared(false);
  }, [graphicsCleared, pixels]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: seguir el final de la salida.
  useEffect(() => {
    const element = outputRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [terminal]);

  const submit = async () => {
    if (!input) return;
    const accepted = await onSendInput(input);
    if (accepted) setInput('');
  };

  const clearText = () => {
    textAtClearRef.current = terminal;
    setTextCleared(true);
  };

  const clearGraphics = () => {
    graphicsAtClearRef.current = pixels;
    setGraphicsCleared(true);
  };

  return (
    <section className={`${PANEL_CLASS} terminal-panel`}>
      <div className={PANEL_HEAD_CLASS}>
        <h2 className={PANEL_TITLE_CLASS}>{t('terminal.title')}</h2>
        <span className="hint">
          {snapshot?.screen.drawn ? t('terminal.graphics') : t('terminal.text')}
        </span>
      </div>

      <div className="terminal-toolbar">
        <button type="button" className={CHIP_CLASS} onClick={clearText} disabled={!terminal}>
          {t('terminal.clearText')}
        </button>
        <button
          type="button"
          className={CHIP_CLASS}
          onClick={clearGraphics}
          disabled={!snapshot?.screen.drawn}
        >
          {t('terminal.clearGraphics')}
        </button>
        {textCleared && <span className="hint">{t('terminal.textCleared')}</span>}
        {graphicsCleared && <span className="hint">{t('terminal.graphicsCleared')}</span>}
      </div>

      {(!snapshot?.screen.drawn || terminal.trim().length > 0 || textCleared) && (
        <pre className="terminal-output" ref={outputRef} role="log" aria-live="polite">
          {textCleared ? '' : terminal || t('terminal.noOutput')}
        </pre>
      )}
      {textCleared && <p className="terminal-cleared-hint">{t('terminal.clearedHint')}</p>}
      {snapshot?.screen.drawn && (
        <div
          className={`terminal-graphics ${
            (snapshot.terminal ?? '').trim().length === 0 ? 'graphics-only' : ''
          }`}
        >
          <span className="hint">{t('terminal.graphicsScreen')}</span>
          <canvas
            ref={screenCanvasRef}
            className="pixel-canvas"
            width={50}
            height={50}
            aria-label={t('terminal.canvasAria')}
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
            {snapshot.inputKind === 'char' ? t('terminal.inputChar') : t('terminal.inputValue')}
          </label>
          <input
            id="terminal-value"
            ref={terminalInputRef}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            maxLength={snapshot.inputKind === 'char' ? 1 : 64}
            inputMode={snapshot.inputKind === 'char' ? 'text' : 'decimal'}
            enterKeyHint="send"
            autoComplete="off"
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
          />
          <button
            type="button"
            className="terminal-erase"
            onClick={() => setInput((value) => value.slice(0, -1))}
            disabled={!input}
            aria-label={t('terminal.erase')}
            title={t('terminal.erase')}
          >
            ⌫
          </button>
          <button className="primary" type="submit" disabled={!input}>
            {t('terminal.send')}
          </button>
        </form>
      )}
    </section>
  );
}
