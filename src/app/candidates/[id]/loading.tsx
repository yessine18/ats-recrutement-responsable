import React from "react";

export default function CandidateDossierLoading() {
  return (
    <div className="space-y-6 animate-pulse pb-16">
      <div className="h-4 w-40 bg-slate-200 rounded" />

      {/* Header Skeleton */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 rounded-2xl bg-slate-200 shrink-0" />
          <div className="space-y-2 flex-1">
            <div className="h-6 w-52 bg-slate-200 rounded-md" />
            <div className="h-3 w-80 bg-slate-100 rounded" />
          </div>
        </div>
      </div>

      {/* Two Column Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div className="h-4 w-48 bg-slate-200 rounded" />
            <div className="space-y-3">
              <div className="h-16 w-full bg-slate-100 rounded-xl" />
              <div className="h-16 w-full bg-slate-100 rounded-xl" />
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div className="h-4 w-40 bg-slate-200 rounded" />
            <div className="h-12 w-full bg-slate-100 rounded-xl" />
          </div>
        </div>
        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <div className="h-4 w-32 bg-slate-200 rounded" />
            <div className="h-20 w-full bg-slate-100 rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}
