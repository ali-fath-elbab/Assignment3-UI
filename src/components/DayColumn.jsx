import { memo, useMemo, useState, useCallback } from 'react';
import ActivityCard from './ActivityCard';
import InlineEditor from './InlineEditor';
import { computeDayRollup, formatCurrency, formatDuration } from '../utils/helpers';

const VIRTUALIZE_THRESHOLD = 30;
const ITEM_HEIGHT = 152;
const VIEWPORT_HEIGHT = 560;
const OVERSCAN = 5;

const DayColumn = memo(function DayColumn({
  day,
  activities,
  allDays,
  currency,
  onRenameDay,
  onArchiveDay,
  onAddActivity,
  onEditActivity,
  onDeleteActivity,
  onMoveActivity,
}) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [scrollTop, setScrollTop] = useState(0);

  const rollup = useMemo(() => computeDayRollup(activities), [activities]);
  const isOverpacked = rollup.totalDuration > 720;
  const shouldVirtualize = activities.length > VIRTUALIZE_THRESHOLD;

  const handleDragStartCard = useCallback((e, activityId, sourceDayId) => {
    e.dataTransfer.setData('application/json', JSON.stringify({ activityId, sourceDayId }));
    e.dataTransfer.effectAllowed = 'move';
  }, []);

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (!isDragOver) setIsDragOver(true);
  };

  const handleDrop = (e, targetIndex = -1) => {
    e.preventDefault();
    setIsDragOver(false);
    try {
      const { activityId, sourceDayId } = JSON.parse(e.dataTransfer.getData('application/json'));
      if (activityId && sourceDayId) {
        onMoveActivity(activityId, sourceDayId, day.id, targetIndex);
      }
    } catch {
      // Ignore invalid drag payload
    }
  };

  // Custom windowing calculations for > 30 cards
  const startIndex = shouldVirtualize
    ? Math.max(0, Math.floor(scrollTop / ITEM_HEIGHT) - OVERSCAN)
    : 0;
  const endIndex = shouldVirtualize
    ? Math.min(activities.length, Math.ceil((scrollTop + VIEWPORT_HEIGHT) / ITEM_HEIGHT) + OVERSCAN)
    : activities.length;
  const visibleSlice = shouldVirtualize ? activities.slice(startIndex, endIndex) : activities;

  return (
    <section
      aria-label={day.title}
      onDragOver={handleDragOver}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => handleDrop(e, -1)}
      className={`flex w-80 shrink-0 flex-col rounded-md border bg-paper/70 dark:bg-paper-dark/60 ${
        isDragOver
          ? 'border-2 border-dashed border-route bg-[#E7F4F4]/40 dark:bg-[#133232]/40'
          : 'border-rule dark:border-rule-dark'
      }`}
    >
      {/* Timetable Top Rule */}
      <div
        className={`h-1 w-full rounded-t-md ${
          isOverpacked ? 'bg-signal' : 'bg-route dark:bg-route-dark'
        }`}
      />

      {/* Column Header */}
      <div className="border-b border-rule p-3 dark:border-rule-dark">
        <div className="flex items-center justify-between gap-2">
          <InlineEditor
            value={day.title}
            onSave={(title) => onRenameDay(day.id, title)}
            ariaLabel={`Rename ${day.title}`}
          />
          <button
            type="button"
            onClick={() => onArchiveDay(day)}
            aria-label={`Archive ${day.title}`}
            className="text-xs text-ink-muted hover:text-signal dark:text-ink-darkMuted"
          >
            Archive
          </button>
        </div>

        <div className="mt-2 flex items-center justify-between font-mono text-xs tabular-nums text-ink-muted dark:text-ink-darkMuted">
          <span>
            {formatDuration(rollup.totalDuration)} · {activities.length} stops
          </span>
          <span className="font-semibold text-ink dark:text-ink-dark">
            {formatCurrency(rollup.totalCost, currency)}
          </span>
        </div>

        {isOverpacked && (
          <div
            role="status"
            aria-live="polite"
            className="mt-2 rounded bg-signal-soft px-2 py-1 text-xs font-semibold text-signal dark:bg-[#331715] dark:text-signal-dark"
          >
            Overpacked Day (&gt; 12h scheduled)
          </div>
        )}
      </div>

      {/* Cards List (Virtualized when > 30) */}
      <div
        className="flex-1 overflow-y-auto p-2.5"
        style={shouldVirtualize ? { maxHeight: `${VIEWPORT_HEIGHT}px` } : undefined}
        onScroll={shouldVirtualize ? (e) => setScrollTop(e.currentTarget.scrollTop) : undefined}
      >
        {activities.length === 0 ? (
          <div className="rounded border border-dashed border-rule p-6 text-center text-xs text-ink-muted dark:border-rule-dark dark:text-ink-darkMuted">
            No activities scheduled. Drop a card here or add one below.
          </div>
        ) : shouldVirtualize ? (
          <div className="relative" style={{ height: `${activities.length * ITEM_HEIGHT}px` }}>
            {visibleSlice.map((activity, idx) => {
              const absoluteIndex = startIndex + idx;
              return (
                <div
                  key={activity.id}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    transform: `translateY(${absoluteIndex * ITEM_HEIGHT}px)`,
                  }}
                >
                  <ActivityCard
                    activity={activity}
                    dayId={day.id}
                    allDays={allDays}
                    currency={currency}
                    onEdit={onEditActivity}
                    onDelete={onDeleteActivity}
                    onMove={onMoveActivity}
                    onDragStartCard={handleDragStartCard}
                  />
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {activities.map((activity, index) => (
              <div
                key={activity.id}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.stopPropagation();
                  handleDrop(e, index);
                }}
              >
                <ActivityCard
                  activity={activity}
                  dayId={day.id}
                  allDays={allDays}
                  currency={currency}
                  onEdit={onEditActivity}
                  onDelete={onDeleteActivity}
                  onMove={onMoveActivity}
                  onDragStartCard={handleDragStartCard}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer Add Button */}
      <div className="border-t border-rule p-2.5 dark:border-rule-dark">
        <button
          type="button"
          onClick={() => onAddActivity(day.id)}
          className="w-full rounded border border-rule bg-surface py-1.5 text-xs font-semibold text-ink hover:border-route hover:text-route dark:border-rule-dark dark:bg-surface-dark dark:text-ink-dark"
        >
          + Add Activity
        </button>
      </div>
    </section>
  );
});

export default DayColumn;
