const TRIP_KEY = 'routeledger_trip_v1';
const QUEUE_KEY = 'routeledger_offline_queue_v1';

export function loadTripFromStorage() {
  try {
    const raw = localStorage.getItem(TRIP_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveTripToStorage(tripData) {
  try {
    localStorage.setItem(TRIP_KEY, JSON.stringify(tripData));
  } catch {
    // Storage quota exceeded or restricted mode
  }
}

export function loadOfflineQueue() {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveOfflineQueue(queue) {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  } catch {
    // Ignore storage failures
  }
}