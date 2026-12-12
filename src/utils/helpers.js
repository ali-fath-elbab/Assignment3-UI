export const CURRENCY_RATES = {
  'L.E.': { rate: 1, symbol: 'L.E.' },
  USD: { rate: 0.02, symbol: '$' },
  EUR: { rate: 0.0185, symbol: '€' },
};

export const CATEGORY_STYLES = {
  Transit: 'border-l-[#1D4E89] bg-[#EBF3FA] text-[#143A66] dark:bg-[#162C42] dark:text-[#A9CEF5]',
  Food: 'border-l-[#8A4B08] bg-[#FDF3E7] text-[#6E3B06] dark:bg-[#362412] dark:text-[#F4C792]',
  Sightseeing:
    'border-l-[#0F5C5C] bg-[#E7F4F4] text-[#0B4646] dark:bg-[#133232] dark:text-[#8CD6D6]',
  Hotel: 'border-l-[#5B3770] bg-[#F4EEF7] text-[#472859] dark:bg-[#2B1D36] dark:text-[#D9B6EE]',
};

export function createUuid() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function formatDuration(minutes) {
  const safe = Math.max(0, Math.round(Number(minutes) || 0));
  const hrs = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

export function formatCurrency(amountInEgp, currency = 'L.E.') {
  const config = CURRENCY_RATES[currency] || CURRENCY_RATES['L.E.'];
  const converted = (Number(amountInEgp) || 0) * config.rate;
  const formatted = converted.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return currency === 'L.E.' ? `${formatted} L.E.` : `${config.symbol}${formatted}`;
}

export function computeDayRollup(activities) {
  return activities.reduce(
    (acc, item) => {
      acc.totalDuration += Number(item.duration) || 0;
      acc.totalCost += Number(item.cost) || 0;
      return acc;
    },
    { totalDuration: 0, totalCost: 0 }
  );
}

export function filterActivities(activities, searchQuery, selectedTags) {
  const query = searchQuery.trim().toLowerCase();
  return activities.filter((item) => {
    const matchesQuery =
      !query ||
      item.title.toLowerCase().includes(query) ||
      (item.notes || '').toLowerCase().includes(query);
    const matchesTags =
      selectedTags.length === 0 ||
      selectedTags.every((tag) => (item.tags || []).includes(tag));
    return matchesQuery && matchesTags;
  });
}

export function trapFocusKeyDown(event, container, onClose) {
  if (event.key === 'Escape') {
    event.preventDefault();
    onClose();
    return;
  }
  if (event.key !== 'Tab' || !container) return;
  const focusables = container.querySelectorAll(
    'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
  );
  if (focusables.length === 0) return;
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

export function createInitialTrip() {
  const now = new Date().toISOString();
  const unscheduledId = createUuid();
  const day1Id = createUuid();
  const day2Id = createUuid();
  const a1 = createUuid();
  const a2 = createUuid();
  const a3 = createUuid();
  const a4 = createUuid();

  return {
    tripMeta: {
      id: createUuid(),
      title: 'Cairo & Luxor Rail Itinerary',
      budget: 18500,
    },
    days: [
      {
        id: unscheduledId,
        title: 'Unscheduled Ideas',
        archived: false,
        activityIds: [a1],
        version: 1,
        lastModifiedAt: now,
      },
      {
        id: day1Id,
        title: 'Day 1: Arrival & Old Cairo',
        archived: false,
        activityIds: [a2, a3],
        version: 1,
        lastModifiedAt: now,
      },
      {
        id: day2Id,
        title: 'Day 2: Museums & Nile Crossing',
        archived: false,
        activityIds: [a4],
        version: 1,
        lastModifiedAt: now,
      },
    ],
    activities: {
      [a1]: {
        id: a1,
        title: 'Al-Muizz Street Evening Walk',
        notes: 'Start at Bab al-Futuh before dusk for lantern-lit facades.',
        duration: 120,
        cost: 250,
        tags: ['Sightseeing'],
        version: 1,
        lastModifiedAt: now,
      },
      [a2]: {
        id: a2,
        title: 'Check-in at Zamalek Boutique Hotel',
        notes: 'Drop bags and confirm early sleeper train transfer.',
        duration: 60,
        cost: 4200,
        tags: ['Hotel', 'Transit'],
        version: 1,
        lastModifiedAt: now,
      },
      [a3]: {
        id: a3,
        title: 'Koshary Lunch in Downtown',
        notes: 'Quick local lunch near Talaat Harb Square.',
        duration: 75,
        cost: 320,
        tags: ['Food'],
        version: 1,
        lastModifiedAt: now,
      },
      [a4]: {
        id: a4,
        title: 'Grand Egyptian Museum Guided Tour',
        notes: 'Pre-booked morning slot; allow buffer for security.',
        duration: 240,
        cost: 1450,
        tags: ['Sightseeing'],
        version: 1,
        lastModifiedAt: now,
      },
    },
  };
}

export function generateSeedTrip(count = 520) {
  const base = createInitialTrip();
  const now = new Date().toISOString();
  const sampleTitles = [
    'Morning Espresso & Bakery Stop',
    'Regional Rail Transfer',
    'Historic Citadel Walk',
    'Local Spice Market Visit',
    'River Ferry Crossing',
    'Archaeological Wing Tour',
    'Courtyard Dinner Reservation',
    'Hotel Luggage Check',
  ];
  const tagPool = ['Transit', 'Food', 'Sightseeing', 'Hotel'];

  for (let i = 3; i <= 6; i += 1) {
    base.days.push({
      id: createUuid(),
      title: `Day ${i}: Extended Route Leg ${i}`,
      archived: false,
      activityIds: [],
      version: 1,
      lastModifiedAt: now,
    });
  }

  for (let i = 0; i < count; i += 1) {
    const id = createUuid();
    const dayIndex = i % base.days.length;
    const primaryTag = tagPool[i % tagPool.length];
    base.activities[id] = {
      id,
      title: `${sampleTitles[i % sampleTitles.length]} #${i + 1}`,
      notes: `Scheduled stop ${i + 1} with confirmed local timing.`,
      duration: 30 + (i % 5) * 30,
      cost: 120 + (i % 8) * 95,
      tags: [primaryTag],
      version: 1,
      lastModifiedAt: now,
    };
    base.days[dayIndex].activityIds.push(id);
  }

  return base;
}