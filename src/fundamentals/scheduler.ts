import type {
  DailyQueueInfo,
  DailySessionRecord,
  FundamentalRating,
  FundamentalsState,
  FundamentalTopic,
  ItemReviewStats,
} from './types';
import { FUNDAMENTAL_TOPICS } from './catalog';

export const FUNDAMENTALS_STORAGE_KEY = 'logic_sprint_fundamentals_v1';
export const FUNDAMENTALS_SCHEMA_VERSION = 1;

const INTERVAL_LADDER_DAYS = [1, 3, 7, 14, 30, 60] as const;

export function getTodayDateString(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDaysToDateString(dateStr: string, daysToAdd: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + daysToAdd);
  return getTodayDateString(date);
}

export function createInitialFundamentalsState(): FundamentalsState {
  return {
    version: FUNDAMENTALS_SCHEMA_VERSION,
    items: {},
    dailyHistory: {},
    totalReviews: 0,
    streakDays: 0,
    lastActiveDate: undefined,
  };
}

export function loadFundamentalsState(): FundamentalsState {
  try {
    const raw = localStorage.getItem(FUNDAMENTALS_STORAGE_KEY);
    if (!raw) return createInitialFundamentalsState();
    const parsed = JSON.parse(raw) as Partial<FundamentalsState>;
    if (parsed.version !== FUNDAMENTALS_SCHEMA_VERSION || !parsed.items) {
      return createInitialFundamentalsState();
    }
    return {
      version: FUNDAMENTALS_SCHEMA_VERSION,
      items: parsed.items || {},
      dailyHistory: parsed.dailyHistory || {},
      totalReviews: typeof parsed.totalReviews === 'number' ? parsed.totalReviews : 0,
      streakDays: typeof parsed.streakDays === 'number' ? parsed.streakDays : 0,
      lastActiveDate: parsed.lastActiveDate,
    };
  } catch {
    return createInitialFundamentalsState();
  }
}

