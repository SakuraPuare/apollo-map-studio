/**
 * Text input that keeps a local draft and commits to the store only on blur or
 * Enter, reverting on Escape. Keeps one-character store mutations out of the
 * undo history and avoids cloning the entity map on every keystroke.
 */
import { useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { inputCls } from './scenarioFormRows';

export interface DraftTextFieldProps {
  value: string;
  onCommit: (next: string) => void;
  testId: string;
  ariaLabel: string;
  /** Changes when the selected entity/row switches; resets the draft. */
  syncKey?: string;
  placeholder?: string;
  className?: string;
}

export function DraftTextField({
  value,
  onCommit,
  testId,
  ariaLabel,
  syncKey,
  placeholder,
  className = inputCls,
}: DraftTextFieldProps) {
  const [draft, setDraftState] = useState(value);
  const draftRef = useRef(value);
  const valueRef = useRef(value);
  const onCommitRef = useRef(onCommit);
  const [prevValue, setPrevValue] = useState(value);
  const [prevSyncKey, setPrevSyncKey] = useState(syncKey);

  // react-doctor-disable-next-line react-doctor/no-ref-current-in-render -- latest-value refs keep blur/keydown handlers on current props.
  valueRef.current = value;
  // react-doctor-disable-next-line react-doctor/no-ref-current-in-render
  onCommitRef.current = onCommit;

  // Adjust state during render when the canonical value or row identity
  // changes; an effect would briefly render the previous draft.
  if (prevValue !== value || prevSyncKey !== syncKey) {
    setPrevValue(value);
    setPrevSyncKey(syncKey);
    setDraftState(value);
    // react-doctor-disable-next-line react-doctor/no-ref-current-in-render -- keep the ref in sync with the corrected draft.
    draftRef.current = value;
  }

  const setDraft = (text: string) => {
    draftRef.current = text;
    setDraftState(text);
  };

  const commit = () => {
    const next = draftRef.current;
    if (next === valueRef.current) return;
    onCommitRef.current(next);
    setDraft(valueRef.current);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      commit();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      setDraft(valueRef.current);
    }
  };

  return (
    <input
      type="text"
      spellCheck={false}
      autoComplete="off"
      aria-label={ariaLabel}
      data-testid={testId}
      placeholder={placeholder}
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={handleKeyDown}
      className={className}
    />
  );
}
