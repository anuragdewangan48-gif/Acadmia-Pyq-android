import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Flame, Coffee, Sparkles, BookOpen, Clock } from 'lucide-react';

interface PanicMeterModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const HOUR_PRESETS = [
  { label: '2h (Cooked)', value: 2 },
  { label: '6h (All-Nighter)', value: 6 },
  { label: '12h (Tonight)', value: 12 },
  { label: '24h (1 Day)', value: 24 },
  { label: '48h (Chill)', value: 48 },
];

export const PanicMeterModal: React.FC<PanicMeterModalProps> = ({ isOpen, onClose }) => {
  const [hoursLeft, setHoursLeft] = useState<number>(12);
  const [unitsStudied, setUnitsStudied] = useState<number>(2);

  const rawScore = Math.min(
    100,
    Math.max(5, Math.round(unitsStudied * 17 + Math.min(hoursLeft, 48) * 0.45))
  );

  const getStatus = (score: number) => {
    if (score >= 85) {
      return {
        title: 'Topper Aura',
        subtitle: 'You actually started early? Teach us your ways.',
        badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        bar: 'from-emerald-400 to-teal-500',
      };
    }
    if (score >= 60) {
      return {
        title: 'Controlled Chaos',
        subtitle: 'Solid base. Solve 2 more PYQs and you are golden.',
        badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
        bar: 'from-blue-500 to-indigo-600',
      };
    }
    if (score >= 35) {
      return {
        title: 'Coffee IV Drip Required',
        subtitle: 'Stick strictly to repeated End-Sem numericals & diagrams.',
        badge: 'bg-amber-50 text-amber-800 border-amber-200',
        bar: 'from-amber-400 to-orange-500',
      };
    }
    return {
      title: 'Strategic Guessing Mode',
      subtitle: 'Step 1: Breathe. Step 2: Open "Must Revise" & pray Q3 repeats.',
      badge: 'bg-rose-50 text-rose-700 border-rose-200',
      bar: 'from-rose-500 to-pink-600',
    };
  };

  const status = getStatus(rawScore);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-500 text-white flex items-center justify-center shadow-xs">
                  <Flame className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Exam Survival Calculator
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Tap your prep state to compute survival odds
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close Panic Meter"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Tactile Pill Selectors instead of plain range sliders */}
            <div className="space-y-4 text-xs">
              <div className="space-y-2">
                <div className="flex items-center justify-between font-semibold text-slate-700 dark:text-slate-200">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-indigo-500" />
                    Time left until exam
                  </span>
                  <span className="font-mono font-bold text-indigo-600">{hoursLeft}h</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {HOUR_PRESETS.map((preset) => (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => setHoursLeft(preset.value)}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition ${
                        hoursLeft === preset.value
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between font-semibold text-slate-700 dark:text-slate-200">
                  <span className="inline-flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-emerald-500" />
                    Units studied (out of 5)
                  </span>
                  <span className="font-mono font-bold text-emerald-600">{unitsStudied} / 5</span>
                </div>
                <div className="grid grid-cols-6 gap-1.5">
                  {[0, 1, 2, 3, 4, 5].map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setUnitsStudied(u)}
                      className={`py-2 rounded-xl text-xs font-extrabold border transition ${
                        unitsStudied === u
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Animated Result Card */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-3">
              <div className="flex items-center justify-between">
                <span className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${status.badge}`}>
                  {status.title}
                </span>
                <span className="text-lg font-black text-slate-900 dark:text-white font-mono">
                  {rawScore}%
                </span>
              </div>

              <div className="w-full h-3 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <motion.div
                  animate={{ width: `${rawScore}%` }}
                  transition={{ type: 'spring', stiffness: 220, damping: 24 }}
                  className={`h-full rounded-full bg-gradient-to-r ${status.bar}`}
                />
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2">
                <Coffee className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>{status.subtitle}</span>
              </p>
            </div>

            <button
              onClick={onClose}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Back to Studying</span>
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
