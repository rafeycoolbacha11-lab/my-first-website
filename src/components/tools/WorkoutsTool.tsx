import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Dumbbell,
  HeartHandshake,
  Pause,
  Play,
  SkipForward,
  X,
} from 'lucide-react';
import { REST_DAY_GUIDANCE, WORKOUT_ROUTINES } from '../../data/workouts';
import type { WorkoutRoutine } from '../../types';

interface WorkoutsToolProps {
  onCompleteSession: (params: {
    type: 'workout';
    label: string;
    durationMin: number;
    xpEarned: number;
  }) => void;
}

export function WorkoutsTool({ onCompleteSession }: WorkoutsToolProps) {
  const [activeRoutine, setActiveRoutine] = useState<WorkoutRoutine | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [stepSecondsLeft, setStepSecondsLeft] = useState(0);
  const [running, setRunning] = useState(false);
  const [completedMessage, setCompletedMessage] = useState('');

  const startRoutine = (routine: WorkoutRoutine) => {
    setActiveRoutine(routine);
    setStepIndex(0);
    setStepSecondsLeft(routine.steps[0].durationSec);
    setRunning(true);
    setCompletedMessage('');
  };

  const finishRoutine = (routine: WorkoutRoutine) => {
    setRunning(false);
    onCompleteSession({
      type: 'workout',
      label: routine.title,
      durationMin: routine.totalMinutes,
      xpEarned: routine.xpReward,
    });
    setCompletedMessage(`Nice work completing ${routine.title}! +${routine.xpReward} XP earned.`);
    setActiveRoutine(null);
  };

  useEffect(() => {
    if (!activeRoutine || !running) return;
    if (stepSecondsLeft > 0) {
      const id = window.setInterval(() => {
        setStepSecondsLeft((prev) => Math.max(0, prev - 1));
      }, 1000);
      return () => window.clearInterval(id);
    }
    // stepSecondsLeft reached 0
    const nextIdx = stepIndex + 1;
    if (nextIdx < activeRoutine.steps.length) {
      setStepIndex(nextIdx);
      setStepSecondsLeft(activeRoutine.steps[nextIdx].durationSec);
    } else {
      finishRoutine(activeRoutine);
    }
  }, [activeRoutine, running, stepSecondsLeft, stepIndex]);

  const handleNextStep = () => {
    if (!activeRoutine) return;
    const nextIdx = stepIndex + 1;
    if (nextIdx < activeRoutine.steps.length) {
      setStepIndex(nextIdx);
      setStepSecondsLeft(activeRoutine.steps[nextIdx].durationSec);
    } else {
      finishRoutine(activeRoutine);
    }
  };

  const currentStep = activeRoutine ? activeRoutine.steps[stepIndex] : null;

  return (
    <div className="space-y-5">
      {completedMessage && (
        <div className="bg-emerald-500/10 border border-emerald-500/40 rounded-2xl px-4 py-3 flex items-center gap-2.5 text-sm text-emerald-300">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>{completedMessage}</span>
        </div>
      )}

      {/* Active Guided Step Timer Player */}
      {activeRoutine && currentStep && (
        <div className="bg-[#111622] border border-emerald-500/40 rounded-2xl p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-emerald-400">
                {currentStep.phase} · Step {stepIndex + 1} of {activeRoutine.steps.length}
              </p>
              <h3 className="text-xl sm:text-2xl font-bold text-slate-100 mt-1">
                {currentStep.title}
              </h3>
              <p className="text-sm text-slate-300 mt-1.5 max-w-xl leading-relaxed">
                {currentStep.instruction}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setActiveRoutine(null);
              }}
              aria-label="Stop guided workout"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-100 hover:bg-[#171D2C]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#1E2638]">
            <div>
              <span className="font-mono tabular-nums text-4xl font-bold text-slate-100">
                {String(Math.floor(stepSecondsLeft / 60)).padStart(2, '0')}:
                {String(stepSecondsLeft % 60).padStart(2, '0')}
              </span>
              <span className="text-xs text-slate-400 ml-3">
                Listen to your body — pause anytime
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#090C12] font-semibold text-sm flex items-center gap-2 transition-colors"
              >
                {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{running ? 'Pause' : 'Resume'}</span>
              </button>
              <button
                type="button"
                onClick={handleNextStep}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#171D2C] hover:bg-[#1E2638] border border-[#263047] text-slate-200 text-sm font-medium flex items-center gap-1.5 transition-colors"
              >
                <SkipForward className="w-4 h-4" />
                <span>
                  {stepIndex + 1 === activeRoutine.steps.length ? 'Finish' : 'Next Step'}
                </span>
              </button>
            </div>
          </div>

          {/* Step Progress Bar */}
          <div className="grid grid-cols-6 gap-1.5">
            {activeRoutine.steps.map((st, idx) => (
              <div
                key={st.title + idx}
                className={`h-1.5 rounded-full ${
                  idx < stepIndex
                    ? 'bg-emerald-500'
                    : idx === stepIndex
                    ? 'bg-emerald-400'
                    : 'bg-[#1E2638]'
                }`}
              />
            ))}
          </div>
        </div>
      )}

      {/* Routine Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {WORKOUT_ROUTINES.map((routine) => (
          <div
            key={routine.id}
            className="bg-[#111622] border border-[#1E2638] rounded-2xl p-5 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-400">
                    {routine.level} · {routine.totalMinutes} min ·{' '}
                    <span className="font-mono tabular-nums text-amber-400">
                      +{routine.xpReward} XP
                    </span>
                  </p>
                  <h3 className="text-lg font-bold text-slate-100 mt-1">{routine.title}</h3>
                </div>
                <div className="w-10 h-10 rounded-xl bg-[#090C12] border border-[#1E2638] flex items-center justify-center text-emerald-400 shrink-0">
                  <Dumbbell className="w-5 h-5" />
                </div>
              </div>

              <div className="mt-4 space-y-1.5">
                {routine.steps.map((s, i) => (
                  <div
                    key={s.title + i}
                    className="flex items-center justify-between text-xs text-slate-300 py-1 border-b border-[#1E2638]/70 last:border-b-0"
                  >
                    <span className="truncate pr-2">
                      <span className="text-slate-500">{s.phase}: </span>
                      {s.title}
                    </span>
                    <span className="font-mono tabular-nums text-slate-400 shrink-0">
                      {s.durationSec}s
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => startRoutine(routine)}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[#171D2C] hover:bg-emerald-500 hover:text-[#090C12] border border-[#263047] text-slate-100 font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <Play className="w-4 h-4" />
              <span>Start Guided Routine</span>
            </button>
          </div>
        ))}
      </div>

      {/* Rest-Day Guidance Card */}
      <div className="bg-[#111622] border border-[#1E2638] rounded-2xl p-5">
        <div className="flex items-center gap-2.5 mb-2.5">
          <HeartHandshake className="w-5 h-5 text-emerald-400" />
          <h3 className="text-base font-bold text-slate-100">Rest-Day Guidance</h3>
        </div>
        <ul className="space-y-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
          {REST_DAY_GUIDANCE.map((tip) => (
            <li key={tip} className="flex items-start gap-2">
              <span className="text-emerald-400 mt-0.5">•</span>
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
