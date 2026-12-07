import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  GraduationCap,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  BookOpen,
  Bookmark,
  Eye,
  EyeOff,
  AlertCircle,
  Lock,
  Cpu,
  BrainCircuit,
  Radio,
  CheckCircle2,
  X,
  ChevronLeft,
  ChevronRight,
  Timer,
  MessageSquare,
  Flame,
  Sun,
  Moon,
  Coffee,
} from 'lucide-react';
import { AcademicBranch, ACADEMIC_BRANCHES, ThemeMode } from '../types.js';
import { verifyAdminKey } from '../services/api.js';

interface StartupLoginViewProps {
  totalResources?: number;
  canDismiss?: boolean;
  onClose?: () => void;
  initialTab?: 'student' | 'admin';
  onEnterAsStudent: (prefs?: { name?: string; branch?: string; semester?: string }) => void;
  onAdminAuthenticated: (key: string) => void;
  themeMode?: ThemeMode;
  onCycleTheme?: () => void;
}

const SHOWCASE_CARDS = [
  {
    id: 'pyqs',
    title: 'Verified PYQs',
    subtitle: 'Mid-Sem, End-Sem & Quiz papers sorted by branch and year.',
    badge: 'Exam Ready',
    gradient: 'from-blue-50 via-indigo-50 to-white',
    border: 'border-indigo-200/80',
    iconBg: 'bg-indigo-600',
    icon: BookOpen,
  },
  {
    id: 'ai',
    title: 'AI Study Helper',
    subtitle: 'Instant step-by-step explanations grounded in your syllabus.',
    badge: 'Gemini Powered',
    gradient: 'from-purple-50 via-fuchsia-50 to-white',
    border: 'border-purple-200/80',
    iconBg: 'bg-purple-600',
    icon: Sparkles,
  },
  {
    id: 'saved',
    title: 'Revision Folders',
    subtitle: 'Bookmark papers into "Must Revise" & "Tomorrow\'s Exam" lists.',
    badge: 'Zero Login',
    gradient: 'from-amber-50 via-orange-50 to-white',
    border: 'border-amber-200/80',
    iconBg: 'bg-amber-500',
    icon: Bookmark,
  },
  {
    id: 'planner',
    title: 'Live Exam Countdown',
    subtitle: 'Track days left to your next exam alongside recently viewed files.',
    badge: 'Stay on Track',
    gradient: 'from-emerald-50 via-teal-50 to-white',
    border: 'border-emerald-200/80',
    iconBg: 'bg-emerald-600',
    icon: Timer,
  },
  {
    id: 'tips',
    title: 'Community Exam Tips',
    subtitle: 'Read 1-line senior insights like "Q3 repeats every year".',
    badge: 'Peer Notes',
    gradient: 'from-rose-50 via-pink-50 to-white',
    border: 'border-rose-200/80',
    iconBg: 'bg-rose-500',
    icon: MessageSquare,
  },
];

