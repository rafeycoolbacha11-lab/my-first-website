import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  BellOff,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Lock,
  Maximize2,
  ShieldAlert,
  Unlock,
} from 'lucide-react';
import type { FocusLockState } from '../../types';
import { getDeviceDndSteps } from './FocusLockTool';

interface FocusLockOverlayProps {
  focusLock: FocusLockState;
  onCompleteLock: (xpEarned: number, durationMin: number) => void;
  onUnlockEarly: () => void;
}

export function FocusLockOverlay({
  focusLock,
  onCompleteLock,
  onUnlockEarly,
}: FocusLockOverlayProps) {
  const [secondsRemaining, setSecondsRemaining] = useState<number>(() => {
    if (!focusLock.endsAt) return 0;
    return Math.max(0, Math.ceil((focusLock.endsAt - Date.now()) / 1000));
  });
  const [blockedPing, setBlockedPing] = useState<string>('');
  const [showDndSteps, setShowDndSteps] = useState(false);

  useEffect(() => {
    if (!focusLock.active || !focusLock.endsAt) return;

    const tick = () => {
      const rem = Math.max(0, Math.ceil((focusLock.endsAt! - Date.now()) / 1000));
      setSecondsRemaining(rem);
    };

    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [focusLock.active, focusLock.endsAt]);

  // Keep browser tab title calm and locked during active session
  useEffect(() => {
    if (!focusLock.active) return;
    const originalTitle = document.title;
    const hrs = Math.floor(secondsRemaining / 3600);
    const mins = Math.floor((secondsRemaining % 3600) / 60);
    const secs = secondsRemaining % 60;
    const label = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    document.title = secondsRemaining > 0 ? `Focus Lock (${label}) — LevelUp Daily` : 'Focus Complete — LevelUp Daily';
    return () => {
      document.title = originalTitle;
    };
  }, [focusLock.active, secondsRemaining]);

  if (!focusLock.active) return null;

  const isFinished = secondsRemaining <= 0;
  const hrs = Math.floor(secondsRemaining / 3600);
  const mins = Math.floor((secondsRemaining % 3600) / 60);
  const secs = secondsRemaining % 60;
  const formatted = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const durationMin = Math.max(1, Math.round(focusLock.durationSeconds / 60));
  const rewardXp = Math.max(15, Math.min(150, Math.round(durationMin * 1.2)));
  const dndInfo = getDeviceDndSteps();

  const exitFullscreenIfActive = () => {
    if (typeof document !== 'undefined' && document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  };

  const enterFullscreen = () => {
    if (typeof document !== 'undefined' && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  };

  const handleBlockedAppClick = (appName: string) => {
    if (isFinished) return;
    setBlockedPing(`${appName} is locked out for ${formatted}. Keep going!`);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#090C12]/98 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md bg-[#111622] border border-[#1E2638] rounded-3xl p-6 sm:p-7 text-center space-y-5 my-auto"
      >
        <div
          className={`w-16 h-16 mx-auto rounded-2xl flex items-center justify-center border ${
            isFinished
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
              : 'bg-amber-500/10 border-amber-500/40 text-amber-400'
          }`}
        >
          {isFinished ? <CheckCircle2 className="w-8 h-8" /> : <Lock className="w-8 h-8" />}
        </div>

        <div>
          <p className="text-xs font-semibold text-slate-400">
            {focusLock.strictMode ? 'Strict Lock Mode Active' : 'Focus Lock Active'}
            {focusLock.muteNotifications ? ' · Notifications Silenced' : ''}
          </p>
          <h2 className="text-2xl font-bold text-slate-100 mt-1">
            {isFinished ? 'Focus Session Complete!' : 'Apps & Distractions Locked'}
          </h2>
          <p className="text-xs text-slate-400 mt-1.5">
            {isFinished
              ? 'You stayed locked in until the end. Claim your XP to unlock.'
              : 'Stay here or work offline while your selected apps stay blocked.'}
          </p>
        </div>

        {/* Live Countdown */}
        <div className="py-5 px-4 rounded-2xl bg-[#090C12] border border-[#1E2638]">
          <div className="font-mono tabular-nums text-4xl sm:text-5xl font-bold text-slate-100">
            {formatted}
          </div>
          <div className="text-xs text-amber-400 font-mono tabular-nums mt-2">
            Reward: +{rewardXp} XP ({durationMin} min)
          </div>
        </div>

        {/* Blocked Apps Gate */}
        <div className="text-left space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-medium">Locked Apps & Sites ({focusLock.blockedApps.length})</span>
            {focusLock.muteNotifications && (
              <span className="inline-flex items-center gap-1 text-emerald-400">
                <BellOff className="w-3.5 h-3.5" />
                <span>Muted</span>
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5 bg-[#090C12] border border-[#1E2638] rounded-xl p-3">
            {focusLock.blockedApps.map((app) => (
              <button
                key={app}
                type="button"
                onClick={() => handleBlockedAppClick(app)}
                className="px-2.5 py-1.5 rounded-lg bg-[#111622] border border-[#1E2638] text-xs text-slate-300 flex items-center gap-1.5 hover:border-rose-500/40 transition-colors"
              >
                <Lock className="w-3 h-3 text-rose-400" />
                <span>{app}</span>
              </button>
            ))}
          </div>
          {blockedPing && (
            <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2">
              {blockedPing}
            </p>
          )}
        </div>

        {/* Device DND Reminder Helper + Fullscreen Button */}
        {!isFinished && (
          <div className="text-left space-y-2">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowDndSteps((s) => !s)}
                className="text-xs text-sky-400 hover:text-sky-300 flex items-center gap-1"
              >
                <span>{dndInfo.platform} DND steps</span>
                {showDndSteps ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={enterFullscreen}
                className="text-xs text-slate-300 hover:text-slate-100 flex items-center gap-1"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Fullscreen</span>
              </button>
            </div>
            {showDndSteps && (
              <ul className="p-3 rounded-xl bg-[#090C12] border border-[#1E2638] space-y-1.5 text-[11px] text-slate-300 leading-relaxed">
                {dndInfo.steps.map((st) => (
                  <li key={st}>• {st}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Action Button */}
        {isFinished ? (
          <button
            type="button"
            onClick={() => {
              exitFullscreenIfActive();
              onCompleteLock(rewardXp, durationMin);
            }}
            className="w-full min-h-[48px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#090C12] font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <Unlock className="w-4 h-4" />
            <span>Claim +{rewardXp} XP & Unlock</span>
          </button>
        ) : focusLock.strictMode ? (
          <div className="space-y-2">
            <button
              type="button"
              disabled
              className="w-full min-h-[48px] rounded-xl bg-[#171D2C] border border-[#263047] text-slate-500 font-semibold text-sm flex items-center justify-center gap-2 cursor-not-allowed"
            >
              <ShieldAlert className="w-4 h-4 text-amber-400/70" />
              <span>Strict Mode — Locked Until {formatted}</span>
            </button>
            <p className="text-[11px] text-slate-500">
              Early unlock is disabled in Strict Mode until the countdown finishes.
            </p>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              exitFullscreenIfActive();
              onUnlockEarly();
            }}
            className="w-full min-h-[48px] rounded-xl bg-[#171D2C] hover:bg-[#1E2638] border border-[#263047] text-slate-200 font-medium text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <Unlock className="w-4 h-4" />
            <span>End Lock Early (No XP)</span>
          </button>
        )}
      </motion.div>
    </div>
  );
}
