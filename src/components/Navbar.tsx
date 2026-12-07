import React from 'react';
import { motion } from 'motion/react';
import {
  Menu,
  Search,
  X,
  GraduationCap,
  Upload,
  Bookmark,
  Sun,
  Moon,
  Coffee,
  Sparkles,
  Flame,
} from 'lucide-react';
import { ThemeMode } from '../types.js';

export type NavSection = 'dashboard' | 'browse' | 'saved' | 'upload' | 'ai-helper' | 'docs' | 'admin';

interface NavbarProps {
  onOpenSidebar: () => void;
  search: string;
  setSearch: (search: string) => void;
  activeSection: NavSection;
  setActiveSection: (section: NavSection) => void;
  branch?: string;
  userRole?: 'student' | 'admin' | null;
  onOpenRoleSwitcher?: () => void;
  onOpenUploadModal?: () => void;
  savedCount?: number;
  themeMode?: ThemeMode;
  onCycleTheme?: () => void;
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
  funMode?: boolean;
  onToggleFunMode?: () => void;
  onOpenPanicMeter?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenSidebar,
  search,
  setSearch,
  activeSection,
  setActiveSection,
  branch,
  userRole,
  onOpenRoleSwitcher,
  onOpenUploadModal,
  savedCount = 0,
  themeMode = 'light',
  onCycleTheme,
  searchInputRef,
  funMode = true,
  onToggleFunMode,
  onOpenPanicMeter,
}) => {
  const themeLabel =
    themeMode === 'dark' ? 'Dark' : themeMode === 'exam' ? 'Exam' : 'Light';

  return (
    <header className="border-b border-slate-200/70 dark:border-slate-800 bg-white/85 dark:bg-slate-900/90 backdrop-blur-xl sticky top-0 z-40 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-2 sm:gap-4">
          {/* Left: Sidebar Toggle & Brand */}
          <div className="flex items-center shrink-0">
            <motion.button
              whileTap={{ scale: 0.93 }}
              id="sidebar-toggle-btn"
              onClick={onOpenSidebar}
              className="p-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-indigo-50 hover:text-indigo-700 dark:hover:bg-slate-800 transition border border-slate-200/80 dark:border-slate-700 mr-2.5 sm:mr-3"
              title="Open Navigation Menu"
              aria-label="Open Sidebar Menu"
            >
              <Menu className="w-5 h-5" />
            </motion.button>

            <div
              onClick={() => setActiveSection('browse')}
              className="flex items-center space-x-2.5 cursor-pointer select-none"
            >
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-sm shadow-blue-500/20 shrink-0">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div className="flex items-center space-x-2">
                <span className="font-extrabold text-slate-900 dark:text-white text-base sm:text-lg tracking-tight">
                  AcademiaPYQ
                </span>
                {branch && branch !== 'all' && (
                  <span className="hidden sm:inline-flex px-2 py-0.5 text-[10px] font-bold rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                    {branch}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Center: Glass Search Bar with / shortcut */}
          <div className="flex-1 max-w-xl mx-2 sm:mx-4">
            <div className="relative w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
                id="navbar-quick-search-input"
                type="text"
                placeholder="Search notes, PYQs, subject code (e.g. CS201)..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  if (activeSection !== 'browse') {
                    setActiveSection('browse');
                  }
                }}
                className="w-full pl-9 pr-12 py-2 bg-slate-100/80 dark:bg-slate-800 hover:bg-slate-100 focus:bg-white dark:focus:bg-slate-800 border border-slate-200/80 dark:border-slate-700 rounded-2xl text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent transition"
              />
              {search ? (
                <button
                  id="navbar-clear-search-btn"
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded-full"
                  title="Clear search"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : (
                <kbd className="hidden sm:inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-mono font-bold text-slate-400 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-md absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                  /
                </kbd>
              )}
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center space-x-1.5 sm:space-x-2 shrink-0">
            <motion.button
              whileTap={{ scale: 0.94 }}
              id="navbar-saved-btn"
              onClick={() => setActiveSection('saved')}
              className={`inline-flex items-center space-x-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
                activeSection === 'saved'
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-transparent shadow-xs'
                  : 'bg-slate-100/80 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200/80 dark:border-slate-700 hover:bg-slate-200/70'
              }`}
              title="Saved Study Lists"
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Saved</span>
              {savedCount > 0 && (
                <span
                  className={`px-1.5 py-0.2 rounded-md text-[10px] font-bold ${
                    activeSection === 'saved'
                      ? 'bg-white/20 text-white'
                      : 'bg-indigo-100 text-indigo-700'
                  }`}
                >
                  {savedCount}
                </span>
              )}
            </motion.button>

            {funMode && onOpenPanicMeter && (
              <motion.button
                whileTap={{ scale: 0.94 }}
                id="navbar-panic-meter-btn"
                onClick={onOpenPanicMeter}
                className="hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition"
                title="Open Exam Survival Calculator"
              >
                <Flame className="w-3.5 h-3.5 text-amber-600" />
                <span className="hidden xl:inline">Panic Meter</span>
              </motion.button>
            )}

            {onToggleFunMode && (
              <motion.button
                whileTap={{ scale: 0.94 }}
                id="navbar-fun-toggle"
                onClick={onToggleFunMode}
                className={`p-2 rounded-xl border transition ${
                  funMode
                    ? 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700'
                }`}
                title={funMode ? 'Fun Mode ON' : 'Fun Mode OFF'}
                aria-label="Toggle Fun Mode"
              >
                <Sparkles className="w-4 h-4" />
              </motion.button>
            )}

            {onCycleTheme && (
              <motion.button
                whileTap={{ scale: 0.94 }}
                id="navbar-theme-toggle"
                onClick={onCycleTheme}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
                  themeMode === 'exam'
                    ? 'bg-amber-100 text-amber-900 border-amber-300 hover:bg-amber-200'
                    : themeMode === 'dark'
                      ? 'bg-slate-800 text-amber-300 border-slate-700 hover:bg-slate-700'
                      : 'bg-slate-100/80 text-slate-700 border-slate-200/80 hover:bg-slate-200/70'
                }`}
                title="Cycle theme: Light / Dark / Late-Night Exam Mode"
                aria-label="Cycle theme mode"
              >
                {themeMode === 'dark' ? (
                  <Moon className="w-3.5 h-3.5" />
                ) : themeMode === 'exam' ? (
                  <Coffee className="w-3.5 h-3.5" />
                ) : (
                  <Sun className="w-3.5 h-3.5" />
                )}
                <span className="hidden lg:inline">{themeLabel}</span>
              </motion.button>
            )}

            <motion.button
              whileTap={{ scale: 0.94 }}
              id="navbar-quick-upload-btn"
              onClick={() => (onOpenUploadModal ? onOpenUploadModal() : setActiveSection('upload'))}
              className="hidden sm:inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-semibold shadow-xs transition"
              title="Upload Notes or PYQ"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload</span>
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.94 }}
              id="navbar-role-pill"
              onClick={onOpenRoleSwitcher}
              className={`hidden sm:inline-flex items-center px-2.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                userRole === 'admin'
                  ? 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100'
                  : 'bg-slate-100/80 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200/80 dark:border-slate-700 hover:bg-slate-200/70'
              }`}
              title="Switch role"
            >
              <span>{userRole === 'admin' ? 'Admin' : 'Student'}</span>
            </motion.button>
          </div>
        </div>
      </div>
    </header>
  );
};
