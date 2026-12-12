import { CATEGORY_OPTIONS } from '../utils/validators';

export default function Toolbar({
  searchQuery,
  onSearchChange,
  selectedTags,
  onToggleTag,
  onClearFilters,
  totalActivities,
  visibleActivities,
  onAddDay,
  onQuickAddActivity,
}) {
  const hasFilters = Boolean(searchQuery.trim()) || selectedTags.length > 0;

  return (
    <section
      aria-label="Itinerary filters and actions"
      className="border-b border-rule bg-paper px-4 py-2.5 dark:border-rule-dark dark:bg-paper-dark"
    >
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="activity-search" className="sr-only">
            Search activities
          </label>
          <input
            id="activity-search"
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search stops or notes..."
            className="w-56 rounded border border-rule bg-surface px-3 py-1.5 text-sm placeholder:text-ink-muted dark:border-rule-dark dark:bg-surface-dark dark:placeholder:text-ink-darkMuted"
          />

          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Category filters">
            {CATEGORY_OPTIONS.map((tag) => {
              const active = selectedTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onToggleTag(tag)}
                  className={`rounded border px-2.5 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'border-route bg-route text-white dark:border-route-dark dark:bg-route-dark'
                      : 'border-rule bg-surface text-ink hover:bg-paper dark:border-rule-dark dark:bg-surface-dark dark:text-ink-dark'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
            {hasFilters && (
              <button
                type="button"
                onClick={onClearFilters}
                className="px-2 py-1 text-xs font-medium text-signal underline dark:text-signal-dark"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-xs tabular-nums text-ink-muted dark:text-ink-darkMuted">
            {hasFilters ? `${visibleActivities} / ${totalActivities}` : totalActivities} activities
          </span>
          <button
            type="button"
            onClick={onAddDay}
            className="rounded border border-rule bg-surface px-3 py-1.5 text-xs font-semibold hover:bg-paper dark:border-rule-dark dark:bg-surface-dark dark:hover:bg-paper-dark"
          >
            + Add Day
          </button>
          <button
            type="button"
            onClick={onQuickAddActivity}
            className="rounded bg-route px-3 py-1.5 text-xs font-semibold text-white hover:bg-route-hover dark:bg-route-dark"
          >
            + Activity (Ctrl+N)
          </button>
        </div>
      </div>
    </section>
  );
}