import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Check,
  Flame,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { GOAL_OPTIONS } from '../data/ranksAndBadges';
import type { GoalId, Habit, HabitCompletion, UserProfile } from '../types';
import {
  calculateHabitStreak,
  calculateMomentumStreak,
  getTodayDateStr,
} from '../utils/streaks';

interface TodayViewProps {
  profile: UserProfile;
  habits: Habit[];
  completions: HabitCompletion[];
  onToggleHabit: (habit: Habit) => void;
  onSaveHabit: (habit: Omit<Habit, 'createdAt'> & { createdAt?: number }) => void;
  onDeleteHabit: (habitId: string) => void;
}

const GOAL_LABEL_MAP: Record<GoalId, string> = {
  fitness: 'Fitness',
  study: 'Study',
  sleep: 'Sleep',
  confidence: 'Confidence',
  social: 'Social',
};

const QUICK_IDEA_CHIPS: Array<{ title: string; category: GoalId; durationMin: number }> = [
  { title: 'Study 20 min (phone away)', category: 'study', durationMin: 20 },
  { title: '10 min stretch or pushups', category: 'fitness', durationMin: 10 },
  { title: 'Drink a glass of water', category: 'fitness', durationMin: 2 },
  { title: 'Put phone away before bed', category: 'sleep', durationMin: 5 },
];

