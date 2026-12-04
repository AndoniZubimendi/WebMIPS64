import type { AsmError } from '@webmips64/core';
import { lazy, Suspense, useState } from 'react';
import { useI18n } from '../../hooks/useI18n';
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
  onShowQr: () => void;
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
  onShowQr,
  onDropFile,
  onToggleWrap,
  onAssemble,
  onReset,
  onLoadExample,
}: EditorPanelProps) {
  const { t } = useI18n();
  const [dragging, setDragging] = useState(false);

  return (
    <section
      className={`panel editor-panel ${dragging ? 'drop-target' : ''}`}
      aria-label={t('editor.panelAria')}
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
        <h2>{t('editor.title')}</h2>
        <button
          type="button"
          className={`chip ${wrap ? 'active' : ''}`}
          aria-pressed={wrap}
          onClick={onToggleWrap}
        >
          {t('editor.wrap')}
        </button>
      </div>
      <Suspense fallback={<div className="editor-loading">{t('editor.loading')}</div>}>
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
          {t('editor.assemble')}
        </button>
        <button type="button" onClick={onReset} disabled={disabled || running}>
          {t('editor.reset')}
        </button>
        <button type="button" className="chip" onClick={onOpenFile} disabled={disabled || running}>
          {t('editor.open')}
        </button>
        <button type="button" className="chip" onClick={onSaveFile} disabled={running}>
          {t('editor.save')}
        </button>
        <button type="button" className="chip" onClick={onShareFile} disabled={running}>
          {t('editor.share')}
        </button>
        <button
          type="button"
          className="chip"
          onClick={onShowQr}
          disabled={running}
          aria-label={t('editor.qrAria')}
          title={t('editor.qrAria')}
        >
          {t('editor.qr')}
        </button>
        <select
          className="example-select"
          aria-label={t('editor.loadExampleAria')}
          value=""
          disabled={disabled || running}
          onChange={(event) => {
            const file = event.target.value;
            event.target.value = '';
            if (file) onLoadExample(file);
          }}
        >
          <option value="">{t('editor.examples')}</option>
          {EXAMPLES.map((example) => (
            <option key={example.file} value={example.file}>
              {t(example.labelKey)}
            </option>
          ))}
        </select>
        <span className="muted small file-name">
          {fileName ?? t('editor.noFile')} · {t('editor.characters', { count: source.length })}
        </span>
      </div>
      {errors && errors.length > 0 && (
        <div className="errors">
          <strong>{t('editor.assemblyErrors')}</strong>
          <ul>
            {errors.map((error, index) => (
              <li key={`${error.line}-${index}`}>
                <span className="mono">{t('editor.line', { line: error.line })}</span> {error.code}:{' '}
                {error.text}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
