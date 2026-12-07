import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  FolderOpen,
  RefreshCw,
  LayoutGrid,
  List,
  ArrowUpDown,
  Layers,
  Cpu,
  BrainCircuit,
  Radio,
  X,
  AlertTriangle,
  Calendar,
  Dices,
  SlidersHorizontal,
  Rows3,
  Table2,
} from 'lucide-react';
import { ResourceDoc, BookmarkFolder } from '../types.js';
import { ResourceCard, ResourceViewMode } from './ResourceCard.js';
import { SkeletonCard } from './SkeletonCard.js';

interface ResourceBrowserProps {
  resources: ResourceDoc[];
  loading: boolean;
  error?: string | null;
  onRetry?: () => void;
  search: string;
  setSearch: (val: string) => void;
  branch: string;
  setBranch: (val: string) => void;
  semester: string;
  setSemester: (val: string) => void;
  subjectCode?: string;
  setSubjectCode?: (val: string) => void;
  category: string;
  setCategory: (val: string) => void;
  examType: string;
  setExamType: (val: string) => void;
  year: string;
  setYear: (val: string) => void;
  courseType: string;
  setCourseType: (val: string) => void;
  sort: string;
  setSort: (val: string) => void;
  onReset: () => void;
  onUpvote: (id: string) => Promise<void>;
  onAskAi: (resource: ResourceDoc) => void;
  onOpenUpload: () => void;
  onPreview?: (resource: ResourceDoc) => void;
  folders?: BookmarkFolder[];
  onToggleBookmark?: (folderId: string, resourceId: string) => void;
  funMode?: boolean;
  revisedIds?: string[];
  onToggleRevised?: (id: string) => void;
}

const CURRENT_YEAR = new Date().getFullYear();
const YEAR_OPTIONS = Array.from({ length: 7 }, (_, i) => String(CURRENT_YEAR - i));

