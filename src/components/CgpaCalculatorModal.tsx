import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Calculator, Plus, Trash2, Award } from 'lucide-react';

interface CgpaCalculatorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface SubjectRow {
  id: string;
  name: string;
  credits: number;
  gradePoint: number;
}

const GRADE_OPTIONS = [
  { label: 'O / A+ (10)', value: 10 },
  { label: 'A (9)', value: 9 },
  { label: 'B+ (8)', value: 8 },
  { label: 'B (7)', value: 7 },
  { label: 'C (6)', value: 6 },
  { label: 'P (5)', value: 5 },
  { label: 'F (0)', value: 0 },
];

export const CgpaCalculatorModal: React.FC<CgpaCalculatorModalProps> = ({ isOpen, onClose }) => {
  const [rows, setRows] = useState<SubjectRow[]>([
    { id: '1', name: 'Operating Systems', credits: 4, gradePoint: 9 },
    { id: '2', name: 'DBMS', credits: 4, gradePoint: 10 },
    { id: '3', name: 'Algorithms', credits: 3, gradePoint: 8 },
  ]);

  const totalCredits = rows.reduce((sum, r) => sum + (Number(r.credits) || 0), 0);
  const weightedSum = rows.reduce((sum, r) => sum + (Number(r.credits) || 0) * r.gradePoint, 0);
  const sgpa = totalCredits > 0 ? (weightedSum / totalCredits).toFixed(2) : '0.00';

  const addRow = () => {
    setRows((prev) => [
      ...prev,
      { id: String(Date.now()), name: `Subject ${prev.length + 1}`, credits: 3, gradePoint: 9 },
    ]);
  };

  const removeRow = (id: string) => {
    if (rows.length <= 1) return;
    setRows((prev) => prev.filter((r) => r.id !== id));
  };

  const updateRow = (id: string, field: keyof SubjectRow, value: string | number) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            className="bg-white dark:bg-zinc-900 rounded-3xl max-w-lg w-full p-6 border border-slate-200 dark:border-zinc-800 shadow-2xl space-y-5"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-500 text-white flex items-center justify-center">
                  <Calculator className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    SGPA / Grade Calculator
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                    Estimate your semester GPA based on credits & expected grades
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-zinc-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Live SGPA Display */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-indigo-500/10 border border-emerald-500/20 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Award className="w-6 h-6 text-emerald-500" />
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                    Estimated SGPA
                  </div>
                  <div className="text-xs text-slate-600 dark:text-zinc-300">
                    {totalCredits} Total Credits
                  </div>
                </div>
              </div>
              <div className="text-3xl font-black font-mono text-emerald-600 dark:text-emerald-400">
                {sgpa}
              </div>
            </div>

            {/* Subject Rows */}
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1 text-xs">
              {rows.map((row) => (
                <div key={row.id} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    value={row.name}
                    onChange={(e) => updateRow(row.id, 'name', e.target.value)}
                    placeholder="Subject"
                    className="col-span-5 px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-slate-900 dark:text-white"
                  />
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={row.credits}
                    onChange={(e) => updateRow(row.id, 'credits', Number(e.target.value))}
                    className="col-span-2 px-2 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-center font-mono text-slate-900 dark:text-white"
                    title="Credits"
                  />
                  <select
                    value={row.gradePoint}
                    onChange={(e) => updateRow(row.id, 'gradePoint', Number(e.target.value))}
                    className="col-span-4 px-2 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-slate-900 dark:text-white font-semibold"
                  >
                    {GRADE_OPTIONS.map((g) => (
                      <option key={g.value} value={g.value}>{g.label}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => removeRow(row.id)}
                    className="col-span-1 p-1.5 text-slate-400 hover:text-rose-500 flex justify-center"
                    title="Remove subject"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={addRow}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-xs font-bold text-slate-700 dark:text-zinc-200 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Subject</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition"
              >
                Done
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
