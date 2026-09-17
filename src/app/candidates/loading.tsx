import React from "react";

export default function CandidatesLoading() {
  return (
    <div className="w-full max-w-[1360px] mx-auto px-6 sm:px-10 lg:px-12 py-10 lg:py-14 space-y-8 animate-pulse">
      {/* Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-zen-line">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="h-4 w-12 bg-zen-line rounded-[2px]" />
            <span className="h-4 w-32 bg-zen-line/60 rounded-[2px]" />
          </div>
          <div className="h-8 w-64 bg-zen-ink/10 rounded-[2px]" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-9 w-28 bg-zen-line rounded-[2px]" />
          <div className="h-9 w-36 bg-zen-line rounded-[2px]" />
        </div>
      </div>

      {/* Upload Zone Blueprint Skeleton */}
      <div className="border border-dashed border-zen-line bg-white p-8 rounded-[2px] space-y-3 text-center">
        <div className="h-10 w-10 mx-auto bg-zen-paper rounded-[2px]" />
        <div className="h-4 w-48 mx-auto bg-zen-line rounded-[2px]" />
        <div className="h-3 w-80 mx-auto bg-zen-paper rounded-[2px]" />
      </div>

      {/* Quick Stats Bar Skeleton */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="border border-zen-line bg-white p-4 rounded-[2px] space-y-2">
            <div className="h-3 w-20 bg-zen-line/60 rounded-[2px]" />
            <div className="h-7 w-12 bg-zen-ink/20 rounded-[2px]" />
          </div>
        ))}
      </div>

      {/* Table Skeleton */}
      <div className="border border-zen-line bg-white rounded-[2px] overflow-hidden">
        <div className="p-4 border-b border-zen-line bg-zen-paper flex items-center justify-between">
          <div className="h-4 w-32 bg-zen-line rounded-[2px]" />
          <div className="h-4 w-20 bg-zen-line rounded-[2px]" />
        </div>
        <div className="divide-y divide-zen-line">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 bg-zen-ink/10 rounded-[2px]" />
                <div className="space-y-1.5">
                  <div className="h-4 w-40 bg-zen-line rounded-[2px]" />
                  <div className="h-3 w-56 bg-zen-paper rounded-[2px]" />
                </div>
              </div>
              <div className="h-5 w-24 bg-zen-line/60 rounded-[2px]" />
              <div className="h-4 w-20 bg-zen-line/40 rounded-[2px]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
