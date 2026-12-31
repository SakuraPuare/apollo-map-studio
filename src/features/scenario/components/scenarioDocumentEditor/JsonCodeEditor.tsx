import { useEffect, useRef } from 'react';
import { closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { json } from '@codemirror/lang-json';
import {
  bracketMatching,
  codeFolding,
  foldGutter,
  foldKeymap,
  HighlightStyle,
  indentOnInput,
  syntaxHighlighting,
} from '@codemirror/language';
import { search, searchKeymap } from '@codemirror/search';
import { EditorState } from '@codemirror/state';
import {
  EditorView,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
} from '@codemirror/view';
import { tags } from '@lezer/highlight';
import { cn } from '@apollo-frontend/ui';

interface JsonCodeEditorProps {
  value: string;
  ariaLabel: string;
  testId: string;
  onChange: (value: string) => void;
  onApplyShortcut?: () => void;
  className?: string;
  autoFocus?: boolean;
}

const JSON_HIGHLIGHT = HighlightStyle.define([
  { tag: tags.propertyName, color: '#7dd3fc' },
  { tag: tags.string, color: '#6ee7b7' },
  { tag: tags.number, color: '#fcd34d' },
  { tag: [tags.bool, tags.null], color: '#f0abfc' },
  { tag: [tags.separator, tags.punctuation, tags.brace, tags.squareBracket], color: '#71717a' },
  { tag: tags.invalid, color: '#fca5a5' },
]);

const EDITOR_THEME = EditorView.theme(
  {
    '&': {
      height: '100%',
      backgroundColor: 'transparent',
      color: '#e4e4e7',
      fontSize: '11px',
    },
    '&.cm-focused': { outline: 'none' },
    '.cm-scroller': {
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
      lineHeight: '1.25rem',
    },
    '.cm-content': {
      padding: '12px 12px 12px 4px',
      caretColor: '#f4f4f5',
    },
    '.cm-content ::selection': { backgroundColor: 'rgb(34 211 238 / 0.3)' },
    '.cm-activeLine': { backgroundColor: 'rgb(255 255 255 / 0.03)' },
    '.cm-gutters': {
      backgroundColor: 'transparent',
      border: 'none',
      color: '#52525b',
      fontSize: '10px',
    },
    '.cm-lineNumbers .cm-gutterElement': { padding: '0 8px 0 12px' },
    '.cm-activeLineGutter': { backgroundColor: 'rgb(255 255 255 / 0.04)', color: '#a1a1aa' },
    '.cm-foldGutter .cm-gutterElement': { color: '#52525b', cursor: 'pointer' },
    '.cm-foldPlaceholder': {
      backgroundColor: '#27272a',
      border: '1px solid rgba(255, 255, 255, 0.1)',
      color: '#a1a1aa',
    },
    '.cm-panels': {
      backgroundColor: '#18181b',
      color: '#e4e4e7',
      borderColor: 'rgba(255, 255, 255, 0.1)',
    },
    '.cm-searchMatch': {
      backgroundColor: 'rgb(34 211 238 / 0.25)',
      outline: '1px solid rgb(34 211 238 / 0.5)',
    },
    '.cm-searchMatch.cm-searchMatch-selected': { backgroundColor: 'rgb(34 211 238 / 0.45)' },
    '.cm-textfield': {
      backgroundColor: '#09090b',
      color: '#e4e4e7',
      border: '1px solid rgba(255, 255, 255, 0.1)',
    },
    '.cm-button': {
      backgroundImage: 'none',
      backgroundColor: '#27272a',
      color: '#e4e4e7',
      border: '1px solid rgba(255, 255, 255, 0.1)',
    },
  },
  { dark: true },
);

/** CodeMirror 6 JSON 编辑器：语法高亮、行号/折叠、查找与缩进，受控值由宿主同步。 */
export function JsonCodeEditor({
  value,
  ariaLabel,
  testId,
  onChange,
  onApplyShortcut,
  className,
  autoFocus = false,
}: JsonCodeEditorProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const valueRef = useRef(value);
  const onChangeRef = useRef(onChange);
  const onApplyShortcutRef = useRef(onApplyShortcut);

  useEffect(() => {
    valueRef.current = value;
    onChangeRef.current = onChange;
    onApplyShortcutRef.current = onApplyShortcut;
  });

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const view = new EditorView({
      parent: host,
      state: EditorState.create({
        doc: valueRef.current,
        extensions: [
          lineNumbers(),
          highlightActiveLineGutter(),
          highlightActiveLine(),
          foldGutter(),
          codeFolding(),
          history(),
          indentOnInput(),
          bracketMatching(),
          closeBrackets(),
          json(),
          syntaxHighlighting(JSON_HIGHLIGHT),
          search({ top: true }),
          EditorView.lineWrapping,
          EDITOR_THEME,
          EditorView.contentAttributes.of({ 'aria-label': ariaLabel }),
          keymap.of([
            ...closeBracketsKeymap,
            ...defaultKeymap,
            ...searchKeymap,
            ...historyKeymap,
            ...foldKeymap,
            indentWithTab,
            {
              key: 'Mod-Enter',
              run: () => {
                onApplyShortcutRef.current?.();
                return true;
              },
            },
          ]),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) onChangeRef.current(update.state.doc.toString());
          }),
        ],
      }),
    });
    viewRef.current = view;
    const focusFrame = autoFocus ? requestAnimationFrame(() => view.focus()) : null;
    return () => {
      if (focusFrame !== null) cancelAnimationFrame(focusFrame);
      view.destroy();
      viewRef.current = null;
    };
  }, [ariaLabel, autoFocus]);

  // CodeMirror owns an imperative EditorView document; pushing the controlled
  // `value` prop into that external instance is an effect, not an event handler.
  /* eslint-disable react-you-might-not-need-an-effect/no-event-handler -- CodeMirror EditorView controlled-value sync */
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current === value) return;
    view.dispatch({ changes: { from: 0, to: current.length, insert: value } });
  }, [value]);
  /* eslint-enable react-you-might-not-need-an-effect/no-event-handler */

  return (
    <div
      ref={hostRef}
      data-testid={testId}
      className={cn(
        'min-w-0 overflow-hidden rounded border border-white/10 bg-zinc-950/70 focus-within:border-cyan-500/50',
        className ?? 'h-[min(65vh,40rem)] min-h-[22rem]',
      )}
    />
  );
}
