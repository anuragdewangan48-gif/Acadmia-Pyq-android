import React, { useState, useEffect } from 'react';
import {
  FileText,
  ThumbsUp,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  Bookmark,
  Check,
  Download,
  Eye,
  Star,
  FolderPlus,
  CheckCircle2,
} from 'lucide-react';
import { ResourceDoc, UserDoc, BookmarkFolder } from '../types.js';
import { getResourceFileUrl } from '../services/api.js';
import { useToast } from './ToastContext.js';

interface ResourceCardProps {
  resource: ResourceDoc;
  onUpvote: (id: string) => Promise<void>;
  onAskAi?: (resource: ResourceDoc) => void;
  onPreview?: (resource: ResourceDoc) => void;
  folders?: BookmarkFolder[];
  onToggleBookmark?: (folderId: string, resourceId: string) => void;
  viewMode?: 'grid' | 'list';
  isRevised?: boolean;
  onToggleRevised?: (id: string) => void;
}

export const ResourceCard: React.FC<ResourceCardProps> = ({
  resource,
  onUpvote,
  onAskAi,
  onPreview,
  folders = [],
  onToggleBookmark,
  viewMode = 'grid',
  isRevised = false,
  onToggleRevised,
}) => {
  const { showToast } = useToast();
  const [upvoting, setUpvoting] = useState(false);
  const [localUpvotes, setLocalUpvotes] = useState(resource.upvotes || 0);
  const [localDownloads, setLocalDownloads] = useState(resource.downloads || 0);
  const [showFolderPopover, setShowFolderPopover] = useState(false);

  useEffect(() => {
    setLocalUpvotes(resource.upvotes || 0);
    setLocalDownloads(resource.downloads || 0);
  }, [resource.upvotes, resource.downloads]);

  const viewUrl = getResourceFileUrl(resource, 'view');
  const downloadUrl = getResourceFileUrl(resource, 'download');
  const isSavedAnywhere = folders.some((f) => f.resourceIds.includes(resource._id));

  const avgRating =
    resource.ratingCount && resource.ratingCount > 0 && resource.ratingSum
      ? (resource.ratingSum / resource.ratingCount).toFixed(1)
      : null;

  const handleUpvoteClick = async () => {
    if (upvoting) return;
    setUpvoting(true);
    setLocalUpvotes((prev) => prev + 1);
    try {
      await onUpvote(resource._id);
      showToast('Upvoted! Thanks for helping fellow students.', 'success');
    } catch {
      setLocalUpvotes(resource.upvotes || 0);
      showToast('Could not save upvote. Please try again.', 'error');
    } finally {
      setUpvoting(false);
    }
  };

  const handleBookmarkClick = () => {
    if (!onToggleBookmark || folders.length === 0) return;
    if (folders.length === 1) {
      onToggleBookmark(folders[0].id, resource._id);
    } else {
      setShowFolderPopover((v) => !v);
    }
  };

  const handleDownloadClick = () => {
    setLocalDownloads((prev) => prev + 1);
    showToast(`Downloading "${resource.title.slice(0, 36)}${resource.title.length > 36 ? '...' : ''}"`, 'info');
  };

  const getCategoryStyle = (cat: string) => {
    switch (cat) {
      case 'PYQ':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'Lecture Notes':
        return 'bg-indigo-50 text-indigo-800 border-indigo-200';
      case 'Lab Manual':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'Syllabus':
        return 'bg-purple-50 text-purple-800 border-purple-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  const getBranchBadgeStyle = (branch?: string) => {
    switch (branch) {
      case 'CSE':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'DSAI':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'ECE':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      default:
        return 'bg-slate-50 text-slate-600 border-slate-200';
    }
  };

  const uploader: UserDoc | null =
    typeof resource.uploadedBy === 'object' && resource.uploadedBy !== null
      ? (resource.uploadedBy as UserDoc)
      : null;

  const showExamTypeBadge = Boolean(resource.examType && resource.examType !== 'Other');

  const BookmarkPopover = showFolderPopover && onToggleBookmark && (
    <div className="absolute right-0 bottom-full mb-2 w-48 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 p-1.5 z-30 space-y-1">
      <div className="text-[10px] font-bold text-slate-400 uppercase px-2 py-0.5">
        Save to Folder
      </div>
      {folders.map((folder) => {
        const inFolder = folder.resourceIds.includes(resource._id);
        return (
          <button
            key={folder.id}
            onClick={() => {
              onToggleBookmark(folder.id, resource._id);
              setShowFolderPopover(false);
            }}
            className={`w-full flex items-center justify-between px-2 py-1.5 rounded-lg text-xs font-medium transition ${
              inFolder
                ? 'bg-indigo-50 text-indigo-700 font-semibold'
                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            <span className="truncate">{folder.name}</span>
            {inFolder ? (
              <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
            ) : (
              <FolderPlus className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            )}
          </button>
        );
      })}
    </div>
  );

  // List view
  if (viewMode === 'list') {
    return (
      <div
        id={`resource-card-${resource._id}`}
        className="bg-white/85 dark:bg-slate-900/90 backdrop-blur-sm rounded-2xl p-4 border border-white/90 dark:border-slate-800 shadow-sm hover:shadow-md hover:border-indigo-200/80 dark:hover:border-indigo-700 transition-all duration-150 flex flex-col md:flex-row md:items-center md:justify-between gap-4 group"
      >
        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex items-center space-x-1.5 flex-wrap gap-y-1.5">
            <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${getBranchBadgeStyle(resource.branch)}`}>
              {resource.branch || 'CSE'}
            </span>
            <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-md border ${getCategoryStyle(resource.category)}`}>
              {resource.category}
            </span>
            {showExamTypeBadge && (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200">
                {resource.examType}
              </span>
            )}
            <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
              Sem {resource.semester}
            </span>
            {resource.year && (
              <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-slate-50 text-slate-600 border border-slate-200">
                {resource.year}
              </span>
            )}
            {resource.subjectCode && (
              <span className="text-[11px] font-mono font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
                {resource.subjectCode}
              </span>
            )}
            {avgRating && (
              <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded-md border border-amber-200">
                <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                {avgRating}
              </span>
            )}
          </div>

          <h3
            onClick={() => onPreview && onPreview(resource)}
            className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white leading-snug line-clamp-2 sm:truncate group-hover:text-indigo-600 transition-colors cursor-pointer"
          >
            {resource.title}
          </h3>

          <div className="flex items-center flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="truncate">
              Uploaded by <span className="font-medium text-slate-700 dark:text-slate-200">{uploader ? uploader.name : 'Verified Student'}</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <Download className="w-3 h-3" /> {localDownloads}
            </span>
            {(resource.views ?? 0) > 0 && (
              <span className="inline-flex items-center gap-1">
                <Eye className="w-3 h-3" /> {resource.views}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap pt-2 md:pt-0 border-t md:border-t-0 border-slate-100 dark:border-slate-800">
          {onAskAi && (
            <button
              onClick={() => onAskAi(resource)}
              className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-medium text-indigo-700 bg-indigo-50/80 hover:bg-indigo-100 transition border border-indigo-200/60"
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              <span className="hidden sm:inline">Ask AI</span>
            </button>
          )}

          {onPreview ? (
            <button
              onClick={() => onPreview(resource)}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition shadow-xs"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Preview</span>
            </button>
          ) : (
            <a
              href={viewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition shadow-xs"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Open</span>
            </a>
          )}

          <a
            href={downloadUrl}
            download
            onClick={handleDownloadClick}
            className="p-2 text-slate-600 dark:text-slate-300 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition border border-slate-200 dark:border-slate-700"
            title="Download document file"
          >
            <Download className="w-4 h-4" />
          </a>

          {onToggleBookmark && (
            <div className="relative">
              <button
                onClick={handleBookmarkClick}
                title="Save to Study List"
                className={`p-2 rounded-xl transition border ${
                  isSavedAnywhere
                    ? 'bg-indigo-50 text-indigo-600 border-indigo-200'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 border-slate-200 dark:border-slate-700'
                }`}
              >
                <Bookmark className={`w-4 h-4 ${isSavedAnywhere ? 'fill-indigo-600' : ''}`} />
              </button>
              {BookmarkPopover}
            </div>
          )}

          <button
            onClick={handleUpvoteClick}
            disabled={upvoting}
            className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition border ${
              localUpvotes > 0
                ? 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <ThumbsUp className={`w-3.5 h-3.5 ${upvoting ? 'animate-bounce' : ''} ${localUpvotes > 0 ? 'fill-amber-600 text-amber-600' : ''}`} />
            <span>{localUpvotes}</span>
          </button>
        </div>
      </div>
    );
  }

  // Grid view (Default)
  return (
    <div
      id={`resource-card-${resource._id}`}
      className="bg-white/85 dark:bg-slate-900/90 backdrop-blur-sm rounded-3xl p-4 sm:p-5 border border-white/90 dark:border-slate-800 shadow-sm hover:shadow-lg hover:-translate-y-0.5 hover:border-indigo-200/80 dark:hover:border-indigo-700 transition-all duration-200 flex flex-col justify-between space-y-3.5 group"
    >
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2 flex-wrap">
          <div className="flex items-center space-x-1.5 flex-wrap gap-y-1.5">
            <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${getBranchBadgeStyle(resource.branch)}`}>
              {resource.branch || 'CSE'}
            </span>
            <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${getCategoryStyle(resource.category)}`}>
              {resource.category}
            </span>
            {showExamTypeBadge && (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200">
                {resource.examType}
              </span>
            )}
            {resource.year && (
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-50 text-slate-600 border border-slate-200">
                {resource.year}
              </span>
            )}
          </div>

          <div className="flex items-center space-x-1 shrink-0">
            {resource.subjectCode && (
              <span className="text-[10px] font-mono font-bold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                {resource.subjectCode}
              </span>
            )}
            <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
              Sem {resource.semester}
            </span>
          </div>
        </div>

        <div>
          <h3
            onClick={() => onPreview && onPreview(resource)}
            className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white leading-snug line-clamp-2 group-hover:text-indigo-600 transition-colors cursor-pointer"
          >
            {resource.title}
          </h3>
          <div className="flex items-center justify-between mt-1">
            {resource.courseType && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                {resource.courseType}
              </p>
            )}
            {avgRating && (
              <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-amber-700">
                <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                {avgRating}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-2.5 border-t border-slate-100 dark:border-slate-800 gap-2">
          <div className="flex items-center space-x-1.5 truncate min-w-0">
            <div className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 text-slate-600">
              {uploader?.role === 'admin' ? (
                <ShieldCheck className="w-3 h-3 text-indigo-600" />
              ) : (
                <GraduationCap className="w-3 h-3 text-slate-600 dark:text-slate-300" />
              )}
            </div>
            <span className="font-medium text-slate-700 dark:text-slate-200 truncate">
              {uploader ? uploader.name : 'Verified Student'}
            </span>
          </div>

          <div className="flex items-center gap-2.5 text-[11px] text-slate-400 shrink-0">
            <span className="inline-flex items-center gap-1" title="Downloads">
              <Download className="w-3 h-3" /> {localDownloads}
            </span>
            {(resource.views ?? 0) > 0 && (
              <span className="inline-flex items-center gap-1" title="Views">
                <Eye className="w-3 h-3" /> {resource.views}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {onPreview ? (
              <button
                id={`preview-resource-${resource._id}`}
                onClick={() => onPreview(resource)}
                className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-indigo-700 bg-indigo-50/80 hover:bg-indigo-100 transition"
                title="Quick preview document & tips"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Preview</span>
              </button>
            ) : (
              <a
                href={viewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-indigo-700 bg-indigo-50/80 hover:bg-indigo-100 transition"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Open</span>
              </a>
            )}

            <a
              id={`download-resource-${resource._id}`}
              href={downloadUrl}
              download
              onClick={handleDownloadClick}
              className="p-2 text-slate-600 dark:text-slate-300 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition border border-slate-200 dark:border-slate-700"
              title="Download document file"
            >
              <Download className="w-4 h-4" />
            </a>
          </div>

          <div className="flex items-center space-x-1.5">
            {onToggleRevised && (
              <button
                onClick={() => onToggleRevised(resource._id)}
                title={isRevised ? 'Marked as Revised' : 'Mark as Revised'}
                className={`p-2 rounded-xl transition ${
                  isRevised
                    ? 'text-emerald-600 bg-emerald-50 border border-emerald-200'
                    : 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50/70'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
              </button>
            )}

            {onToggleBookmark && (
              <div className="relative">
                <button
                  onClick={handleBookmarkClick}
                  title="Save to Study List"
                  className={`p-2 rounded-xl transition ${
                    isSavedAnywhere
                      ? 'text-indigo-600 bg-indigo-50'
                      : 'text-slate-500 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Bookmark className={`w-4 h-4 ${isSavedAnywhere ? 'fill-indigo-600' : ''}`} />
                </button>
                {BookmarkPopover}
              </div>
            )}

            <button
              id={`upvote-btn-${resource._id}`}
              onClick={handleUpvoteClick}
              disabled={upvoting}
              className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition border ${
                localUpvotes > 0
                  ? 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
              title="Upvote resource"
            >
              <ThumbsUp className={`w-3.5 h-3.5 ${upvoting ? 'animate-bounce' : ''} ${localUpvotes > 0 ? 'fill-amber-600 text-amber-600' : ''}`} />
              <span>{localUpvotes}</span>
            </button>
          </div>
        </div>

        {onAskAi && (
          <button
            onClick={() => onAskAi(resource)}
            className="w-full flex items-center justify-center space-x-1.5 py-2 px-3 rounded-xl text-[11px] font-medium text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/70 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-700 transition border border-dashed border-slate-200 dark:border-slate-700 hover:border-indigo-200"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
            <span>Ask AI to explain or solve questions from this</span>
          </button>
        )}
      </div>
    </div>
  );
};