export const ResourceBrowser: React.FC<ResourceBrowserProps> = ({
  resources,
  loading,
  error,
  onRetry,
  search,
  setSearch,
  branch,
  setBranch,
  semester,
  setSemester,
  category,
  setCategory,
  examType,
  setExamType,
  year,
  setYear,
  sort,
  setSort,
  onReset,
  onUpvote,
  onAskAi,
  onOpenUpload,
  onPreview,
  folders,
  onToggleBookmark,
  funMode = true,
  revisedIds = [],
  onToggleRevised,
}) => {
  const [viewMode, setViewMode] = useState<ResourceViewMode>('grid');
  const [fileFormat, setFileFormat] = useState<string>('');
  const [spinning, setSpinning] = useState(false);
  const [showMoreFilters, setShowMoreFilters] = useState(false);

  const filteredResources = useMemo(() => {
    let list = [...resources];

    if (branch && branch !== 'all') {
      list = list.filter((r) => r.branch && r.branch.toUpperCase() === branch.toUpperCase());
    }
    if (category) {
      list = list.filter((r) => r.category === category);
    }
    if (examType) {
      list = list.filter((r) => (r.examType || 'Other') === examType);
    }
    if (semester) {
      list = list.filter((r) => String(r.semester) === String(semester));
    }
    if (year) {
      list = list.filter((r) => String(r.year || '') === String(year));
    }
    if (fileFormat) {
      list = list.filter((r) => {
        const u = (r.fileUrl || '').toLowerCase();
        if (fileFormat === 'pdf') return u.endsWith('.pdf');
        if (fileFormat === 'html') return u.endsWith('.html') || u.endsWith('.htm');
        if (fileFormat === 'doc') return u.endsWith('.doc') || u.endsWith('.docx') || u.endsWith('.txt');
        return true;
      });
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          (r.subjectCode && r.subjectCode.toLowerCase().includes(q)) ||
          (r.branch && r.branch.toLowerCase().includes(q)) ||
          (r.courseType && r.courseType.toLowerCase().includes(q)) ||
          (r.examType && r.examType.toLowerCase().includes(q)) ||
          (r.tags && r.tags.some((t) => t.toLowerCase().includes(q)))
      );
    }

    if (sort === 'upvotes' || sort === 'popular') {
      list.sort((a, b) => (b.upvotes || 0) - (a.upvotes || 0) || (b.downloads || 0) - (a.downloads || 0));
    } else if (sort === 'downloads') {
      list.sort((a, b) => (b.downloads || 0) - (a.downloads || 0) || (b.upvotes || 0) - (a.upvotes || 0));
    } else if (sort === 'year') {
      list.sort((a, b) => (b.year || 0) - (a.year || 0) || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else if (sort === 'oldest') {
      list.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    } else {
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    return list;
  }, [resources, search, branch, category, examType, semester, year, fileFormat, sort]);

  const branches = [
    { id: '', label: 'All', icon: Layers },
    { id: 'CSE', label: 'CSE', icon: Cpu },
    { id: 'DSAI', label: 'DSAI', icon: BrainCircuit },
    { id: 'ECE', label: 'ECE', icon: Radio },
  ];

  const categories = [
    { id: '', label: 'All Types' },
    { id: 'PYQ', label: 'PYQs' },
    { id: 'Lecture Notes', label: 'Notes' },
    { id: 'Lab Manual', label: 'Labs' },
    { id: 'Syllabus', label: 'Syllabus' },
  ];

  const examTypes = [
    { id: '', label: 'All Exams' },
    { id: 'Mid-Sem', label: 'Mid-Sem' },
    { id: 'End-Sem', label: 'End-Sem' },
    { id: 'Quiz', label: 'Quiz' },
    { id: 'Notes', label: 'Notes' },
    { id: 'Lab', label: 'Lab' },
  ];

  const handleSpinPaper = () => {
    if (!onPreview || filteredResources.length === 0 || spinning) return;
    setSpinning(true);
    setTimeout(() => {
      const randomItem = filteredResources[Math.floor(Math.random() * filteredResources.length)];
      setSpinning(false);
      onPreview(randomItem);
    }, 450);
  };

  const hasActiveFilters = Boolean(
    search || branch || category || examType || semester || year || sort !== 'latest'
  );

  const extraFilterCount = (semester ? 1 : 0) + (examType ? 1 : 0) + (year ? 1 : 0);

  return (
    <div className="space-y-5">
      {/* Error Banner with Retry */}
      {error && (
        <div
          id="resources-error-banner"
          role="alert"
          className="bg-rose-50/90 backdrop-blur-md border border-rose-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-rose-900 shadow-xs"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm space-y-0.5">
              <p className="font-bold">Unable to load resources</p>
              <p className="text-rose-700 text-xs">{error}</p>
            </div>
          </div>
          {onRetry && (
            <button
              id="retry-fetch-btn"
              onClick={onRetry}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition shadow-xs shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          )}
        </div>
      )}

      {/* Light, Airy Glassmorphic Filter Strip */}
      <div className="bg-white/80 dark:bg-slate-900/85 backdrop-blur-xl rounded-2xl px-4 py-3 border border-white/90 dark:border-slate-800 shadow-sm space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          {/* Left: Branch & Type Pills */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100/80 dark:bg-slate-800">
              {branches.map((b) => {
                const Icon = b.icon;
                const isSelected = (branch === '' && b.id === '') || branch === b.id;
                return (
                  <button
                    key={b.id || 'all'}
                    id={`filter-branch-${b.id || 'all'}`}
                    onClick={() => setBranch(b.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                      isSelected
                        ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-400 shadow-2xs font-bold'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{b.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1 flex-wrap">
              {categories.map((c) => {
                const isSelected = (category === '' && c.id === '') || category === c.id;
                return (
                  <button
                    key={c.id || 'all'}
                    id={`filter-cat-${c.id || 'all'}`}
                    onClick={() => setCategory(c.id)}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold transition ${
                      isSelected
                        ? 'bg-indigo-600 text-white shadow-2xs'
                        : 'bg-slate-100/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70'
                    }`}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: More Filters, Roulette, Sort & View Mode */}
          <div className="flex items-center flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowMoreFilters((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                showMoreFilters || extraFilterCount > 0
                  ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                  : 'bg-slate-100/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-transparent hover:bg-slate-200/60'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filters</span>
              {extraFilterCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-indigo-600 text-white text-[10px] font-bold">
                  {extraFilterCount}
                </span>
              )}
            </button>

            <div className="flex items-center space-x-1 bg-slate-100/80 dark:bg-slate-800 px-2.5 py-1.5 rounded-xl text-xs text-slate-600">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
              <select
                id="filter-sort-select"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                aria-label="Sort resources"
                className="bg-transparent text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none cursor-pointer"
              >
                <option value="latest">Latest</option>
                <option value="upvotes">Popular</option>
                <option value="downloads">Downloads</option>
                <option value="year">Exam Year</option>
                <option value="oldest">Oldest</option>
              </select>
            </div>

            {funMode && onPreview && filteredResources.length > 0 && (
              <motion.button
                whileTap={{ scale: 0.94 }}
                id="random-pyq-roulette-btn"
                onClick={handleSpinPaper}
                disabled={spinning}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:opacity-95 transition shadow-xs"
                title="Feeling Lucky? Pick a random paper"
              >
                <Dices className={`w-3.5 h-3.5 ${spinning ? 'animate-spin' : ''}`} />
                <span>{spinning ? 'Spinning...' : 'Spin'}</span>
              </motion.button>
            )}

            <div className="inline-flex rounded-xl bg-slate-100/80 dark:bg-zinc-800 p-0.5 border border-slate-200/60 dark:border-zinc-700">
              <button
                id="view-mode-grid-btn"
                onClick={() => setViewMode('grid')}
                title="Bento Cards Format"
                className={`p-1.5 rounded-lg transition ${
                  viewMode === 'grid'
                    ? 'bg-white dark:bg-zinc-900 text-indigo-500 shadow-2xs'
                    : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button
                id="view-mode-showcase-btn"
                onClick={() => setViewMode('showcase')}
                title="Editorial Showcase Format"
                className={`p-1.5 rounded-lg transition ${
                  viewMode === 'showcase'
                    ? 'bg-white dark:bg-zinc-900 text-indigo-500 shadow-2xs'
                    : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <Rows3 className="w-3.5 h-3.5" />
              </button>
              <button
                id="view-mode-table-btn"
                onClick={() => setViewMode('table')}
                title="Compact Table Format"
                className={`p-1.5 rounded-lg transition ${
                  viewMode === 'table'
                    ? 'bg-white dark:bg-zinc-900 text-indigo-500 shadow-2xs'
                    : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <Table2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Collapsible Secondary Filters (Semester, Exam Type, Year) */}
        <AnimatePresence initial={false}>
          {showMoreFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11px] font-semibold text-slate-400 mr-1">Sem:</span>
                  {['1', '2', '3', '4', '5', '6', '7', '8'].map((sem) => (
                    <button
                      key={sem}
                      id={`filter-sem-${sem}`}
                      onClick={() => setSemester(semester === sem ? '' : sem)}
                      className={`w-7 h-7 rounded-lg text-[11px] font-bold transition ${
                        semester === sem
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                      }`}
                    >
                      {sem}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {examTypes.map((et) => (
                    <button
                      key={et.id || 'all-exams'}
                      onClick={() => setExamType(et.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                        examType === et.id
                          ? 'bg-rose-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                      }`}
                    >
                      {et.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center space-x-1 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg text-xs">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <select
                      id="filter-year-select"
                      value={year}
                      onChange={(e) => setYear(e.target.value)}
                      className="bg-transparent text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none"
                    >
                      <option value="">All Years</option>
                      {YEAR_OPTIONS.map((y) => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </select>
                  </div>

                  <select
                    value={fileFormat}
                    onChange={(e) => setFileFormat(e.target.value)}
                    aria-label="Filter by file format"
                    className="bg-slate-100 dark:bg-zinc-800 px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-800 dark:text-zinc-200 focus:outline-none"
                  >
                    <option value="">All Formats</option>
                    <option value="pdf">PDF Only</option>
                    <option value="html">Solved Guides</option>
                    <option value="doc">Docs / Notes</option>
                  </select>

                  {hasActiveFilters && (
                    <button
                      id="reset-all-filters-btn"
                      onClick={onReset}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 transition"
                    >
                      <X className="w-3 h-3" />
                      <span>Reset</span>
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* "Which semester would you like to view?" Spotlight Strip */}
      <div className="flex items-center justify-between gap-3 flex-wrap px-1">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">
            Semester:
          </span>
          <button
            onClick={() => setSemester('')}
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition ${
              semester === ''
                ? 'bg-slate-900 dark:bg-white text-white dark:text-zinc-950'
                : 'bg-white/80 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 border border-slate-200/70 dark:border-zinc-800'
            }`}
          >
            All
          </button>
          {['1', '2', '3', '4', '5', '6', '7', '8'].map((s) => (
            <button
              key={s}
              onClick={() => setSemester(semester === s ? '' : s)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition ${
                semester === s
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white/80 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 border border-slate-200/70 dark:border-zinc-800 hover:border-indigo-500/40'
              }`}
            >
              Sem {s}
            </button>
          ))}
        </div>
      </div>

      {/* Quick Subject Code Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <span className="text-[11px] font-bold text-slate-400 shrink-0 mr-1">Popular:</span>
        {['CS201', 'CS301', 'CS302', 'AI301', 'EC302', 'MA201'].map((code) => {
          const active = search.trim().toUpperCase() === code;
          return (
            <button
              key={code}
              onClick={() => setSearch(active ? '' : code)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-mono font-bold border transition shrink-0 ${
                active
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                  : 'bg-white/80 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-800 hover:border-indigo-300 hover:text-indigo-700'
              }`}
            >
              {code}
            </button>
          );
        })}
      </div>

      {/* Active Search Context Pill */}
      {search.trim() && (
        <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-indigo-50/80 border border-indigo-100 text-xs text-indigo-900">
          <span>
            Showing <strong>{filteredResources.length}</strong> results for <strong>"{search}"</strong>
          </span>
          <button onClick={() => setSearch('')} className="font-bold text-indigo-700 hover:underline text-[11px]">
            Clear
          </button>
        </div>
      )}

      {/* Skeletons / Animated Grid / Empty State */}
      {loading ? (
        <div className={viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5' : 'space-y-3'}>
          {Array.from({ length: 6 }).map((_, idx) => (
            <SkeletonCard key={idx} viewMode={viewMode === 'grid' ? 'grid' : 'list'} />
          ))}
        </div>
      ) : filteredResources.length > 0 ? (
        <motion.div
          layout
          className={viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5' : 'space-y-3'}
        >
          {filteredResources.map((item, idx) => (
            <motion.div
              key={item._id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: Math.min(idx * 0.03, 0.24) }}
            >
              <ResourceCard
                resource={item}
                index={idx}
                onUpvote={onUpvote}
                onAskAi={onAskAi}
                onPreview={onPreview}
                folders={folders}
                onToggleBookmark={onToggleBookmark}
                viewMode={viewMode}
                isRevised={revisedIds.includes(item._id)}
                onToggleRevised={onToggleRevised}
              />
            </motion.div>
          ))}
        </motion.div>
      ) : (
        <div className="bg-white/85 dark:bg-slate-900 rounded-3xl p-10 text-center border border-white dark:border-slate-800 shadow-sm space-y-4 max-w-md mx-auto my-6">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
            <FolderOpen className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">No Resources Found</h3>
            <p className="text-xs text-slate-500">
              Try clearing a filter or upload a paper to help your batchmates.
            </p>
          </div>
          <div className="flex items-center justify-center gap-2">
            <button
              onClick={onReset}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
            >
              Reset Filters
            </button>
            <button
              onClick={onOpenUpload}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition"
            >
              Upload Material
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
