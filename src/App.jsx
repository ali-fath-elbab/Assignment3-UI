import { lazy, Suspense, useState, useEffect, useMemo, useCallback } from 'react';
import { TripProvider, useTrip } from './context/TripProvider';
import ErrorBoundary from './components/ErrorBoundary';
import Header from './components/Header';
import Toolbar from './components/Toolbar';
import ItineraryBoard from './components/ItineraryBoard';
import ConfirmDialog from './components/ConfirmDialog';
import Toast from './components/Toast';
import { createUuid, filterActivities } from './utils/helpers';

const ActivityDetailModal = lazy(() => import('./components/ActivityDetailModal'));
const ConflictModal = lazy(() => import('./components/ConflictModal'));

function readFiltersFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return {
    q: params.get('q') || '',
    tags: params.getAll('tag').filter(Boolean),
  };
}

function PlannerWorkspace() {
  const {
    trip,
    isHydrating,
    dispatch,
    mutateOptimistically,
    toast,
    dismissToast,
    conflict,
    resolveConflict,
    dismissConflict,
    liveAnnouncement,
    setLiveAnnouncement,
  } = useTrip();

  // Transient UI state (useState)
  const [theme, setTheme] = useState(() => localStorage.getItem('routeledger_theme') || 'light');
  const [currency, setCurrency] = useState('L.E.');
  const [searchQuery, setSearchQuery] = useState(() => readFiltersFromUrl().q);
  const [selectedTags, setSelectedTags] = useState(() => readFiltersFromUrl().tags);
  const [modalState, setModalState] = useState({ open: false, activity: null, dayId: '' });
  const [confirmState, setConfirmState] = useState({ open: false, title: '', message: '', onConfirm: null });

  // Apply Dark/Light theme class to document.documentElement
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('routeledger_theme', theme);
  }, [theme]);

  // Bidirectional URLSearchParams sync
  useEffect(() => {
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    selectedTags.forEach((tag) => params.append('tag', tag));
    const queryStr = params.toString();
    const nextUrl = queryStr ? `${window.location.pathname}?${queryStr}` : window.location.pathname;
    window.history.replaceState(null, '', nextUrl);
  }, [searchQuery, selectedTags]);

  useEffect(() => {
    const onPopState = () => {
      const next = readFiltersFromUrl();
      setSearchQuery(next.q);
      setSelectedTags(next.tags);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Global keyboard shortcuts (Ctrl/Cmd + Z, Y, N)
  useEffect(() => {
    const handleKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      const isFormInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes(tag);
      if (!(e.ctrlKey || e.metaKey)) return;

      const key = e.key.toLowerCase();
      if (key === 'z' && !isFormInput) {
        e.preventDefault();
        dispatch({ type: 'UNDO' });
      } else if (key === 'y' && !isFormInput) {
        e.preventDefault();
        dispatch({ type: 'REDO' });
      } else if (key === 'n' && !isFormInput) {
        e.preventDefault();
        const firstActiveDay = trip?.days.find((d) => !d.archived);
        if (firstActiveDay) {
          setModalState({ open: true, activity: null, dayId: firstActiveDay.id });
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [dispatch, trip]);

  // Derived rollups (useMemo)
  const { totalSpend, totalActivities, visibleActivities } = useMemo(() => {
    if (!trip) return { totalSpend: 0, totalActivities: 0, visibleActivities: 0 };
    const activeIds = trip.days
      .filter((d) => !d.archived)
      .flatMap((d) => d.activityIds);
    const items = activeIds.map((id) => trip.activities[id]).filter(Boolean);
    const spend = items.reduce((sum, item) => sum + (Number(item.cost) || 0), 0);
    const filtered = filterActivities(items, searchQuery, selectedTags);
    return {
      totalSpend: spend,
      totalActivities: items.length,
      visibleActivities: filtered.length,
    };
  }, [trip, searchQuery, selectedTags]);

  // Stabilized callbacks (useCallback)
  const handleRenameDay = useCallback(
    (dayId, title) => mutateOptimistically({ type: 'RENAME_DAY', payload: { dayId, title } }),
    [mutateOptimistically]
  );

  const handleArchiveDay = useCallback(
    (day) => {
      setConfirmState({
        open: true,
        title: `Archive "${day.title}"?`,
        message: 'Archived day columns are hidden from the active itinerary board.',
        onConfirm: () => {
          mutateOptimistically({ type: 'ARCHIVE_DAY', payload: { dayId: day.id } });
          setConfirmState((prev) => ({ ...prev, open: false }));
        },
      });
    },
    [mutateOptimistically]
  );

  const handleAddDay = useCallback(() => {
    const id = createUuid();
    mutateOptimistically({ type: 'ADD_DAY', payload: { id } });
  }, [mutateOptimistically]);

  const handleOpenAddActivity = useCallback((dayId) => {
    setModalState({ open: true, activity: null, dayId });
  }, []);

  const handleOpenEditActivity = useCallback((activity, dayId) => {
    setModalState({ open: true, activity, dayId });
  }, []);

  const handleSaveActivity = useCallback(
    (draft, targetDayId) => {
      if (draft.id) {
        mutateOptimistically({ type: 'UPDATE_ACTIVITY', payload: draft }, draft);
      } else {
        const created = { ...draft, id: createUuid(), version: 1 };
        mutateOptimistically(
          { type: 'ADD_ACTIVITY', payload: { dayId: targetDayId, activity: created } },
          created
        );
      }
      setModalState({ open: false, activity: null, dayId: '' });
    },
    [mutateOptimistically]
  );

  const handleDeleteActivity = useCallback(
    (activity, dayId) => {
      setConfirmState({
        open: true,
        title: `Delete "${activity.title}"?`,
        message: 'This removes the activity and updates daily time and budget rollups.',
        onConfirm: () => {
          mutateOptimistically(
            { type: 'DELETE_ACTIVITY', payload: { activityId: activity.id, dayId } },
            activity
          );
          setConfirmState((prev) => ({ ...prev, open: false }));
        },
      });
    },
    [mutateOptimistically]
  );

  const handleMoveActivity = useCallback(
    (activityId, sourceDayId, targetDayId, targetIndex) => {
      mutateOptimistically({
        type: 'MOVE_ACTIVITY',
        payload: { activityId, sourceDayId, targetDayId, targetIndex },
      });
      setLiveAnnouncement('Moved activity and recalculated daily totals.');
    },
    [mutateOptimistically, setLiveAnnouncement]
  );

  if (isHydrating || !trip) {
    return (
      <div className="mx-auto max-w-[1600px] p-6" aria-busy="true" aria-label="Loading itinerary">
        <div className="h-12 w-full animate-pulse rounded bg-rule/60 dark:bg-rule-dark/60" />
        <div className="mt-6 flex gap-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-96 w-80 animate-pulse rounded bg-rule/50 dark:bg-rule-dark/50" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper text-ink dark:bg-paper-dark dark:text-ink-dark">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      <Header
        totalSpend={totalSpend}
        currency={currency}
        onCurrencyChange={setCurrency}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
      />

      <Toolbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedTags={selectedTags}
        onToggleTag={(tag) =>
          setSelectedTags((prev) =>
            prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
          )
        }
        onClearFilters={() => {
          setSearchQuery('');
          setSelectedTags([]);
        }}
        totalActivities={totalActivities}
        visibleActivities={visibleActivities}
        onAddDay={handleAddDay}
        onQuickAddActivity={() => {
          const firstDay = trip.days.find((d) => !d.archived);
          if (firstDay) handleOpenAddActivity(firstDay.id);
        }}
      />

      <ErrorBoundary>
        <ItineraryBoard
          days={trip.days}
          activitiesMap={trip.activities}
          searchQuery={searchQuery}
          selectedTags={selectedTags}
          currency={currency}
          onRenameDay={handleRenameDay}
          onArchiveDay={handleArchiveDay}
          onAddActivity={handleOpenAddActivity}
          onEditActivity={handleOpenEditActivity}
          onDeleteActivity={handleDeleteActivity}
          onMoveActivity={handleMoveActivity}
        />
      </ErrorBoundary>

      <Suspense
        fallback={
          <div className="fixed bottom-4 left-4 rounded border border-rule bg-surface px-3 py-2 text-xs">
            Loading dialog...
          </div>
        }
      >
        {modalState.open && (
          <ActivityDetailModal
            isOpen={modalState.open}
            initialActivity={modalState.activity}
            dayId={modalState.dayId}
            days={trip.days}
            onSave={handleSaveActivity}
            onClose={() => setModalState({ open: false, activity: null, dayId: '' })}
          />
        )}
        {conflict && (
          <ConflictModal
            conflict={conflict}
            currency={currency}
            onResolve={resolveConflict}
            onClose={dismissConflict}
          />
        )}
      </Suspense>

      <ConfirmDialog
        isOpen={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel="Confirm"
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState((prev) => ({ ...prev, open: false }))}
      />

      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}

export default function App() {
  return (
    <TripProvider>
      <PlannerWorkspace />
    </TripProvider>
  );
}