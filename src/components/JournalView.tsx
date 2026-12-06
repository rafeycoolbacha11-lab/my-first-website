import { useState } from 'react';
import {
  BatteryLow,
  BookHeart,
  CheckCircle2,
  CloudRain,
  Smile,
  Sun,
  Trash2,
  Wind,
} from 'lucide-react';
import type { JournalEntry, MoodId } from '../types';
import { getTodayDateStr } from '../utils/streaks';

const MOOD_OPTIONS: Array<{
  id: MoodId;
  label: string;
  icon: typeof Sun;
}> = [
  { id: 'energized', label: 'Energized', icon: Sun },
  { id: 'calm', label: 'Calm', icon: Wind },
  { id: 'okay', label: 'Okay', icon: Smile },
  { id: 'tired', label: 'Tired', icon: BatteryLow },
  { id: 'stressed', label: 'Stressed', icon: CloudRain },
];

interface JournalViewProps {
  entries: JournalEntry[];
  onSaveEntry: (params: {
    mood: MoodId;
    win: string;
    note: string;
  }) => void;
  onDeleteEntry: (id: string) => void;
}

export function JournalView({
  entries,
  onSaveEntry,
  onDeleteEntry,
}: JournalViewProps) {
  const todayStr = getTodayDateStr();
  const existingToday = entries.find((e) => e.date === todayStr);

  const [mood, setMood] = useState<MoodId>(existingToday?.mood ?? 'calm');
  const [win, setWin] = useState(existingToday?.win ?? '');
  const [note, setNote] = useState(existingToday?.note ?? '');
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanWin = win.trim();
    if (!cleanWin) {
      setError('Share at least one small win from today before saving.');
      return;
    }
    setError('');
    onSaveEntry({
      mood,
      win: cleanWin,
      note: note.trim(),
    });
    setSavedNotice(
      existingToday
        ? 'Today’s check-in updated!'
        : 'Check-in saved! +20 XP added to your progress.'
    );
    window.setTimeout(() => setSavedNotice(''), 3500);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Daily Check-in Form */}
      <div className="lg:col-span-6 bg-[#111622] border border-[#1E2638] rounded-2xl p-6">
        <div className="flex items-start justify-between gap-3 mb-5">
          <div>
            <h1 className="text-2xl font-bold text-slate-100">Daily Journal</h1>
            <p className="text-xs text-slate-400 mt-1">
              Check in with how you’re feeling and log one win from today (+20 XP daily).
            </p>
          </div>
          <BookHeart className="w-5 h-5 text-emerald-400 shrink-0 mt-1" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Mood Selector */}
          <div>
            <span className="block text-xs font-medium text-slate-300 mb-2">
              How are you feeling today?
            </span>
            <div className="grid grid-cols-5 gap-2">
              {MOOD_OPTIONS.map((m) => {
                const Icon = m.icon;
                const active = mood === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMood(m.id)}
                    aria-pressed={active}
                    className={`min-h-[64px] px-1.5 py-2 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-colors ${
                      active
                        ? 'bg-emerald-500/15 border-emerald-500/60 text-emerald-300'
                        : 'bg-[#090C12] border-[#1E2638] text-slate-400 hover:border-slate-600 hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="text-[11px] font-medium leading-none">{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* One Win From Today */}
          <div>
            <label htmlFor="journal-win" className="block text-xs font-medium text-slate-300 mb-1.5">
              One win from today
            </label>
            <input
              id="journal-win"
              type="text"
              maxLength={140}
              value={win}
              onChange={(e) => {
                setWin(e.target.value);
                setError('');
              }}
              placeholder="e.g., Finished math homework early or went for a walk"
              className="w-full h-11 px-3.5 rounded-xl bg-[#090C12] border border-[#1E2638] text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Optional Reflection Note */}
          <div>
            <label htmlFor="journal-note" className="block text-xs font-medium text-slate-300 mb-1.5">
              Reflection note (optional)
            </label>
            <textarea
              id="journal-note"
              rows={4}
              maxLength={800}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Anything on your mind, what helped today, or one thing to try tomorrow..."
              className="w-full p-3.5 rounded-xl bg-[#090C12] border border-[#1E2638] text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 resize-none"
            />
          </div>

          {error && <p className="text-xs text-rose-400">{error}</p>}

          {savedNotice && (
            <div className="flex items-center gap-2 text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-3.5 py-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{savedNotice}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full min-h-[48px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#090C12] font-semibold text-sm transition-colors"
          >
            {existingToday ? 'Update Today’s Check-In' : 'Save Daily Check-In'}
          </button>
        </form>
      </div>

      {/* Saved History */}
      <div className="lg:col-span-6 bg-[#111622] border border-[#1E2638] rounded-2xl p-6 flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-100">Saved History</h2>
            <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
              {entries.length} {entries.length === 1 ? 'entry' : 'entries'} saved on this device
            </p>
          </div>
        </div>

        {entries.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-12 px-4 rounded-xl bg-[#090C12] border border-[#1E2638]">
            <BookHeart className="w-8 h-8 text-slate-600 mb-3" />
            <p className="text-sm font-medium text-slate-300">No journal entries yet</p>
            <p className="text-xs text-slate-500 mt-1 max-w-xs">
              Log your first win today — even tiny moments like getting enough sleep or helping a friend count.
            </p>
          </div>
        ) : (
          <div className="space-y-3 overflow-y-auto max-h-[540px] pr-1">
            {entries.map((entry) => {
              const moodMeta = MOOD_OPTIONS.find((m) => m.id === entry.mood);
              const MoodIcon = moodMeta?.icon ?? Smile;
              return (
                <div
                  key={entry.id}
                  className="p-4 rounded-xl bg-[#090C12] border border-[#1E2638] space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <MoodIcon className="w-4 h-4 text-emerald-400" />
                      <span className="font-medium text-slate-200">
                        {moodMeta?.label ?? entry.mood}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{entry.date}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteEntry(entry.id)}
                      aria-label={`Delete journal entry from ${entry.date}`}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:text-rose-400 hover:bg-[#171D2C] transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <p className="text-sm font-semibold text-slate-100 leading-snug">
                    Win: {entry.win}
                  </p>

                  {entry.note && (
                    <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
                      {entry.note}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
