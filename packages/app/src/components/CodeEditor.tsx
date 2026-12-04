// WebMIPS64 — editor CodeMirror 6.
// SPDX-License-Identifier: AGPL-3.0-only

import { indentWithTab } from '@codemirror/commands';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { type Diagnostic, lintGutter, setDiagnostics } from '@codemirror/lint';
import {
  Compartment,
  EditorState,
  type Extension,
  StateEffect,
  StateField,
} from '@codemirror/state';
import { Decoration, type DecorationSet, EditorView, keymap, ViewPlugin } from '@codemirror/view';
import { tags } from '@lezer/highlight';
import type { AsmError } from '@webmips64/core';
import { basicSetup } from 'codemirror';
import { useEffect, useRef } from 'react';
import { useI18n } from '../hooks/useI18n';
import { mipsLanguage } from '../lib/mipsLanguage';
import type { InstructionHighlight } from '../lib/stages';

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  readOnly?: boolean;
  wrap?: boolean;
  errors?: AsmError[] | null;
  currentInstructions?: InstructionHighlight[];
}

const editorTheme = EditorView.theme({
  '&': {
    height: '100%',
    backgroundColor: 'var(--panel)',
    color: 'var(--fg)',
  },
  '.cm-scroller': {
    fontFamily: 'var(--mono)',
    fontSize: 'var(--editor-font-size, 14px)',
    lineHeight: '1.5',
    overflow: 'auto',
  },
  '.cm-content': {
    padding: '12px 0',
    caretColor: 'var(--fg)',
  },
  '.cm-gutters': {
    backgroundColor: 'var(--panel)',
    color: 'var(--muted)',
    borderRight: '1px solid var(--border)',
  },
  '.cm-activeLine': {
    backgroundColor: 'var(--cm-active)',
  },
  '.cm-activeLineGutter': {
    backgroundColor: 'var(--cm-active)',
    color: 'var(--fg)',
  },
  '.cm-lineNumbers .cm-gutterElement': {
    padding: '0 8px',
  },
  '&.cm-focused': {
    outline: 'none',
  },
  '.cm-selectionBackground, ::selection': {
    backgroundColor: 'var(--cm-selection) !important',
  },
  '.cm-cursor': {
    borderLeftColor: 'var(--fg)',
  },
  '.cm-tooltip': {
    backgroundColor: 'var(--panel)',
    color: 'var(--fg)',
    border: '1px solid var(--border)',
    borderRadius: '8px',
  },
  '.cm-panels': {
    backgroundColor: 'var(--panel)',
    color: 'var(--fg)',
  },
  '.cm-lintRange-error': {
    backgroundImage: 'none',
    textDecoration: 'underline wavy var(--danger)',
  },
});

const highlight = HighlightStyle.define([
  { tag: tags.comment, color: 'var(--cm-comment)', fontStyle: 'italic' },
  { tag: tags.labelName, color: 'var(--cm-label)', fontWeight: '700' },
  { tag: tags.keyword, color: 'var(--cm-directive)' },
  { tag: tags.controlKeyword, color: 'var(--cm-opcode)', fontWeight: '700' },
  { tag: tags.string, color: 'var(--cm-string)' },
  { tag: tags.number, color: 'var(--cm-number)' },
  { tag: tags.special(tags.variableName), color: 'var(--cm-register)' },
  { tag: tags.variableName, color: 'var(--cm-identifier)' },
]);

function readOnlyExtensions(readOnly: boolean): Extension {
  return readOnly ? [EditorState.readOnly.of(true), EditorView.editable.of(false)] : [];
}

const focusScroller = ViewPlugin.fromClass(
  class {
    constructor(view: EditorView) {
      view.scrollDOM.tabIndex = 0;
    }
  },
);

interface InstructionDecoration {
  from: number;
  stage: string;
  color: string;
}

const setCurrentInstructions = StateEffect.define<InstructionDecoration[]>();

const currentInstructionsField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(decorations, transaction) {
    let next = decorations.map(transaction.changes);
    for (const effect of transaction.effects) {
      if (!effect.is(setCurrentInstructions)) continue;
      next = Decoration.set(
        effect.value
          .slice()
          .sort((a, b) => a.from - b.from)
          .map((instruction) =>
            Decoration.line({
              class: 'cm-current-instruction',
              attributes: {
                'data-stage': instruction.stage,
                style: `--cm-current-color: ${instruction.color}; --cm-current-bg: ${instruction.color}24`,
              },
            }).range(instruction.from),
          ),
      );
    }
    return next;
  },
  provide: (field) => EditorView.decorations.from(field),
});

export function CodeEditor({
  value,
  onChange,
  readOnly = false,
  wrap = false,
  errors = null,
  currentInstructions = [],
}: CodeEditorProps) {
  const { t } = useI18n();
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  const readOnlyCompartment = useRef(new Compartment()).current;
  const wrapCompartment = useRef(new Compartment()).current;

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: el editor se crea una sola vez; los cambios se sincronizan con efectos.
  useEffect(() => {
    if (!hostRef.current) return;
    const state = EditorState.create({
      doc: value,
      extensions: [
        basicSetup,
        mipsLanguage,
        syntaxHighlighting(highlight),
        lintGutter(),
        editorTheme,
        currentInstructionsField,
        focusScroller,
        EditorState.tabSize.of(4),
        keymap.of([indentWithTab]),
        readOnlyCompartment.of(readOnlyExtensions(readOnly)),
        wrapCompartment.of(wrap ? EditorView.lineWrapping : []),
        EditorView.contentAttributes.of({
          spellcheck: 'false',
          autocapitalize: 'off',
          autocorrect: 'off',
        }),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChangeRef.current(update.state.doc.toString());
          }
        }),
      ],
    });

    const view = new EditorView({ state, parent: hostRef.current });
    viewRef.current = view;
    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, []);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.contentDOM.setAttribute('aria-label', t('editor.codeAria'));
    view.scrollDOM.setAttribute('aria-label', t('editor.scrollAria'));
  }, [t]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== value) {
      view.dispatch({
        changes: { from: 0, to: view.state.doc.length, insert: value },
      });
    }
  }, [value]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const doc = view.state.doc;
    const seen = new Set<number>();
    const decorations: InstructionDecoration[] = [];
    for (const instruction of currentInstructions) {
      const lineNumber = Math.min(Math.max(1, instruction.line), doc.lines);
      if (seen.has(lineNumber)) continue;
      seen.add(lineNumber);
      decorations.push({
        from: doc.line(lineNumber).from,
        stage: instruction.stage,
        color: instruction.color,
      });
    }
    view.dispatch({ effects: setCurrentInstructions.of(decorations) });
  }, [currentInstructions]);

  useEffect(() => {
    viewRef.current?.dispatch({
      effects: readOnlyCompartment.reconfigure(readOnlyExtensions(readOnly)),
    });
  }, [readOnly, readOnlyCompartment]);

  useEffect(() => {
    viewRef.current?.dispatch({
      effects: wrapCompartment.reconfigure(wrap ? EditorView.lineWrapping : []),
    });
  }, [wrap, wrapCompartment]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const doc = view.state.doc;
    const diagnostics: Diagnostic[] = (errors ?? []).map((error) => {
      const lineNumber = Math.min(Math.max(1, error.line), doc.lines);
      const line = doc.line(lineNumber);
      return {
        from: line.from,
        to: line.to,
        severity: 'error',
        message: `${error.code}: ${error.text}`,
      };
    });
    view.dispatch(setDiagnostics(view.state, diagnostics));
  }, [errors]);

  return <div className="cm-host" ref={hostRef} />;
}
