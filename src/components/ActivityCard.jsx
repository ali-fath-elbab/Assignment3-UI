import { memo } from 'react';
import { CATEGORY_STYLES, formatCurrency, formatDuration } from '../utils/helpers';

const ActivityCard = memo(function ActivityCard({
  activity,
  dayId,
  allDays,
  currency,
  onEdit,
  onDelete,
  onMove,
  onDragStartCard,
}) {
  const primaryTag = activity.tags?.[0];
  const borderAccent = primaryTag
    ? CATEGORY_STYLES[primaryTag]?.split(' ')[0] || 'border-l-route'
    : 'border-l-rule';

  return (
    <article
      draggable
      onDragStart={(e) => onDragStartCard(e, activity.id, dayId)}
      aria-label={`Activity: ${activity.title}`}
      className={`group rounded-md border border-rule border-l-4 ${borderAccent} bg-surface p-3 transition-colors hover:border-route dark:border-rule-dark dark:bg-surface-dark`}
    >
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={() => onEdit(activity, dayId)}
          className="text-left text-sm font-semibold leading-snug text-ink hover:text-route dark:text-ink-dark"
        >
          {activity.title}
        </button>
        <button
          type="button"
          onClick={() => onDelete(activity, dayId)}
          aria-label={`Delete ${activity.title}`}
          className="rounded px-1.5 py-0.5 text-xs text-ink-muted hover:bg-signal-soft hover:text-signal dark:text-ink-darkMuted"
        >
          Remove
        </button>
      </div>

      {activity.notes && (
        <p className="mt-1 line-clamp-2 text-xs text-ink-muted dark:text-ink-darkMuted">
          {activity.notes}
        </p>
      )}

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-rule/60 pt-2 dark:border-rule-dark/60">
        <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
          <span>{formatDuration(activity.duration)}</span>
          <span className="text-ink-muted" aria-hidden="true">·</span>
          <span className="font-medium">{formatCurrency(activity.cost, currency)}</span>
        </div>

        <div className="flex flex-wrap gap-1">
          {(activity.tags || []).map((tag) => (
            <span
              key={tag}
              className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${
                CATEGORY_STYLES[tag] || 'bg-paper text-ink'
              }`}
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      {/* Keyboard-accessible day transfer */}
      <div className="mt-2 flex items-center justify-end gap-1.5">
        <label className="sr-only" htmlFor={`move-${activity.id}`}>
          Move {activity.title} to day
        </label>
        <select
          id={`move-${activity.id}`}
          value={dayId}
          onChange={(e) => onMove(activity.id, dayId, e.target.value, -1)}
          className="rounded border border-rule bg-paper px-1.5 py-0.5 text-[11px] text-ink-muted dark:border-rule-dark dark:bg-paper-dark dark:text-ink-darkMuted"
        >
          {allDays.map((d) => (
            <option key={d.id} value={d.id}>
              {d.title}
            </option>
          ))}
        </select>
      </div>
    </article>
  );
});

export default ActivityCard;