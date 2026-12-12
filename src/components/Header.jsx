import { useState } from 'react';
import { useTrip } from '../context/TripProvider';
import { formatCurrency } from '../utils/helpers';

export default function Header({
  totalSpend,
  currency,
  onCurrencyChange,
  theme,
  onToggleTheme,
}) {
  const {
    trip,
    isOnline,
    pendingCount,
    simMode,
    setSimMode,
    canUndo,
    canRedo,
    dispatch,
    mutateOptimistically,
    seedLargeDataset,
  } = useTrip();

  const [editingBudget, setEditingBudget] = useState(false);
  const [budgetDraft, setBudgetDraft] = useState(String(trip?.tripMeta.budget || 0));

  if (!trip) return null;

  const budget = Number(trip.tripMeta.budget) || 0;
  const isOverBudget = budget > 0 && totalSpend > budget;
  const pct = budget > 0 ? Math.min(100, Math.round((totalSpend / budget) * 100)) : 0;

  const saveBudget = () => {
    const next = Math.max(0, Number(budgetDraft) || 0);
    mutateOptimistically({ type: 'UPDATE_TRIP_META', payload: { budget: next } });
    setEditingBudget(false);
  };

  return (
    <header className="border-b border-rule bg-surface px-4 py-3 dark:border-rule-dark dark:bg-surface-dark">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-4">
        {/* Title & Offline Status */}
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-lg font-bold tracking-tight">{trip.tripMeta.title}</h1>
            <div className="mt-0.5 flex items-center gap-2 text-xs text-ink-muted dark:text-ink-darkMuted">
              <span
                className={`inline-block h-2 w-2 rounded-full ${
                  isOnline ? 'bg-route dark:bg-route-dark' : 'bg-signal'
                }`}
                aria-hidden="true"
              />
              <span>{isOnline ? 'Online' : 'Offline Mode'}</span>
              {pendingCount > 0 && (
                <span className="font-mono">({pendingCount} queued)</span>
              )}
            </div>
          </div>
        </div>

        {/* Budget Rollup Meter */}
        <div className="flex min-w-[240px] flex-col gap-1">
          <div className="flex items-baseline justify-between gap-3 text-xs">
            <span className="font-medium text-ink-muted dark:text-ink-darkMuted">Trip Spend</span>
            <div className="font-mono tabular-nums font-semibold">
              <span className={isOverBudget ? 'text-signal dark:text-signal-dark' : ''}>
                {formatCurrency(totalSpend, currency)}
              </span>
              <span className="mx-1 text-ink-muted">/</span>
              {editingBudget ? (
                <input
                  type="number"
                  aria-label="Trip budget in L.E."
                  value={budgetDraft}
                  onChange={(e) => setBudgetDraft(e.target.value)}
                  onBlur={saveBudget}
                  onKeyDown={(e) => e.key === 'Enter' && saveBudget()}
                  className="w-24 rounded border border-route bg-surface px-1 py-0.5 text-xs dark:bg-surface-dark"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setBudgetDraft(String(budget));
                    setEditingBudget(true);
                  }}
                  className="underline decoration-dotted hover:text-route"
                  title="Edit trip budget"
                >
                  {formatCurrency(budget, currency)}
                </button>
              )}
            </div>
          </div>
          <div
            className="h-1.5 w-full overflow-hidden rounded-sm bg-rule dark:bg-rule-dark"
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Budget utilization"
          >
            <div
              className={`h-full transition-all ${
                isOverBudget ? 'bg-signal' : 'bg-route dark:bg-route-dark'
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
          {isOverBudget && (
            <span role="alert" className="text-[11px] font-medium text-signal dark:text-signal-dark">
              Over budget by {formatCurrency(totalSpend - budget, currency)}
            </span>
          )}
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="flex overflow-hidden rounded border border-rule dark:border-rule-dark">
            <button
              type="button"
              disabled={!canUndo}
              onClick={() => dispatch({ type: 'UNDO' })}
              aria-label="Undo (Ctrl+Z)"
              className="px-2.5 py-1.5 font-medium hover:bg-paper disabled:opacity-40 dark:hover:bg-paper-dark"
            >
              Undo
            </button>
            <button
              type="button"
              disabled={!canRedo}
              onClick={() => dispatch({ type: 'REDO' })}
              aria-label="Redo (Ctrl+Y)"
              className="border-l border-rule px-2.5 py-1.5 font-medium hover:bg-paper disabled:opacity-40 dark:border-rule-dark dark:hover:bg-paper-dark"
            >
              Redo
            </button>
          </div>

          <label className="flex items-center gap-1">
            <span className="sr-only">Display Currency</span>
            <select
              aria-label="Display Currency"
              value={currency}
              onChange={(e) => onCurrencyChange(e.target.value)}
              className="rounded border border-rule bg-surface px-2 py-1.5 font-mono dark:border-rule-dark dark:bg-surface-dark"
            >
              <option value="L.E.">L.E.</option>
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
            </select>
          </label>

          <label className="flex items-center gap-1">
            <span className="sr-only">MSW Sync Simulation</span>
            <select
              aria-label="MSW Sync Simulation"
              value={simMode}
              onChange={(e) => setSimMode(e.target.value)}
              className="rounded border border-rule bg-surface px-2 py-1.5 dark:border-rule-dark dark:bg-surface-dark"
            >
              <option value="ok">Sync: Normal</option>
              <option value="500">Sim: 500 Rollback</option>
              <option value="409">Sim: 409 Conflict</option>
            </select>
          </label>

          <button
            type="button"
            onClick={seedLargeDataset}
            className="rounded border border-rule px-2.5 py-1.5 font-medium hover:bg-paper dark:border-rule-dark dark:hover:bg-paper-dark"
          >
            Seed 500+
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle color theme"
            className="rounded border border-rule px-2.5 py-1.5 font-medium hover:bg-paper dark:border-rule-dark dark:hover:bg-paper-dark"
          >
            {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
        </div>
      </div>
    </header>
  );
}