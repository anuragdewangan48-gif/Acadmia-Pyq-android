import React, { useState } from 'react';
import {
  Bookmark,
  FolderPlus,
  Trash2,
  FolderOpen,
  ArrowRight,
  Plus,
} from 'lucide-react';
import { BookmarkFolder, ResourceDoc } from '../types.js';
import { ResourceCard } from './ResourceCard.js';

interface SavedResourcesViewProps {
  folders: BookmarkFolder[];
  resources: ResourceDoc[];
  onCreateFolder: (name: string) => void;
  onDeleteFolder: (folderId: string) => void;
  onToggleBookmark: (folderId: string, resourceId: string) => void;
  onUpvote: (id: string) => Promise<void>;
  onAskAi: (resource: ResourceDoc) => void;
  onPreview: (resource: ResourceDoc) => void;
  onBrowseAll: () => void;
  revisedIds?: string[];
  onToggleRevised?: (id: string) => void;
}

export const SavedResourcesView: React.FC<SavedResourcesViewProps> = ({
  folders,
  resources,
  onCreateFolder,
  onDeleteFolder,
  onToggleBookmark,
  onUpvote,
  onAskAi,
  onPreview,
  onBrowseAll,
  revisedIds = [],
  onToggleRevised,
}) => {
  const [activeFolderId, setActiveFolderId] = useState<string>(folders[0]?.id || '');
  const [newFolderName, setNewFolderName] = useState('');

  const activeFolder = folders.find((f) => f.id === activeFolderId) || folders[0];
  const savedItems = activeFolder
    ? resources.filter((r) => activeFolder.resourceIds.includes(r._id))
    : [];

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newFolderName.trim();
    if (!trimmed) return;
    onCreateFolder(trimmed);
    setNewFolderName('');
  };

  return (
    <div className="space-y-6">
      {/* Header & Folder Creation */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 flex items-center justify-center border border-indigo-100 dark:border-indigo-900">
            <Bookmark className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Saved Study Lists
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Organize PYQs and notes into custom revision folders for exam prep
            </p>
          </div>
        </div>

        <form onSubmit={handleCreate} className="flex items-center gap-2">
          <input
            type="text"
            placeholder="New folder (e.g. End-Sem OS)..."
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 w-48 sm:w-56"
          />
          <button
            type="submit"
            disabled={!newFolderName.trim()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create</span>
          </button>
        </form>
      </div>

      {/* Folder Tabs */}
      <div className="flex items-center gap-2 flex-wrap">
        {folders.map((folder) => {
          const isSelected = activeFolder?.id === folder.id;
          return (
            <div
              key={folder.id}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                isSelected
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:bg-slate-50'
              }`}
              onClick={() => setActiveFolderId(folder.id)}
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span>{folder.name}</span>
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                  isSelected
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {folder.resourceIds.length}
              </span>
              {folders.length > 1 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteFolder(folder.id);
                  }}
                  title="Delete folder"
                  className={`p-0.5 rounded hover:bg-black/10 ${
                    isSelected ? 'text-white/80 hover:text-white' : 'text-slate-400 hover:text-rose-600'
                  }`}
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Revision Progress Bar */}
      {savedItems.length > 0 && (
        <div className="bg-white/85 dark:bg-slate-900 rounded-2xl p-4 border border-white/90 dark:border-slate-800 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-slate-700 dark:text-slate-200">
              Folder Revision Progress ({activeFolder?.name})
            </span>
            <span className="text-emerald-600 font-mono">
              {savedItems.filter((i) => revisedIds.includes(i._id)).length} / {savedItems.length} Revised
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-500 transition-all duration-300"
              style={{
                width: `${Math.round(
                  (savedItems.filter((i) => revisedIds.includes(i._id)).length / savedItems.length) * 100
                )}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Saved Items Grid */}
      {savedItems.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {savedItems.map((item) => (
            <ResourceCard
              key={item._id}
              resource={item}
              onUpvote={onUpvote}
              onAskAi={onAskAi}
              onPreview={onPreview}
              folders={folders}
              onToggleBookmark={onToggleBookmark}
              isRevised={revisedIds.includes(item._id)}
              onToggleRevised={onToggleRevised}
            />
          ))}
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-10 text-center border border-slate-200/80 dark:border-slate-800 shadow-xs max-w-md mx-auto space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 flex items-center justify-center mx-auto">
            <FolderOpen className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              "{activeFolder?.name}" is empty
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Click the Bookmark icon on any PYQ or lecture note to save it here for quick revision.
            </p>
          </div>
          <button
            onClick={onBrowseAll}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition"
          >
            <span>Browse Resources</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
