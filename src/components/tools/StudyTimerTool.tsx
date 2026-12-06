import { useEffect, useState } from 'react';
import { BookOpen, Coffee, Pause, Play, RotateCcw, SkipForward } from 'lucide-react';

interface StudyPreset {
  id: string;
  label: string;
  focusMin: number;
  breakMin: number;
  xpReward: number;
}

const STUDY_PRESETS: StudyPreset[] = [
  { id: '15-5', label: '15 / 5', focusMin: 15, breakMin: 5, xpReward: 25 },
  { id: '25-5', label: '25 / 5', focusMin: 25, breakMin: 5, xpReward: 40 },
  { id: '40-10', label: '40 / 10', focusMin: 40, breakMin: 10, xpReward: 60 },
];

interface StudyTimerToolProps {
  onCompleteSession: (params: {
    type: 'study';
    label: string;
    durationMin: number;
    xpEarned: number;
  }) => void;
}

export function StudyTimerTool({ onCompleteSession }: StudyTimerToolProps) {
  const [preset, setPreset] = useState<StudyPreset>(STUDY_PRESETS[1]);
  const [subject, setSubject] = useState('Homework & Study');
  const [phase, setPhase] = useState<'focus' | 'break'>('focus');
  const [secondsLeft, setSecondsLeft] = useState(STUDY_PRESETS[1].focusMin * 60);
  const [running, setRunning] = useState(false);
  const [statusNote, setStatusNote] = useState('');

  const totalPhaseSeconds =
    (phase === 'focus' ? preset.focusMin : preset.breakMin) * 60;

  useEffect(() => {
    if (!running) return;
    if (secondsLeft > 0) {
      const id = window.setInterval(() => {
        setSecondsLeft((prev) => Math.max(0, prev - 1));
      }, 1000);
      return () => window.clearInterval(id);
    }

    // secondsLeft reached 0
    setRunning(false);
    if (phase === 'focus') {
      const cleanSubject = subject.trim() || 'Study Session';
      onCompleteSession({
        type: 'study',
        label: cleanSubject,
        durationMin: preset.focusMin,
        xpEarned: preset.xpReward,
      });
      setStatusNote(
        `Focus block complete! +${preset.xpReward} XP earned. Enjoy your ${preset.breakMin}-minute break.`
      );
      setPhase('break');
      setSecondsLeft(preset.breakMin * 60);
    } else {
      setStatusNote('Break complete! Ready for another focus block whenever you are.');
      setPhase('focus');
      setSecondsLeft(preset.focusMin * 60);
    }
  }, [running, secondsLeft, phase, preset, subject, onCompleteSession]);

  const selectPreset = (nextPreset: StudyPreset) => {
    setRunning(false);
    setPreset(nextPreset);
    setPhase('focus');
    setSecondsLeft(nextPreset.focusMin * 60);
    setStatusNote('');
  };

  const resetTimer = () => {
    setRunning(false);
    setSecondsLeft(
      (phase === 'focus' ? preset.focusMin : preset.breakMin) * 60
    );
    setStatusNote('');
  };

  const togglePhase = () => {
    setRunning(false);
    const nextPhase = phase === 'focus' ? 'break' : 'focus';
    setPhase(nextPhase);
    setSecondsLeft(
      (nextPhase === 'focus' ? preset.focusMin : preset.breakMin) * 60
    );
    setStatusNote('');
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const progress = Math.max(0, Math.min(1, 1 - secondsLeft / Math.max(1, totalPhaseSeconds)));
  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left Config & Presets */}
      <div className="lg:col-span-5 bg-[#111622] border border-[#1E2638] rounded-2xl p-6 space-y-5">
        <div>
          <h2 className="text-lg font-bold text-slate-100">Study Timer</h2>
          <p className="text-xs text-slate-400 mt-1">
            Pick a focus/break rhythm, label your subject, and earn XP for every finished focus block.
          </p>
        </div>

        <div>
          <label htmlFor="study-subject" className="block text-xs font-medium text-slate-300 mb-1.5">
            Subject or Task Label
          </label>
          <input
            id="study-subject"
            type="text"
            maxLength={50}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="e.g., Algebra Chapter 4, Essay Outline"
            className="w-full h-11 px-3.5 rounded-xl bg-[#090C12] border border-[#1E2638] text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
          />
        </div>

        <div>
          <span className="block text-xs font-medium text-slate-300 mb-2">
            Focus / Break Preset
          </span>
          <div className="grid grid-cols-3 gap-2">
            {STUDY_PRESETS.map((p) => {
              const active = preset.id === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => selectPreset(p)}
                  className={`min-h-[56px] px-3 py-2 rounded-xl border text-center transition-colors ${
                    active
                      ? 'bg-sky-500/15 border-sky-400/60 text-slate-100'
                      : 'bg-[#090C12] border-[#1E2638] text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <div className="font-mono tabular-nums text-sm font-bold">{p.label}</div>
                  <div className="text-[11px] text-amber-400 font-mono tabular-nums mt-0.5">
                    +{p.xpReward} XP
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-2 border-t border-[#1E2638] text-xs text-slate-400 space-y-1.5">
          <p>Tip: Put your phone out of reach or pair this timer with Focus Lock for fewer interruptions.</p>
        </div>
      </div>

      {/* Right Circular Countdown */}
      <div className="lg:col-span-7 bg-[#111622] border border-[#1E2638] rounded-2xl p-6 sm:p-8 flex flex-col items-center justify-center text-center">
        <div className="flex items-center gap-2 text-xs font-semibold text-sky-400 mb-4">
          {phase === 'focus' ? (
            <>
              <BookOpen className="w-4 h-4" />
              <span>Focus Session · {subject.trim() || 'Study'}</span>
            </>
          ) : (
            <>
              <Coffee className="w-4 h-4 text-emerald-400" />
              <span className="text-emerald-400">Rest Break · Stretch & Hydrate</span>
            </>
          )}
        </div>

        <div className="relative w-52 h-52 flex items-center justify-center">
          <svg className="w-52 h-52 -rotate-90" viewBox="0 0 200 200">
            <circle
              cx="100"
              cy="100"
              r={radius}
              stroke="#1E2638"
              strokeWidth="10"
              fill="none"
            />
            <circle
              cx="100"
              cy="100"
              r={radius}
              stroke={phase === 'focus' ? '#38BDF8' : '#10B981'}
              strokeWidth="10"
              strokeLinecap="round"
              fill="none"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-all duration-500"
            />
          </svg>
          <div className="absolute flex flex-col items-center">
            <span className="font-mono tabular-nums text-4xl sm:text-5xl font-bold text-slate-100">
              {mins}:{secs}
            </span>
            <span className="text-xs text-slate-400 mt-1">
              {phase === 'focus' ? `+${preset.xpReward} XP on finish` : 'Recharge time'}
            </span>
          </div>
        </div>

        {statusNote && (
          <p className="mt-4 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-4 py-2 max-w-md">
            {statusNote}
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              setStatusNote('');
              setRunning((r) => !r);
            }}
            className="min-h-[48px] px-7 py-3 rounded-xl bg-sky-400 hover:bg-sky-300 text-[#090C12] font-semibold text-sm flex items-center gap-2 transition-colors"
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{running ? 'Pause' : 'Start Timer'}</span>
          </button>

          <button
            type="button"
            onClick={resetTimer}
            aria-label="Reset timer"
            className="min-h-[48px] min-w-[48px] px-4 py-3 rounded-xl bg-[#171D2C] hover:bg-[#1E2638] border border-[#263047] text-slate-200 text-sm flex items-center gap-2 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={togglePhase}
            className="min-h-[48px] px-4 py-3 rounded-xl bg-[#171D2C] hover:bg-[#1E2638] border border-[#263047] text-slate-300 text-xs font-medium flex items-center gap-1.5 transition-colors"
          >
            <SkipForward className="w-4 h-4" />
            <span>{phase === 'focus' ? 'Switch to Break' : 'Switch to Focus'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
