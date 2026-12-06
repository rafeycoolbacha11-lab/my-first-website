import type { ActivitySession, HabitCompletion } from '../types';

export function formatDateStr(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayDateStr(): string {
  return formatDateStr(new Date());
}

export function addDaysToDateStr(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  return formatDateStr(dt);
}

export function getLastNDates(n: number, todayStr = getTodayDateStr()): string[] {
  const dates: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    dates.push(addDaysToDateStr(todayStr, -i));
  }
  return dates;
}

export function formatShortDayLabel(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { weekday: 'short' });
}

export interface HabitStreakResult {
  currentStreak: number;
  bestStreak: number;
  completedToday: boolean;
  hasPastHistory: boolean;
  isFreshStart: boolean;
}

/**
 * Counts consecutive days a specific habit has been marked complete.
 * If missed today, checks from yesterday so active streaks don't vanish mid-day.
 * Never punishes: if broken, returns currentStreak = 0 with isFreshStart = true while preserving bestStreak.
 */
export function calculateHabitStreak(
  habitId: string,
  completions: HabitCompletion[],
  todayStr = getTodayDateStr()
): HabitStreakResult {
  const habitDates = new Set(
    completions.filter((c) => c.habitId === habitId).map((c) => c.date)
  );

  const completedToday = habitDates.has(todayStr);
  const hasPastHistory = habitDates.size > 0;

  let currentStreak = 0;
  let cursor = completedToday ? todayStr : addDaysToDateStr(todayStr, -1);

  while (habitDates.has(cursor)) {
    currentStreak++;
    cursor = addDaysToDateStr(cursor, -1);
  }

  // Calculate all-time best streak for this habit
  const sortedDates = Array.from(habitDates).sort();
  let bestStreak = 0;
  let run = 0;
  let prevDate: string | null = null;
  for (const dt of sortedDates) {
    if (prevDate && addDaysToDateStr(prevDate, 1) === dt) {
      run++;
    } else {
      run = 1;
    }
    if (run > bestStreak) bestStreak = run;
    prevDate = dt;
  }

  const isFreshStart = hasPastHistory && currentStreak === 0 && !completedToday;

  return {
    currentStreak,
    bestStreak,
    completedToday,
    hasPastHistory,
    isFreshStart,
  };
}

export interface MomentumStreakResult {
  streakDays: number;
  graceUsedRecently: boolean;
  activeToday: boolean;
  isFreshStart: boolean;
  totalActiveDays: number;
}

/**
 * Compassionate Momentum Streak across all habits:
 * Counts consecutive active days with a built-in 1-day Grace Shield.
 * Missing 1 single day does NOT break the streak (graceUsedRecently = true);
 * missing 2+ consecutive days resets gently to a Fresh Start while total XP remains safe.
 */
export function calculateMomentumStreak(
  completions: HabitCompletion[],
  todayStr = getTodayDateStr()
): MomentumStreakResult {
  const activeDates = new Set(completions.map((c) => c.date));
  const activeToday = activeDates.has(todayStr);
  const totalActiveDays = activeDates.size;

  if (totalActiveDays === 0) {
    return {
      streakDays: 0,
      graceUsedRecently: false,
      activeToday: false,
      isFreshStart: false,
      totalActiveDays: 0,
    };
  }

  let streakDays = 0;
  let graceAvailable = 1;
  let graceUsedRecently = false;
  let cursor = activeToday ? todayStr : addDaysToDateStr(todayStr, -1);

  // If neither today nor yesterday was active, check if 2 days ago was active (meaning yesterday was 1 missed day -> grace shield!)
  if (!activeToday && !activeDates.has(cursor)) {
    const twoDaysAgo = addDaysToDateStr(todayStr, -2);
    if (activeDates.has(twoDaysAgo)) {
      graceAvailable = 0;
      graceUsedRecently = true;
      cursor = twoDaysAgo;
    } else {
      return {
        streakDays: 0,
        graceUsedRecently: false,
        activeToday: false,
        isFreshStart: true,
        totalActiveDays,
      };
    }
  }

  // Walk backwards counting active days, allowing at most 1 single-day gap per 7 active days
  let safetyCounter = 0;
  while (safetyCounter < 3650) {
    safetyCounter++;
    if (activeDates.has(cursor)) {
      streakDays++;
      cursor = addDaysToDateStr(cursor, -1);
    } else if (graceAvailable > 0) {
      const dayBeforeGap = addDaysToDateStr(cursor, -1);
      if (activeDates.has(dayBeforeGap)) {
        graceAvailable = 0;
        graceUsedRecently = true;
        cursor = dayBeforeGap;
      } else {
        break;
      }
    } else {
      break;
    }
  }

  return {
    streakDays,
    graceUsedRecently,
    activeToday,
    isFreshStart: streakDays === 0 && totalActiveDays > 0,
    totalActiveDays,
  };
}

export interface DailyProgressPoint {
  date: string;
  label: string;
  habitsCompleted: number;
  xpEarned: number;
}

export function buildSevenDayProgress(
  completions: HabitCompletion[],
  sessions: ActivitySession[],
  todayStr = getTodayDateStr()
): DailyProgressPoint[] {
  const days = getLastNDates(7, todayStr);
  return days.map((date) => {
    const dayCompletions = completions.filter((c) => c.date === date);
    const daySessions = sessions.filter((s) => s.date === date);
    const xpFromHabits = dayCompletions.reduce((sum, c) => sum + c.xpEarned, 0);
    const xpFromSessions = daySessions.reduce((sum, s) => sum + s.xpEarned, 0);
    return {
      date,
      label: formatShortDayLabel(date),
      habitsCompleted: dayCompletions.length,
      xpEarned: xpFromHabits + xpFromSessions,
    };
  });
}
