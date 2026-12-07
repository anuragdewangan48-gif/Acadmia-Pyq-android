import React, { useState, useRef, useEffect } from 'react';
import {
  UploadCloud,
  Link as LinkIcon,
  FileText,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  X,
  RefreshCw,
  ArrowRight,
  ArrowLeft,
  Tag,
  Clock,
} from 'lucide-react';
import {
  ResourceCategory,
  CourseType,
  UserDoc,
  UploadResourcePayload,
  AcademicBranch,
  ExamType,
  EXAM_TYPES,
  ResourceDoc,
  ResourceStatus,
} from '../types.js';
import { createResource, checkDuplicateResource } from '../services/api.js';
import { useToast } from './ToastContext.js';

interface UploadFormProps {
  users: UserDoc[];
  onSuccess: () => void;
  onCancel?: () => void;
}

interface SubmissionRecord {
  _id: string;
  title: string;
  subjectCode?: string;
  category: ResourceCategory;
  status: ResourceStatus;
  submittedAt: string;
}

const SUBJECT_SUGGESTIONS = [
  { code: 'CS201', name: 'Data Structures & Algorithms' },
  { code: 'CS301', name: 'Operating Systems' },
  { code: 'CS302', name: 'Database Management Systems' },
  { code: 'CS401', name: 'Computer Networks' },
  { code: 'AI301', name: 'Deep Learning & Neural Networks' },
  { code: 'DS201', name: 'Probability & Statistics' },
  { code: 'DS301', name: 'Machine Learning' },
  { code: 'EC201', name: 'Signals & Systems' },
  { code: 'EC301', name: 'Microprocessors 8086' },
  { code: 'EC302', name: 'Digital Signal Processing' },
  { code: 'MA201', name: 'Engineering Mathematics III' },
];

const CATEGORIES: ResourceCategory[] = ['PYQ', 'Lecture Notes', 'Lab Manual', 'Syllabus'];
const COURSE_TYPES: CourseType[] = [
  'Core Theory',
  'Professional Elective',
  'Open Elective',
  'Practical / Lab',
];
const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 10 }, (_, i) => CURRENT_YEAR - i);
const ALLOWED_EXTENSIONS = ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'txt', 'zip', 'rar', 'odt', 'html'];
const MAX_FILE_SIZE = 50 * 1024 * 1024;

