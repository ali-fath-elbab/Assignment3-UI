import { useState, useEffect, useRef } from 'react';
import { CATEGORY_OPTIONS, validateActivity } from '../utils/validators';
import { trapFocusKeyDown } from '../utils/helpers';

export default function ActivityDetailModal({
  isOpen,
  initialActivity,
  dayId,
  days,
  onSave,
  onClose,
}) {
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [duration, setDuration] = useState('60');
  const [cost, setCost] = useState('0');
  const [tags, setTags] = useState([]);
  const [targetDayId, setTargetDayId] = useState(dayId || '');
  const [errors, setErrors] = useState({});
  const modalRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    setTitle(initialActivity?.title || '');
    setNotes(initialActivity?.notes || '');
    setDuration(String(initialActivity?.duration ?? 60));
    setCost(String(initialActivity?.cost ?? 0));
    setTags(initialActivity?.tags || []);
    setTargetDayId(dayId || days[0]?.id || '');
    setErrors({});
    modalRef.current?.focus();
  }, [isOpen, initialActivity, dayId, days]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => trapFocusKeyDown(e, modalRef.current, onClose);
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const toggleTag = (tag) => {
    setTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const draft = {
      ...initialActivity,
      title: title.trim(),
      notes: notes.trim(),
      duration: Number(duration),
      cost: Number(cost),
      tags,
    };
    const result = validateActivity(draft);
    if (!result.isValid) {
      setErrors(result.errors);
      return;
    }
    onSave(draft, targetDayId);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="activity-modal-title"
        tabIndex={-1}
        className="w-full max-w-lg rounded-md border border-rule bg-surface p-5 dark:border-rule-dark dark:bg-surface-dark"
      >
        <div className="flex items-center justify-between border-b border-rule pb-3 dark:border-rule-dark">
          <h2 id="activity-modal-title" className="text-base font-semibold">
            {initialActivity ? 'Edit Activity' : 'New Activity'}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close modal" className="text-sm">
            ESC
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div>
            <label htmlFor="act-title" className="block text-xs font-semibold">
              Title
            </label>
            <input
              id="act-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full rounded border border-rule bg-paper px-3 py-1.5 text-sm dark:border-rule-dark dark:bg-paper-dark"
            />
            {errors.title && <p className="mt-1 text-xs text-signal">{errors.title}</p>}
          </div>

          <div>
            <label htmlFor="act-notes" className="block text-xs font-semibold">
              Notes / Description
            </label>
            <textarea
              id="act-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1 w-full rounded border border-rule bg-paper px-3 py-1.5 text-sm dark:border-rule-dark dark:bg-paper-dark"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="act-duration" className="block text-xs font-semibold">
                Duration (minutes)
              </label>
              <input
                id="act-duration"
                type="number"
                min="0"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="mt-1 w-full rounded border border-rule bg-paper px-3 py-1.5 font-mono text-sm dark:border-rule-dark dark:bg-paper-dark"
              />
              {errors.duration && <p className="mt-1 text-xs text-signal">{errors.duration}</p>}
            </div>

            <div>
              <label htmlFor="act-cost" className="block text-xs font-semibold">
                Estimated Cost (L.E.)
              </label>
              <input
                id="act-cost"
                type="number"
                min="0"
                step="0.01"
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                className="mt-1 w-full rounded border border-rule bg-paper px-3 py-1.5 font-mono text-sm dark:border-rule-dark dark:bg-paper-dark"
              />
              {errors.cost && <p className="mt-1 text-xs text-signal">{errors.cost}</p>}
            </div>
          </div>

          {!initialActivity && (
            <div>
              <label htmlFor="act-day" className="block text-xs font-semibold">
                Day Column
              </label>
              <select
                id="act-day"
                value={targetDayId}
                onChange={(e) => setTargetDayId(e.target.value)}
                className="mt-1 w-full rounded border border-rule bg-paper px-3 py-1.5 text-sm dark:border-rule-dark dark:bg-paper-dark"
              >
                {days
                  .filter((d) => !d.archived)
                  .map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title}
                    </option>
                  ))}
              </select>
            </div>
          )}

          <fieldset>
            <legend className="text-xs font-semibold">Category Tags</legend>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {CATEGORY_OPTIONS.map((tag) => {
                const checked = tags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={checked}
                    onClick={() => toggleTag(tag)}
                    className={`rounded border px-2.5 py-1 text-xs font-medium ${
                      checked
                        ? 'border-route bg-route text-white'
                        : 'border-rule bg-paper text-ink dark:border-rule-dark dark:bg-paper-dark dark:text-ink-dark'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="flex justify-end gap-2 border-t border-rule pt-3 dark:border-rule-dark">
            <button
              type="button"
              onClick={onClose}
              className="rounded border border-rule px-3 py-1.5 text-sm font-medium dark:border-rule-dark"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded bg-route px-4 py-1.5 text-sm font-semibold text-white hover:bg-route-hover"
            >
              Save Activity
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}