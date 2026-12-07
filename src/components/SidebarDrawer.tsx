import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Search,
  LayoutDashboard,
  Sparkles,
  Upload,
  Terminal,
  ShieldCheck,
  LogOut,
  GraduationCap,
  Cpu,
  BrainCircuit,
  Radio,
  Layers,
  Database,
  ChevronRight,
  ChevronDown,
  BookOpen,
  FileQuestion,
  FlaskConical,
  Bookmark,
  Flame,
  Dices,
  Sun,
  Moon,
  Coffee,
} from 'lucide-react';
import { NavSection } from './Navbar.js';
import { ServerStatus, ThemeMode } from '../types.js';

interface SidebarDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeSection: NavSection;
  setActiveSection: (section: NavSection) => void;
  userRole: 'student' | 'admin' | null;
  onLogout: () => void;
  onOpenAdminLogin: () => void;
  branch: string;
  setBranch: (branch: string) => void;
  semester?: string;
  setSemester?: (sem: string) => void;
  category: string;
  setCategory: (cat: string) => void;
  status: ServerStatus | null;
  totalResourcesCount?: number;
  savedCount?: number;
  themeMode?: ThemeMode;
  onCycleTheme?: () => void;
  funMode?: boolean;
  onToggleFunMode?: () => void;
  onOpenPanicMeter?: () => void;
  onSpinPaper?: () => void;
}

