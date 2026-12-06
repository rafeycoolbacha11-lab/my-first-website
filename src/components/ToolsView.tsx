import { Clock, Dumbbell, Lock } from 'lucide-react';
import type { ActivitySession, FocusLockState } from '../types';
import { FocusLockTool } from './tools/FocusLockTool';
import { StudyTimerTool } from './tools/StudyTimerTool';
import { WorkoutsTool } from './tools/WorkoutsTool';

export type ToolsSubTab = 'study' | 'workouts' | 'lock';

interface ToolsViewProps {
  activeSubTab: ToolsSubTab;
  onChangeSubTab: (tab: ToolsSubTab) => void;
  focusLock: FocusLockState;
  sessions: ActivitySession[];
  onCompleteSession: (params: {
    type: 'study' | 'workout' | 'focus';
    label: string;
    durationMin: number;
    xpEarned: number;
  }) => void;
  onUpdateLockApps: (blockedApps: string[], customApps: string[]) => void;
  onStartLock: (params: {
    blockedApps: string[];
    strictMode: boolean;
    muteNotifications: boolean;
    fullscreenOnStart: boolean;
    durationSeconds: number;
  }) => void;
  onScheduleLock: (params: {
    blockedApps: string[];
    strictMode: boolean;
    muteNotifications: boolean;
    fullscreenOnStart: boolean;
    scheduledStartAt: number;
    durationSeconds: number;
  }) => void;
  onCancelSchedule: () => void;
}

export function ToolsView({
  activeSubTab,
  onChangeSubTab,
  focusLock,
  sessions,
  onCompleteSession,
  onUpdateLockApps,
  onStartLock,
  onScheduleLock,
  onCancelSchedule,
}: ToolsViewProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Focus & Movement Tools</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Timer blocks, beginner-safe bodyweight routines, and distraction locks
          </p>
        </div>

        {/* Segmented Control */}
        <div className="inline-flex items-center p-1 rounded-xl bg-[#111622] border border-[#1E2638] self-start">
          <button
            type="button"
            onClick={() => onChangeSubTab('study')}
            className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              activeSubTab === 'study'
                ? 'bg-[#171D2C] text-sky-400'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Study Timer</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeSubTab('workouts')}
            className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              activeSubTab === 'workouts'
                ? 'bg-[#171D2C] text-emerald-400'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Dumbbell className="w-3.5 h-3.5" />
            <span>Workouts</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeSubTab('lock')}
            className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              activeSubTab === 'lock'
                ? 'bg-[#171D2C] text-amber-400'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Focus Lock</span>
          </button>
        </div>
      </div>

      {activeSubTab === 'study' && (
        <StudyTimerTool onCompleteSession={onCompleteSession} />
      )}
      {activeSubTab === 'workouts' && (
        <WorkoutsTool onCompleteSession={onCompleteSession} />
      )}
      {activeSubTab === 'lock' && (
        <FocusLockTool
          focusLock={focusLock}
          onUpdateApps={onUpdateLockApps}
          onStartLock={onStartLock}
          onScheduleLock={onScheduleLock}
          onCancelSchedule={onCancelSchedule}
        />
      )}

      {/* Recent Completed Sessions */}
      {sessions.length > 0 && (
        <div className="bg-[#111622] border border-[#1E2638] rounded-2xl p-5">
          <h2 className="text-sm font-bold text-slate-100 mb-3">Recent Sessions</h2>
          <div className="divide-y divide-[#1E2638]">
            {sessions.slice(0, 5).map((s) => (
              <div
                key={s.id}
                className="py-2.5 flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <span className="font-medium text-slate-200 truncate block">
                    {s.label}
                  </span>
                  <span className="text-slate-400">
                    {s.type === 'study'
                      ? 'Study Timer'
                      : s.type === 'workout'
                      ? 'Workout'
                      : 'Focus Lock'}
                    {' · '}
                    <span className="tabular-nums">{s.durationMin} min</span>
                    {' · '}
                    <span>{s.date}</span>
                  </span>
                </div>
                <span className="font-mono tabular-nums text-amber-400 font-semibold shrink-0">
                  +{s.xpEarned} XP
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
