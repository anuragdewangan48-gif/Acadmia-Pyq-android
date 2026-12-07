import React from 'react';

interface SkeletonCardProps {
  viewMode?: 'grid' | 'list';
}

export const SkeletonCard: React.FC<SkeletonCardProps> = ({ viewMode = 'grid' }) => {
  if (viewMode === 'list') {
    return (
      <div className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4 animate-pulse">
        <div className="flex-1 space-y-2.5">
          <div className="flex items-center gap-2">
            <div className="h-5 w-12 bg-slate-200 rounded-md" />
            <div className="h-5 w-20 bg-slate-200 rounded-md" />
            <div className="h-5 w-14 bg-slate-100 rounded-md" />
          </div>
          <div className="h-4 w-3/4 bg-slate-200 rounded" />
          <div className="h-3 w-1/3 bg-slate-100 rounded" />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="h-8 w-16 bg-slate-200 rounded-lg" />
          <div className="h-8 w-8 bg-slate-100 rounded-lg" />
          <div className="h-8 w-14 bg-slate-100 rounded-lg" />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between space-y-4 animate-pulse">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <div className="h-5 w-11 bg-slate-200 rounded-md" />
            <div className="h-5 w-20 bg-slate-200 rounded-md" />
            <div className="h-5 w-12 bg-slate-100 rounded-md" />
          </div>
          <div className="h-5 w-14 bg-slate-100 rounded-md" />
        </div>

        <div className="space-y-2">
          <div className="h-4 w-full bg-slate-200 rounded" />
          <div className="h-4 w-2/3 bg-slate-200 rounded" />
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-full bg-slate-200" />
            <div className="h-3 w-24 bg-slate-100 rounded" />
          </div>
          <div className="h-3 w-12 bg-slate-100 rounded" />
        </div>
      </div>

      <div className="space-y-2 pt-2 border-t border-slate-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <div className="h-8 w-16 bg-slate-200 rounded-lg" />
            <div className="h-8 w-8 bg-slate-100 rounded-lg" />
          </div>
          <div className="flex items-center gap-1.5">
            <div className="h-8 w-8 bg-slate-100 rounded-lg" />
            <div className="h-8 w-14 bg-slate-200 rounded-lg" />
          </div>
        </div>
        <div className="h-7 w-full bg-slate-100 rounded-lg" />
      </div>
    </div>
  );
};
