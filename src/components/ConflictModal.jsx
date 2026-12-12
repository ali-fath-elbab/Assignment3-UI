import { useEffect, useRef } from 'react';
import { formatCurrency, formatDuration, trapFocusKeyDown } from '../utils/helpers';

export default function ConflictModal({ conflict, currency, onResolve, onClose }) {
  const modalRef = useRef(null);

  useEffect(() => {
    if (!conflict) return undefined;
    modalRef.current?.focus();
    const handleKeyDown = (e) => trapFocusKeyDown(e, modalRef.current, onClose);
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [conflict, onClose]);

  if (!conflict) return null;

  const { localItem, serverItem } = conflict;
  const fields = [
    { key: 'title', label: 'Title', format: (v) => v },
    { key: 'duration', label: 'Duration', format: (v) => formatDuration(v) },
    { key: 'cost', label: 'Estimated Cost', format: (v) => formatCurrency(v, currency) },
    { key: 'notes', label: 'Notes', format: (v) => v || '—' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="conflict-modal-title"
        tabIndex={-1}
        className="w-full max-w-2xl rounded-md border border-signal bg-surface p-5 dark:bg-surface-dark"
      >
        <h2
          id="conflict-modal-title"
          className="text-base font-semibold text-signal dark:text-signal-dark"
        >
          Sync Conflict Detected (HTTP 409)
        </h2>
        <p className="mt-1 text-xs text-ink-muted dark:text-ink-darkMuted">
          Another collaborator updated this activity. Differing fields are highlighted below.
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-rule dark:border-rule-dark">
                <th className="py-2 pr-3 font-semibold">Field</th>
                <th className="py-2 pr-3 font-semibold">
                  Your Draft (v{localItem.version || 1})
                </th>
                <th className="py-2 font-semibold">
                  Server Version (v{serverItem.version || 2})
                </th>
              </tr>
            </thead>
            <tbody>
              {fields.map(({ key, label, format }) => {
                const differs = localItem[key] !== serverItem[key];
                return (
                  <tr
                    key={key}
                    className={`border-b border-rule/60 dark:border-rule-dark/60 ${
                      differs ? 'bg-signal-soft/60 dark:bg-[#331715]/60' : ''
                    }`}
                  >
                    <td className="py-2 pr-3 font-medium">{label}</td>
                    <td className="py-2 pr-3 font-mono">{format(localItem[key])}</td>
                    <td className="py-2 font-mono">{format(serverItem[key])}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => onResolve('server')}
            className="rounded border border-rule px-3 py-1.5 text-sm font-medium hover:bg-paper dark:border-rule-dark dark:hover:bg-paper-dark"
          >
            Use Server Version
          </button>
          <button
            type="button"
            onClick={() => onResolve('local')}
            className="rounded bg-route px-4 py-1.5 text-sm font-semibold text-white hover:bg-route-hover"
          >
            Keep My Version
          </button>
        </div>
      </div>
    </div>
  );
}