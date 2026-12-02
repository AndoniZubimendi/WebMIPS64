import type { AsmError } from '@webmips64/core';
import { lazy, Suspense } from 'react';
import { EXAMPLES } from '../../lib/examples';

const CodeEditor = lazy(() =>
  import('../CodeEditor').then((module) => ({ default: module.CodeEditor })),
);

interface EditorPanelProps {
  source: string;
  onChangeSource: (value: string) => void;
  readOnly: boolean;
  wrap: boolean;
  errors: AsmError[] | null;
  disabled: boolean;
  running: boolean;
  onToggleWrap: () => void;
  onAssemble: () => void;
  onReset: () => void;
  onLoadExample: (file: string) => void;
}

export function EditorPanel({
  source,
  onChangeSource,
  readOnly,
  wrap,
  errors,
  disabled,
  running,
  onToggleWrap,
  onAssemble,
  onReset,
  onLoadExample,
}: EditorPanelProps) {
  return (
    <section className="panel editor-panel">
      <div className="panel-head">
        <h2>Editor</h2>
        <button
          type="button"
          className={`chip ${wrap ? 'active' : ''}`}
          aria-pressed={wrap}
          onClick={onToggleWrap}
        >
          Ajustar líneas
        </button>
      </div>
      <Suspense fallback={<div className="editor-loading">Cargando editor…</div>}>
        <CodeEditor
          value={source}
          onChange={onChangeSource}
          readOnly={readOnly}
          wrap={wrap}
          errors={errors}
        />
      </Suspense>
      <div className="editor-actions">
        <button
          type="button"
          className="primary"
          onClick={onAssemble}
          disabled={disabled || running}
        >
          Ensamblar
        </button>
        <button type="button" onClick={onReset} disabled={disabled || running}>
          Reset
        </button>
        <select
          className="example-select"
          aria-label="Cargar ejemplo"
          value=""
          disabled={disabled || running}
          onChange={(event) => {
            const file = event.target.value;
            event.target.value = '';
            if (file) onLoadExample(file);
          }}
        >
          <option value="">Ejemplos…</option>
          {EXAMPLES.map((example) => (
            <option key={example.file} value={example.file}>
              {example.label}
            </option>
          ))}
        </select>
        <span className="muted small">{source.length} caracteres</span>
      </div>
      {errors && errors.length > 0 && (
        <div className="errors">
          <strong>Errores de ensamblado</strong>
          <ul>
            {errors.map((error, index) => (
              <li key={`${error.line}-${index}`}>
                <span className="mono">L{error.line}</span> {error.code}: {error.text}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
