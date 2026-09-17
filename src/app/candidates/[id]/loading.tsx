import React from "react";

export default function CandidateDossierLoading() {
  return (
    <div className="w-full max-w-[1360px] mx-auto px-6 sm:px-10 lg:px-12 py-10 lg:py-14 space-y-8 animate-pulse pb-16">
      {/* Back button skeleton */}
      <div className="h-4 w-32 bg-zen-line rounded-[2px]" />

      {/* Signature ZEN Header Skeleton */}
      <div className="border border-zen-ink-2 bg-zen-ink p-8 rounded-[2px] space-y-6">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-white/10 pb-6">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-[2px] bg-zen-ink-2 border border-white/10" />
            <div className="space-y-2">
              <div className="h-7 w-64 bg-zen-ink-2 rounded-[2px]" />
              <div className="h-4 w-80 bg-zen-ink-2/60 rounded-[2px]" />
            </div>
          </div>
          <div className="h-9 w-40 bg-zen-ink-2 rounded-[2px]" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="space-y-2">
              <div className="h-3 w-16 bg-zen-ink-2/40 rounded-[2px]" />
              <div className="h-4 w-28 bg-zen-ink-2 rounded-[2px]" />
            </div>
          ))}
        </div>
      </div>

      {/* Grid Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-6">
          <div className="border border-zen-line bg-white p-6 rounded-[2px] space-y-4">
            <div className="h-4 w-48 bg-zen-line rounded-[2px]" />
            <div className="space-y-3">
              <div className="h-24 w-full bg-zen-paper rounded-[2px]" />
              <div className="h-24 w-full bg-zen-paper rounded-[2px]" />
            </div>
          </div>
        </div>
        <div className="lg:col-span-4 space-y-6">
          <div className="border border-zen-line bg-white p-6 rounded-[2px] space-y-4">
            <div className="h-4 w-32 bg-zen-line rounded-[2px]" />
            <div className="h-32 w-full bg-zen-paper rounded-[2px]" />
          </div>
        </div>
      </div>
    </div>
  );
}
