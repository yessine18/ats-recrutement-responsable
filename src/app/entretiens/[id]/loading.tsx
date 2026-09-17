import React from "react";

export default function InterviewDetailLoading() {
  return (
    <div className="space-y-8 max-w-6xl mx-auto animate-pulse">
      {/* Top bar skeleton */}
      <div className="flex justify-between border-b border-zen-line pb-4">
        <div className="h-4 w-32 bg-zen-line/60 rounded-[2px]" />
        <div className="h-6 w-24 bg-zen-line/60 rounded-[2px]" />
      </div>

      {/* Hero skeleton */}
      <div className="rounded-[2px] border border-zen-line bg-white p-8 space-y-6">
        <div className="space-y-2">
          <div className="h-3 w-48 bg-zen-line/60 rounded-[2px]" />
          <div className="h-8 w-72 bg-zen-line rounded-[2px]" />
          <div className="h-4 w-40 bg-zen-line/60 rounded-[2px]" />
        </div>
        <div className="grid grid-cols-3 gap-4 pt-6 border-t border-zen-line">
          <div className="h-10 bg-zen-paper rounded-[2px]" />
          <div className="h-10 bg-zen-paper rounded-[2px]" />
          <div className="h-10 bg-zen-paper rounded-[2px]" />
        </div>
      </div>

      {/* 2-Column skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="h-64 rounded-[2px] border border-zen-line bg-white p-6" />
          <div className="h-48 rounded-[2px] border border-zen-line bg-white p-6" />
        </div>
        <div className="space-y-6">
          <div className="h-48 rounded-[2px] border border-zen-line bg-white p-6" />
          <div className="h-40 rounded-[2px] border border-zen-line bg-white p-6" />
        </div>
      </div>
    </div>
  );
}
