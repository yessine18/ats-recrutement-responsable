"use client";

import React, { useState } from "react";
import { Sparkles } from "lucide-react";

interface SkillChipProps {
  name?: string;
  title?: string;
  category?: string | null;
  evidence?: string;
  sourceEvidence?: string;
}

export function SkillChip({
  name,
  title,
  category,
  evidence,
  sourceEvidence,
}: SkillChipProps) {
  const [showTooltip, setShowTooltip] = useState(false);

  const displayName = name || title || "";
  const displayEvidence = evidence || sourceEvidence || "";

  return (
    <div className="relative inline-block">
      <button
        type="button"
        onClick={() => setShowTooltip(!showTooltip)}
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
        className="inline-flex items-center gap-2 rounded-[2px] border border-zen-line bg-white px-3 py-1.5 font-display text-xs font-bold text-zen-ink hover:border-zen-ink hover:bg-zen-paper transition-all cursor-pointer"
      >
        <span>{displayName}</span>
        {displayEvidence && (
          <span
            className="w-1.5 h-1.5 rounded-full bg-zen-lime shrink-0"
            title="Preuve textuelle vérifiée"
          />
        )}
      </button>

      {showTooltip && displayEvidence && (
        <div
          role="tooltip"
          className="absolute bottom-full left-1/2 z-50 mb-2 w-72 -translate-x-1/2 rounded-[2px] border border-white/20 bg-zen-ink p-3.5 text-white shadow-xl animate-fadeIn"
        >
          <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-white/15 text-[10px] uppercase font-display tracking-wider text-[#91a09a]">
            <span className="font-extrabold text-zen-lime">{category || "COMPÉTENCE"}</span>
            <span className="flex items-center gap-1 text-white">
              <Sparkles className="h-3 w-3 text-zen-lime" /> PREUVE DU CV
            </span>
          </div>
          <p className="text-xs leading-relaxed text-[#cad2cf] italic font-sans m-0 bg-zen-ink-2 p-2.5 border border-white/10 rounded-[2px]">
            &ldquo;{displayEvidence}&rdquo;
          </p>
          <div className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-zen-ink" />
        </div>
      )}
    </div>
  );
}
