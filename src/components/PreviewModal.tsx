import React, { useState, useEffect } from 'react';
import {
  X,
  ExternalLink,
  Download,
  ThumbsUp,
  Star,
  Bookmark,
  MessageSquare,
  Flag,
  Send,
  Sparkles,
  Eye,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  FolderPlus,
  Share2,
  Check,
} from 'lucide-react';
import {
  ResourceDoc,
  CommentDoc,
  BookmarkFolder,
  REPORT_REASONS,
  ReportReason,
  UserDoc,
} from '../types.js';
import {
  getResourceFileUrl,
  getResourceComments,
  addResourceComment,
  markCommentHelpful,
  rateResource,
  reportResource,
} from '../services/api.js';
import { useToast } from './ToastContext.js';

interface PreviewModalProps {
  resource: ResourceDoc | null;
  onClose: () => void;
  onUpvote: (id: string) => Promise<void>;
  onAskAi?: (resource: ResourceDoc) => void;
  onResourceUpdated?: (updated: ResourceDoc) => void;
  folders: BookmarkFolder[];
  onToggleBookmark: (folderId: string, resourceId: string) => void;
}

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return 'Web / HTML';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const PreviewModal: React.FC<PreviewModalProps> = ({
  resource,
  onClose,
  onUpvote,
  onAskAi,
  onResourceUpdated,
  folders,
  onToggleBookmark,
}) => {
  const { showToast } = useToast();
  const [comments, setComments] = useState<CommentDoc[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [authorName, setAuthorName] = useState('');
  const [commentText, setCommentText] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const [userRating, setUserRating] = useState<number>(0);
  const [submittingRating, setSubmittingRating] = useState(false);
  const [showReportForm, setShowReportForm] = useState(false);
  const [reportReason, setReportReason] = useState<ReportReason>('Broken Link');
  const [reportDetails, setReportDetails] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);
  const [showFolderMenu, setShowFolderMenu] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!resource) return;
    setShowReportForm(false);
    setShowFolderMenu(false);
    setUserRating(0);

    let active = true;
    setLoadingComments(true);
    getResourceComments(resource._id)
      .then((data) => {
        if (active) setComments(data);
      })
      .catch(() => {
        if (active) setComments([]);
      })
      .finally(() => {
        if (active) setLoadingComments(false);
      });

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => {
      active = false;
      window.removeEventListener('keydown', handleEsc);
    };
  }, [resource, onClose]);

  if (!resource) return null;

  const viewUrl = getResourceFileUrl(resource, 'view');
  const downloadUrl = getResourceFileUrl(resource, 'download');
  const uploader: UserDoc | null =
    typeof resource.uploadedBy === 'object' && resource.uploadedBy !== null
      ? (resource.uploadedBy as UserDoc)
      : null;

  const avgRating =
    resource.ratingCount && resource.ratingCount > 0 && resource.ratingSum
      ? (resource.ratingSum / resource.ratingCount).toFixed(1)
      : null;

  const isSavedAnywhere = folders.some((f) => f.resourceIds.includes(resource._id));

  const handleCopyShareLink = async () => {
    try {
      const fullUrl = viewUrl.startsWith('/') ? `${window.location.origin}${viewUrl}` : viewUrl;
      await navigator.clipboard.writeText(fullUrl);
      setCopiedLink(true);
      showToast('Share link copied to clipboard!', 'info');
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      showToast('Failed to copy link.', 'error');
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim() || postingComment) return;
    setPostingComment(true);
    try {
      const created = await addResourceComment(resource._id, {
        authorName: authorName.trim() || 'Student',
        text: commentText.trim(),
      });
      setComments((prev) => [created, ...prev]);
      setCommentText('');
      showToast('Exam tip posted!', 'success');
    } catch (err: any) {
      showToast(err.message || 'Could not post tip', 'error');
    } finally {
      setPostingComment(false);
    }
  };

  const handleHelpfulComment = async (commentId: string) => {
    try {
      const updated = await markCommentHelpful(resource._id, commentId);
      setComments((prev) => prev.map((c) => (c._id === commentId ? updated : c)));
    } catch {
      showToast('Could not mark tip helpful', 'error');
    }
  };

  const handleRate = async (stars: number) => {
    if (submittingRating) return;
    setSubmittingRating(true);
    setUserRating(stars);
    try {
      const updated = await rateResource(resource._id, stars);
      if (onResourceUpdated) onResourceUpdated(updated);
      showToast(`Rated ${stars}/5 stars`, 'success');
    } catch {
      showToast('Failed to submit rating', 'error');
    } finally {
      setSubmittingRating(false);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingReport) return;
    setSubmittingReport(true);
    try {
      await reportResource(resource._id, {
        reason: reportReason,
        details: reportDetails.trim(),
        resourceTitle: resource.title,
      });
      setShowReportForm(false);
      setReportDetails('');
      showToast('Report submitted for admin review.', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to submit report', 'error');
    } finally {
      setSubmittingReport(false);
    }
  };

  return (
    <div
      id="preview-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 lg:p-6 bg-slate-950/75 backdrop-blur-sm overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        id="preview-modal-dialog"
        className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-6xl w-full max-h-[92vh] flex flex-col overflow-hidden"
      >
        {/* Top Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4 bg-slate-50/80 dark:bg-slate-900/90">
          <div className="min-w-0 space-y-1.5">
            <div className="flex items-center flex-wrap gap-1.5">
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
                {resource.branch}
              </span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200">
                {resource.category}
              </span>
              {resource.examType && resource.examType !== 'Other' && (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200">
                  {resource.examType}
                </span>
              )}
              {resource.subjectCode && (
                <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                  {resource.subjectCode}
                </span>
              )}
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                Sem {resource.semester} {resource.year ? `• ${resource.year}` : ''}
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug">
              {resource.title}
            </h2>
          </div>

          <button
            id="preview-modal-close"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition shrink-0"
            aria-label="Close preview"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body: Left Document Preview + Right Metadata & Community */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
          {/* Left: Embedded Document Viewer */}
          <div className="lg:col-span-7 bg-slate-100 dark:bg-slate-950 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 flex flex-col min-h-[340px] lg:min-h-[540px]">
            <div className="px-4 py-2.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300">
                <FileText className="w-3.5 h-3.5 text-indigo-600" />
                Quick Document Preview
              </span>
              <div className="flex items-center gap-2">
                <a
                  href={viewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold transition"
                >
                  <span>Full Tab</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <a
                  href={downloadUrl}
                  download
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold transition"
                >
                  <Download className="w-3 h-3" />
                  <span>Download</span>
                </a>
              </div>
            </div>
            <iframe
              src={viewUrl}
              title={resource.title}
              className="w-full flex-1 bg-white min-h-[300px]"
            />
          </div>

          {/* Right: Metadata, Rating, Bookmarks, Comments & Report */}
          <div className="lg:col-span-5 p-4 sm:p-5 space-y-5 overflow-y-auto max-h-[600px]">
            {/* Metadata Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2.5 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700">
                <div className="text-[10px] text-slate-400 font-semibold uppercase">Uploader</div>
                <div className="font-semibold text-slate-800 dark:text-slate-100 truncate mt-0.5">
                  {uploader ? uploader.name : 'Verified Student'}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700">
                <div className="text-[10px] text-slate-400 font-semibold uppercase">Format / Size</div>
                <div className="font-semibold text-slate-800 dark:text-slate-100 mt-0.5">
                  {formatBytes(resource.fileSize)}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700">
                <div className="text-[10px] text-slate-400 font-semibold uppercase">Views / Downloads</div>
                <div className="font-semibold text-slate-800 dark:text-slate-100 mt-0.5 inline-flex items-center gap-2">
                  <span className="inline-flex items-center gap-1">
                    <Eye className="w-3 h-3 text-slate-400" /> {resource.views ?? 0}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Download className="w-3 h-3 text-slate-400" /> {resource.downloads ?? 0}
                  </span>
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700">
                <div className="text-[10px] text-slate-400 font-semibold uppercase">Rating</div>
                <div className="font-semibold text-slate-800 dark:text-slate-100 mt-0.5 inline-flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                  <span>{avgRating ? `${avgRating} (${resource.ratingCount})` : 'No ratings yet'}</span>
                </div>
              </div>
            </div>

            {/* Quick Action Bar */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => onUpvote(resource._id)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100 transition"
              >
                <ThumbsUp className="w-3.5 h-3.5 text-amber-600" />
                <span>Helpful ({resource.upvotes || 0})</span>
              </button>

              <div className="relative">
                <button
                  onClick={() => setShowFolderMenu((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                    isSavedAnywhere
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                  }`}
                >
                  <Bookmark className={`w-3.5 h-3.5 ${isSavedAnywhere ? 'fill-white' : ''}`} />
                  <span>{isSavedAnywhere ? 'Saved' : 'Save to List'}</span>
                </button>

                {showFolderMenu && (
                  <div className="absolute left-0 mt-1.5 w-52 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 p-2 z-20 space-y-1">
                    <div className="text-[10px] font-bold text-slate-400 uppercase px-2 py-1">
                      Study Folders
                    </div>
                    {folders.map((folder) => {
                      const inFolder = folder.resourceIds.includes(resource._id);
                      return (
                        <button
                          key={folder.id}
                          onClick={() => onToggleBookmark(folder.id, resource._id)}
                          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition ${
                            inFolder
                              ? 'bg-indigo-50 text-indigo-700 font-semibold'
                              : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                          }`}
                        >
                          <span className="truncate">{folder.name}</span>
                          {inFolder ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                          ) : (
                            <FolderPlus className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {onAskAi && (
                <button
                  onClick={() => {
                    onClose();
                    onAskAi(resource);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Ask AI</span>
                </button>
              )}

              <button
                id="preview-copy-share-link-btn"
                onClick={handleCopyShareLink}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200 transition"
                title="Copy shareable resource link"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
                <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
              </button>

              <button
                onClick={() => setShowReportForm((v) => !v)}
                className="ml-auto inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-50 transition"
                title="Report broken link or wrong subject"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>Report</span>
              </button>
            </div>

            {/* Interactive Star Rating */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Rate quality:
              </span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onClick={() => handleRate(star)}
                    disabled={submittingRating}
                    className="p-1 hover:scale-110 transition"
                    title={`Rate ${star} star${star > 1 ? 's' : ''}`}
                  >
                    <Star
                      className={`w-4 h-4 ${
                        star <= userRating
                          ? 'text-amber-500 fill-amber-500'
                          : 'text-slate-300 hover:text-amber-400'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Collapsible Report Form */}
            {showReportForm && (
              <form
                onSubmit={handleSubmitReport}
                className="p-3.5 rounded-2xl bg-rose-50/70 border border-rose-200 space-y-2.5 text-xs"
              >
                <div className="flex items-center gap-1.5 font-bold text-rose-900">
                  <AlertTriangle className="w-4 h-4 text-rose-600" />
                  <span>Report an Issue</span>
                </div>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value as ReportReason)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-rose-200 text-slate-800 font-medium focus:outline-none"
                >
                  {REPORT_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
                <textarea
                  rows={2}
                  placeholder="Optional details (e.g. Link returns 404 or belongs to Sem 4)..."
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-rose-200 text-slate-800 focus:outline-none"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowReportForm(false)}
                    className="px-3 py-1.5 rounded-lg text-slate-600 hover:bg-white font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingReport}
                    className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold"
                  >
                    {submittingReport ? 'Submitting...' : 'Submit Report'}
                  </button>
                </div>
              </form>
            )}

            {/* Community Exam Tips & Comments */}
            <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Exam Tips & Notes ({comments.length})</span>
                </h3>
              </div>

              <form onSubmit={handlePostComment} className="space-y-2">
                <input
                  type="text"
                  placeholder="Your name (optional)"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder='Share an exam tip (e.g. "Q3 repeats every year")...'
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <button
                    type="submit"
                    disabled={postingComment || commentText.trim().length < 2}
                    className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1 transition"
                  >
                    {postingComment ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </form>

              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {loadingComments ? (
                  <p className="text-xs text-slate-400">Loading student tips...</p>
                ) : comments.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">
                    No tips yet. Be the first to share an exam insight!
                  </p>
                ) : (
                  comments.map((c) => (
                    <div
                      key={c._id}
                      className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700 space-y-1 text-xs"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-slate-800 dark:text-slate-100">{c.authorName}</span>
                        <button
                          onClick={() => handleHelpfulComment(c._id)}
                          className="inline-flex items-center gap-1 text-slate-500 hover:text-indigo-600 font-semibold"
                        >
                          <ThumbsUp className="w-3 h-3" />
                          <span>{c.helpfulCount}</span>
                        </button>
                      </div>
                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{c.text}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
