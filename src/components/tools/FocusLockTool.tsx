import { useState } from 'react';
import {
  BellOff,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronUp,
  Info,
  Lock,
  Maximize2,
  Plus,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import type { FocusLockState } from '../../types';

const DEFAULT_DISTRACTING_APPS = [
  'TikTok',
  'Instagram',
  'YouTube Shorts',
  'Snapchat',
  'Discord',
  'Reddit',
  'X / Twitter',
  'Twitch',
  'Roblox',
];

const DURATION_PRESETS_MIN = [7, 15, 30, 60];

function toTimeInputValue(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function formatTimeDisplay(timestampOrHHMM: number | string): string {
  let dt: Date;
  if (typeof timestampOrHHMM === 'number') {
    dt = new Date(timestampOrHHMM);
  } else {
    const [h, m] = timestampOrHHMM.split(':').map(Number);
    dt = new Date();
    dt.setHours(h || 0, m || 0, 0, 0);
  }
  return dt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

function computeNextStartTimestamp(startHHMM: string): { startTs: number; isTomorrow: boolean } {
  const [h, m] = startHHMM.split(':').map(Number);
  const now = new Date();
  const target = new Date();
  target.setHours(h || 0, m || 0, 0, 0);
  if (target.getTime() <= now.getTime()) {
    target.setDate(target.getDate() + 1);
    return { startTs: target.getTime(), isTomorrow: true };
  }
  return { startTs: target.getTime(), isTomorrow: false };
}

function addMinutesToHHMM(startHHMM: string, deltaMin: number): string {
  const [h, m] = startHHMM.split(':').map(Number);
  const total = ((h || 0) * 60 + (m || 0) + Math.max(1, deltaMin)) % (24 * 60);
  const nh = Math.floor(total / 60);
  const nm = total % 60;
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`;
}

function diffMinutesBetweenHHMM(startHHMM: string, endHHMM: string): number {
  const [sh, sm] = startHHMM.split(':').map(Number);
  const [eh, em] = endHHMM.split(':').map(Number);
  const startTotal = (sh || 0) * 60 + (sm || 0);
  let endTotal = (eh || 0) * 60 + (em || 0);
  if (endTotal <= startTotal) {
    endTotal += 24 * 60;
  }
  return Math.max(1, endTotal - startTotal);
}

export function getDeviceDndSteps(): { platform: string; steps: string[] } {
  if (typeof navigator === 'undefined') {
    return {
      platform: 'Your Device',
      steps: [
        'Turn on Do Not Disturb / Focus Mode in your quick settings to silence OS alerts.',
        'Use Screen Time (iPhone/Mac) or Digital Wellbeing (Android) to pause distracting apps.',
      ],
    };
  }
  const ua = navigator.userAgent.toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) {
    return {
      platform: 'iPhone / iPad',
      steps: [
        'Swipe down from the top-right corner and tap Focus -> Do Not Disturb to block all notifications.',
        'For hard app blocking: Settings -> Screen Time -> App Limits -> Add Limit for the apps you want locked.',
      ],
    };
  }
  if (/android/.test(ua)) {
    return {
      platform: 'Android',
      steps: [
        'Swipe down twice from the top and tap Do Not Disturb to silence all notifications.',
        'For hard app blocking: Settings -> Digital Wellbeing -> Focus Mode -> select distracting apps and tap Turn On Now.',
      ],
    };
  }
  if (/mac/.test(ua)) {
    return {
      platform: 'Mac',
      steps: [
        'Click Control Center in the top-right menu bar and turn on Focus -> Do Not Disturb.',
        'Or open System Settings -> Screen Time -> App Limits to lock distracting sites and apps.',
      ],
    };
  }
  return {
    platform: 'Windows / Desktop',
    steps: [
      'Click the Notification Center (bottom-right) and toggle Do Not Disturb so pop-up alerts stay hidden.',
      'Enable Fullscreen Shield below so extra browser tabs and bookmarks stay out of view.',
    ],
  };
}

interface FocusLockToolProps {
  focusLock: FocusLockState;
  onUpdateApps: (blockedApps: string[], customApps: string[]) => void;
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

export function FocusLockTool({
  focusLock,
  onUpdateApps,
  onStartLock,
  onScheduleLock,
  onCancelSchedule,
}: FocusLockToolProps) {
  const [selectedApps, setSelectedApps] = useState<string[]>(focusLock.blockedApps);
  const [customApps, setCustomApps] = useState<string[]>(focusLock.customApps);
  const [newAppInput, setNewAppInput] = useState('');

  // Mode: Start immediately or schedule a specific clock window (e.g. 3:00 PM -> 3:07 PM)
  const [timingMode, setTimingMode] = useState<'now' | 'schedule'>('now');
  const [hoursText, setHoursText] = useState<string>('0');
  const [minutesText, setMinutesText] = useState<string>('7');
  const [startTimeHHMM, setStartTimeHHMM] = useState<string>(() => {
    const next = new Date(Date.now() + 5 * 60 * 1000);
    return toTimeInputValue(next);
  });
  const [endTimeHHMM, setEndTimeHHMM] = useState<string>(() => {
    const next = new Date(Date.now() + 12 * 60 * 1000);
    return toTimeInputValue(next);
  });

  const [strictMode, setStrictMode] = useState<boolean>(focusLock.strictMode);
  const [muteNotifications, setMuteNotifications] = useState<boolean>(
    focusLock.muteNotifications
  );
  const [fullscreenOnStart, setFullscreenOnStart] = useState<boolean>(
    focusLock.fullscreenOnStart
  );
  const [showDndGuide, setShowDndGuide] = useState(false);
  const [error, setError] = useState('');

  const allApps = Array.from(new Set([...DEFAULT_DISTRACTING_APPS, ...customApps]));
  const dndInfo = getDeviceDndSteps();

  const parsedHours = Math.max(0, Math.min(12, parseInt(hoursText, 10) || 0));
  const parsedMinutes = Math.max(0, Math.min(599, parseInt(minutesText, 10) || 0));
  const totalMinutes = parsedHours * 60 + parsedMinutes;
  const estimatedXp = Math.max(10, Math.min(150, Math.round(totalMinutes * 1.2)));

  const syncDurationFromTotal = (totalMin: number, baseStartHHMM = startTimeHHMM) => {
    const safeMin = Math.max(1, Math.min(12 * 60, totalMin));
    const h = Math.floor(safeMin / 60);
    const m = safeMin % 60;
    setHoursText(String(h));
    setMinutesText(String(m));
    setEndTimeHHMM(addMinutesToHHMM(baseStartHHMM, safeMin));
    setError('');
  };

  const handleHoursChange = (val: string) => {
    setHoursText(val);
    setError('');
    const h = Math.max(0, Math.min(12, parseInt(val, 10) || 0));
    const m = Math.max(0, Math.min(599, parseInt(minutesText, 10) || 0));
    if (h * 60 + m > 0) {
      setEndTimeHHMM(addMinutesToHHMM(startTimeHHMM, h * 60 + m));
    }
  };

  const handleMinutesChange = (val: string) => {
    setMinutesText(val);
    setError('');
    const h = Math.max(0, Math.min(12, parseInt(hoursText, 10) || 0));
    const m = Math.max(0, Math.min(599, parseInt(val, 10) || 0));
    if (h * 60 + m > 0) {
      setEndTimeHHMM(addMinutesToHHMM(startTimeHHMM, h * 60 + m));
    }
  };

  const handleStartTimeChange = (newStart: string) => {
    setStartTimeHHMM(newStart);
    setError('');
    const dur = Math.max(1, totalMinutes);
    setEndTimeHHMM(addMinutesToHHMM(newStart, dur));
  };

  const handleEndTimeChange = (newEnd: string) => {
    setEndTimeHHMM(newEnd);
    setError('');
    const diff = diffMinutesBetweenHHMM(startTimeHHMM, newEnd);
    setHoursText(String(Math.floor(diff / 60)));
    setMinutesText(String(diff % 60));
  };

  const toggleApp = (appName: string) => {
    setError('');
    const next = selectedApps.includes(appName)
      ? selectedApps.filter((a) => a !== appName)
      : [...selectedApps, appName];
    setSelectedApps(next);
    onUpdateApps(next, customApps);
  };

  const handleAddCustomApp = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newAppInput.trim();
    if (!cleaned) return;
    if (allApps.some((a) => a.toLowerCase() === cleaned.toLowerCase())) {
      setNewAppInput('');
      return;
    }
    const nextCustom = [...customApps, cleaned];
    const nextSelected = [...selectedApps, cleaned];
    setCustomApps(nextCustom);
    setSelectedApps(nextSelected);
    setNewAppInput('');
    onUpdateApps(nextSelected, nextCustom);
  };

  const removeCustomApp = (appName: string) => {
    const nextCustom = customApps.filter((a) => a !== appName);
    const nextSelected = selectedApps.filter((a) => a !== appName);
    setCustomApps(nextCustom);
    setSelectedApps(nextSelected);
    onUpdateApps(nextSelected, nextCustom);
  };

  const { startTs, isTomorrow } = computeNextStartTimestamp(startTimeHHMM);

  const handleSubmit = () => {
    if (selectedApps.length === 0) {
      setError('Select at least one app or website to block.');
      return;
    }
    if (totalMinutes < 1) {
      setError('Set a duration of at least 1 minute.');
      return;
    }

    if (timingMode === 'now') {
      if (fullscreenOnStart && typeof document !== 'undefined' && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
      onStartLock({
        blockedApps: selectedApps,
        strictMode,
        muteNotifications,
        fullscreenOnStart,
        durationSeconds: totalMinutes * 60,
      });
    } else {
      onScheduleLock({
        blockedApps: selectedApps,
        strictMode,
        muteNotifications,
        fullscreenOnStart,
        scheduledStartAt: startTs,
        durationSeconds: totalMinutes * 60,
      });
    }
  };

  return (
    <div className="space-y-4">
      {/* Pending Schedule Notice */}
      {focusLock.scheduledStartAt && !focusLock.active && (
        <div className="bg-sky-500/10 border border-sky-400/40 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <CalendarClock className="w-5 h-5 text-sky-400 shrink-0" />
            <div>
              <div className="text-sm font-semibold text-slate-100">
                Scheduled Focus Lock: {formatTimeDisplay(focusLock.scheduledStartAt)} →{' '}
                {formatTimeDisplay(
                  focusLock.scheduledStartAt + focusLock.durationSeconds * 1000
                )}
              </div>
              <div className="text-xs text-slate-300 mt-0.5 tabular-nums">
                {Math.round(focusLock.durationSeconds / 60)} min · Blocking{' '}
                {focusLock.blockedApps.length} apps automatically when the clock hits{' '}
                {formatTimeDisplay(focusLock.scheduledStartAt)}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancelSchedule}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#111622] hover:bg-[#171D2C] border border-[#1E2638] text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
            <span>Cancel Schedule</span>
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* App Selection */}
        <div className="lg:col-span-7 bg-[#111622] border border-[#1E2638] rounded-2xl p-6 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-slate-100">Apps & Sites to Block</h2>
            <p className="text-xs text-slate-400 mt-1">
              Select the apps you want locked out during your session, or add any custom app or website.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {allApps.map((app) => {
              const checked = selectedApps.includes(app);
              const isCustom = customApps.includes(app);
              return (
                <div
                  key={app}
                  className={`min-h-[48px] px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-2 transition-colors ${
                    checked
                      ? 'bg-emerald-500/10 border-emerald-500/50 text-slate-100'
                      : 'bg-[#090C12] border-[#1E2638] text-slate-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleApp(app)}
                    aria-pressed={checked}
                    className="flex-1 flex items-center gap-3 text-left min-h-[36px]"
                  >
                    <span
                      className={`w-5 h-5 rounded-md flex items-center justify-center border shrink-0 ${
                        checked
                          ? 'bg-emerald-500 border-emerald-500 text-[#090C12]'
                          : 'border-slate-600'
                      }`}
                    >
                      {checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </span>
                    <span className="text-sm font-medium truncate">{app}</span>
                  </button>

                  {isCustom && (
                    <button
                      type="button"
                      onClick={() => removeCustomApp(app)}
                      aria-label={`Remove ${app}`}
                      className="p-1.5 text-slate-400 hover:text-rose-400 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Add Custom App/Site */}
          <form onSubmit={handleAddCustomApp} className="flex gap-2 pt-1">
            <input
              type="text"
              maxLength={40}
              value={newAppInput}
              onChange={(e) => setNewAppInput(e.target.value)}
              placeholder="Add any app or site (e.g., youtube.com, Netflix)"
              className="flex-1 h-11 px-3.5 rounded-xl bg-[#090C12] border border-[#1E2638] text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              className="min-h-[44px] px-4 rounded-xl bg-[#171D2C] hover:bg-[#1E2638] border border-[#263047] text-slate-100 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Add</span>
            </button>
          </form>

          {/* Honest Browser Capability + Device DND Guide */}
          <div className="pt-3 border-t border-[#1E2638]">
            <button
              type="button"
              onClick={() => setShowDndGuide((s) => !s)}
              className="w-full flex items-center justify-between gap-2 text-xs text-slate-300 hover:text-slate-100 py-1"
            >
              <span className="flex items-center gap-2">
                <Info className="w-4 h-4 text-sky-400 shrink-0" />
                <span>How to also block {dndInfo.platform} notifications & native apps</span>
              </span>
              {showDndGuide ? (
                <ChevronUp className="w-4 h-4 shrink-0 text-slate-400" />
              ) : (
                <ChevronDown className="w-4 h-4 shrink-0 text-slate-400" />
              )}
            </button>

            {showDndGuide && (
              <div className="mt-2.5 p-3.5 rounded-xl bg-[#090C12] border border-[#1E2638] space-y-2 text-xs text-slate-300 leading-relaxed">
                <p className="text-slate-400">
                  Web browsers don’t allow any website to lock native phone apps or mute OS-level notifications directly — pair this Focus Lock with your {dndInfo.platform} Focus setting in two taps:
                </p>
                <ul className="space-y-1.5">
                  {dndInfo.steps.map((step) => (
                    <li key={step} className="flex items-start gap-2">
                      <span className="text-emerald-400 font-bold">•</span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Time Window, Duration & Strict Mode */}
        <div className="lg:col-span-5 bg-[#111622] border border-[#1E2638] rounded-2xl p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-slate-100">Time & Duration</h2>
              {/* Now vs Specific Time switch */}
              <div className="inline-flex p-0.5 rounded-lg bg-[#090C12] border border-[#1E2638]">
                <button
                  type="button"
                  onClick={() => setTimingMode('now')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                    timingMode === 'now'
                      ? 'bg-[#171D2C] text-emerald-400'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Start Now
                </button>
                <button
                  type="button"
                  onClick={() => setTimingMode('schedule')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                    timingMode === 'schedule'
                      ? 'bg-[#171D2C] text-sky-400'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Specific Time
                </button>
              </div>
            </div>

            {/* Specific Start & End Time Pickers */}
            {timingMode === 'schedule' && (
              <div className="p-3.5 rounded-xl bg-[#090C12] border border-[#1E2638] space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="sched-start" className="block text-xs font-medium text-slate-300 mb-1">
                      Start Time
                    </label>
                    <input
                      id="sched-start"
                      type="time"
                      value={startTimeHHMM}
                      onChange={(e) => handleStartTimeChange(e.target.value)}
                      className="w-full h-11 px-3 rounded-xl bg-[#111622] border border-[#1E2638] font-mono tabular-nums text-sm text-slate-100 focus:outline-none focus:border-sky-400"
                    />
                  </div>
                  <div>
                    <label htmlFor="sched-end" className="block text-xs font-medium text-slate-300 mb-1">
                      End Time
                    </label>
                    <input
                      id="sched-end"
                      type="time"
                      value={endTimeHHMM}
                      onChange={(e) => handleEndTimeChange(e.target.value)}
                      className="w-full h-11 px-3 rounded-xl bg-[#111622] border border-[#1E2638] font-mono tabular-nums text-sm text-slate-100 focus:outline-none focus:border-sky-400"
                    />
                  </div>
                </div>
                <p className="text-xs text-sky-400 tabular-nums">
                  {isTomorrow ? 'Tomorrow' : 'Today'}: {formatTimeDisplay(startTimeHHMM)} →{' '}
                  {formatTimeDisplay(endTimeHHMM)} ({totalMinutes} min)
                </p>
              </div>
            )}

            {/* Quick Duration Presets (includes 7m!) */}
            <div>
              <span className="block text-xs font-medium text-slate-400 mb-1.5">
                Quick Duration
              </span>
              <div className="grid grid-cols-4 gap-2">
                {DURATION_PRESETS_MIN.map((m) => {
                  const isSelected = totalMinutes === m;
                  const label = m >= 60 ? `${m / 60}h` : `${m}m`;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => syncDurationFromTotal(m)}
                      className={`min-h-[42px] rounded-xl border font-mono tabular-nums text-xs font-semibold transition-colors ${
                        isSelected
                          ? 'bg-emerald-500/15 border-emerald-500/60 text-emerald-300'
                          : 'bg-[#090C12] border-[#1E2638] text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Exact Hours & Minutes */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="lock-hours" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Hours
                </label>
                <input
                  id="lock-hours"
                  type="number"
                  min={0}
                  max={12}
                  value={hoursText}
                  onChange={(e) => handleHoursChange(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#090C12] border border-[#1E2638] font-mono tabular-nums text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label htmlFor="lock-mins" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Exact Minutes (e.g. 7)
                </label>
                <input
                  id="lock-mins"
                  type="number"
                  min={0}
                  max={599}
                  value={minutesText}
                  onChange={(e) => handleMinutesChange(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#090C12] border border-[#1E2638] font-mono tabular-nums text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Silence Notifications Toggle */}
            <button
              type="button"
              onClick={() => setMuteNotifications((m) => !m)}
              aria-pressed={muteNotifications}
              className={`w-full p-3.5 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors ${
                muteNotifications
                  ? 'bg-emerald-500/10 border-emerald-500/40'
                  : 'bg-[#090C12] border-[#1E2638]'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <BellOff
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    muteNotifications ? 'text-emerald-400' : 'text-slate-400'
                  }`}
                />
                <div>
                  <div className="text-sm font-semibold text-slate-100">Silence Notifications</div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    Mutes in-app alerts & shows DND reminder
                  </div>
                </div>
              </div>
              <div
                className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                  muteNotifications ? 'bg-emerald-500' : 'bg-slate-700'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-[#090C12] transition-transform ${
                    muteNotifications ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </div>
            </button>

            {/* Fullscreen Shield Toggle */}
            <button
              type="button"
              onClick={() => setFullscreenOnStart((f) => !f)}
              aria-pressed={fullscreenOnStart}
              className={`w-full p-3.5 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors ${
                fullscreenOnStart
                  ? 'bg-sky-500/10 border-sky-500/40'
                  : 'bg-[#090C12] border-[#1E2638]'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <Maximize2
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    fullscreenOnStart ? 'text-sky-400' : 'text-slate-400'
                  }`}
                />
                <div>
                  <div className="text-sm font-semibold text-slate-100">Fullscreen Shield</div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    Hides other browser tabs while locked
                  </div>
                </div>
              </div>
              <div
                className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                  fullscreenOnStart ? 'bg-sky-400' : 'bg-slate-700'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-[#090C12] transition-transform ${
                    fullscreenOnStart ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </div>
            </button>

            {/* Strict Lock Mode Toggle */}
            <button
              type="button"
              onClick={() => setStrictMode((s) => !s)}
              aria-pressed={strictMode}
              className={`w-full p-3.5 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors ${
                strictMode
                  ? 'bg-amber-500/10 border-amber-500/50'
                  : 'bg-[#090C12] border-[#1E2638]'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <ShieldAlert
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    strictMode ? 'text-amber-400' : 'text-slate-400'
                  }`}
                />
                <div>
                  <div className="text-sm font-semibold text-slate-100">Strict Lock Mode</div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    Cannot unlock early until timer hits 00:00
                  </div>
                </div>
              </div>
              <div
                className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                  strictMode ? 'bg-amber-400' : 'bg-slate-700'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-[#090C12] transition-transform ${
                    strictMode ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </div>
            </button>
          </div>

          <div className="space-y-3 pt-2">
            {error && <p className="text-xs text-rose-400">{error}</p>}

            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Blocking {selectedApps.length} apps</span>
              <span className="font-mono tabular-nums text-amber-400">
                +{estimatedXp} XP reward
              </span>
            </div>

            <button
              type="button"
              onClick={handleSubmit}
              className="w-full min-h-[48px] py-3 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#090C12] font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
            >
              {timingMode === 'schedule' ? (
                <>
                  <CalendarClock className="w-4 h-4" />
                  <span>
                    Schedule Lock ({formatTimeDisplay(startTimeHHMM)} –{' '}
                    {formatTimeDisplay(endTimeHHMM)})
                  </span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>Start Focus Lock ({totalMinutes} min)</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
