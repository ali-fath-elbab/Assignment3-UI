import { createUuid } from '../utils/helpers';

export const MAX_HISTORY = 30;

function pushHistory(state, nextPresent) {
  return {
    past: [...state.past.slice(-(MAX_HISTORY - 1)), state.present],
    present: nextPresent,
    future: [],
  };
}

export function tripReducer(state, action) {
  const now = new Date().toISOString();
  const { present } = state;

  switch (action.type) {
    case 'HYDRATE':
      return { past: [], present: action.payload, future: [] };

    case 'ROLLBACK':
      return { ...state, present: action.payload };

    case 'UNDO': {
      if (state.past.length === 0) return state;
      const previous = state.past[state.past.length - 1];
      return {
        past: state.past.slice(0, -1),
        present: previous,
        future: [present, ...state.future],
      };
    }

    case 'REDO': {
      if (state.future.length === 0) return state;
      const next = state.future[0];
      return {
        past: [...state.past, present],
        present: next,
        future: state.future.slice(1),
      };
    }

    case 'UPDATE_TRIP_META':
      return pushHistory(state, {
        ...present,
        tripMeta: { ...present.tripMeta, ...action.payload },
      });

    case 'ADD_DAY': {
      const newDay = {
        id: action.payload.id || createUuid(),
        title: action.payload.title || `Day ${present.days.length}: New Leg`,
        archived: false,
        activityIds: [],
        version: 1,
        lastModifiedAt: now,
      };
      return pushHistory(state, { ...present, days: [...present.days, newDay] });
    }

    case 'RENAME_DAY':
      return pushHistory(state, {
        ...present,
        days: present.days.map((d) =>
          d.id === action.payload.dayId
            ? { ...d, title: action.payload.title, version: d.version + 1, lastModifiedAt: now }
            : d
        ),
      });

    case 'ARCHIVE_DAY':
      return pushHistory(state, {
        ...present,
        days: present.days.map((d) =>
          d.id === action.payload.dayId
            ? { ...d, archived: !d.archived, version: d.version + 1, lastModifiedAt: now }
            : d
        ),
      });

    case 'ADD_ACTIVITY': {
      const { dayId, activity } = action.payload;
      const id = activity.id || createUuid();
      const record = {
        ...activity,
        id,
        duration: Number(activity.duration) || 0,
        cost: Number(activity.cost) || 0,
        tags: activity.tags || [],
        version: 1,
        lastModifiedAt: now,
      };
      return pushHistory(state, {
        ...present,
        activities: { ...present.activities, [id]: record },
        days: present.days.map((d) =>
          d.id === dayId
            ? {
                ...d,
                activityIds: [...d.activityIds, id],
                version: d.version + 1,
                lastModifiedAt: now,
              }
            : d
        ),
      });
    }

    case 'UPDATE_ACTIVITY': {
      const existing = present.activities[action.payload.id];
      if (!existing) return state;
      const updated = {
        ...existing,
        ...action.payload,
        duration: Number(action.payload.duration ?? existing.duration),
        cost: Number(action.payload.cost ?? existing.cost),
        version: (action.payload.version ?? existing.version) + 1,
        lastModifiedAt: now,
      };
      return pushHistory(state, {
        ...present,
        activities: { ...present.activities, [updated.id]: updated },
      });
    }

    case 'APPLY_SERVER_ACTIVITY': {
      const serverItem = action.payload;
      return {
        ...state,
        present: {
          ...present,
          activities: { ...present.activities, [serverItem.id]: serverItem },
        },
      };
    }

    case 'DELETE_ACTIVITY': {
      const { activityId, dayId } = action.payload;
      const nextActivities = { ...present.activities };
      delete nextActivities[activityId];
      return pushHistory(state, {
        ...present,
        activities: nextActivities,
        days: present.days.map((d) =>
          d.id === dayId
            ? {
                ...d,
                activityIds: d.activityIds.filter((id) => id !== activityId),
                version: d.version + 1,
                lastModifiedAt: now,
              }
            : d
        ),
      });
    }

    case 'MOVE_ACTIVITY': {
      const { activityId, sourceDayId, targetDayId, targetIndex } = action.payload;
      const nextDays = present.days.map((day) => {
        if (day.id === sourceDayId && sourceDayId === targetDayId) {
          const ids = day.activityIds.filter((id) => id !== activityId);
          const idx = targetIndex >= 0 ? targetIndex : ids.length;
          ids.splice(idx, 0, activityId);
          return { ...day, activityIds: ids, version: day.version + 1, lastModifiedAt: now };
        }
        if (day.id === sourceDayId) {
          return {
            ...day,
            activityIds: day.activityIds.filter((id) => id !== activityId),
            version: day.version + 1,
            lastModifiedAt: now,
          };
        }
        if (day.id === targetDayId) {
          const ids = [...day.activityIds];
          const idx = targetIndex >= 0 ? targetIndex : ids.length;
          ids.splice(idx, 0, activityId);
          return { ...day, activityIds: ids, version: day.version + 1, lastModifiedAt: now };
        }
        return day;
      });
      return pushHistory(state, { ...present, days: nextDays });
    }

    default:
      return state;
  }
}