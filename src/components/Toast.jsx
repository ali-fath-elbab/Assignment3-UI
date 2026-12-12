import { useEffect } from 'react';

export default function Toast({ toast, onDismiss }) {
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(onDismiss, 4000);
    return () => clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;

  const toneClass =
    toast.tone === 'error'
      ? 'border-signal bg-signal-soft text-signal dark:bg-[#331715] dark:text-signal-dark'
      : toast.tone === 'success'
        ? 'border-route bg-[#E7F4F4] text-route dark:bg-[#133232] dark:text-[#8CD6D6]'
        : 'border-rule bg-surface text-ink dark:border-rule-dark dark:bg-surface-dark dark:text-ink-dark';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-4 right-4 z-50 flex items-center gap-3 rounded-md border px-4 py-3 text-sm font-medium shadow-sm ${toneClass}`}
    >
      <span>{toast.message}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="ml-2 text-xs underline"
      >
        Close
      </button>
    </div>
  );
}