export const UploadForm: React.FC<UploadFormProps> = ({ users, onSuccess, onCancel }) => {
  const { showToast } = useToast();
  const [step, setStep] = useState<1 | 2>(1);

  // Step 1 fields
  const [title, setTitle] = useState('');
  const [branch, setBranch] = useState<AcademicBranch>('CSE');
  const [subjectCode, setSubjectCode] = useState('');
  const [semester, setSemester] = useState<number>(3);
  const [category, setCategory] = useState<ResourceCategory>('PYQ');
  const [examType, setExamType] = useState<ExamType>('End-Sem');
  const [courseType, setCourseType] = useState<CourseType>('Core Theory');
  const [year, setYear] = useState<number>(CURRENT_YEAR);
  const [duplicates, setDuplicates] = useState<ResourceDoc[]>([]);

  // Step 2 fields
  const [uploadMode, setUploadMode] = useState<'file' | 'link'>('file');
  const [fileUrl, setFileUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [contributorName, setContributorName] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [submissions, setSubmissions] = useState<SubmissionRecord[]>(() => {
    try {
      const saved = localStorage.getItem('academia_my_submissions_v2');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Live duplicate check when subjectCode + year/category/examType change
  useEffect(() => {
    const code = subjectCode.trim().toUpperCase();
    if (code.length < 3) {
      setDuplicates([]);
      return;
    }
    const timer = setTimeout(() => {
      checkDuplicateResource({
        subjectCode: code,
        year,
        examType,
        category,
        semester,
      })
        .then(setDuplicates)
        .catch(() => setDuplicates([]));
    }, 350);
    return () => clearTimeout(timer);
  }, [subjectCode, year, examType, category, semester]);

  const validateAndSelectFile = (file: File): boolean => {
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      setError(`Unsupported file format (.${ext}). Allowed: PDF, DOCX, PPTX, TXT, ZIP.`);
      return false;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError(`File exceeds 50 MB limit (${(file.size / (1024 * 1024)).toFixed(1)} MB).`);
      return false;
    }
    setError(null);
    setSelectedFile(file);
    setFileUrl('');
    if (!title.trim()) {
      const baseName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
      setTitle(baseName.replace(/[-_]/g, ' ').replace(/\s+/g, ' ').trim());
    }
    return true;
  };

  const handleAddTag = () => {
    const t = tagInput.trim();
    if (!t || tags.includes(t) || tags.length >= 6) return;
    setTags((prev) => [...prev, t]);
    setTagInput('');
  };

  const handleNextStep = () => {
    if (!title.trim()) {
      setError('Please enter a descriptive resource title.');
      return;
    }
    setError(null);
    setStep(2);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploadMode === 'file' && !selectedFile) {
      setError('Please select a file to upload.');
      return;
    }
    if (uploadMode === 'link' && !fileUrl.trim()) {
      setError('Please provide a valid resource URL.');
      return;
    }

    setLoading(true);
    setError(null);
    setUploadProgress(10);

    try {
      let created: ResourceDoc;
      if (uploadMode === 'file' && selectedFile) {
        const formData = new FormData();
        formData.append('file', selectedFile);
        formData.append('title', title.trim());
        formData.append('branch', branch);
        formData.append('semester', String(semester));
        formData.append('category', category);
        formData.append('examType', examType);
        formData.append('courseType', courseType);
        formData.append('year', String(year));
        formData.append('status', 'pending');
        if (subjectCode.trim()) formData.append('subjectCode', subjectCode.trim().toUpperCase());
        if (tags.length > 0) formData.append('tags', tags.join(','));
        if (contributorName.trim()) formData.append('contributorName', contributorName.trim());
        if (users.length > 0) formData.append('uploadedBy', users[0]._id);

        created = await createResource(formData, setUploadProgress);
      } else {
        const payload: UploadResourcePayload = {
          title: title.trim(),
          branch,
          semester,
          category,
          examType,
          courseType,
          year,
          fileUrl: fileUrl.trim(),
          subjectCode: subjectCode.trim().toUpperCase() || undefined,
          tags,
          status: 'pending',
          contributorName: contributorName.trim() || 'Student Contributor',
          uploadedBy: users.length > 0 ? users[0]._id : undefined,
        };
        created = await createResource(payload);
      }

      const newRecord: SubmissionRecord = {
        _id: created._id,
        title: created.title,
        subjectCode: created.subjectCode,
        category: created.category,
        status: created.status || 'pending',
        submittedAt: new Date().toISOString(),
      };
      const updatedSubs = [newRecord, ...submissions].slice(0, 10);
      setSubmissions(updatedSubs);
      localStorage.setItem('academia_my_submissions_v2', JSON.stringify(updatedSubs));

      showToast('Submitted for moderator review!', 'success');
      onSuccess();
    } catch (err: any) {
      setError(err?.message || 'Upload failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-7 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-6">
        {/* Header & Stepper */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Contribute Academic Resource
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Submissions are queued for quick admin verification before appearing publicly.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-bold">
            <span
              className={`px-2.5 py-1 rounded-lg ${
                step === 1
                  ? 'bg-indigo-600 text-white'
                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              }`}
            >
              1. Course & Details
            </span>
            <span className="text-slate-300">/</span>
            <span
              className={`px-2.5 py-1 rounded-lg ${
                step === 2
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
              }`}
            >
              2. File & Tags
            </span>
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {step === 1 ? (
            <div className="space-y-4">
              {/* Branch & Semester */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                    Branch / Department
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(['CSE', 'DSAI', 'ECE', 'General'] as AcademicBranch[]).map((b) => (
                      <button
                        type="button"
                        key={b}
                        onClick={() => setBranch(b)}
                        className={`py-2 rounded-xl text-xs font-bold border transition ${
                          branch === b
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {b}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                    Semester
                  </label>
                  <select
                    value={semester}
                    onChange={(e) => setSemester(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                      <option key={s} value={s}>
                        Semester {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Subject Code with Autocomplete */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                    Subject Code (Auto-complete)
                  </label>
                  <input
                    type="text"
                    list="subject-code-suggestions"
                    placeholder="e.g. CS301"
                    value={subjectCode}
                    onChange={(e) => setSubjectCode(e.target.value.toUpperCase())}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <datalist id="subject-code-suggestions">
                    {SUBJECT_SUGGESTIONS.map((s) => (
                      <option key={s.code} value={s.code}>
                        {s.code} — {s.name}
                      </option>
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                    Year
                  </label>
                  <select
                    value={year}
                    onChange={(e) => setYear(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white"
                  >
                    {YEARS.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Category, Exam Type, Course Type */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ResourceCategory)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                    Exam Type
                  </label>
                  <select
                    value={examType}
                    onChange={(e) => setExamType(e.target.value as ExamType)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white"
                  >
                    {EXAM_TYPES.map((et) => (
                      <option key={et} value={et}>
                        {et}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                    Course Type
                  </label>
                  <select
                    value={courseType}
                    onChange={(e) => setCourseType(e.target.value as CourseType)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white"
                  >
                    {COURSE_TYPES.map((ct) => (
                      <option key={ct} value={ct}>
                        {ct}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Title */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Resource Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Operating Systems End-Sem 2024 Solved Paper"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Duplicate Check Warning */}
              {duplicates.length > 0 && (
                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Similar resource(s) already exist for {subjectCode} ({year})</span>
                  </div>
                  <ul className="list-disc pl-5 space-y-0.5 text-[11px] text-amber-800">
                    {duplicates.map((d) => (
                      <li key={d._id}>
                        {d.title} ({d.examType || d.category})
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                {onCancel ? (
                  <button
                    type="button"
                    onClick={onCancel}
                    className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                ) : <div />}
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition shadow-xs"
                >
                  <span>Next: File & Tags</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Upload Mode Switcher */}
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setUploadMode('file')}
                  className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                    uploadMode === 'file'
                      ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <UploadCloud className="w-4 h-4" />
                  <span>Upload File</span>
                </button>
                <button
                  type="button"
                  onClick={() => setUploadMode('link')}
                  className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                    uploadMode === 'link'
                      ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <LinkIcon className="w-4 h-4" />
                  <span>External Drive / PDF URL</span>
                </button>
              </div>

              {uploadMode === 'file' ? (
                <div
                  onDragEnter={(e) => { e.preventDefault(); setIsDragging(true); }}
                  onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    if (e.dataTransfer.files?.[0]) validateAndSelectFile(e.dataTransfer.files[0]);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition ${
                    isDragging
                      ? 'border-indigo-500 bg-indigo-50/60'
                      : 'border-slate-300 dark:border-slate-700 hover:border-indigo-400 bg-slate-50/70 dark:bg-slate-800/50'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    className="hidden"
                    onChange={(e) => e.target.files?.[0] && validateAndSelectFile(e.target.files[0])}
                  />
                  {selectedFile ? (
                    <div className="flex items-center justify-between gap-3 text-left bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileText className="w-5 h-5 text-indigo-600 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {selectedFile.name}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedFile(null);
                        }}
                        className="p-1 text-slate-400 hover:text-rose-600"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <UploadCloud className="w-8 h-8 text-indigo-500 mx-auto" />
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                        Drag & drop PDF, DOCX, PPTX, or ZIP here, or click to browse
                      </p>
                      <p className="text-[11px] text-slate-400">Max 50 MB</p>
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                    Resource URL <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="url"
                    placeholder="https://drive.google.com/..."
                    value={fileUrl}
                    onChange={(e) => setFileUrl(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              )}

              {/* Tags */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Topic Tags (Optional)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="e.g. Solved, Deadlocks, Cheat-Sheet"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddTag();
                      }
                    }}
                    className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={handleAddTag}
                    className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1"
                  >
                    <Tag className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>
                {tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {tags.map((t) => (
                      <span
                        key={t}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-[11px] font-semibold border border-indigo-200"
                      >
                        #{t}
                        <button
                          type="button"
                          onClick={() => setTags((prev) => prev.filter((x) => x !== t))}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Contributor Name */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Your Name (Optional)
                </label>
                <input
                  type="text"
                  placeholder="Student Contributor"
                  value={contributorName}
                  onChange={(e) => setContributorName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                />
              </div>

              {loading && uploadProgress > 0 && (
                <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-indigo-600 h-2 transition-all duration-200"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-bold transition shadow-xs"
                >
                  {loading ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Submit Resource</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </form>
      </div>

      {/* My Submissions Tracker */}
      {submissions.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-white">
            <Clock className="w-4 h-4 text-indigo-600" />
            <span>My Recent Submissions</span>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {submissions.map((sub) => (
              <div key={sub._id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 dark:text-white truncate">{sub.title}</p>
                  <p className="text-[11px] text-slate-400">
                    {sub.subjectCode || 'General'} • {sub.category}
                  </p>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold shrink-0 ${
                    sub.status === 'approved'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : sub.status === 'rejected'
                        ? 'bg-rose-50 text-rose-700 border border-rose-200'
                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                  }`}
                >
                  {sub.status.charAt(0).toUpperCase() + sub.status.slice(1)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
