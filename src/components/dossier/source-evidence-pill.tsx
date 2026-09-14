"use client";

import React, { useState } from "react";
import { Quote, ChevronDown, ChevronUp, Copy, Check } from "lucide-react";

interface SourceEvidencePillProps {
  evidence: string;
  label?: string;
}

export function SourceEvidencePill({ evidence, label = "Preuve verbatim CV" }: SourceEvidencePillProps) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!evidence || evidence.trim().length === 0) {
    return null;
  }

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(evidence);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="mt-2 text-xs">
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50/80 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
      >
        <Quote className="h-3 w-3 text-slate-400" />
        <span>{label}</span>
        {expanded ? (
          <ChevronUp className="h-3 w-3 text-slate-400 ml-0.5" />
        ) : (
          <ChevronDown className="h-3 w-3 text-slate-400 ml-0.5" />
        )}
      </button>

      {expanded && (
        <div className="relative mt-2 rounded-lg border border-slate-200 bg-white p-3 shadow-xs animate-fadeIn text-slate-700">
          <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-slate-100">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Quote className="h-2.5 w-2.5 text-slate-400" />
              Extrait exact du document
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-900 transition-colors"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-emerald-600" />
                  <span className="text-emerald-700 font-medium">Copié</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  <span>Copier</span>
                </>
              )}
            </button>
          </div>
          <p className="font-serif italic text-xs leading-relaxed text-slate-800">
            &ldquo;{evidence}&rdquo;
          </p>
        </div>
      )}
    </div>
  );
}
