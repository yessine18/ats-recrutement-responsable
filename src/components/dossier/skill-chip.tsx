"use client";

import React, { useState } from "react";
import { Sparkles, Quote, X } from "lucide-react";

interface SkillChipProps {
  name: string;
  category?: string | null;
  evidence?: string;
}

export function SkillChip({ name, category, evidence }: SkillChipProps) {
  const [showTooltip, setShowTooltip] = useState(false);

  return (
    <div className="relative inline-block">
      <button
        type="button"
        onClick={() => setShowTooltip(!showTooltip)}
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
        className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 shadow-2xs hover:border-slate-300 hover:bg-slate-50 transition-all cursor-pointer"
      >
        <span>{name}</span>
        {evidence && (
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" title="Source verbatim vérifiée" />
        )}
      </button>

      {showTooltip && evidence && (
        <div
          role="tooltip"
          className="absolute bottom-full left-1/2 z-50 mb-2 w-64 -translate-x-1/2 rounded-lg border border-slate-200 bg-slate-900 p-2.5 text-white shadow-lg animate-fadeIn"
        >
          <div className="flex items-center justify-between pb-1 mb-1 border-b border-slate-700/80 text-[10px] text-slate-400">
            <span className="font-semibold uppercase tracking-wider">{category || "Compétence"}</span>
            <span className="text-emerald-400 flex items-center gap-1 font-medium">
              <Sparkles className="h-2.5 w-2.5" /> Source vérifiée
            </span>
          </div>
          <p className="font-serif italic text-[11px] leading-relaxed text-slate-200">
            &ldquo;{evidence}&rdquo;
          </p>
          <div className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-slate-900" />
        </div>
      )}
    </div>
  );
}
