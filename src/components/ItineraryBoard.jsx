import { useMemo } from 'react';
import DayColumn from './DayColumn';
import { filterActivities } from '../utils/helpers';

export default function ItineraryBoard({
  days,
  activitiesMap,
  searchQuery,
  selectedTags,
  currency,
  onRenameDay,
  onArchiveDay,
  onAddActivity,
  onEditActivity,
  onDeleteActivity,
  onMoveActivity,
}) {
  const activeDays = useMemo(() => days.filter((d) => !d.archived), [days]);

  const filteredByDay = useMemo(() => {
    const result = {};
    for (const day of activeDays) {
      const items = day.activityIds.map((id) => activitiesMap[id]).filter(Boolean);
      result[day.id] = filterActivities(items, searchQuery, selectedTags);
    }
    return result;
  }, [activeDays, activitiesMap, searchQuery, selectedTags]);

  if (activeDays.length === 0) {
    return (
      <div className="mx-auto my-12 max-w-md rounded-md border border-dashed border-rule p-8 text-center dark:border-rule-dark">
        <p className="text-sm font-medium">No active itinerary days.</p>
        <p className="mt-1 text-xs text-ink-muted dark:text-ink-darkMuted">
          Use &ldquo;+ Add Day&rdquo; in the toolbar to start planning your route.
        </p>
      </div>
    );
  }

  return (
    <main className="mx-auto flex max-w-[1600px] items-start gap-4 overflow-x-auto p-4">
      {activeDays.map((day) => (
        <DayColumn
          key={day.id}
          day={day}
          activities={filteredByDay[day.id] || []}
          allDays={activeDays}
          currency={currency}
          onRenameDay={onRenameDay}
          onArchiveDay={onArchiveDay}
          onAddActivity={onAddActivity}
          onEditActivity={onEditActivity}
          onDeleteActivity={onDeleteActivity}
          onMoveActivity={onMoveActivity}
        />
      ))}
    </main>
  );
}