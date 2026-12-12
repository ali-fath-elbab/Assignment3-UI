import { useState, useEffect, useRef } from 'react';
import { validateDayTitle } from '../utils/validators';

export default function InlineEditor({ value, onSave, ariaLabel = 'Edit title' }) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const inputRef = useRef(null);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const commit = () => {
    const trimmed = draft.trim();
    if (validateDayTitle(trimmed) && trimmed !== value) {
      onSave(trimmed);
    } else {
      setDraft(value);
    }
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <input
        ref={inputRef}
        type="text"
        aria-label={ariaLabel}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit();
          if (e.key === 'Escape') {
            setDraft(value);
            setIsEditing(false);
          }
        }}
        className="w-full rounded border border-route bg-surface px-2 py-0.5 text-sm font-semibold text-ink dark:bg-surface-dark dark:text-ink-dark"
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => setIsEditing(true)}
      title="Click to rename"
      className="truncate text-left text-sm font-semibold text-ink hover:underline dark:text-ink-dark"
    >
      {value}
    </button>
  );
}