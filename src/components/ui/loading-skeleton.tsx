import React from "react";

export function TableSkeleton({ rows = 5, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="border border-zen-line bg-white rounded-[2px] overflow-hidden animate-pulse">
      <div className="h-11 bg-zen-paper border-b border-zen-line flex items-center px-5 gap-4">
        {Array.from({ length: cols }).map((_, i) => (
          <div key={i} className="h-3 bg-zen-line rounded-[2px] w-24" />
        ))}
      </div>
      <div className="divide-y divide-zen-line">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 bg-zen-paper rounded-[2px]" />
              <div className="space-y-1.5">
                <div className="h-3.5 bg-zen-paper rounded-[2px] w-36" />
                <div className="h-2.5 bg-zen-paper rounded-[2px] w-24" />
              </div>
            </div>
            <div className="h-4 bg-zen-paper rounded-[2px] w-20" />
            <div className="h-4 bg-zen-paper rounded-[2px] w-16" />
            <div className="h-4 bg-zen-paper rounded-[2px] w-28" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function CardGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 border-t border-l border-zen-line animate-pulse">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="p-8 bg-white border-r border-b border-zen-line min-h-[260px] flex flex-col justify-between space-y-4"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="h-3 bg-zen-line rounded-[2px] w-24" />
              <div className="h-5 bg-zen-line rounded-[2px] w-16" />
            </div>
            <div className="h-6 bg-zen-line rounded-[2px] w-48 mt-4" />
            <div className="h-3.5 bg-zen-paper rounded-[2px] w-full" />
            <div className="h-3.5 bg-zen-paper rounded-[2px] w-3/4" />
          </div>
          <div className="pt-4 border-t border-zen-line flex items-center justify-between">
            <div className="h-3 bg-zen-line rounded-[2px] w-32" />
            <div className="h-4 bg-zen-line rounded-[2px] w-6" />
          </div>
        </div>
      ))}
    </div>
  );
}
