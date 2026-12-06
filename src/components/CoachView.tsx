import { useEffect, useRef, useState } from 'react';
import { Info, Send, Sparkles, Trash2 } from 'lucide-react';
import { getRankForXp } from '../data/ranksAndBadges';
import type { ChatMessage, Habit, HabitCompletion, UserProfile } from '../types';
import { calculateMomentumStreak, getTodayDateStr } from '../utils/streaks';

const STARTER_PROMPTS = [
  'Help me plan a simple 15-minute study routine',
  'I broke a streak — how do I bounce back?',
  'Give me a calm wind-down tip for better sleep',
  'How do I start a conversation with someone new?',
];

interface CoachViewProps {
  profile: UserProfile;
  habits: Habit[];
  completions: HabitCompletion[];
  messages: ChatMessage[];
  onAddMessage: (msg: ChatMessage) => void;
  onClearChat: () => void;
}

export function CoachView({
  profile,
  habits,
  completions,
  messages,
  onAddMessage,
  onClearChat,
}: CoachViewProps) {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, loading]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `msg_u_${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: Date.now(),
    };
    onAddMessage(userMsg);
    setInput('');
    setLoading(true);

    const todayStr = getTodayDateStr();
    const completedToday = habits.filter((h) =>
      completions.some((c) => c.habitId === h.id && c.date === todayStr)
    ).length;
    const rank = getRankForXp(profile.totalXp);
    const momentum = calculateMomentumStreak(completions, todayStr);

    try {
      const response = await fetch('/api/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: messages.slice(-8).map((m) => ({
            role: m.role,
            text: m.text,
          })),
          userContext: {
            name: profile.name,
            goals: profile.goals,
            freeTimeMinutes: profile.freeTimeMinutes,
            rankName: rank.name,
            totalXp: profile.totalXp,
            habitsSummary: habits.map((h) => h.title).slice(0, 6),
            completedToday,
            totalHabits: habits.length,
            momentumStreak: momentum.streakDays,
          },
        }),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        const fallbackText =
          data.errorCode === 'QUOTA_EXCEEDED'
            ? "I'm taking a quick breather because the AI coach reached its usage limit right now. Meanwhile, try picking your easiest 5-minute habit on the Today tab or running a quick 15/5 Study Timer — small steps still count!"
            : data.error ||
              "I couldn't reach the coach right now. Try taking one 5-minute step on Today's checklist, and check back in a moment!";

        onAddMessage({
          id: `msg_m_${Date.now()}`,
          role: 'model',
          text: fallbackText,
          timestamp: Date.now(),
        });
      } else {
        onAddMessage({
          id: `msg_m_${Date.now()}`,
          role: 'model',
          text: data.reply,
          timestamp: Date.now(),
        });
      }
    } catch {
      onAddMessage({
        id: `msg_m_${Date.now()}`,
        role: 'model',
        text: "Looks like the connection dropped for a second. While we reconnect, you can still use your Checklist, Study Timer, Workouts, and Journal offline anytime!",
        timestamp: Date.now(),
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <div className="bg-[#111622] border border-[#1E2638] rounded-2xl flex flex-col h-[calc(100vh-12rem)] min-h-[480px] max-h-[720px]">
      {/* Header */}
      <div className="px-5 py-4 border-b border-[#1E2638] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-100">AI Habit Coach</h1>
            <p className="text-xs text-slate-400">
              Tailored to your goals · {profile.freeTimeMinutes} min/day plan
            </p>
          </div>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={onClearChat}
            className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium text-slate-400 hover:text-slate-100 hover:bg-[#171D2C] flex items-center gap-1.5 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        )}
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {messages.length === 0 ? (
          <div className="space-y-5 max-w-xl mx-auto py-4">
            <div className="bg-[#090C12] border border-[#1E2638] rounded-2xl p-5">
              <p className="text-sm font-semibold text-slate-100">
                Hey {profile.name}! Ready for a practical next step?
              </p>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                Ask me how to fit habits around school, stay focused without burning out, or get unstuck on a tough day.
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-400">Try asking:</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="min-h-[48px] text-left px-3.5 py-2.5 rounded-xl bg-[#090C12] hover:bg-[#171D2C] border border-[#1E2638] hover:border-slate-600 text-xs text-slate-200 transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-emerald-500 text-[#090C12] font-medium'
                    : 'bg-[#090C12] border border-[#1E2638] text-slate-200'
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))
        )}

        {loading && (
          <div className="flex justify-start">
            <div className="bg-[#090C12] border border-[#1E2638] rounded-2xl px-4 py-3 text-xs text-slate-400">
              Coach is thinking...
            </div>
          </div>
        )}
        <div ref={scrollEndRef} />
      </div>

      {/* Safety Notice + Input Bar */}
      <div className="p-4 border-t border-[#1E2638] space-y-2.5">
        <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
          <Info className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <span>
            Practical habit coaching only. For health or emotional support, please talk with a parent, trusted adult, or doctor.
          </span>
        </div>

        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            type="text"
            maxLength={600}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask your coach for advice..."
            disabled={loading}
            className="flex-1 h-12 px-4 rounded-xl bg-[#090C12] border border-[#1E2638] text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label="Send message"
            className="min-h-[48px] min-w-[48px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:hover:bg-emerald-500 text-[#090C12] font-semibold flex items-center justify-center transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
