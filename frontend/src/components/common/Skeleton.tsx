import React from 'react';

export const SkeletonBox: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`animate-pulse rounded-lg bg-slate-200/80 ${className}`} />
);

export const SkeletonMetricCards: React.FC<{ count?: number }> = ({ count = 4 }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
    {Array.from({ length: count }).map((_, index) => (
      <div key={index} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <SkeletonBox className="h-3 w-24" />
          <SkeletonBox className="h-8 w-8 rounded-xl" />
        </div>
        <SkeletonBox className="h-7 w-20 mb-2" />
        <SkeletonBox className="h-3 w-32" />
      </div>
    ))}
  </div>
);

export const SkeletonTable: React.FC<{ rows?: number; columns?: number }> = ({ rows = 5, columns = 5 }) => (
  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
    <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
      <div className="space-y-2">
        <SkeletonBox className="h-4 w-44" />
        <SkeletonBox className="h-3 w-64 max-w-full" />
      </div>
      <SkeletonBox className="h-8 w-20" />
    </div>
    <div className="p-3 sm:p-4 space-y-3">
      <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${columns}, minmax(90px, 1fr))` }}>
        {Array.from({ length: columns }).map((_, index) => <SkeletonBox key={index} className="h-3 w-full" />)}
      </div>
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div key={rowIndex} className="grid gap-4 py-2 border-t border-slate-100" style={{ gridTemplateColumns: `repeat(${columns}, minmax(90px, 1fr))` }}>
          {Array.from({ length: columns }).map((_, columnIndex) => (
            <SkeletonBox key={columnIndex} className={`h-4 ${columnIndex === 0 ? 'w-28' : 'w-full'}`} />
          ))}
        </div>
      ))}
    </div>
  </div>
);

export const SkeletonSearchResults: React.FC<{ count?: number }> = ({ count = 3 }) => (
  <div className="space-y-3">
    {Array.from({ length: count }).map((_, index) => (
      <div key={index} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2 flex-1">
            <SkeletonBox className="h-5 w-24 rounded-full" />
            <SkeletonBox className="h-4 w-48 max-w-full" />
            <SkeletonBox className="h-3 w-28" />
          </div>
          <div className="space-y-2 w-24">
            <SkeletonBox className="h-4 w-full" />
            <SkeletonBox className="h-3 w-16 ml-auto" />
          </div>
        </div>
        <SkeletonBox className="h-10 w-full mt-4" />
      </div>
    ))}
  </div>
);
