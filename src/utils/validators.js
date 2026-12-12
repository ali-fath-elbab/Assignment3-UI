export const CATEGORY_OPTIONS = ['Transit', 'Food', 'Sightseeing', 'Hotel'];

export function validateActivity(draft) {
  const errors = {};
  if (!draft.title || !draft.title.trim()) {
    errors.title = 'Activity title is required.';
  }
  const duration = Number(draft.duration);
  if (Number.isNaN(duration) || duration < 0 || duration > 1440) {
    errors.duration = 'Duration must be between 0 and 1440 minutes.';
  }
  const cost = Number(draft.cost);
  if (Number.isNaN(cost) || cost < 0) {
    errors.cost = 'Estimated cost must be 0 or greater.';
  }
  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateDayTitle(title) {
  return Boolean(title && title.trim().length > 0 && title.trim().length <= 80);
}
