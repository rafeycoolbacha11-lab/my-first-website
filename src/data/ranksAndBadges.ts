import type {
  ActivitySession,
  BadgeDefinition,
  FreeTimeOption,
  GoalId,
  Habit,
  HabitCompletion,
  JournalEntry,
  RankTier,
  UserProfile,
} from '../types';

export const GOAL_OPTIONS: Array<{
  id: GoalId;
  label: string;
  shortDesc: string;
}> = [
  { id: 'fitness', label: 'Fitness & Energy', shortDesc: 'Short bodyweight moves and active breaks' },
  { id: 'study', label: 'Study & Focus', shortDesc: 'Steady homework blocks without burnout' },
  { id: 'sleep', label: 'Better Sleep', shortDesc: 'Calmer wind-down and consistent rest' },
  { id: 'confidence', label: 'Confidence', shortDesc: 'Small daily promises you keep to yourself' },
  { id: 'social', label: 'Social Skills', shortDesc: 'Real check-ins with friends and family' },
];

export const FREE_TIME_OPTIONS: Array<{
  value: FreeTimeOption;
  label: string;
  desc: string;
}> = [
  { value: 15, label: '15 min', desc: 'Micro habits that fit any busy school day' },
  { value: 30, label: '30 min', desc: 'Balanced daily routine with quick wins' },
  { value: 45, label: '45 min', desc: 'Room for deeper focus and movement' },
  { value: 60, label: '60+ min', desc: 'Full study, movement, and recharge flow' },
];

export const RANK_LADDER: RankTier[] = [
  {
    index: 0,
    id: 'bronze-spark',
    name: 'Bronze Spark',
    minXp: 0,
    accentHex: '#CD7F32',
    secondaryHex: '#92400E',
    tagline: 'Every streak begins with one small step.',
  },
  {
    index: 1,
    id: 'silver-strider',
    name: 'Silver Strider',
    minXp: 200,
    accentHex: '#CBD5E1',
    secondaryHex: '#64748B',
    tagline: 'Finding your daily rhythm and showing up.',
  },
  {
    index: 2,
    id: 'gold-pathfinder',
    name: 'Gold Pathfinder',
    minXp: 500,
    accentHex: '#FBBF24',
    secondaryHex: '#B45309',
    tagline: 'Turning good intentions into steady habits.',
  },
  {
    index: 3,
    id: 'emerald-vanguard',
    name: 'Emerald Vanguard',
    minXp: 950,
    accentHex: '#34D399',
    secondaryHex: '#047857',
    tagline: 'Calm focus and resilient momentum.',
  },
  {
    index: 4,
    id: 'diamond-catalyst',
    name: 'Diamond Catalyst',
    minXp: 1550,
    accentHex: '#38BDF8',
    secondaryHex: '#0369A1',
    tagline: 'Consistent effort that lifts everything around you.',
  },
  {
    index: 5,
    id: 'obsidian-master',
    name: 'Obsidian Master',
    minXp: 2350,
    accentHex: '#A78BFA',
    secondaryHex: '#5B21B6',
    tagline: 'Deep self-discipline without harshness.',
  },
  {
    index: 6,
    id: 'celestial-legend',
    name: 'Celestial Legend',
    minXp: 3400,
    accentHex: '#FDE047',
    secondaryHex: '#EA580C',
    tagline: 'Leading your own path with quiet mastery.',
  },
];

export function getRankForXp(xp: number): RankTier {
  let current = RANK_LADDER[0];
  for (const tier of RANK_LADDER) {
    if (xp >= tier.minXp) {
      current = tier;
    }
  }
  return current;
}

export function getNextRank(xp: number): RankTier | null {
  const current = getRankForXp(xp);
  const next = RANK_LADDER[current.index + 1];
  return next ?? null;
}

export function getLevelFromXp(xp: number): number {
  return Math.floor(Math.max(0, xp) / 100) + 1;
}

export function getLevelProgress(xp: number): {
  level: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  percent: number;
} {
  const safeXp = Math.max(0, xp);
  const level = getLevelFromXp(safeXp);
  const xpIntoLevel = safeXp % 100;
  return {
    level,
    xpIntoLevel,
    xpForNextLevel: 100,
    percent: xpIntoLevel,
  };
}

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    id: 'first-step',
    name: 'First Spark',
    description: 'Complete your very first daily habit.',
    category: 'streak',
  },
  {
    id: 'three-day-flow',
    name: '3-Day Rhythm',
    description: 'Reach a 3-day streak on any habit.',
    category: 'streak',
  },
  {
    id: 'seven-day-steady',
    name: 'Week Warrior',
    description: 'Build a 7-day momentum streak.',
    category: 'streak',
  },
  {
    id: 'deep-scholar',
    name: 'Focus Scholar',
    description: 'Finish a Study Timer session.',
    category: 'focus',
  },
  {
    id: 'active-mover',
    name: 'Bodyweight Mover',
    description: 'Complete a guided workout routine.',
    category: 'movement',
  },
  {
    id: 'lock-guardian',
    name: 'Distraction Shield',
    description: 'Complete a Focus Lock session.',
    category: 'focus',
  },
  {
    id: 'mindful-scribe',
    name: 'Win Collector',
    description: 'Save 3 daily journal check-ins.',
    category: 'mindset',
  },
  {
    id: 'silver-climb',
    name: 'Rank Climber',
    description: 'Reach Silver Strider rank (200 XP).',
    category: 'streak',
  },
];

