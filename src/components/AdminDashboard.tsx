import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck,
  Trash2,
  ExternalLink,
  Download,
  Search,
  RefreshCw,
  FileQuestion,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Edit3,
  Key,
  Clock,
  Flag,
  X,
  Lock,
  ArrowRight,
  LogOut,
  TrendingUp,
} from 'lucide-react';
import {
  ResourceDoc,
  AdminStats,
  ReportDoc,
  ResourceCategory,
  AcademicBranch,
  ExamType,
  EXAM_TYPES,
  ACADEMIC_BRANCHES,
} from '../types.js';
import {
  getAdminStats,
  getAdminResources,
  updateAdminResource,
  deleteAdminResource,
  getAdminReports,
  updateAdminReport,
  verifyAdminKey,
  getResourceFileUrl,
} from '../services/api.js';
import { useToast } from './ToastContext.js';

interface AdminDashboardProps {
  adminKey?: string;
  onResourceDeleted?: () => void;
  onNavigateToUpload?: () => void;
  onPromptAdminKey?: () => void;
  onReturnToStudent?: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  adminKey: propAdminKey,
  onResourceDeleted,
  onReturnToStudent,
}) => {
  const { showToast } = useToast();
  const [adminKey, setAdminKey] = useState<string>(() => {
    return propAdminKey || sessionStorage.getItem('academia_admin_key') || '';
  });
  const [loginInput, setLoginInput] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (propAdminKey && propAdminKey !== adminKey) {
      setAdminKey(propAdminKey);
    }
  }, [propAdminKey, adminKey]);

  const [activeTab, setActiveTab] = useState<'all' | 'pending' | 'reports'>('all');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [resources, setResources] = useState<ResourceDoc[]>([]);
  const [reports, setReports] = useState<ReportDoc[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Edit modal state
  const [editingResource, setEditingResource] = useState<ResourceDoc | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editSubjectCode, setEditSubjectCode] = useState('');
  const [editBranch, setEditBranch] = useState<AcademicBranch>('CSE');
  const [editSemester, setEditSemester] = useState(3);
  const [editCategory, setEditCategory] = useState<ResourceCategory>('PYQ');
  const [editExamType, setEditExamType] = useState<ExamType>('End-Sem');
  const [editYear, setEditYear] = useState(new Date().getFullYear());

  const loadDashboardData = useCallback(async () => {
    if (!adminKey) return;
    setLoading(true);
    setAuthError(null);
    try {
      const [statsData, resourcesData, reportsData] = await Promise.all([
        getAdminStats(adminKey),
        getAdminResources(undefined, adminKey),
        getAdminReports(adminKey),
      ]);
      setStats(statsData);
      setResources(resourcesData);
      setReports(reportsData);
    } catch (err: any) {
      setAuthError(err?.message || 'Admin session expired or invalid key.');
    } finally {
      setLoading(false);
    }
  }, [adminKey]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = loginInput.trim();
    if (!trimmed) {
      setAuthError('Please enter your Admin Secret Key.');
      return;
    }
    setVerifying(true);
    setAuthError(null);
    try {
      await verifyAdminKey(trimmed);
      sessionStorage.setItem('academia_admin_key', trimmed);
      sessionStorage.setItem('academia_user_role', 'admin');
      setAdminKey(trimmed);
      setLoginInput('');
      showToast('Admin dashboard unlocked', 'success');
    } catch (err: any) {
      setAuthError(err?.message || 'Invalid Admin Secret Key.');
    } finally {
      setVerifying(false);
    }
  };

  const handleModerateStatus = async (id: string, status: 'approved' | 'rejected') => {
    try {
      const updated = await updateAdminResource(id, { status }, adminKey);
      setResources((prev) => prev.map((r) => (r._id === id ? updated : r)));
      showToast(`Resource ${status}`, 'success');
      if (onResourceDeleted) onResourceDeleted();
      loadDashboardData();
    } catch (err: any) {
      showToast(err?.message || 'Failed to update status', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteAdminResource(id, adminKey);
      setResources((prev) => prev.filter((r) => r._id !== id));
      showToast('Resource deleted', 'info');
      if (onResourceDeleted) onResourceDeleted();
      loadDashboardData();
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete resource', 'error');
    }
  };

  const handleResolveReport = async (id: string, status: 'resolved' | 'dismissed') => {
    try {
      const updated = await updateAdminReport(id, status, adminKey);
      setReports((prev) => prev.map((rep) => (rep._id === id ? updated : rep)));
      showToast(`Report marked as ${status}`, 'success');
      loadDashboardData();
    } catch (err: any) {
      showToast(err?.message || 'Failed to update report', 'error');
    }
  };

  const openEditModal = (r: ResourceDoc) => {
    setEditingResource(r);
    setEditTitle(r.title);
    setEditSubjectCode(r.subjectCode || '');
    setEditBranch(r.branch);
    setEditSemester(r.semester);
    setEditCategory(r.category);
    setEditExamType(r.examType || 'Other');
    setEditYear(r.year || new Date().getFullYear());
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingResource) return;
    try {
      const updated = await updateAdminResource(
        editingResource._id,
        {
          title: editTitle.trim(),
          subjectCode: editSubjectCode.trim().toUpperCase(),
          branch: editBranch,
          semester: editSemester,
          category: editCategory,
          examType: editExamType,
          year: editYear,
        },
        adminKey
      );
      setResources((prev) => prev.map((r) => (r._id === editingResource._id ? updated : r)));
      setEditingResource(null);
      showToast('Resource metadata updated', 'success');
      if (onResourceDeleted) onResourceDeleted();
    } catch (err: any) {
      showToast(err?.message || 'Failed to save edits', 'error');
    }
  };

  // Protected Admin Login Gate (No exposed keys)
  if (!adminKey || authError) {
    return (
      <div className="max-w-md mx-auto my-12 bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-lg space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-purple-600 text-white flex items-center justify-center shadow-sm">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Admin Moderation</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Protected route — enter your configured Admin Secret Key.
            </p>
          </div>
        </div>

        {authError && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{authError}</span>
          </div>
        )}

        <form onSubmit={handleAdminLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              Admin Secret Key
            </label>
            <div className="relative">
              <Key className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                placeholder="Enter Admin Secret Key"
                value={loginInput}
                onChange={(e) => setLoginInput(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-600"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onReturnToStudent && (
              <button
                type="button"
                onClick={onReturnToStudent}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300"
              >
                Back to Browse
              </button>
            )}
            <button
              type="submit"
              disabled={verifying}
              className="flex-1 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition"
            >
              <span>{verifying ? 'Verifying...' : 'Unlock Dashboard'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>
      </div>
    );
  }

  const pendingResources = resources.filter((r) => r.status === 'pending');
  const openReports = reports.filter((r) => r.status === 'open');
  const displayedResources = (activeTab === 'pending' ? pendingResources : resources).filter((r) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      r.title.toLowerCase().includes(q) ||
      (r.subjectCode && r.subjectCode.toLowerCase().includes(q)) ||
      r.branch.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Admin Moderation & Analytics
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Approve student uploads, resolve reported links, and monitor usage.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadDashboardData}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            onClick={() => {
              sessionStorage.removeItem('academia_admin_key');
              sessionStorage.setItem('academia_user_role', 'student');
              setAdminKey('');
              if (onReturnToStudent) onReturnToStudent();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold hover:bg-rose-100 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Lock</span>
          </button>
        </div>
      </div>

      {/* Analytics KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Total Resources</span>
            <FileQuestion className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
            {stats?.totalResources ?? resources.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">{stats?.totalPYQs ?? 0} PYQs</div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Total Downloads</span>
            <Download className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
            {stats?.totalDownloads ?? 0}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">{stats?.totalUpvotes ?? 0} upvotes</div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Pending Uploads</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-amber-600 mt-1">
            {pendingResources.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Awaiting approval</div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Open Reports</span>
            <Flag className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-black text-rose-600 mt-1">
            {openReports.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Flagged by students</div>
        </div>
      </div>

      {/* Top Subjects Strip */}
      {stats?.topSubjects && stats.topSubjects.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 flex items-center gap-2 flex-wrap text-xs">
          <span className="inline-flex items-center gap-1.5 font-bold text-slate-600 dark:text-slate-300">
            <TrendingUp className="w-4 h-4 text-indigo-600" />
            Top Subjects:
          </span>
          {stats.topSubjects.map((s) => (
            <span
              key={s.subjectCode}
              className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 font-mono font-bold text-[11px]"
            >
              {s.subjectCode} ({s.count})
            </span>
          ))}
        </div>
      )}

      {/* Moderation Tabs & Search */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setActiveTab('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                activeTab === 'all' ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              All ({resources.length})
            </button>
            <button
              onClick={() => setActiveTab('pending')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                activeTab === 'pending' ? 'bg-amber-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              Pending ({pendingResources.length})
            </button>
            <button
              onClick={() => setActiveTab('reports')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                activeTab === 'reports' ? 'bg-rose-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              Reports ({openReports.length})
            </button>
          </div>

          {activeTab !== 'reports' && (
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Filter resources..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
              />
            </div>
          )}
        </div>

        {/* Reports List */}
        {activeTab === 'reports' ? (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {reports.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">No reports submitted yet.</div>
            ) : (
              reports.map((rep) => (
                <div key={rep._id} className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 font-bold text-[11px]">
                        {rep.reason}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded font-bold text-[10px] uppercase ${
                          rep.status === 'open'
                            ? 'bg-amber-50 text-amber-800'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {rep.status}
                      </span>
                    </div>
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {rep.resourceTitle || `Resource ID: ${rep.resourceId}`}
                    </p>
                    {rep.details && <p className="text-slate-500">{rep.details}</p>}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {rep.status === 'open' && (
                      <>
                        <button
                          onClick={() => handleResolveReport(rep._id, 'resolved')}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                        >
                          Resolve
                        </button>
                        <button
                          onClick={() => handleResolveReport(rep._id, 'dismissed')}
                          className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
                        >
                          Dismiss
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          /* Resources Moderation Table */
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {displayedResources.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">No matching resources.</div>
            ) : (
              displayedResources.map((r) => (
                <div key={r._id} className="p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3 text-xs">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center flex-wrap gap-1.5">
                      <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold text-[10px]">
                        {r.branch}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold text-[10px]">
                        Sem {r.semester} • {r.category}
                      </span>
                      {r.subjectCode && (
                        <span className="px-2 py-0.5 rounded bg-slate-100 font-mono font-bold text-[10px]">
                          {r.subjectCode}
                        </span>
                      )}
                      <span
                        className={`px-2 py-0.5 rounded font-bold text-[10px] uppercase ${
                          r.status === 'pending'
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : r.status === 'rejected'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}
                      >
                        {r.status || 'approved'}
                      </span>
                    </div>
                    <p className="font-semibold text-slate-900 dark:text-white truncate">{r.title}</p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                    {r.status !== 'approved' && (
                      <button
                        onClick={() => handleModerateStatus(r._id, 'approved')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>
                    )}
                    {r.status === 'pending' && (
                      <button
                        onClick={() => handleModerateStatus(r._id, 'rejected')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 font-semibold"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    )}
                    <button
                      onClick={() => openEditModal(r)}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100"
                      title="Edit metadata"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <a
                      href={getResourceFileUrl(r, 'view')}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100"
                      title="Open file"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <button
                      onClick={() => handleDelete(r._id)}
                      className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                      title="Delete resource"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Inline Metadata Edit Modal */}
      {editingResource && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <form
            onSubmit={handleSaveEdit}
            className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-md w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Edit Resource Metadata</h3>
              <button type="button" onClick={() => setEditingResource(null)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <input
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              placeholder="Title"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={editSubjectCode}
                onChange={(e) => setEditSubjectCode(e.target.value.toUpperCase())}
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-slate-900 dark:text-white"
                placeholder="Subject Code"
              />
              <input
                type="number"
                value={editYear}
                onChange={(e) => setEditYear(Number(e.target.value))}
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
              <select
                value={editBranch}
                onChange={(e) => setEditBranch(e.target.value as AcademicBranch)}
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              >
                {ACADEMIC_BRANCHES.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
              <select
                value={editSemester}
                onChange={(e) => setEditSemester(Number(e.target.value))}
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                  <option key={s} value={s}>Sem {s}</option>
                ))}
              </select>
              <select
                value={editCategory}
                onChange={(e) => setEditCategory(e.target.value as ResourceCategory)}
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              >
                {(['PYQ', 'Lecture Notes', 'Lab Manual', 'Syllabus'] as ResourceCategory[]).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select
                value={editExamType}
                onChange={(e) => setEditExamType(e.target.value as ExamType)}
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              >
                {EXAM_TYPES.map((et) => (
                  <option key={et} value={et}>{et}</option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingResource(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
