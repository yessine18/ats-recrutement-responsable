import React from "react";

export default function EntretiensLoading() {
  return (
    <div className="space-y-8 animate-pulse">
      {/* Header Skeleton */}
      <div className="border-b border-zen-line pb-8 space-y-4">
        <div className="h-3 w-40 bg-zen-line/60 rounded-[2px]" />
        <div className="h-10 w-64 bg-zen-line/80 rounded-[2px]" />
        <div className="h-4 w-96 max-w-full bg-zen-line/50 rounded-[2px]" />

        {/* Counter Skeleton Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-20 bg-white border border-zen-line rounded-[2px] p-4 space-y-2">
              <div className="h-2.5 w-20 bg-zen-line/60 rounded-[2px]" />
              <div className="h-6 w-12 bg-zen-line rounded-[2px]" />
            </div>
          ))}
        </div>
      </div>

      {/* Filter bar Skeleton */}
      <div className="flex flex-col sm:flex-row justify-between gap-4">
        <div className="flex gap-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-8 w-20 bg-white border border-zen-line rounded-[2px]" />
          ))}
        </div>
        <div className="h-8 w-64 bg-white border border-zen-line rounded-[2px]" />
      </div>

      {/* Table Skeleton */}
      <div className="rounded-[2px] border border-zen-line bg-white p-6 space-y-4">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex items-center justify-between py-3 border-b border-zen-line/50 last:border-none">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 bg-zen-line rounded-[2px]" />
              <div className="space-y-1.5">
                <div className="h-3.5 w-36 bg-zen-line rounded-[2px]" />
                <div className="h-2.5 w-24 bg-zen-line/60 rounded-[2px]" />
              </div>
            </div>
            <div className="h-4 w-28 bg-zen-line/60 rounded-[2px]" />
            <div className="h-5 w-20 bg-zen-line rounded-[2px]" />
            <div className="h-4 w-16 bg-zen-line/60 rounded-[2px]" />
          </div>
        ))}
      </div>
    </div>
  );
}
