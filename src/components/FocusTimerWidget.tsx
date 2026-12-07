import React, { useState, useEffect } from 'react';
import { Timer, Play, Pause, RotateCcw, Flame, ChevronDown, ChevronUp } from 'lucide-react';
import { useToast } from './ToastContext.js';

interface FocusTimerWidgetProps {
  onSessionComplete: () => void;
}

const POMODORO_SECONDS = 25 * 60;

export const FocusTimerWidget: React.FC<FocusTimerWidgetProps> = ({ onSessionComplete }) => {
  const { showToast } = useToast();
  const [expanded, setExpanded] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(POMODORO_SECONDS);
  const [running, setRunning] = useState(false);
  const [streak, setStreak] = useState<number>(() => {
    const saved = Number(localStorage.getItem('academia_study_streak_v1') || '1');
    return isNaN(saved) || saved < 1 ? 1 : saved;
  });

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          const nextStreak = streak + 1;
          setStreak(nextStreak);
          localStorage.setItem('academia_study_streak_v1', String(nextStreak));
          showToast('25-minute focus session complete! Streak updated.', 'success');
          onSessionComplete();
          return POMODORO_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, streak, onSessionComplete, showToast]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="fixed bottom-4 left-4 z-40">
      {!expanded ? (
        <button
          id="focus-timer-pill"
          onClick={() => setExpanded(true)}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-slate-900 dark:bg-slate-800 text-white shadow-lg border border-slate-700/80 text-xs font-bold hover:bg-slate-800 transition active:scale-95"
          title="Open 25-min Focus Timer & Study Streak"
        >
          <Timer className={`w-4 h-4 ${running ? 'text-emerald-400 animate-pulse' : 'text-indigo-400'}`} />
          <span className="font-mono">{mins}:{secs}</span>
          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-amber-500/20 text-amber-300 text-[10px]">
            <Flame className="w-3 h-3" /> {streak}
          </span>
          <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
        </button>
      ) : (
        <div className="w-64 bg-white dark:bg-slate-900 rounded-2xl p-4 shadow-2xl border border-slate-200 dark:border-slate-700 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-white">
              <Timer className="w-4 h-4 text-indigo-600" />
              <span>Lo-Fi Focus Timer</span>
            </div>
            <button
              onClick={() => setExpanded(false)}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
              aria-label="Minimize timer"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 rounded-xl border border-slate-200/80 dark:border-slate-700">
            <span className="text-2xl font-black font-mono text-slate-900 dark:text-white tracking-tight">
              {mins}:{secs}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold">
              <Flame className="w-3.5 h-3.5 text-amber-600" />
              {streak} streak
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setRunning((r) => !r)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition"
            >
              {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{running ? 'Pause' : 'Start 25m'}</span>
            </button>
            <button
              onClick={() => {
                setRunning(false);
                setSecondsLeft(POMODORO_SECONDS);
              }}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 transition"
              title="Reset timer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