export const SidebarDrawer: React.FC<SidebarDrawerProps> = ({
  isOpen,
  onClose,
  activeSection,
  setActiveSection,
  userRole,
  onLogout,
  onOpenAdminLogin,
  branch,
  setBranch,
  semester = '',
  setSemester,
  category,
  setCategory,
  status,
  totalResourcesCount = 0,
  savedCount = 0,
  themeMode = 'light',
  onCycleTheme,
  funMode = true,
  onToggleFunMode,
  onOpenPanicMeter,
  onSpinPaper,
}) => {
  const [filtersExpanded, setFiltersExpanded] = useState(true);
  const studentName = localStorage.getItem('academia_student_name') || '';

  const handleNav = (section: NavSection) => {
    setActiveSection(section);
    onClose();
  };

  const handleBranchSelect = (selectedBranch: string) => {
    setBranch(selectedBranch);
    setActiveSection('browse');
    onClose();
  };

  const handleSemesterSelect = (sem: string) => {
    if (!setSemester) return;
    setSemester(semester === sem ? '' : sem);
    setActiveSection('browse');
    onClose();
  };

  const handleCategorySelect = (selectedCategory: string) => {
    setCategory(selectedCategory);
    setActiveSection('browse');
    onClose();
  };

  const branches = [
    { id: '', label: 'All', icon: Layers },
    { id: 'CSE', label: 'CSE', icon: Cpu },
    { id: 'DSAI', label: 'DSAI', icon: BrainCircuit },
    { id: 'ECE', label: 'ECE', icon: Radio },
  ];

  const navItems: Array<{
    id: NavSection;
    label: string;
    icon: React.FC<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'browse', label: 'Browse Library', icon: Search },
    { id: 'saved', label: 'Saved Study Lists', icon: Bookmark, badge: savedCount },
    { id: 'dashboard', label: 'Overview & Stats', icon: LayoutDashboard },
    { id: 'ai-helper', label: 'AI Study Helper', icon: Sparkles },
    { id: 'upload', label: 'Contribute / Upload', icon: Upload },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          <motion.div
            id="sidebar-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/45 backdrop-blur-xs"
          />

          <motion.aside
            id="sidebar-drawer-panel"
            initial={{ x: '-100%', opacity: 0.6 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '-100%', opacity: 0.6 }}
            transition={{ type: 'spring', stiffness: 340, damping: 32 }}
            className="fixed inset-y-2 left-2 max-w-[310px] w-[calc(100%-1rem)] bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl rounded-3xl shadow-2xl z-50 flex flex-col justify-between border border-white/90 dark:border-slate-800 overflow-hidden"
          >
            {/* Top Brand & Close */}
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-gradient-to-r from-blue-50/80 via-indigo-50/50 to-purple-50/60 dark:from-slate-900 dark:to-slate-900">
              <div className="flex items-center space-x-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-sm shadow-blue-500/25">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-extrabold text-slate-900 dark:text-white text-sm tracking-tight leading-none">
                    AcademiaPYQ
                  </h2>
                  <span className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
                    {totalResourcesCount} verified resources
                  </span>
                </div>
              </div>

              <motion.button
                whileTap={{ scale: 0.9 }}
                id="sidebar-close-btn"
                onClick={onClose}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-white/80 dark:hover:bg-slate-800 transition"
                aria-label="Close sidebar"
              >
                <X className="w-4 h-4" />
              </motion.button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-5">
              {/* 1. Profile & Role Card */}
              <div className="p-3 rounded-2xl bg-gradient-to-br from-slate-50 to-indigo-50/60 dark:from-slate-800 dark:to-slate-800/80 border border-slate-200/70 dark:border-slate-700 flex items-center justify-between gap-2">
                <div className="flex items-center space-x-2.5 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center text-white shrink-0 ${
                      userRole === 'admin'
                        ? 'bg-gradient-to-tr from-purple-600 to-indigo-600'
                        : 'bg-gradient-to-tr from-blue-600 to-indigo-600'
                    }`}
                  >
                    {userRole === 'admin' ? <ShieldCheck className="w-4 h-4" /> : <GraduationCap className="w-4 h-4" />}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {userRole === 'admin' ? 'Admin Console' : studentName ? `Hi, ${studentName}` : 'Student Access'}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">
                      {userRole === 'admin' ? 'Moderator active' : 'Instant study mode'}
                    </div>
                  </div>
                </div>

                {userRole === 'student' ? (
                  <button
                    id="sidebar-admin-login-btn"
                    onClick={() => {
                      onClose();
                      onOpenAdminLogin();
                    }}
                    className="text-[10px] font-bold text-purple-700 bg-purple-50 hover:bg-purple-100 px-2.5 py-1 rounded-lg border border-purple-200 transition shrink-0"
                  >
                    Admin
                  </button>
                ) : (
                  <button
                    onClick={() => handleNav('admin')}
                    className="text-[10px] font-bold text-white bg-purple-600 hover:bg-purple-700 px-2.5 py-1 rounded-lg transition shrink-0"
                  >
                    Console
                  </button>
                )}
              </div>

              {/* 2. Primary Workspace Navigation */}
              <div className="space-y-1">
                <div className="px-2 pb-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Workspace
                </div>
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeSection === item.id;
                  return (
                    <motion.button
                      key={item.id}
                      whileHover={{ x: 2 }}
                      whileTap={{ scale: 0.98 }}
                      id={`sidebar-nav-${item.id}`}
                      onClick={() => handleNav(item.id)}
                      className={`relative w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                        isActive
                          ? 'text-white'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="sidebar-active-pill"
                          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                          className="absolute inset-0 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 shadow-sm"
                        />
                      )}
                      <span className="relative z-10 flex items-center space-x-2.5">
                        <Icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </span>
                      <span className="relative z-10 flex items-center gap-1.5">
                        {item.badge !== undefined && item.badge > 0 && (
                          <span
                            className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                              isActive ? 'bg-white/20 text-white' : 'bg-indigo-100 text-indigo-700'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                        <ChevronRight className={`w-3.5 h-3.5 ${isActive ? 'text-white/80' : 'text-slate-300'}`} />
                      </span>
                    </motion.button>
                  );
                })}
              </div>

              {/* 3. Quick Study & Fun Tools */}
              <div className="space-y-2">
                <div className="px-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Quick Tools
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {onCycleTheme && (
                    <motion.button
                      whileTap={{ scale: 0.95 }}
                      onClick={onCycleTheme}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-indigo-50 transition"
                    >
                      {themeMode === 'dark' ? (
                        <Moon className="w-3.5 h-3.5 text-amber-400" />
                      ) : themeMode === 'exam' ? (
                        <Coffee className="w-3.5 h-3.5 text-amber-700" />
                      ) : (
                        <Sun className="w-3.5 h-3.5 text-amber-500" />
                      )}
                      <span className="capitalize">{themeMode}</span>
                    </motion.button>
                  )}

                  {onToggleFunMode && (
                    <motion.button
                      whileTap={{ scale: 0.95 }}
                      onClick={onToggleFunMode}
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold transition ${
                        funMode
                          ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{funMode ? 'Fun ON' : 'Focus'}</span>
                    </motion.button>
                  )}

                  {funMode && onOpenPanicMeter && (
                    <motion.button
                      whileTap={{ scale: 0.95 }}
                      onClick={() => {
                        onClose();
                        onOpenPanicMeter();
                      }}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-800 hover:bg-amber-100 transition"
                    >
                      <Flame className="w-3.5 h-3.5 text-amber-600" />
                      <span>Panic Meter</span>
                    </motion.button>
                  )}

                  {funMode && onSpinPaper && (
                    <motion.button
                      whileTap={{ scale: 0.95 }}
                      onClick={() => {
                        onClose();
                        onSpinPaper();
                      }}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl bg-purple-50 border border-purple-200 text-xs font-semibold text-purple-800 hover:bg-purple-100 transition"
                    >
                      <Dices className="w-3.5 h-3.5 text-purple-600" />
                      <span>Spin PYQ</span>
                    </motion.button>
                  )}
                </div>
              </div>

              {/* 4. Collapsible Quick Filters (Branch, Semester, Type) */}
              <div className="space-y-2.5 pt-1 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setFiltersExpanded((v) => !v)}
                  className="w-full flex items-center justify-between px-2 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider hover:text-slate-600"
                >
                  <span>Quick Jump Filters</span>
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform ${filtersExpanded ? 'rotate-180' : ''}`} />
                </button>

                <AnimatePresence initial={false}>
                  {filtersExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden space-y-3"
                    >
                      {/* Branch Grid */}
                      <div className="grid grid-cols-4 gap-1.5">
                        {branches.map((b) => {
                          const Icon = b.icon;
                          const isSelected = branch === b.id;
                          return (
                            <button
                              key={b.id || 'all'}
                              onClick={() => handleBranchSelect(b.id)}
                              className={`flex flex-col items-center justify-center py-2 rounded-xl text-[10px] font-bold border transition ${
                                isSelected
                                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                                  : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200/70 dark:border-slate-700 hover:bg-slate-100'
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5 mb-0.5" />
                              <span>{b.label}</span>
                            </button>
                          );
                        })}
                      </div>

                      {/* Semester Grid */}
                      {setSemester && (
                        <div className="space-y-1">
                          <span className="px-1 text-[10px] font-semibold text-slate-400">Semester</span>
                          <div className="grid grid-cols-4 gap-1.5">
                            {['1', '2', '3', '4', '5', '6', '7', '8'].map((sem) => (
                              <button
                                key={sem}
                                onClick={() => handleSemesterSelect(sem)}
                                className={`py-1.5 rounded-lg text-[11px] font-bold border transition ${
                                  semester === sem
                                    ? 'bg-indigo-600 text-white border-indigo-600'
                                    : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200/70 dark:border-slate-700 hover:bg-slate-100'
                                }`}
                              >
                                S{sem}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Material Types */}
                      <div className="grid grid-cols-2 gap-1.5">
                        {[
                          { id: 'PYQ', label: 'PYQs', icon: FileQuestion },
                          { id: 'Lecture Notes', label: 'Notes', icon: BookOpen },
                          { id: 'Lab Manual', label: 'Labs', icon: FlaskConical },
                          { id: '', label: 'All Types', icon: Layers },
                        ].map((c) => {
                          const Icon = c.icon;
                          const active = category === c.id;
                          return (
                            <button
                              key={c.id || 'all-cat'}
                              onClick={() => handleCategorySelect(c.id)}
                              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border transition ${
                                active
                                  ? 'bg-slate-900 text-white border-slate-900'
                                  : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200/70 dark:border-slate-700 hover:bg-slate-100'
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5" />
                              <span>{c.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Footer: API Docs, DB Status & Switch Role */}
            <div className="p-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900 flex items-center justify-between gap-2 text-xs">
              <button
                onClick={() => handleNav('docs')}
                className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-[11px] font-semibold text-slate-500 hover:text-indigo-600 hover:bg-white transition"
                title="Backend API & Schemas"
              >
                <Terminal className="w-3.5 h-3.5" />
                <span>API</span>
                <span className="text-slate-300">•</span>
                <Database className={`w-3 h-3 ${status?.database?.connected ? 'text-emerald-500' : 'text-amber-500'}`} />
              </button>

              <button
                onClick={onLogout}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-rose-600 hover:bg-rose-50 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Switch Role</span>
              </button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
