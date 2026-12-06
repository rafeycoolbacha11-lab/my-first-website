import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookHeart,
  CalendarClock,
  CheckSquare,
  MessageCircleHeart,
  SlidersHorizontal,
  Timer,
  Trophy,
  X,
} from 'lucide-react';
import { CelebrationModal } from './components/CelebrationModal';
import { CoachView } from './components/CoachView';
import { JournalView } from './components/JournalView';
import { OnboardingFlow } from './components/OnboardingFlow';
import { ProgressView } from './components/ProgressView';
import { RankCrest } from './components/RankCrest';
import { TodayView } from './components/TodayView';
import { ToolsView, type ToolsSubTab } from './components/ToolsView';
import { FocusLockOverlay } from './components/tools/FocusLockOverlay';
import { formatTimeDisplay } from './components/tools/FocusLockTool';
import {
  generateStarterHabits,
  getLevelFromXp,
  getNextRank,
  getRankForXp,
} from './data/ranksAndBadges';
import {
  DEFAULT_FOCUS_LOCK,
  DEFAULT_PROFILE,
  clearChatHistory,
  deleteJournalEntry,
  loadAllPersistedState,
  removeCompletion,
  removeHabit,
  replaceAllHabits,
  saveActivitySession,
  saveChatMessage,
  saveCompletion,
  saveFocusLockState,
  saveHabit,
  saveJournalEntry,
  saveProfile,
} from './db/indexedDb';
import type {
  ActivitySession,
  CelebrationEvent,
  ChatMessage,
  FocusLockState,
  FreeTimeOption,
  GoalId,
  Habit,
  HabitCompletion,
  JournalEntry,
  MoodId,
  NavTab,
  UserProfile,
} from './types';
import { getTodayDateStr } from './utils/streaks';

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: typeof CheckSquare }> = [
  { id: 'today', label: 'Today', icon: CheckSquare },
  { id: 'progress', label: 'Progress', icon: Trophy },
  { id: 'tools', label: 'Tools', icon: Timer },
  { id: 'journal', label: 'Journal', icon: BookHeart },
  { id: 'coach', label: 'Coach', icon: MessageCircleHeart },
];

