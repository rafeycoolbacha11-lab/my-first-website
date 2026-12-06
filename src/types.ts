export type GoalId = 'fitness' | 'study' | 'sleep' | 'confidence' | 'social';

export type FreeTimeOption = 15 | 30 | 45 | 60;

export type MoodId = 'energized' | 'calm' | 'okay' | 'tired' | 'stressed';

export type NavTab = 'today' | 'progress' | 'tools' | 'journal' | 'coach';

export interface UserProfile {
  id: 'user';
  name: string;
  goals: GoalId[];
  freeTimeMinutes: FreeTimeOption;
  onboarded: boolean;
  totalXp: number;
  highestRankIndex: number;
  highestLevel: number;
  createdAt: number;
  updatedAt: number;
}

export interface Habit {
  id: string;
  title: string;
  category: GoalId;
  durationMin: number;
  scheduledTime?: string; // HH:MM (24h)
  xpReward: number;
  createdAt: number;
}

export interface HabitCompletion {
  id: string; // `${habitId}_${date}`
  habitId: string;
  date: string; // YYYY-MM-DD
  completedAt: number;
  xpEarned: number;
}

export interface ActivitySession {
  id: string;
  type: 'study' | 'workout' | 'focus';
  label: string;
  durationMin: number;
  xpEarned: number;
  date: string; // YYYY-MM-DD
  completedAt: number;
}

export interface FocusLockState {
  id: 'active';
  active: boolean;
  blockedApps: string[];
  customApps: string[];
  strictMode: boolean;
  muteNotifications: boolean;
  fullscreenOnStart: boolean;
  scheduledStartAt: number | null;
  startedAt: number | null;
  endsAt: number | null;
  durationSeconds: number;
}

export interface JournalEntry {
  id: string;
  date: string; // YYYY-MM-DD
  mood: MoodId;
  win: string;
  note: string;
  xpEarned: number;
  createdAt: number;
  updatedAt: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

export interface RankTier {
  index: number;
  id: string;
  name: string;
  minXp: number;
  accentHex: string;
  secondaryHex: string;
  tagline: string;
}

export interface BadgeDefinition {
  id: string;
  name: string;
  description: string;
  category: 'streak' | 'focus' | 'movement' | 'mindset';
}

export interface WorkoutStep {
  title: string;
  phase: 'Warm-Up' | 'Main Move' | 'Cool-Down';
  durationSec: number;
  instruction: string;
}

export interface WorkoutRoutine {
  id: string;
  title: string;
  level: string;
  totalMinutes: number;
  xpReward: number;
  focusArea: string;
  steps: WorkoutStep[];
}

export interface CelebrationEvent {
  type: 'rank' | 'level';
  newLevel: number;
  rank: RankTier;
  totalXp: number;
}