export const StartupLoginView: React.FC<StartupLoginViewProps> = ({
  totalResources = 0,
  canDismiss = false,
  onClose,
  initialTab = 'student',
  onEnterAsStudent,
  onAdminAuthenticated,
  themeMode = 'light',
  onCycleTheme,
}) => {
  const [activeTab, setActiveTab] = useState<'student' | 'admin'>(initialTab);
  const [studentName, setStudentName] = useState(() => localStorage.getItem('academia_student_name') || '');
  const [selectedBranch, setSelectedBranch] = useState<string>('');
  const [selectedSem, setSelectedSem] = useState<string>('');
  const [carouselIdx, setCarouselIdx] = useState<number>(1);

  const [adminKeyInput, setAdminKeyInput] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const handleStudentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (studentName.trim()) {
      localStorage.setItem('academia_student_name', studentName.trim());
    }
    onEnterAsStudent({
      name: studentName.trim() || undefined,
      branch: selectedBranch,
      semester: selectedSem,
    });
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const keyToTest = adminKeyInput.trim();
    if (!keyToTest) {
      setAuthError('Please enter your Admin Secret Key.');
      return;
    }
    setIsVerifying(true);
    setAuthError(null);
    try {
      await verifyAdminKey(keyToTest);
      onAdminAuthenticated(keyToTest);
      setAdminKeyInput('');
    } catch (err: any) {
      setAuthError(err?.message || 'Invalid Admin Secret Key. Access denied.');
    } finally {
      setIsVerifying(false);
    }
  };

  const prevCard = () => setCarouselIdx((i) => (i - 1 + SHOWCASE_CARDS.length) % SHOWCASE_CARDS.length);
  const nextCard = () => setCarouselIdx((i) => (i + 1) % SHOWCASE_CARDS.length);

  return (
<div className={themeMode === "dark" ? "dark" : themeMode === "exam" ? "theme-exam" : ""}>
    <div className="min-h-screen bg-[#f8faff] dark:bg-slate-950 text-slate-900 dark:text-slate-100 relative overflow-x-hidden font-sans transition-colors">
      {/* Pastel Aurora Mesh Background */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <motion.div
          animate={{ x: [0, 30, 0], y: [0, -20, 0] }}
          transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-32 -left-24 w-[480px] h-[480px] rounded-full bg-blue-200/45 blur-3xl"
        />
        <motion.div
          animate={{ x: [0, -35, 0], y: [0, 25, 0] }}
          transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute top-1/4 -right-24 w-[520px] h-[520px] rounded-full bg-purple-200/40 blur-3xl"
        />
        <motion.div
          animate={{ x: [0, 20, 0], y: [0, 20, 0] }}
          transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -bottom-32 left-1/3 w-[440px] h-[440px] rounded-full bg-amber-100/50 blur-3xl"
        />
      </div>

      {/* Top Glassmorphic Header */}
      <header className="relative z-20 max-w-6xl mx-auto px-4 sm:px-6 pt-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5 bg-white/80 backdrop-blur-md px-3.5 py-2 rounded-2xl border border-white shadow-sm">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-xs">
            <GraduationCap className="w-4 h-4" />
          </div>
          <span className="font-extrabold text-slate-900 text-sm tracking-tight">AcademiaPYQ</span>
          <span className="hidden sm:inline-flex px-2 py-0.5 text-[10px] font-bold rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
            v3.0
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden md:flex items-center gap-1.5 bg-white/80 backdrop-blur-md px-3 py-1.5 rounded-full border border-white shadow-xs text-[11px] font-semibold text-slate-600">
            <Cpu className="w-3.5 h-3.5 text-blue-600" /> CSE
            <span className="text-slate-300">•</span>
            <BrainCircuit className="w-3.5 h-3.5 text-purple-600" /> DSAI
            <span className="text-slate-300">•</span>
            <Radio className="w-3.5 h-3.5 text-emerald-600" /> ECE
          </div>
          {onCycleTheme && (
            <button
              type="button"
              onClick={onCycleTheme}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/85 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-xs transition"
              title="Switch Theme: Light / Dark / Exam"
            >
              {themeMode === 'dark' ? <Moon className="w-3.5 h-3.5 text-amber-300" /> : themeMode === 'exam' ? <Coffee className="w-3.5 h-3.5 text-amber-700" /> : <Sun className="w-3.5 h-3.5 text-amber-500" />}
              <span className="capitalize">{themeMode}</span>
            </button>
          )}
          {canDismiss && onClose && (
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-white/85 hover:bg-white text-slate-600 hover:text-slate-900 border border-slate-200/80 shadow-xs transition"
              aria-label="Close login view"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-16 space-y-16">
        {/* Hero + Login Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Hero Copy */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-6 space-y-6"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/90 border border-indigo-100 shadow-xs text-xs font-semibold text-indigo-700">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              <span>
                {totalResources > 0 ? `${totalResources}+ Verified Papers & Notes Ready` : 'All Your Exam Prep in One Place'}
              </span>
            </div>

            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.1] text-slate-900">
              The better way to{' '}
              <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent">
                ace your exams.
              </span>
            </h1>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-lg">
              Stop digging through cluttered group chats. Browse branch-wise PYQs, solved papers, lab manuals, and AI explanations in one calm, fast student workspace.
            </p>

            {/* Quick Floating Highlights */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
              {[
                { icon: CheckCircle2, label: 'Instant Browse', color: 'text-emerald-600 bg-emerald-50' },
                { icon: Bookmark, label: 'Revision Lists', color: 'text-indigo-600 bg-indigo-50' },
                { icon: Flame, label: 'Focus & Streak', color: 'text-amber-600 bg-amber-50' },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="flex items-center gap-2 bg-white/85 backdrop-blur-sm px-3 py-2.5 rounded-2xl border border-white shadow-xs text-xs font-bold text-slate-800"
                  >
                    <span className={`w-6 h-6 rounded-lg flex items-center justify-center ${item.color}`}>
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                    <span>{item.label}</span>
                  </div>
                );
              })}
            </div>
          </motion.div>

          {/* Right Glassmorphic Access Card */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="lg:col-span-6"
          >
            <div className="bg-white/90 backdrop-blur-xl rounded-3xl p-6 sm:p-8 border border-white shadow-xl shadow-indigo-500/10 space-y-6">
              {/* Animated Role Switcher Pill */}
              <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-slate-100/90 border border-slate-200/70">
                <button
                  type="button"
                  id="login-tab-student"
                  onClick={() => {
                    setActiveTab('student');
                    setAuthError(null);
                  }}
                  className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                    activeTab === 'student'
                      ? 'bg-white text-indigo-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <GraduationCap className="w-4 h-4" />
                  <span>Student Access</span>
                </button>
                <button
                  type="button"
                  id="login-tab-admin"
                  onClick={() => {
                    setActiveTab('admin');
                    setAuthError(null);
                  }}
                  className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                    activeTab === 'admin'
                      ? 'bg-white text-purple-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Admin / Moderator</span>
                </button>
              </div>

              <AnimatePresence mode="wait">
                {activeTab === 'student' ? (
                  <motion.form
                    key="student-form"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    transition={{ duration: 0.2 }}
                    onSubmit={handleStudentSubmit}
                    className="space-y-4"
                  >
                    <div className="space-y-1">
                      <h2 className="text-lg font-extrabold text-slate-900">Jump right in</h2>
                      <p className="text-xs text-slate-500">
                        Optional quick setup to pre-filter your branch & semester, or enter immediately.
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Your Name <span className="text-slate-400 font-normal">(Optional)</span>
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Anurag"
                        value={studentName}
                        onChange={(e) => setStudentName(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50/90 border border-slate-200 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">Branch</label>
                        <select
                          value={selectedBranch}
                          onChange={(e) => setSelectedBranch(e.target.value)}
                          className="w-full px-3 py-2.5 rounded-xl bg-slate-50/90 border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
                        >
                          <option value="">All Branches</option>
                          {ACADEMIC_BRANCHES.map((b: AcademicBranch) => (
                            <option key={b} value={b}>{b}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">Semester</label>
                        <select
                          value={selectedSem}
                          onChange={(e) => setSelectedSem(e.target.value)}
                          className="w-full px-3 py-2.5 rounded-xl bg-slate-50/90 border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
                        >
                          <option value="">All Semesters</option>
                          {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                            <option key={s} value={String(s)}>Semester {s}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <button
                      id="startup-enter-student-btn"
                      type="submit"
                      className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-lg shadow-blue-600/25 transition active:scale-[0.98]"
                    >
                      <span>Enter Student Portal</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </motion.form>
                ) : (
                  <motion.form
                    key="admin-form"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.2 }}
                    onSubmit={handleAdminSubmit}
                    className="space-y-4"
                  >
                    <div className="space-y-1">
                      <h2 className="text-lg font-extrabold text-slate-900">Moderator Sign-In</h2>
                      <p className="text-xs text-slate-500">
                        Enter your Admin Secret Key to approve uploads, resolve reports, and view analytics.
                      </p>
                    </div>

                    {authError && (
                      <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                        <span>{authError}</span>
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Admin Secret Key <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          id="startup-admin-key-input"
                          type={showKey ? 'text' : 'password'}
                          placeholder="Enter your Admin Secret Key"
                          value={adminKeyInput}
                          onChange={(e) => {
                            setAdminKeyInput(e.target.value);
                            if (authError) setAuthError(null);
                          }}
                          className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-50/90 border border-slate-300 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-600 focus:bg-white transition"
                        />
                        <button
                          type="button"
                          onClick={() => setShowKey((s) => !s)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                          aria-label={showKey ? 'Hide key' : 'Show key'}
                        >
                          {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <button
                      id="startup-admin-submit-btn"
                      type="submit"
                      disabled={isVerifying}
                      className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-lg shadow-purple-600/20 transition active:scale-[0.98]"
                    >
                      <span>{isVerifying ? 'Verifying...' : 'Unlock Admin Dashboard'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </section>

        {/* Animated Interactive Feature Carousel */}
        <section className="space-y-6 text-center">
          <div className="space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              A better way to{' '}
              <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                learn, revise, and pass.
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 max-w-xl mx-auto">
              Built for late-night exam prep with smart filters, quick previews, and zero distractions.
            </p>
          </div>

          <div className="relative flex items-center justify-center gap-3 sm:gap-5 py-2">
            <button
              type="button"
              onClick={prevCard}
              className="p-2.5 rounded-full bg-white border border-slate-200 shadow-sm text-slate-600 hover:text-indigo-600 hover:border-indigo-200 transition active:scale-90 shrink-0"
              aria-label="Previous feature"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-4xl w-full items-center">
              {[-1, 0, 1].map((offset) => {
                const idx = (carouselIdx + offset + SHOWCASE_CARDS.length) % SHOWCASE_CARDS.length;
                const card = SHOWCASE_CARDS[idx];
                const Icon = card.icon;
                const isCenter = offset === 0;
                return (
                  <motion.div
                    key={`${card.id}-${offset}`}
                    layout
                    initial={{ opacity: 0.7, scale: 0.94 }}
                    animate={{
                      opacity: isCenter ? 1 : 0.78,
                      scale: isCenter ? 1.03 : 0.95,
                    }}
                    transition={{ type: 'spring', stiffness: 280, damping: 24 }}
                    onClick={() => setCarouselIdx(idx)}
                    className={`cursor-pointer rounded-3xl p-5 sm:p-6 bg-gradient-to-b ${card.gradient} border ${card.border} text-left space-y-3 transition ${
                      isCenter ? 'shadow-xl shadow-indigo-500/10 ring-2 ring-indigo-500/20' : 'hidden md:block shadow-sm hover:opacity-100'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className={`w-10 h-10 rounded-2xl ${card.iconBg} text-white flex items-center justify-center shadow-sm`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-white/90 border border-slate-200/80 text-[10px] font-bold text-slate-700">
                        {card.badge}
                      </span>
                    </div>
                    <h3 className="text-base font-extrabold text-slate-900">{card.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{card.subtitle}</p>
                  </motion.div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={nextCard}
              className="p-2.5 rounded-full bg-white border border-slate-200 shadow-sm text-slate-600 hover:text-indigo-600 hover:border-indigo-200 transition active:scale-90 shrink-0"
              aria-label="Next feature"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Carousel Dots */}
          <div className="flex items-center justify-center gap-1.5">
            {SHOWCASE_CARDS.map((c, i) => (
              <button
                key={c.id}
                onClick={() => setCarouselIdx(i)}
                aria-label={`Select ${c.title}`}
                className={`h-1.5 rounded-full transition-all ${
                  i === carouselIdx ? 'w-6 bg-indigo-600' : 'w-1.5 bg-slate-300 hover:bg-slate-400'
                }`}
              />
            ))}
          </div>
        </section>
      </main>
    </div>
    </div>
  );
};
