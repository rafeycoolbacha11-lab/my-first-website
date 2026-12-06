import { motion, AnimatePresence } from 'motion/react';
import { Sparkles } from 'lucide-react';
import type { CelebrationEvent } from '../types';
import { RankCrest } from './RankCrest';

interface CelebrationModalProps {
  event: CelebrationEvent | null;
  onDismiss: () => void;
}

export function CelebrationModal({ event, onDismiss }: CelebrationModalProps) {
  return (
    <AnimatePresence>
      {event && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-sm bg-[#111622] border border-emerald-500/40 rounded-3xl p-7 text-center"
          >
            <div className="w-20 h-20 mx-auto rounded-2xl bg-[#090C12] border border-[#1E2638] flex items-center justify-center mb-4">
              <RankCrest tier={event.rank} size={58} />
            </div>

            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 mb-1">
              <Sparkles className="w-4 h-4" />
              <span>{event.type === 'rank' ? 'Rank Up Unlocked!' : 'Level Up!'}</span>
            </div>

            <h2 className="text-2xl font-bold text-slate-100">
              {event.type === 'rank' ? event.rank.name : `Level ${event.newLevel}`}
            </h2>

            <p className="text-sm text-slate-300 mt-2 leading-relaxed">
              {event.type === 'rank'
                ? event.rank.tagline
                : `You’ve reached ${event.totalXp} total XP in ${event.rank.name}. Every small habit adds up!`}
            </p>

            <div className="mt-4 py-2.5 px-4 rounded-xl bg-[#090C12] border border-[#1E2638] inline-block font-mono tabular-nums text-xs text-amber-400">
              Level {event.newLevel} · {event.totalXp} Total XP
            </div>

            <button
              type="button"
              onClick={onDismiss}
              className="mt-6 w-full min-h-[48px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#090C12] font-semibold text-sm transition-colors"
            >
              Keep Going
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
