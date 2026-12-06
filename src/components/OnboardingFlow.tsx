import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Check, ChevronDown, ChevronUp, LogOut, X } from 'lucide-react';
import { FREE_TIME_OPTIONS, GOAL_OPTIONS } from '../data/ranksAndBadges';
import type { FreeTimeOption, GoalId, UserProfile } from '../types';

interface OnboardingFlowProps {
  initialProfile: UserProfile;
  isEditing: boolean;
  onComplete: (params: {
    name: string;
    goals: GoalId[];
    freeTimeMinutes: FreeTimeOption;
    regenerateHabits: boolean;
  }) => void;
  onClose?: () => void;
  onSignOut?: () => void;
}

export function OnboardingFlow({
  initialProfile,
  isEditing,
  onComplete,
  onClose,
  onSignOut,
}: OnboardingFlowProps) {
  const [name, setName] = useState(initialProfile.name || '');
  const [goals, setGoals] = useState<GoalId[]>(
    initialProfile.goals.length > 0 ? initialProfile.goals : ['study', 'fitness']
  );
  const [freeTimeMinutes, setFreeTimeMinutes] = useState<FreeTimeOption>(
    initialProfile.freeTimeMinutes || 30
  );
  const [showStarterOptions, setShowStarterOptions] = useState(isEditing);
  const [regenerateHabits, setRegenerateHabits] = useState(false);
  const [error, setError] = useState('');

  const toggleGoal = (goalId: GoalId) => {
    setError('');
    setGoals((prev) =>
      prev.includes(goalId) ? prev.filter((g) => g !== goalId) : [...prev, goalId]
    );
  };

  const handleSubmit = (e: React.FormEvent, useStarterHabits?: boolean) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Enter your name to continue.');
      return;
    }

    const shouldGenerate =
      typeof useStarterHabits === 'boolean' ? useStarterHabits : regenerateHabits;

    if (shouldGenerate && goals.length === 0) {
      setError('Pick at least one goal for starter habits, or start with your own routine.');
      return;
    }

    onComplete({
      name: trimmedName,
      goals: goals.length > 0 ? goals : ['study'],
      freeTimeMinutes,
      regenerateHabits: shouldGenerate,
    });
  };

  return (
    <div
      className={
        isEditing
          ? 'fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-6'
          : 'min-h-screen bg-[#090C12] text-[#F1F5F9] flex items-center justify-center px-4 py-8'
      }
    >
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className={`w-full max-w-lg bg-[#111622] border border-[#1E2638] ${
          isEditing ? 'rounded-t-3xl sm:rounded-2xl max-h-[90vh] overflow-y-auto' : 'rounded-2xl'
        } p-6 sm:p-8`}
      >
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-medium text-emerald-400 mb-1">
              {isEditing ? 'Profile Settings' : 'LevelUp Daily'}
            </p>
            <h1 className="text-2xl font-bold text-slate-100 text-balance">
              {isEditing ? 'Edit your profile' : 'Sign in & build your routine'}
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              {isEditing
                ? 'Everything stays saved locally on this device.'
                : 'No password or sign-up wall. Enter your name and jump straight in.'}
            </p>
          </div>
          {isEditing && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close profile editor"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-100 hover:bg-[#171D2C] transition-colors shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <form onSubmit={(e) => handleSubmit(e)} className="space-y-5">
          {/* Simple Name Input */}
          <div>
            <label htmlFor="onboarding-name" className="block text-sm font-medium text-slate-200 mb-2">
              Your name
            </label>
            <input
              id="onboarding-name"
              type="text"
              maxLength={32}
              autoFocus={!isEditing}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              placeholder="Type your name..."
              className="w-full h-12 px-4 rounded-xl bg-[#090C12] border border-[#1E2638] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
            />
          </div>

          {error && (
            <p className="text-sm text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-xl px-4 py-2.5">
              {error}
            </p>
          )}

          {!isEditing && (
            <button
              type="button"
              onClick={(e) => handleSubmit(e, false)}
              className="w-full min-h-[48px] px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#090C12] font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <span>Continue & Make My Own Routine</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}

          {/* Optional Starter Ideas Toggle */}
          {!isEditing && (
            <div className="pt-2 border-t border-[#1E2638]">
              <button
                type="button"
                onClick={() => setShowStarterOptions((s) => !s)}
                className="w-full min-h-[40px] flex items-center justify-between text-xs font-medium text-slate-400 hover:text-slate-200 transition-colors"
              >
                <span>Or get starter habit ideas (optional)</span>
                {showStarterOptions ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
            </div>
          )}

          {showStarterOptions && (
            <div className="space-y-4 pt-1">
              <div>
                <span className="block text-xs font-medium text-slate-300 mb-2">
                  Focus goals
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {GOAL_OPTIONS.map((goal) => {
                    const selected = goals.includes(goal.id);
                    return (
                      <button
                        key={goal.id}
                        type="button"
                        onClick={() => toggleGoal(goal.id)}
                        aria-pressed={selected}
                        className={`min-h-[44px] text-left px-3.5 py-2.5 rounded-xl border transition-colors flex items-center justify-between gap-2 ${
                          selected
                            ? 'bg-emerald-500/10 border-emerald-500/60 text-slate-100'
                            : 'bg-[#090C12] border-[#1E2638] text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <span className="text-xs font-semibold">{goal.label}</span>
                        <span
                          className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                            selected
                              ? 'bg-emerald-500 border-emerald-500 text-[#090C12]'
                              : 'border-slate-600'
                          }`}
                        >
                          {selected && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-300 mb-2">
                  Daily free time
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {FREE_TIME_OPTIONS.map((opt) => {
                    const selected = freeTimeMinutes === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setFreeTimeMinutes(opt.value)}
                        aria-pressed={selected}
                        className={`min-h-[44px] px-2 py-2 rounded-xl border text-center transition-colors ${
                          selected
                            ? 'bg-emerald-500/10 border-emerald-500/60 text-slate-100'
                            : 'bg-[#090C12] border-[#1E2638] text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <div className="font-mono tabular-nums text-xs font-semibold">
                          {opt.label}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {!isEditing && (
                <button
                  type="button"
                  onClick={(e) => handleSubmit(e, true)}
                  className="w-full min-h-[44px] px-5 py-2.5 rounded-xl bg-[#171D2C] hover:bg-[#1E2638] border border-[#263047] text-slate-100 text-xs font-semibold transition-colors"
                >
                  Create Starter Routine From Goals
                </button>
              )}

              {isEditing && (
                <label className="flex items-start gap-3 p-3 rounded-xl bg-[#090C12] border border-[#1E2638] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={regenerateHabits}
                    onChange={(e) => setRegenerateHabits(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-600 accent-emerald-500"
                  />
                  <div>
                    <div className="text-xs font-medium text-slate-200">
                      Replace current routine with starter habits from these goals
                    </div>
                  </div>
                </label>
              )}
            </div>
          )}

          {isEditing && (
            <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#1E2638]">
              {onSignOut ? (
                <button
                  type="button"
                  onClick={onSignOut}
                  className="min-h-[44px] px-3 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-rose-400 hover:bg-[#171D2C] flex items-center gap-1.5 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Log out</span>
                </button>
              ) : (
                <div />
              )}

              <div className="flex items-center gap-2">
                {onClose && (
                  <button
                    type="button"
                    onClick={onClose}
                    className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium text-slate-300 hover:bg-[#171D2C] transition-colors"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#090C12] font-semibold text-sm transition-colors"
                >
                  Save
                </button>
              </div>
            </div>
          )}
        </form>
      </motion.div>
    </div>
  );
}
