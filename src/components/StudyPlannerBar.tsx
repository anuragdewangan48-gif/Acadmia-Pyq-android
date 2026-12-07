import React, { useState, useEffect } from 'react';
import { Clock, Plus, X, Eye, Timer } from 'lucide-react';
import { ResourceDoc, ExamCountdownItem } from '../types.js';

interface StudyPlannerBarProps {
  recentlyViewed: ResourceDoc[];
  countdowns: ExamCountdownItem[];
  onAddCountdown: (item: Omit<ExamCountdownItem, 'id'>) => void;
  onRemoveCountdown: (id: string) => void;
  onPreview: (resource: ResourceDoc) => void;
}

function getCountdownParts(dateStr: string, nowMs: number) {
  const target = new Date(`${dateStr}T09:00:00`);
  const diffMs = target.getTime() - nowMs;
  if (diffMs <= 0) {
    const todayStart = new Date(nowMs);
    todayStart.setHours(0, 0, 0, 0);
    const targetDay = new Date(`${dateStr}T00:00:00`);
    const dayDiff = Math.ceil((targetDay.getTime() - todayStart.getTime()) / 86400000);
    if (dayDiff === 0) return { label: 'Today!', days: 0 };
    return { label: 'Passed', days: dayDiff };
  }
  const totalMinutes = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const mins = totalMinutes % 60;
  return {
    label: days > 0 ? `${days}d ${hours}h` : `${hours}h ${mins}m`,
    days,
  };
}

export const StudyPlannerBar: React.FC<StudyPlannerBarProps> = ({
  recentlyViewed,
  countdowns,
  onAddCountdown,
  onRemoveCountdown,
  onPreview,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [subject, setSubject] = useState('');
  const [examDate, setExamDate] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const interval = setInterval(() => setNowMs(Date.now()), 60000);
    return () => clearInterval(interval);
  }, []);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !examDate) return;
    onAddCountdown({ subject: subject.trim(), examDate });
    setSubject('');
    setExamDate('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-2">
      {/* Lightweight Floating Pill Strip */}
      <div className="flex items-center justify-between gap-2 flex-wrap px-1">
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          <button
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/85 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800 shadow-2xs text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-indigo-300 transition"
          >
            <Timer className="w-3.5 h-3.5 text-indigo-600" />
            <span>{countdowns.length === 0 ? 'Set Exam Date' : 'Add Exam'}</span>
            <Plus className="w-3 h-3 text-slate-400" />
          </button>

          {countdowns.map((c) => {
            const { label, days } = getCountdownParts(c.examDate, nowMs);
            const badgeColor =
              days <= 2
                ? 'bg-rose-50/90 text-rose-700 border-rose-200'
                : days <= 7
                  ? 'bg-amber-50/90 text-amber-800 border-amber-200'
                  : 'bg-emerald-50/90 text-emerald-700 border-emerald-200';
            return (
              <span
                key={c.id}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold border shadow-2xs ${badgeColor}`}
              >
                <span>{c.subject}</span>
                <span className="font-mono font-bold">{label}</span>
                <button
                  onClick={() => onRemoveCountdown(c.id)}
                  className="hover:opacity-70"
                  aria-label="Remove exam countdown"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            );
          })}

          {recentlyViewed.length > 0 && (
            <div className="hidden md:flex items-center gap-1.5 overflow-x-auto pl-2 border-l border-slate-200 dark:border-slate-800">
              <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              {recentlyViewed.slice(0, 3).map((item) => (
                <button
                  key={item._id}
                  onClick={() => onPreview(item)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/80 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-300 hover:text-indigo-600 hover:border-indigo-200 max-w-[160px] transition"
                  title={item.title}
                >
                  <Eye className="w-3 h-3 text-indigo-500 shrink-0" />
                  <span className="truncate">{item.title}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {showAddForm && (
        <form
          onSubmit={handleAdd}
          className="inline-flex flex-wrap items-center gap-2 p-2.5 rounded-2xl bg-white/90 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm"
        >
          <input
            type="text"
            placeholder="Subject (e.g. OS End-Sem)"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none"
          />
          <input
            type="date"
            value={examDate}
            onChange={(e) => setExamDate(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none"
          />
          <button
            type="submit"
            className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition"
          >
            Save
          </button>
        </form>
      )}
    </div>
  );
};
