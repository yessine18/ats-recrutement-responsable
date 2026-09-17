"use client";

import React, { useState } from "react";
import { Quote, ChevronDown, ChevronUp, Copy, Check } from "lucide-react";

interface SourceEvidencePillProps {
  evidence?: string;
  quote?: string;
  label?: string;
  factTitle?: string;
}

export function SourceEvidencePill({
  evidence,
  quote,
  label,
  factTitle,
}: SourceEvidencePillProps) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const textToDisplay = evidence || quote || "";
  const displayLabel = label || factTitle || "Preuve textuelle";

  if (!textToDisplay || textToDisplay.trim().length === 0) {
    return null;
  }

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(textToDisplay);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative inline-block text-xs">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setExpanded(!expanded);
        }}
        className="inline-flex items-center gap-1.5 rounded-[2px] border border-zen-line bg-white px-2.5 py-1 font-display text-[11px] font-bold text-zen-green hover:border-zen-ink hover:text-zen-ink transition-colors"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-zen-lime shrink-0" />
        <span className="uppercase tracking-wider">{displayLabel}</span>
        {expanded ? (
          <ChevronUp className="h-3 w-3 text-zen-muted ml-0.5" />
        ) : (
          <ChevronDown className="h-3 w-3 text-zen-muted ml-0.5" />
        )}
      </button>

      {expanded && (
        <div className="mt-2 rounded-[2px] border-l-4 border-zen-lime-dark bg-zen-callout p-3.5 animate-fadeIn text-zen-ink shadow-sm">
          <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-zen-line/60">
            <span className="font-display text-[10px] uppercase tracking-wider text-zen-green font-bold flex items-center gap-1.5">
              <Quote className="h-3 w-3 text-zen-green" />
              <span>Citation textuelle du document original</span>
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 font-display text-[10px] text-zen-muted hover:text-zen-ink transition-colors uppercase font-bold"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-zen-green" />
                  <span className="text-zen-green">Copié ✓</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  <span>Copier</span>
                </>
              )}
            </button>
          </div>
          <p className="font-sans text-xs italic leading-relaxed text-zen-ink m-0 bg-white p-2.5 border border-zen-line rounded-[2px]">
            &ldquo;{textToDisplay}&rdquo;
          </p>
        </div>
      )}
    </div>
  );
}
