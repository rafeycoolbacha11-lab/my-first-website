import { Award, CheckCircle2, Flame, Lock, ShieldCheck, Trophy } from 'lucide-react';
import {
  BADGE_DEFINITIONS,
  RANK_LADDER,
  evaluateUnlockedBadges,
  getLevelProgress,
  getNextRank,
  getRankForXp,
} from '../data/ranksAndBadges';
import type {
  ActivitySession,
  Habit,
  HabitCompletion,
  JournalEntry,
  UserProfile,
} from '../types';
import {
  buildSevenDayProgress,
  calculateHabitStreak,
  calculateMomentumStreak,
  getTodayDateStr,
} from '../utils/streaks';
import { RankCrest } from './RankCrest';

interface ProgressViewProps {
  profile: UserProfile;
  habits: Habit[];
  completions: HabitCompletion[];
  sessions: ActivitySession[];
  journal: JournalEntry[];
}

export function ProgressView({
  profile,
  habits,
  completions,
  sessions,
  journal,
}: ProgressViewProps) {
  const todayStr = getTodayDateStr();
  const currentRank = getRankForXp(profile.totalXp);
  const nextRank = getNextRank(profile.totalXp);
  const levelInfo = getLevelProgress(profile.totalXp);
  const momentum = calculateMomentumStreak(completions, todayStr);
  const sevenDayData = buildSevenDayProgress(completions, sessions, todayStr);

  const maxHabitStreak = habits.reduce((max, h) => {
    const s = calculateHabitStreak(h.id, completions, todayStr);
    return Math.max(max, s.bestStreak);
  }, 0);

  const unlockedBadgeIds = evaluateUnlockedBadges({
    profile,
    completions,
    sessions,
    journal,
    maxHabitStreak,
    momentumStreak: momentum.streakDays,
  });

  const xpNeededForNextRank = nextRank ? Math.max(0, nextRank.minXp - profile.totalXp) : 0;
  const rankProgressPct = nextRank
    ? Math.min(
        100,
        Math.round(
          ((profile.totalXp - currentRank.minXp) /
            Math.max(1, nextRank.minXp - currentRank.minXp)) *
            100
        )
      )
    : 100;

  const maxDayXp = Math.max(60, ...sevenDayData.map((d) => d.xpEarned));

  return (
    <div className="space-y-6">
      {/* Top Rank + 7-Day Chart Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Current Rank & Level Card */}
        <div className="lg:col-span-5 bg-[#111622] border border-[#1E2638] rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-[#090C12] border border-[#1E2638] flex items-center justify-center shrink-0">
                <RankCrest tier={currentRank} size={46} />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-400">
                  Level <span className="font-mono tabular-nums text-slate-200">{levelInfo.level}</span>
                  {' · '}
                  <span className="font-mono tabular-nums text-amber-400">{profile.totalXp} XP</span>
                </p>
                <h1 className="text-2xl font-bold text-slate-100 mt-0.5 truncate">
                  {currentRank.name}
                </h1>
                <p className="text-xs text-slate-400 mt-1">{currentRank.tagline}</p>
              </div>
            </div>

            {/* Next Rank Progress */}
            <div className="mt-6 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300 font-medium">
                  {nextRank ? `Next: ${nextRank.name}` : 'Highest Rank Reached'}
                </span>
                <span className="font-mono tabular-nums text-slate-400">
                  {nextRank ? `${xpNeededForNextRank} XP to go` : 'Max Rank'}
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-[#090C12] overflow-hidden border border-[#1E2638]">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${rankProgressPct}%` }}
                />
              </div>
            </div>

            {/* Level Bar */}
            <div className="mt-4 space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Level {levelInfo.level} Progress</span>
                <span className="font-mono tabular-nums">
                  {levelInfo.xpIntoLevel} / {levelInfo.xpForNextLevel} XP
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#090C12] overflow-hidden">
                <div
                  className="h-full rounded-full bg-amber-400 transition-all duration-300"
                  style={{ width: `${levelInfo.percent}%` }}
                />
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-[#1E2638] grid grid-cols-3 gap-2 text-center">
            <div>
              <div className="font-mono tabular-nums text-lg font-bold text-slate-100">
                {completions.length}
              </div>
              <div className="text-[11px] text-slate-400">Habits Done</div>
            </div>
            <div>
              <div className="font-mono tabular-nums text-lg font-bold text-slate-100">
                {sessions.length}
              </div>
              <div className="text-[11px] text-slate-400">Focus Sessions</div>
            </div>
            <div>
              <div className="font-mono tabular-nums text-lg font-bold text-slate-100">
                {momentum.streakDays}d
              </div>
              <div className="text-[11px] text-slate-400">Momentum</div>
            </div>
          </div>
        </div>

        {/* 7-Day Progress Chart */}
        <div className="lg:col-span-7 bg-[#111622] border border-[#1E2638] rounded-2xl p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-start justify-between gap-2 mb-6">
            <div>
              <h2 className="text-lg font-bold text-slate-100">7-Day Progress</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Daily XP earned from habits, study sessions, workouts, and focus locks
              </p>
            </div>
            <div className="text-right">
              <div className="font-mono tabular-nums text-lg font-bold text-emerald-400">
                {sevenDayData.reduce((s, d) => s + d.xpEarned, 0)} XP
              </div>
              <div className="text-[11px] text-slate-400">Last 7 days</div>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 sm:gap-3 items-end h-44 pt-4">
            {sevenDayData.map((day) => {
              const heightPct = day.xpEarned > 0 ? Math.max(10, Math.round((day.xpEarned / maxDayXp) * 100)) : 4;
              const isToday = day.date === todayStr;
              return (
                <div key={day.date} className="flex flex-col items-center h-full justify-end gap-2">
                  <span className="font-mono tabular-nums text-[11px] text-slate-400">
                    {day.xpEarned > 0 ? day.xpEarned : ''}
                  </span>
                  <div className="w-full max-w-[36px] flex-1 flex items-end justify-center bg-[#090C12] rounded-xl p-1 border border-[#1E2638]">
                    <div
                      className={`w-full rounded-lg transition-all duration-300 ${
                        day.xpEarned === 0
                          ? 'bg-slate-800/60'
                          : isToday
                          ? 'bg-emerald-400'
                          : 'bg-emerald-500/75'
                      }`}
                      style={{ height: `${heightPct}%` }}
                      title={`${day.label}: ${day.xpEarned} XP, ${day.habitsCompleted} habits`}
                    />
                  </div>
                  <div className="text-center">
                    <div
                      className={`text-xs font-medium ${
                        isToday ? 'text-emerald-400' : 'text-slate-400'
                      }`}
                    >
                      {day.label}
                    </div>
                    <div className="font-mono tabular-nums text-[10px] text-slate-500">
                      {day.habitsCompleted}h
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-4 pt-4 border-t border-[#1E2638] flex items-center justify-between text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Missed days never erase your earned XP</span>
            </span>
            <span className="font-mono tabular-nums">
              {sevenDayData.reduce((s, d) => s + d.habitsCompleted, 0)} habits this week
            </span>
          </div>
        </div>
      </div>

      {/* Rank Ladder + Unlockable Badges */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Full 7-Tier Rank Ladder Card */}
        <div className="lg:col-span-6 bg-[#111622] border border-[#1E2638] rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-100">Rank Ladder</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                7 tiers unlocked steadily through daily effort
              </p>
            </div>
            <Trophy className="w-5 h-5 text-amber-400" />
          </div>

          <div className="divide-y divide-[#1E2638]">
            {RANK_LADDER.map((tier) => {
              const unlocked = profile.totalXp >= tier.minXp;
              const isCurrent = tier.index === currentRank.index;
              return (
                <div
                  key={tier.id}
                  className={`py-3 flex items-center justify-between gap-3 ${
                    isCurrent ? 'bg-emerald-500/5 -mx-3 px-3 rounded-xl' : ''
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`shrink-0 ${unlocked ? 'opacity-100' : 'opacity-40 grayscale'}`}>
                      <RankCrest tier={tier} size={36} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-sm font-semibold truncate ${
                            unlocked ? 'text-slate-100' : 'text-slate-400'
                          }`}
                        >
                          {tier.name}
                        </span>
                        {isCurrent && (
                          <span className="text-xs font-medium text-emerald-400">
                            · Current
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 truncate">{tier.tagline}</p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="font-mono tabular-nums text-xs font-semibold text-slate-300">
                      {tier.minXp} XP
                    </span>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {unlocked ? 'Unlocked' : 'Locked'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Unlockable Badges */}
        <div className="lg:col-span-6 bg-[#111622] border border-[#1E2638] rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-100">Unlockable Badges</h2>
              <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                {unlockedBadgeIds.length} of {BADGE_DEFINITIONS.length} earned
              </p>
            </div>
            <Award className="w-5 h-5 text-emerald-400" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {BADGE_DEFINITIONS.map((badge) => {
              const earned = unlockedBadgeIds.includes(badge.id);
              return (
                <div
                  key={badge.id}
                  className={`p-3.5 rounded-xl border transition-colors ${
                    earned
                      ? 'bg-[#171D2C] border-emerald-500/40'
                      : 'bg-[#090C12] border-[#1E2638] opacity-70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                        earned
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : 'bg-[#111622] text-slate-500'
                      }`}
                    >
                      {earned ? (
                        badge.category === 'streak' ? (
                          <Flame className="w-4 h-4" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4" />
                        )
                      ) : (
                        <Lock className="w-4 h-4" />
                      )}
                    </div>
                    <span className="text-[11px] font-medium text-slate-400">
                      {earned ? 'Earned' : 'Locked'}
                    </span>
                  </div>
                  <div className="mt-2.5">
                    <div className="text-sm font-semibold text-slate-100">{badge.name}</div>
                    <div className="text-xs text-slate-400 mt-0.5 leading-snug">
                      {badge.description}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
