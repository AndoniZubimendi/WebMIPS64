import type { AsmError } from '@webmips64/core';
import { lazy, Suspense, useState } from 'react';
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
  fileName: string | null;
  onOpenFile: () => void;
  onSaveFile: () => void;
  onShareFile: () => void;
  onDropFile: (file: File) => void;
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
  fileName,
  onOpenFile,
  onSaveFile,
  onShareFile,
  onDropFile,
  onToggleWrap,
  onAssemble,
  onReset,
  onLoadExample,
}: EditorPanelProps) {
  const [dragging, setDragging] = useState(false);

  return (
    <section
      className={`panel editor-panel ${dragging ? 'drop-target' : ''}`}
      aria-label="Editor de programa"
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        const file = event.dataTransfer.files[0];
        if (file) onDropFile(file);
      }}
    >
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
        <button type="button" className="chip" onClick={onOpenFile} disabled={disabled || running}>
          Abrir
        </button>
        <button type="button" className="chip" onClick={onSaveFile} disabled={running}>
          Guardar
        </button>
        <button type="button" className="chip" onClick={onShareFile} disabled={running}>
          Compartir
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
        <span className="muted small file-name">
          {fileName ?? 'Sin archivo'} · {source.length} caracteres
        </span>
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