export function saveFundamentalsState(state: FundamentalsState): void {
  try {
    localStorage.setItem(FUNDAMENTALS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Silently ignore quota errors in restricted sandboxes
  }
}

export function resetFundamentalsState(): FundamentalsState {
  const fresh = createInitialFundamentalsState();
  saveFundamentalsState(fresh);
  return fresh;
}

export function getDailyQueue(
  state: FundamentalsState,
  catalog: readonly FundamentalTopic[] = FUNDAMENTAL_TOPICS,
  targetCount = 5,
  referenceDateStr?: string,
): DailyQueueInfo {
  const today = referenceDateStr || getTodayDateString();

  // Categorize items
  const dueItems: FundamentalTopic[] = [];
  const otherItems: FundamentalTopic[] = [];

  for (const topic of catalog) {
    const itemStats = state.items[topic.id];
    if (!itemStats || itemStats.attempts === 0) {
      // Never reviewed -> Due for first exploration
      dueItems.push(topic);
    } else if (itemStats.nextReviewDate <= today) {
      // Due for spaced review
      dueItems.push(topic);
    } else {
      otherItems.push(topic);
    }
  }

  // Sort due items: prioritize stumbled recently or never seen, then furthest overdue
  dueItems.sort((a, b) => {
    const statA = state.items[a.id];
    const statB = state.items[b.id];

    const attemptsA = statA?.attempts || 0;
    const attemptsB = statB?.attempts || 0;

    // Never seen first
    if (attemptsA === 0 && attemptsB > 0) return -1;
    if (attemptsB === 0 && attemptsA > 0) return 1;

    // Last rating stumbled first
    if (statA?.lastRating === 'stumbled' && statB?.lastRating !== 'stumbled') return -1;
    if (statB?.lastRating === 'stumbled' && statA?.lastRating !== 'stumbled') return 1;

    // Then by nextReviewDate ascending (oldest due first)
    const dateA = statA?.nextReviewDate || today;
    const dateB = statB?.nextReviewDate || today;
    return dateA.localeCompare(dateB);
  });

  // Pick up to targetCount from dueItems, or fill with otherItems if queue is smaller
  const selected: FundamentalTopic[] = [];
  for (const item of dueItems) {
    if (selected.length < targetCount) {
      selected.push(item);
    }
  }

  if (selected.length < targetCount) {
    // Sort other items by smallest interval / earliest nextReviewDate
    otherItems.sort((a, b) => {
      const statA = state.items[a.id];
      const statB = state.items[b.id];
      const dateA = statA?.nextReviewDate || '9999-99-99';
      const dateB = statB?.nextReviewDate || '9999-99-99';
      return dateA.localeCompare(dateB);
    });

    for (const item of otherItems) {
      if (selected.length < targetCount) {
        selected.push(item);
      }
    }
  }

  const estimatedMinutes = Math.max(1, Math.ceil((selected.length * 45) / 60));

  return {
    items: selected,
    totalCount: selected.length,
    dueCount: dueItems.length,
    estimatedMinutes,
  };
}

export function getPendingCountToday(
  state: FundamentalsState,
  catalog: readonly FundamentalTopic[] = FUNDAMENTAL_TOPICS,
  referenceDateStr?: string,
): number {
  const today = referenceDateStr || getTodayDateString();
  let count = 0;
  for (const topic of catalog) {
    const itemStats = state.items[topic.id];
    if (!itemStats || itemStats.attempts === 0 || itemStats.nextReviewDate <= today) {
      count++;
    }
  }
  return count;
}

export function recordReview(
  state: FundamentalsState,
  itemId: string,
  rating: FundamentalRating,
  referenceDateStr?: string,
): FundamentalsState {
  const today = referenceDateStr || getTodayDateString();
  const nowIso = new Date().toISOString();

  const prevStats: ItemReviewStats = state.items[itemId] || {
    itemId,
    attempts: 0,
    sustainedCount: 0,
    stumbledCount: 0,
    intervalDays: 0,
    nextReviewDate: today,
  };

  let newIntervalDays = 1;

  if (rating === 'sustained') {
    const currentInterval = prevStats.intervalDays;
    const currentLadderIdx = INTERVAL_LADDER_DAYS.findIndex((d) => d > currentInterval);
    if (currentLadderIdx === -1) {
      newIntervalDays = 60;
    } else {
      newIntervalDays = INTERVAL_LADDER_DAYS[currentLadderIdx];
    }
  } else {
    // Stumbled: Reset interval to 1 day for prompt reinforcement
    newIntervalDays = 1;
  }

  const nextReviewDate = addDaysToDateString(today, newIntervalDays);

  const updatedItemStats: ItemReviewStats = {
    itemId,
    attempts: prevStats.attempts + 1,
    sustainedCount: prevStats.sustainedCount + (rating === 'sustained' ? 1 : 0),
    stumbledCount: prevStats.stumbledCount + (rating === 'stumbled' ? 1 : 0),
    intervalDays: newIntervalDays,
    lastReviewedAt: nowIso,
    nextReviewDate,
    lastRating: rating,
  };

  // Update daily session records
  const prevSession = state.dailyHistory[today] || {
    date: today,
    completedAt: nowIso,
    totalReviewed: 0,
    sustainedCount: 0,
    stumbledCount: 0,
  };

  const updatedSession: DailySessionRecord = {
    date: today,
    completedAt: nowIso,
    totalReviewed: prevSession.totalReviewed + 1,
    sustainedCount: prevSession.sustainedCount + (rating === 'sustained' ? 1 : 0),
    stumbledCount: prevSession.stumbledCount + (rating === 'stumbled' ? 1 : 0),
  };

  // Streak logic
  let streakDays = state.streakDays;
  if (!state.lastActiveDate) {
    streakDays = 1;
  } else if (state.lastActiveDate !== today) {
    const yesterday = addDaysToDateString(today, -1);
    if (state.lastActiveDate === yesterday) {
      streakDays += 1;
    } else {
      streakDays = 1; // Streak broken
    }
  }

  const nextState: FundamentalsState = {
    ...state,
    version: FUNDAMENTALS_SCHEMA_VERSION,
    items: {
      ...state.items,
      [itemId]: updatedItemStats,
    },
    dailyHistory: {
      ...state.dailyHistory,
      [today]: updatedSession,
    },
    totalReviews: state.totalReviews + 1,
    streakDays,
    lastActiveDate: today,
  };

  saveFundamentalsState(nextState);
  return nextState;
}
