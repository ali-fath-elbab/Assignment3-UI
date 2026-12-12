import {
  createContext,
  useContext,
  useReducer,
  useEffect,
  useState,
  useCallback,
  useRef,
} from 'react';
import { tripReducer } from './tripReducer';
import {
  loadTripFromStorage,
  saveTripToStorage,
  loadOfflineQueue,
  saveOfflineQueue,
} from '../services/storage';
import { syncMutationToServer } from '../services/api';
import { createInitialTrip, generateSeedTrip } from '../utils/helpers';

const TripContext = createContext(null);

export function TripProvider({ children }) {
  const [history, dispatch] = useReducer(tripReducer, {
    past: [],
    present: null,
    future: [],
  });
  const [isHydrating, setIsHydrating] = useState(true);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [simMode, setSimMode] = useState('ok'); // 'ok' | '500' | '409'
  const [pendingQueue, setPendingQueue] = useState(() => loadOfflineQueue());
  const [toast, setToast] = useState(null);
  const [conflict, setConflict] = useState(null);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  const simModeRef = useRef(simMode);
  simModeRef.current = simMode;
  const presentRef = useRef(history.present);
  presentRef.current = history.present;

  const notify = useCallback((message, tone = 'info') => {
    setToast({ id: Date.now(), message, tone });
    setLiveAnnouncement(message);
  }, []);

  // Initial hydration from localStorage
  useEffect(() => {
    const timer = setTimeout(() => {
      const saved = loadTripFromStorage();
      dispatch({ type: 'HYDRATE', payload: saved || createInitialTrip() });
      setIsHydrating(false);
    }, 180);
    return () => clearTimeout(timer);
  }, []);

  // Persist trip updates to localStorage
  useEffect(() => {
    if (!isHydrating && history.present) {
      saveTripToStorage(history.present);
    }
  }, [history.present, isHydrating]);

  // Persist offline queue
  useEffect(() => {
    saveOfflineQueue(pendingQueue);
  }, [pendingQueue]);

  // Flush queued offline mutations
  const flushQueue = useCallback(async () => {
    const queue = loadOfflineQueue();
    if (!navigator.onLine || queue.length === 0) return;

    const remaining = [];
    for (const item of queue) {
      try {
        await syncMutationToServer(item, simModeRef.current);
      } catch (err) {
        if (err.status === 409 && err.serverData) {
          setConflict({ localItem: item.entity, serverItem: err.serverData });
        } else {
          remaining.push(item);
        }
      }
    }
    setPendingQueue(remaining);
    if (remaining.length === 0) {
      notify(`Synced ${queue.length} queued offline update(s).`, 'success');
    }
  }, [notify]);

  // Online/offline listeners + 45s periodic background sync
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      flushQueue();
    };
    const handleOffline = () => {
      setIsOnline(false);
      notify('You are offline. Changes are saved locally and queued.', 'info');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    const intervalId = window.setInterval(flushQueue, 45000);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.clearInterval(intervalId);
    };
  }, [flushQueue, notify]);

  // Optimistic mutation runner with rollback (500) & conflict resolution (409)
  const mutateOptimistically = useCallback(
    async (action, entityForSync = null) => {
      const snapshot = presentRef.current;
      dispatch(action);

      const payload = { type: action.type, entity: entityForSync, timestamp: Date.now() };

      if (!navigator.onLine) {
        setPendingQueue((prev) => [...prev, payload]);
        notify('Saved offline. Queued for background sync.', 'info');
        return;
      }

      try {
        await syncMutationToServer(payload, simModeRef.current);
      } catch (err) {
        if (err.status === 500) {
          dispatch({ type: 'ROLLBACK', payload: snapshot });
          notify(err.message || 'Server error (500). Optimistic change reverted.', 'error');
        } else if (err.status === 409 && err.serverData && entityForSync) {
          setConflict({ localItem: entityForSync, serverItem: err.serverData });
          notify('Sync conflict (409) detected. Please review versions.', 'error');
        }
      }
    },
    [notify]
  );

  const resolveConflict = useCallback(
    async (choice) => {
      if (!conflict) return;
      if (choice === 'server') {
        dispatch({ type: 'APPLY_SERVER_ACTIVITY', payload: conflict.serverItem });
        notify('Applied server version.', 'success');
      } else {
        const bumped = { ...conflict.localItem, version: conflict.serverItem.version + 1 };
        dispatch({ type: 'UPDATE_ACTIVITY', payload: bumped });
        await syncMutationToServer({ type: 'FORCE_KEEP_LOCAL', entity: bumped }, 'ok').catch(
          () => {}
        );
        notify('Kept your local version and synced.', 'success');
      }
      setConflict(null);
    },
    [conflict, notify]
  );

  const seedLargeDataset = useCallback(() => {
    const seeded = generateSeedTrip(520);
    dispatch({ type: 'HYDRATE', payload: seeded });
    notify('Seeded 520+ activities across itinerary days.', 'success');
  }, [notify]);

  const value = {
    trip: history.present,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    isHydrating,
    isOnline,
    simMode,
    setSimMode,
    pendingCount: pendingQueue.length,
    toast,
    dismissToast: () => setToast(null),
    conflict,
    resolveConflict,
    dismissConflict: () => setConflict(null),
    liveAnnouncement,
    setLiveAnnouncement,
    dispatch,
    mutateOptimistically,
    seedLargeDataset,
    notify,
  };

  return <TripContext.Provider value={value}>{children}</TripContext.Provider>;
}

export function useTrip() {
  const ctx = useContext(TripContext);
  if (!ctx) throw new Error('useTrip must be used within TripProvider');
  return ctx;
}