export function TodayView({
  profile,
  habits,
  completions,
  onToggleHabit,
  onSaveHabit,
  onDeleteHabit,
}: TodayViewProps) {
  const todayStr = getTodayDateStr();
  const [quickTitle, setQuickTitle] = useState('');
  const [quickTime, setQuickTime] = useState('');
  const [quickMinutes, setQuickMinutes] = useState('10');

  // Optional edit modal for tweaking time/category/XP on an existing habit
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<GoalId>(profile.goals[0] ?? 'study');
  const [durationMin, setDurationMin] = useState<string>('10');
  const [scheduledTime, setScheduledTime] = useState<string>('');
  const [xpReward, setXpReward] = useState<number>(20);
  const [formError, setFormError] = useState('');

  const momentum = calculateMomentumStreak(completions, todayStr);
  const completedTodayCount = habits.filter((h) =>
    completions.some((c) => c.habitId === h.id && c.date === todayStr)
  ).length;
  const totalHabits = habits.length;
  const completionPct =
    totalHabits > 0 ? Math.round((completedTodayCount / totalHabits) * 100) : 0;

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = quickTitle.trim();
    if (!clean) return;
    const parsedMin = Math.max(1, Math.min(180, parseInt(quickMinutes, 10) || 10));
    onSaveHabit({
      id: `hab_custom_${Date.now()}`,
      title: clean,
      category: profile.goals[0] ?? 'confidence',
      durationMin: parsedMin,
      scheduledTime: quickTime || undefined,
      xpReward: 20,
    });
    setQuickTitle('');
    setQuickTime('');
  };

  const handleQuickIdea = (idea: { title: string; category: GoalId; durationMin: number }) => {
    onSaveHabit({
      id: `hab_custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: idea.title,
      category: idea.category,
      durationMin: idea.durationMin,
      xpReward: 20,
    });
  };

  const openEditModal = (habit: Habit) => {
    setEditingHabit(habit);
    setTitle(habit.title);
    setCategory(habit.category);
    setDurationMin(String(habit.durationMin));
    setScheduledTime(habit.scheduledTime ?? '');
    setXpReward(habit.xpReward);
    setFormError('');
    setModalOpen(true);
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setFormError('Give your habit a short, clear title.');
      return;
    }
    const parsedDur = Math.max(1, Math.min(180, parseInt(durationMin, 10) || 10));
    onSaveHabit({
      id: editingHabit ? editingHabit.id : `hab_custom_${Date.now()}`,
      title: cleanTitle,
      category,
      durationMin: parsedDur,
      scheduledTime: scheduledTime || undefined,
      xpReward: Math.max(10, Math.min(60, Number(xpReward) || 20)),
      createdAt: editingHabit?.createdAt,
    });
    setModalOpen(false);
  };

  const formatHabitTime = (hhmm: string) => {
    const [h, m] = hhmm.split(':').map(Number);
    const dt = new Date();
    dt.setHours(h || 0, m || 0, 0, 0);
    return dt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  };

  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (completionPct / 100) * circumference;

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="space-y-6">
      {/* Clean Header Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 bg-[#111622] border border-[#1E2638] rounded-2xl p-5 sm:p-6 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs text-slate-400">
              {new Date().toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'short',
                day: 'numeric',
              })}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-100 mt-0.5 text-balance">
              {greeting}, {profile.name}
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              {totalHabits === 0
                ? 'Type any habit below to build your own simple daily routine.'
                : completedTodayCount === totalHabits
                ? 'All habits checked for today!'
                : 'Check off your routine as you go.'}
            </p>
          </div>

          <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
            <svg className="w-14 h-14 -rotate-90" viewBox="0 0 60 60">
              <circle cx="30" cy="30" r={radius} stroke="#1E2638" strokeWidth="5" fill="none" />
              <circle
                cx="30"
                cy="30"
                r={radius}
                stroke="#10B981"
                strokeWidth="5"
                strokeLinecap="round"
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-300"
              />
            </svg>
            <span className="absolute font-mono tabular-nums text-xs font-bold text-slate-100">
              {completedTodayCount}/{totalHabits}
            </span>
          </div>
        </div>

        {/* Compact Momentum Streak */}
        <div className="lg:col-span-4 bg-[#111622] border border-[#1E2638] rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
              <Flame className="w-4 h-4 text-amber-400" />
              <span>Momentum Streak</span>
            </div>
            <span className="inline-flex items-center gap-1 text-xs text-emerald-400">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Grace Day</span>
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono tabular-nums text-3xl font-bold text-slate-100">
              {momentum.streakDays}
            </span>
            <span className="text-sm text-slate-400">
              {momentum.streakDays === 1 ? 'day' : 'days'}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1.5">
            {momentum.graceUsedRecently
              ? 'Grace day kept your streak safe!'
              : momentum.isFreshStart
              ? 'Fresh start today — XP stays safe.'
              : '1 missed day never breaks your streak.'}
          </p>
        </div>
      </div>

      {/* Simple Inline Routine Builder */}
      <div className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-bold text-slate-100">My Routine</h2>
          <span className="text-xs text-slate-400 tabular-nums">
            {habits.length} {habits.length === 1 ? 'habit' : 'habits'}
          </span>
        </div>

        <form onSubmit={handleQuickAdd} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            maxLength={80}
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
            placeholder="Add a habit to your routine (e.g., Read, Study, Pushups)..."
            className="flex-1 h-12 px-4 rounded-xl bg-[#111622] border border-[#1E2638] text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
          />
          <div className="flex gap-2">
            <input
              type="time"
              aria-label="Start time (optional)"
              title="Optional start time (e.g. 3:00 PM)"
              value={quickTime}
              onChange={(e) => setQuickTime(e.target.value)}
              className="h-12 px-3 rounded-xl bg-[#111622] border border-[#1E2638] font-mono tabular-nums text-xs text-slate-100 focus:outline-none focus:border-sky-400 transition-colors"
            />
            <div className="relative flex items-center">
              <input
                type="number"
                min={1}
                max={180}
                aria-label="Duration in minutes"
                value={quickMinutes}
                onChange={(e) => setQuickMinutes(e.target.value)}
                className="w-20 h-12 pl-3 pr-8 rounded-xl bg-[#111622] border border-[#1E2638] font-mono tabular-nums text-sm text-slate-100 focus:outline-none focus:border-emerald-500 transition-colors"
              />
              <span className="absolute right-2.5 text-xs text-slate-400 pointer-events-none">
                m
              </span>
            </div>
            <button
              type="submit"
              disabled={!quickTitle.trim()}
              className="min-h-[48px] px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:hover:bg-emerald-500 text-[#090C12] text-sm font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Add</span>
            </button>
          </div>
        </form>

        {/* Empty State with optional 1-tap ideas */}
        {habits.length === 0 ? (
          <div className="bg-[#111622] border border-[#1E2638] rounded-2xl p-6 space-y-4">
            <div>
              <p className="text-sm font-semibold text-slate-100">
                Your routine is blank and ready for you
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Type your own habit above, or tap any quick idea below to add it in one click:
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {QUICK_IDEA_CHIPS.map((idea) => (
                <button
                  key={idea.title}
                  type="button"
                  onClick={() => handleQuickIdea(idea)}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#090C12] hover:bg-[#171D2C] border border-[#1E2638] hover:border-emerald-500/40 text-xs font-medium text-slate-200 flex items-center gap-1.5 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{idea.title}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {habits.map((habit) => {
              const streak = calculateHabitStreak(habit.id, completions, todayStr);
              const checked = streak.completedToday;

              return (
                <motion.div
                  key={habit.id}
                  layout
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className={`rounded-2xl border p-4 transition-colors flex items-start justify-between gap-3 ${
                    checked
                      ? 'bg-emerald-500/10 border-emerald-500/40'
                      : 'bg-[#111622] border-[#1E2638] hover:border-slate-600'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onToggleHabit(habit)}
                    aria-pressed={checked}
                    className="flex-1 min-w-0 flex items-start gap-3.5 text-left min-h-[44px]"
                  >
                    <span
                      className={`mt-0.5 w-6 h-6 rounded-lg flex items-center justify-center shrink-0 border transition-colors ${
                        checked
                          ? 'bg-emerald-500 border-emerald-500 text-[#090C12]'
                          : 'bg-[#090C12] border-slate-600 text-transparent'
                      }`}
                    >
                      <Check className="w-4 h-4 stroke-[3]" />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div
                        className={`text-sm sm:text-base font-medium leading-snug ${
                          checked
                            ? 'text-slate-300 line-through decoration-emerald-500/60'
                            : 'text-slate-100'
                        }`}
                      >
                        {habit.title}
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
                        {habit.scheduledTime && (
                          <>
                            <span className="text-sky-400 font-medium tabular-nums">
                              {formatHabitTime(habit.scheduledTime)}
                            </span>
                            <span aria-hidden="true">·</span>
                          </>
                        )}
                        <span>{GOAL_LABEL_MAP[habit.category]}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{habit.durationMin} min</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums text-amber-400 font-medium">
                          +{habit.xpReward} XP
                        </span>
                      </div>

                      <div className="mt-1.5 flex items-center gap-1.5 text-xs">
                        <Flame
                          className={`w-3.5 h-3.5 ${
                            streak.currentStreak > 0 ? 'text-amber-400' : 'text-slate-500'
                          }`}
                        />
                        {streak.currentStreak > 0 ? (
                          <span className="font-medium text-slate-200 tabular-nums">
                            {streak.currentStreak} day streak
                          </span>
                        ) : streak.isFreshStart ? (
                          <span className="text-emerald-400/90 font-medium">
                            Fresh start — past XP saved
                          </span>
                        ) : (
                          <span className="text-slate-400">0 day streak</span>
                        )}
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(habit)}
                      aria-label={`Edit ${habit.title}`}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-100 hover:bg-[#171D2C] transition-colors"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteHabit(habit.id)}
                      aria-label={`Delete ${habit.title}`}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-400 hover:bg-[#171D2C] transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Edit Habit Details Modal */}
      <AnimatePresence>
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-md bg-[#111622] border border-[#1E2638] rounded-t-3xl sm:rounded-2xl p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-slate-100">Edit Habit</h3>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label="Close habit modal"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-100 hover:bg-[#171D2C]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveForm} className="space-y-4">
                <div>
                  <label htmlFor="habit-title" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Habit Title
                  </label>
                  <input
                    id="habit-title"
                    type="text"
                    maxLength={80}
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      setFormError('');
                    }}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#090C12] border border-[#1E2638] text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label htmlFor="habit-cat" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Category
                  </label>
                  <select
                    id="habit-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as GoalId)}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#090C12] border border-[#1E2638] text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
                  >
                    {GOAL_OPTIONS.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="habit-time" className="block text-xs font-medium text-slate-300 mb-1.5">
                      Time (optional)
                    </label>
                    <input
                      id="habit-time"
                      type="time"
                      value={scheduledTime}
                      onChange={(e) => setScheduledTime(e.target.value)}
                      className="w-full h-11 px-2.5 rounded-xl bg-[#090C12] border border-[#1E2638] text-xs font-mono tabular-nums text-slate-100 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label htmlFor="habit-dur" className="block text-xs font-medium text-slate-300 mb-1.5">
                      Minutes
                    </label>
                    <input
                      id="habit-dur"
                      type="number"
                      min={1}
                      max={180}
                      value={durationMin}
                      onChange={(e) => setDurationMin(e.target.value)}
                      className="w-full h-11 px-3 rounded-xl bg-[#090C12] border border-[#1E2638] text-sm font-mono tabular-nums text-slate-100 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label htmlFor="habit-xp" className="block text-xs font-medium text-slate-300 mb-1.5">
                      XP Reward
                    </label>
                    <input
                      id="habit-xp"
                      type="number"
                      min={10}
                      max={60}
                      step={5}
                      value={xpReward}
                      onChange={(e) => setXpReward(Number(e.target.value))}
                      className="w-full h-11 px-3 rounded-xl bg-[#090C12] border border-[#1E2638] text-sm font-mono tabular-nums text-slate-100 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                {formError && <p className="text-xs text-rose-400">{formError}</p>}

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium text-slate-300 hover:bg-[#171D2C]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="min-h-[44px] px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#090C12] text-sm font-semibold"
                  >
                    Save Habit
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
