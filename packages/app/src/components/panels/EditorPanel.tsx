import type { AsmError } from '@webmips64/core';
import { lazy, Suspense, useState } from 'react';
import { useI18n } from '../../hooks/useI18n';
import { EXAMPLES } from '../../lib/examples';
import { PANEL_CLASS, PANEL_HEAD_CLASS, PANEL_TITLE_CLASS } from '../../lib/panelStyles';
import type { InstructionHighlight } from '../../lib/stages';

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
  currentInstructions: InstructionHighlight[];
  onOpenFile: () => void;
  onSaveFile: () => void;
  onShare: () => void;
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
  currentInstructions,
  onOpenFile,
  onSaveFile,
  onShare,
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
      className={`${PANEL_CLASS} editor-panel ${dragging ? 'drop-target' : ''}`}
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
      <div className={PANEL_HEAD_CLASS}>
        <h2 className={PANEL_TITLE_CLASS}>{t('editor.title')}</h2>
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
          currentInstructions={currentInstructions}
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
        <button
          type="button"
          className="chip icon-button"
          onClick={onShare}
          disabled={running}
          aria-label={t('editor.share')}
          title={t('editor.share')}
        >
          <svg
            viewBox="0 0 24 24"
            width="17"
            height="17"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="18" cy="5" r="3" />
            <circle cx="6" cy="12" r="3" />
            <circle cx="18" cy="19" r="3" />
            <path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4" />
          </svg>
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