export function evaluateUnlockedBadges(params: {
  profile: UserProfile;
  completions: HabitCompletion[];
  sessions: ActivitySession[];
  journal: JournalEntry[];
  maxHabitStreak: number;
  momentumStreak: number;
}): string[] {
  const { profile, completions, sessions, journal, maxHabitStreak, momentumStreak } = params;
  const unlocked = new Set<string>();

  if (completions.length >= 1) unlocked.add('first-step');
  if (maxHabitStreak >= 3) unlocked.add('three-day-flow');
  if (momentumStreak >= 7) unlocked.add('seven-day-steady');
  if (sessions.some((s) => s.type === 'study')) unlocked.add('deep-scholar');
  if (sessions.some((s) => s.type === 'workout')) unlocked.add('active-mover');
  if (sessions.some((s) => s.type === 'focus')) unlocked.add('lock-guardian');
  if (journal.length >= 3) unlocked.add('mindful-scribe');
  if (profile.totalXp >= 200) unlocked.add('silver-climb');

  return Array.from(unlocked);
}

const HABIT_POOL: Record<GoalId, Array<{ title: string; baseDuration: number; xp: number }>> = {
  fitness: [
    { title: '10-minute bodyweight stretch or pushups', baseDuration: 10, xp: 25 },
    { title: 'Step outside for a brisk 10-minute walk', baseDuration: 10, xp: 20 },
    { title: 'Drink a full glass of water after waking up', baseDuration: 2, xp: 15 },
  ],
  study: [
    { title: 'One focused homework block (phone away)', baseDuration: 20, xp: 30 },
    { title: 'Review class notes and highlight 3 key ideas', baseDuration: 10, xp: 20 },
    { title: 'Pack school bag and tomorrow’s checklist', baseDuration: 5, xp: 15 },
  ],
  sleep: [
    { title: 'Park phone across the room 30 min before bed', baseDuration: 5, xp: 25 },
    { title: 'Dim lights and read or stretch for 10 minutes', baseDuration: 10, xp: 20 },
    { title: 'Skip caffeine after 3 PM', baseDuration: 2, xp: 15 },
  ],
  confidence: [
    { title: 'Write down one thing you handled well today', baseDuration: 5, xp: 20 },
    { title: 'Tackle your smallest avoided task first', baseDuration: 10, xp: 25 },
    { title: 'Stand tall and take 5 slow breaths before class', baseDuration: 3, xp: 15 },
  ],
  social: [
    { title: 'Send a genuine check-in text to a friend', baseDuration: 3, xp: 20 },
    { title: 'Ask someone one curious question today', baseDuration: 5, xp: 20 },
    { title: 'Eat one meal screen-free with family or friends', baseDuration: 15, xp: 25 },
  ],
};

export function generateStarterHabits(
  goals: GoalId[],
  freeTimeMinutes: FreeTimeOption
): Habit[] {
  const activeGoals: GoalId[] = goals.length > 0 ? goals : ['study', 'fitness', 'sleep'];
  const targetCount = freeTimeMinutes <= 15 ? 4 : freeTimeMinutes <= 30 ? 5 : 6;
  const now = Date.now();
  const picked: Habit[] = [];

  // First pass: pick top habit from each chosen goal
  for (const goal of activeGoals) {
    if (picked.length >= targetCount) break;
    const candidate = HABIT_POOL[goal][0];
    const scaledDuration =
      freeTimeMinutes === 15 ? Math.min(candidate.baseDuration, 5) : candidate.baseDuration;
    picked.push({
      id: `hab_${goal}_0_${now}_${picked.length}`,
      title: candidate.title,
      category: goal,
      durationMin: scaledDuration,
      xpReward: candidate.xp,
      createdAt: now + picked.length,
    });
  }

  // Second & third pass: fill up to targetCount (4-6 habits) across chosen goals
  let poolIndex = 1;
  while (picked.length < targetCount && poolIndex < 3) {
    for (const goal of activeGoals) {
      if (picked.length >= targetCount) break;
      const candidate = HABIT_POOL[goal][poolIndex];
      if (!candidate) continue;
      const scaledDuration =
        freeTimeMinutes === 15 ? Math.min(candidate.baseDuration, 5) : candidate.baseDuration;
      picked.push({
        id: `hab_${goal}_${poolIndex}_${now}_${picked.length}`,
        title: candidate.title,
        category: goal,
        durationMin: scaledDuration,
        xpReward: candidate.xp,
        createdAt: now + picked.length,
      });
    }
    poolIndex++;
  }

  // Fallback if only 1 goal was chosen (3 items in its pool -> add complementary confidence/sleep micro-habits)
  const fallbackGoals: GoalId[] = ['confidence', 'sleep', 'study'];
  for (const fg of fallbackGoals) {
    if (picked.length >= 4) break;
    if (!activeGoals.includes(fg)) {
      const candidate = HABIT_POOL[fg][0];
      picked.push({
        id: `hab_${fg}_fb_${now}_${picked.length}`,
        title: candidate.title,
        category: fg,
        durationMin: freeTimeMinutes === 15 ? Math.min(candidate.baseDuration, 5) : candidate.baseDuration,
        xpReward: candidate.xp,
        createdAt: now + picked.length,
      });
    }
  }

  return picked;
}