export default function App() {
  const [hydrated, setHydrated] = useState(false);
  const [activeTab, setActiveTab] = useState<NavTab>('today');
  const [toolsSubTab, setToolsSubTab] = useState<ToolsSubTab>('study');
  const [editingProfile, setEditingProfile] = useState(false);

  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [completions, setCompletions] = useState<HabitCompletion[]>([]);
  const [sessions, setSessions] = useState<ActivitySession[]>([]);
  const [focusLock, setFocusLock] = useState<FocusLockState>(DEFAULT_FOCUS_LOCK);
  const [journal, setJournal] = useState<JournalEntry[]>([]);
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [celebration, setCelebration] = useState<CelebrationEvent | null>(null);

  useEffect(() => {
    let active = true;
    loadAllPersistedState()
      .then((data) => {
        if (!active) return;
        setProfile(data.profile);
        setHabits(data.habits);
        setCompletions(data.completions);
        setSessions(data.sessions);
        setFocusLock(data.focusLock);
        setJournal(data.journal);
        setChat(data.chat);
        setHydrated(true);
      })
      .catch((err) => {
        console.error('IndexedDB load error:', err);
        if (active) setHydrated(true);
      });
    return () => {
      active = false;
    };
  }, []);

  // Keep canonical and og:url aligned with the current deployment URL
  useEffect(() => {
    const canonicalUrl = window.location.origin + window.location.pathname;
    let canonicalLink = document.querySelector('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', canonicalUrl);

    let ogUrl = document.querySelector('meta[property="og:url"]');
    if (!ogUrl) {
      ogUrl = document.createElement('meta');
      ogUrl.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrl);
    }
    ogUrl.setAttribute('content', canonicalUrl);
  }, []);

  // Automatically activate a scheduled Focus Lock when its start time arrives
  useEffect(() => {
    if (!hydrated || focusLock.active || !focusLock.scheduledStartAt) return;

    const checkSchedule = () => {
      const startAt = focusLock.scheduledStartAt;
      if (!startAt) return;
      const now = Date.now();
      const plannedEnd = startAt + focusLock.durationSeconds * 1000;

      if (now >= plannedEnd) {
        // Window already passed while closed; clear expired schedule cleanly
        const cleared: FocusLockState = {
          ...focusLock,
          scheduledStartAt: null,
        };
        setFocusLock(cleared);
        void saveFocusLockState(cleared);
        return;
      }

      if (now >= startAt) {
        const activated: FocusLockState = {
          ...focusLock,
          active: true,
          scheduledStartAt: null,
          startedAt: startAt,
          endsAt: plannedEnd,
        };
        setFocusLock(activated);
        void saveFocusLockState(activated);
      }
    };

    checkSchedule();
    const id = window.setInterval(checkSchedule, 1000);
    return () => window.clearInterval(id);
  }, [hydrated, focusLock]);

  const applyXpDelta = useCallback(
    (delta: number) => {
      setProfile((prev) => {
        const nextXp = Math.max(0, prev.totalXp + delta);
        const nextRank = getRankForXp(nextXp);
        const nextLevel = getLevelFromXp(nextXp);

        let nextHighestRank = prev.highestRankIndex;
        let nextHighestLevel = prev.highestLevel;

        if (nextRank.index > prev.highestRankIndex) {
          nextHighestRank = nextRank.index;
          nextHighestLevel = Math.max(prev.highestLevel, nextLevel);
          setCelebration({
            type: 'rank',
            newLevel: nextLevel,
            rank: nextRank,
            totalXp: nextXp,
          });
        } else if (nextLevel > prev.highestLevel) {
          nextHighestLevel = nextLevel;
          setCelebration({
            type: 'level',
            newLevel: nextLevel,
            rank: nextRank,
            totalXp: nextXp,
          });
        }

        const updated: UserProfile = {
          ...prev,
          totalXp: nextXp,
          highestRankIndex: nextHighestRank,
          highestLevel: nextHighestLevel,
          updatedAt: Date.now(),
        };
        void saveProfile(updated);
        return updated;
      });
    },
    []
  );

  const handleOnboardingComplete = async (params: {
    name: string;
    goals: GoalId[];
    freeTimeMinutes: FreeTimeOption;
    regenerateHabits: boolean;
  }) => {
    const updatedProfile: UserProfile = {
      ...profile,
      name: params.name,
      goals: params.goals,
      freeTimeMinutes: params.freeTimeMinutes,
      onboarded: true,
      updatedAt: Date.now(),
    };
    setProfile(updatedProfile);
    await saveProfile(updatedProfile);

    if (params.regenerateHabits) {
      const starter = generateStarterHabits(params.goals, params.freeTimeMinutes);
      setHabits(starter);
      await replaceAllHabits(starter);
    }
    setEditingProfile(false);
  };

  const handleSignOut = async () => {
    const updated: UserProfile = {
      ...profile,
      onboarded: false,
      updatedAt: Date.now(),
    };
    setProfile(updated);
    setEditingProfile(false);
    await saveProfile(updated);
  };

  const handleToggleHabit = async (habit: Habit) => {
    const todayStr = getTodayDateStr();
    const completionId = `${habit.id}_${todayStr}`;
    const existing = completions.find((c) => c.id === completionId);

    if (existing) {
      setCompletions((prev) => prev.filter((c) => c.id !== completionId));
      await removeCompletion(completionId);
      applyXpDelta(-existing.xpEarned);
    } else {
      const newCompletion: HabitCompletion = {
        id: completionId,
        habitId: habit.id,
        date: todayStr,
        completedAt: Date.now(),
        xpEarned: habit.xpReward,
      };
      setCompletions((prev) => [...prev, newCompletion]);
      await saveCompletion(newCompletion);
      applyXpDelta(habit.xpReward);
    }
  };

  const handleSaveHabit = async (
    habitInput: Omit<Habit, 'createdAt'> & { createdAt?: number }
  ) => {
    const record: Habit = {
      id: habitInput.id,
      title: habitInput.title,
      category: habitInput.category,
      durationMin: habitInput.durationMin,
      scheduledTime: habitInput.scheduledTime,
      xpReward: habitInput.xpReward,
      createdAt: habitInput.createdAt ?? Date.now(),
    };

    setHabits((prev) => {
      const exists = prev.some((h) => h.id === record.id);
      return exists
        ? prev.map((h) => (h.id === record.id ? record : h))
        : [...prev, record];
    });
    await saveHabit(record);
  };

  const handleDeleteHabit = async (habitId: string) => {
    setHabits((prev) => prev.filter((h) => h.id !== habitId));
    await removeHabit(habitId);
  };

  const handleCompleteSession = useCallback(
    (params: {
      type: 'study' | 'workout' | 'focus';
      label: string;
      durationMin: number;
      xpEarned: number;
    }) => {
      const session: ActivitySession = {
        id: `sess_${params.type}_${Date.now()}`,
        type: params.type,
        label: params.label,
        durationMin: params.durationMin,
        xpEarned: params.xpEarned,
        date: getTodayDateStr(),
        completedAt: Date.now(),
      };
      setSessions((prev) => [session, ...prev]);
      void saveActivitySession(session);
      applyXpDelta(params.xpEarned);
    },
    [applyXpDelta]
  );

  const handleUpdateLockApps = async (blockedApps: string[], customApps: string[]) => {
    const next: FocusLockState = {
      ...focusLock,
      blockedApps,
      customApps,
    };
    setFocusLock(next);
    await saveFocusLockState(next);
  };

  const handleStartLock = async (params: {
    blockedApps: string[];
    strictMode: boolean;
    muteNotifications: boolean;
    fullscreenOnStart: boolean;
    durationSeconds: number;
  }) => {
    const now = Date.now();
    const next: FocusLockState = {
      ...focusLock,
      active: true,
      blockedApps: params.blockedApps,
      strictMode: params.strictMode,
      muteNotifications: params.muteNotifications,
      fullscreenOnStart: params.fullscreenOnStart,
      scheduledStartAt: null,
      startedAt: now,
      endsAt: now + params.durationSeconds * 1000,
      durationSeconds: params.durationSeconds,
    };
    setFocusLock(next);
    await saveFocusLockState(next);
  };

  const handleScheduleLock = async (params: {
    blockedApps: string[];
    strictMode: boolean;
    muteNotifications: boolean;
    fullscreenOnStart: boolean;
    scheduledStartAt: number;
    durationSeconds: number;
  }) => {
    const next: FocusLockState = {
      ...focusLock,
      active: false,
      blockedApps: params.blockedApps,
      strictMode: params.strictMode,
      muteNotifications: params.muteNotifications,
      fullscreenOnStart: params.fullscreenOnStart,
      scheduledStartAt: params.scheduledStartAt,
      startedAt: null,
      endsAt: null,
      durationSeconds: params.durationSeconds,
    };
    setFocusLock(next);
    await saveFocusLockState(next);
  };

  const handleCancelSchedule = async () => {
    const next: FocusLockState = {
      ...focusLock,
      scheduledStartAt: null,
    };
    setFocusLock(next);
    await saveFocusLockState(next);
  };

  const handleCompleteLock = async (xpEarned: number, durationMin: number) => {
    const next: FocusLockState = {
      ...focusLock,
      active: false,
      scheduledStartAt: null,
      startedAt: null,
      endsAt: null,
    };
    setFocusLock(next);
    await saveFocusLockState(next);
    handleCompleteSession({
      type: 'focus',
      label: `Focus Lock (${focusLock.blockedApps.length} apps)`,
      durationMin,
      xpEarned,
    });
  };

  const handleUnlockEarly = async () => {
    const next: FocusLockState = {
      ...focusLock,
      active: false,
      scheduledStartAt: null,
      startedAt: null,
      endsAt: null,
    };
    setFocusLock(next);
    await saveFocusLockState(next);
  };

  const handleSaveJournal = async (params: {
    mood: MoodId;
    win: string;
    note: string;
  }) => {
    const todayStr = getTodayDateStr();
    const existing = journal.find((e) => e.date === todayStr);
    const now = Date.now();

    if (existing) {
      const updated: JournalEntry = {
        ...existing,
        mood: params.mood,
        win: params.win,
        note: params.note,
        updatedAt: now,
      };
      setJournal((prev) => prev.map((e) => (e.id === existing.id ? updated : e)));
      await saveJournalEntry(updated);
    } else {
      const xpReward = 20;
      const entry: JournalEntry = {
        id: `jrn_${todayStr}_${now}`,
        date: todayStr,
        mood: params.mood,
        win: params.win,
        note: params.note,
        xpEarned: xpReward,
        createdAt: now,
        updatedAt: now,
      };
      setJournal((prev) => [entry, ...prev]);
      await saveJournalEntry(entry);
      applyXpDelta(xpReward);
    }
  };

  const handleDeleteJournal = async (id: string) => {
    setJournal((prev) => prev.filter((e) => e.id !== id));
    await deleteJournalEntry(id);
  };

  const handleAddChatMessage = async (msg: ChatMessage) => {
    setChat((prev) => [...prev, msg]);
    await saveChatMessage(msg);
  };

  const handleClearChat = async () => {
    setChat([]);
    await clearChatHistory();
  };

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-[#090C12] flex items-center justify-center">
        <div className="text-sm text-slate-400 font-medium">Loading LevelUp Daily...</div>
      </div>
    );
  }

  if (!profile.onboarded) {
    return (
      <OnboardingFlow
        initialProfile={profile}
        isEditing={false}
        onComplete={(params) => void handleOnboardingComplete(params)}
      />
    );
  }

  const currentRank = getRankForXp(profile.totalXp);
  const nextRank = getNextRank(profile.totalXp);
  const xpToNext = nextRank ? Math.max(0, nextRank.minXp - profile.totalXp) : 0;

  return (
    <div className="min-h-screen bg-[#090C12] text-[#F1F5F9]">
      {/* Compact Sticky Top Bar (56px) */}
      <header className="sticky top-0 z-30 h-14 bg-[#090C12]/90 backdrop-blur-md border-b border-[#1E2638]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setActiveTab('today')}
            className="text-lg font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0"
          >
            LevelUp Daily
          </button>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('progress')}
              className="min-h-[44px] flex items-center gap-2.5 px-2.5 py-1 rounded-xl hover:bg-[#111622] transition-colors"
              title="View Rank Ladder & Progress"
            >
              <RankCrest tier={currentRank} size={28} />
              <div className="text-left leading-tight">
                <div className="text-xs font-semibold text-slate-100 whitespace-nowrap">
                  {currentRank.name}
                </div>
                <div className="font-mono tabular-nums text-[11px] text-slate-400 whitespace-nowrap">
                  {profile.totalXp} XP
                  {nextRank ? ` · ${xpToNext} to next` : ' · Max Rank'}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setEditingProfile(true)}
              aria-label="Edit profile, goals, and free time"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-300 hover:text-slate-100 hover:bg-[#111622] border border-transparent hover:border-[#1E2638] transition-colors"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Scrollable Content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-24">
        {focusLock.scheduledStartAt && !focusLock.active && (
          <div className="mb-4 bg-[#111622] border border-sky-400/40 rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs text-slate-200 min-w-0">
              <CalendarClock className="w-4 h-4 text-sky-400 shrink-0" />
              <span className="truncate">
                Focus Lock scheduled:{' '}
                <strong className="text-sky-300 font-mono tabular-nums">
                  {formatTimeDisplay(focusLock.scheduledStartAt)} →{' '}
                  {formatTimeDisplay(
                    focusLock.scheduledStartAt + focusLock.durationSeconds * 1000
                  )}
                </strong>{' '}
                ({Math.round(focusLock.durationSeconds / 60)} min)
              </span>
            </div>
            <button
              type="button"
              onClick={() => void handleCancelSchedule()}
              aria-label="Cancel scheduled lock"
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-100 hover:bg-[#171D2C] shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeTab === 'today' && (
              <TodayView
                profile={profile}
                habits={habits}
                completions={completions}
                onToggleHabit={(h) => void handleToggleHabit(h)}
                onSaveHabit={(h) => void handleSaveHabit(h)}
                onDeleteHabit={(id) => void handleDeleteHabit(id)}
              />
            )}

            {activeTab === 'progress' && (
              <ProgressView
                profile={profile}
                habits={habits}
                completions={completions}
                sessions={sessions}
                journal={journal}
              />
            )}

            {activeTab === 'tools' && (
              <ToolsView
                activeSubTab={toolsSubTab}
                onChangeSubTab={setToolsSubTab}
                focusLock={focusLock}
                sessions={sessions}
                onCompleteSession={handleCompleteSession}
                onUpdateLockApps={(apps, custom) => void handleUpdateLockApps(apps, custom)}
                onStartLock={(p) => void handleStartLock(p)}
                onScheduleLock={(p) => void handleScheduleLock(p)}
                onCancelSchedule={() => void handleCancelSchedule()}
              />
            )}

            {activeTab === 'journal' && (
              <JournalView
                entries={journal}
                onSaveEntry={(p) => void handleSaveJournal(p)}
                onDeleteEntry={(id) => void handleDeleteJournal(id)}
              />
            )}

            {activeTab === 'coach' && (
              <CoachView
                profile={profile}
                habits={habits}
                completions={completions}
                messages={chat}
                onAddMessage={(m) => void handleAddChatMessage(m)}
                onClearChat={() => void handleClearChat()}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Fixed Bottom Navigation */}
      <nav
        aria-label="Primary navigation"
        className="fixed bottom-0 left-0 right-0 z-40 bg-[#090C12]/95 backdrop-blur-md border-t border-[#1E2638] pb-safe"
      >
        <div className="max-w-2xl mx-auto grid grid-cols-5 h-16 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors ${
                  active ? 'text-emerald-400' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] font-medium tracking-tight leading-none whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Edit Profile Modal */}
      {editingProfile && (
        <OnboardingFlow
          initialProfile={profile}
          isEditing={true}
          onComplete={(params) => void handleOnboardingComplete(params)}
          onClose={() => setEditingProfile(false)}
          onSignOut={() => void handleSignOut()}
        />
      )}

      {/* Active Focus Lock Overlay */}
      <FocusLockOverlay
        focusLock={focusLock}
        onCompleteLock={(xp, mins) => void handleCompleteLock(xp, mins)}
        onUnlockEarly={() => void handleUnlockEarly()}
      />

      {/* Rank-Up / Level-Up Celebration Popup */}
      <CelebrationModal event={celebration} onDismiss={() => setCelebration(null)} />
    </div>
  );
}
