import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  Sparkles,
  Dices,
  Flame,
  Sun,
  Bookmark,
  Upload,
  LayoutDashboard,
  FileText,
  X,
} from 'lucide-react';
import { ResourceDoc } from '../types.js';
import { NavSection } from './Navbar.js';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  resources: ResourceDoc[];
  onPreview: (resource: ResourceDoc) => void;
  onNavigate: (section: NavSection) => void;
  onCycleTheme: () => void;
  onOpenPanicMeter: () => void;
  onSpinPaper: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  resources,
  onPreview,
  onNavigate,
  onCycleTheme,
  onOpenPanicMeter,
  onSpinPaper,
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (isOpen) setQuery('');
  }, [isOpen]);

  const matchingResources = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return resources.slice(0, 5);
    return resources
      .filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          (r.subjectCode && r.subjectCode.toLowerCase().includes(q)) ||
          r.branch.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [query, resources]);

  const quickActions = [
    {
      id: 'spin',
      label: 'Spin a Random PYQ',
      icon: Dices,
      color: 'text-purple-600 bg-purple-50',
      action: () => {
        onClose();
        onSpinPaper();
      },
    },
    {
      id: 'panic',
      label: 'Open Exam Survival Calculator',
      icon: Flame,
      color: 'text-amber-600 bg-amber-50',
      action: () => {
        onClose();
        onOpenPanicMeter();
      },
    },
    {
      id: 'theme',
      label: 'Switch Theme (Light / Dark / Exam)',
      icon: Sun,
      color: 'text-indigo-600 bg-indigo-50',
      action: () => {
        onCycleTheme();
      },
    },
    {
      id: 'saved',
      label: 'Go to Saved Study Lists',
      icon: Bookmark,
      color: 'text-blue-600 bg-blue-50',
      action: () => {
        onClose();
        onNavigate('saved');
      },
    },
    {
      id: 'ai',
      label: 'Open AI Study Helper',
      icon: Sparkles,
      color: 'text-emerald-600 bg-emerald-50',
      action: () => {
        onClose();
        onNavigate('ai-helper');
      },
    },
    {
      id: 'upload',
      label: 'Upload a PYQ or Note',
      icon: Upload,
      color: 'text-rose-600 bg-rose-50',
      action: () => {
        onClose();
        onNavigate('upload');
      },
    },
    {
      id: 'dashboard',
      label: 'View Overview & Stats',
      icon: LayoutDashboard,
      color: 'text-slate-600 bg-slate-100',
      action: () => {
        onClose();
        onNavigate('dashboard');
      },
    },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 p-4 bg-slate-950/50 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -10 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="w-full max-w-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl rounded-3xl border border-white/80 dark:border-slate-800 shadow-2xl overflow-hidden"
          >
            {/* Search Input */}
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-100 dark:border-slate-800">
              <Search className="w-4 h-4 text-indigo-600 shrink-0" />
              <input
                autoFocus
                type="text"
                placeholder="Jump to any PYQ, subject code, or action..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
              />
              <button
                onClick={onClose}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-96 overflow-y-auto p-3 space-y-4">
              {/* Matching Papers */}
              {matchingResources.length > 0 && (
                <div className="space-y-1">
                  <div className="px-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    {query.trim() ? 'Matching Papers' : 'Quick Open'}
                  </div>
                  {matchingResources.map((r) => (
                    <button
                      key={r._id}
                      onClick={() => {
                        onClose();
                        onPreview(r);
                      }}
                      className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl hover:bg-indigo-50/80 dark:hover:bg-slate-800 text-left transition group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileText className="w-4 h-4 text-indigo-500 shrink-0" />
                        <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate group-hover:text-indigo-700">
                          {r.title}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
                        {r.subjectCode || r.branch}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {/* Quick Actions */}
              <div className="space-y-1">
                <div className="px-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Quick Actions
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {quickActions.map((act) => {
                    const Icon = act.icon;
                    return (
                      <button
                        key={act.id}
                        onClick={act.action}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-slate-100/80 dark:hover:bg-slate-800 text-left text-xs font-semibold text-slate-700 dark:text-slate-200 transition"
                      >
                        <span className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${act.color}`}>
                          <Icon className="w-3.5 h-3.5" />
                        </span>
                        <span className="truncate">{act.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
