"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { Search, Loader2, ArrowRight, X, User, Briefcase } from "lucide-react";
import { PipelineStatusBadge, JobStatusBadge } from "@/components/ui/status-badge";

interface SearchCandidate {
  id: string;
  fullName: string;
  email: string;
  location: string | null;
  pipelineStatus: string;
  jobId: string | null;
  jobTitle: string | null;
  jobDepartment: string | null;
}

interface SearchJob {
  id: string;
  title: string;
  department: string;
  location: string;
  status: string;
  candidateCount: number;
}

export function DashboardQuickSearch() {
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState<{
    candidates: SearchCandidate[];
    jobs: SearchJob[];
  } | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Debounced search
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults(null);
      setIsLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`);
        const json = await res.json();
        if (json.success && json.data) {
          setResults(json.data);
          setIsOpen(true);
        } else {
          setError(json.error || "Erreur de recherche");
        }
      } catch (err: any) {
        setError("Erreur réseau");
      } finally {
        setIsLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query]);

  const handleClear = () => {
    setQuery("");
    setResults(null);
    setIsOpen(false);
  };

  const hasResults =
    results && (results.candidates.length > 0 || results.jobs.length > 0);
  const isEmpty =
    results && results.candidates.length === 0 && results.jobs.length === 0 && query.trim().length >= 2;

  return (
    <div ref={containerRef} className="relative w-full">
      {/* Finder-style Card Container */}
      <div className="card-lift relative bg-white border border-zen-line p-7 sm:p-9 before:content-[''] before:absolute before:w-[5px] before:top-[-1px] before:bottom-[-1px] before:left-[-1px] before:bg-zen-lime shadow-sm focus-within:border-zen-ink transition-all group">
        <label
          htmlFor="dashboard-search-input"
          className="block font-display font-extrabold text-xs sm:text-sm text-zen-ink mb-3 uppercase tracking-wider group-focus-within:text-zen-ink transition-colors"
        >
          Recherche Rapide Multi-Entités (Candidats & Postes)
        </label>

        <div className="flex items-center border-b-2 border-zen-line group-focus-within:border-zen-ink search-focus-line transition-colors">
          <input
            id="dashboard-search-input"
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
            }}
            onFocus={() => {
              if (query.trim().length >= 2) setIsOpen(true);
            }}
            placeholder="Ex. Alexandre Dupont, Lead Fullstack, Sfax..."
            className="w-full bg-transparent border-none outline-none ring-0 shadow-none py-3 font-display text-xl sm:text-2xl font-bold text-zen-ink placeholder:text-[#c8cdca] focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0"
          />

          <div className="flex items-center gap-2 pl-2">
            {isLoading && (
              <Loader2 className="h-5 w-5 text-zen-green animate-spin" />
            )}

            {query && (
              <button
                type="button"
                onClick={handleClear}
                className="p-1 rounded-[2px] text-zen-muted hover:text-zen-ink hover:bg-zen-paper transition-colors"
                title="Effacer la recherche"
              >
                <X className="h-4 w-4" />
              </button>
            )}

            <Link
              href="/candidates"
              className="btn-press flex items-center justify-center h-10 w-10 rounded-[2px] bg-zen-paper hover:bg-zen-callout text-zen-green hover:text-zen-lime-dark transition-colors font-display font-bold"
              title="Ouvrir le vivier complet des candidats"
            >
              <ArrowRight className="h-5 w-5" />
            </Link>
          </div>
        </div>

        <p className="text-xs text-zen-muted mt-3 font-sans">
          Recherche instantanée sur les noms, emails, villes, intitulés de postes et départements.
        </p>
      </div>

      {/* Floating Instant Search Dropdown Panel */}
      {isOpen && (hasResults || isEmpty || error) && (
        <div className="absolute top-full left-0 right-0 z-40 mt-2 bg-white border border-zen-line shadow-xl rounded-[2px] overflow-hidden animate-reveal">
          {error && (
            <div className="p-4 text-xs text-zen-danger font-sans bg-zen-danger-soft border-b border-zen-line">
              {error}
            </div>
          )}

          {isEmpty && (
            <div className="p-8 text-center space-y-2">
              <p className="font-display font-bold text-sm text-zen-ink">
                Aucun résultat trouvé pour « {query} »
              </p>
              <p className="font-sans text-xs text-zen-muted">
                Vérifiez l&apos;orthographe ou essayez un mot-clé plus court (ex: nom, compétence ou ville).
              </p>
            </div>
          )}

          {hasResults && (
            <div className="max-h-[420px] overflow-y-auto divide-y divide-zen-line">
              {/* Candidates Results Section */}
              {results.candidates.length > 0 && (
                <div className="p-4 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-display font-bold uppercase tracking-wider text-zen-muted px-2">
                    <span className="flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5 text-zen-green" />
                      <span>Candidats ({results.candidates.length})</span>
                    </span>
                    <Link
                      href="/candidates"
                      className="text-zen-green hover:underline"
                      onClick={() => setIsOpen(false)}
                    >
                      Voir vivier →
                    </Link>
                  </div>

                  <div className="space-y-1">
                    {results.candidates.map((c) => (
                      <Link
                        key={c.id}
                        href={`/candidates/${c.id}`}
                        onClick={() => setIsOpen(false)}
                        className="flex items-center justify-between p-2.5 rounded-[2px] hover:bg-zen-paper transition-colors group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="flex h-8 w-8 items-center justify-center rounded-[2px] bg-zen-lime text-zen-ink font-display font-bold text-xs shrink-0">
                            {c.fullName.slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-display font-bold text-sm text-zen-ink group-hover:text-zen-green truncate">
                                {c.fullName}
                              </span>
                              <PipelineStatusBadge status={c.pipelineStatus} size="sm" />
                            </div>
                            <p className="text-xs text-zen-muted font-sans truncate m-0">
                              {c.jobTitle ? `${c.jobTitle} • ` : ""}
                              {c.email}
                              {c.location ? ` • ${c.location}` : ""}
                            </p>
                          </div>
                        </div>

                        <span className="text-xs font-display font-bold text-zen-green group-hover:translate-x-1 transition-transform pl-3 shrink-0">
                          Ouvrir →
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Jobs Results Section */}
              {results.jobs.length > 0 && (
                <div className="p-4 space-y-2 bg-[#fcfcfb]">
                  <div className="flex items-center justify-between text-[11px] font-display font-bold uppercase tracking-wider text-zen-muted px-2">
                    <span className="flex items-center gap-1.5">
                      <Briefcase className="h-3.5 w-3.5 text-zen-green" />
                      <span>Offres d&apos;emploi ({results.jobs.length})</span>
                    </span>
                    <Link
                      href="/jobs"
                      className="text-zen-green hover:underline"
                      onClick={() => setIsOpen(false)}
                    >
                      Voir postes →
                    </Link>
                  </div>

                  <div className="space-y-1">
                    {results.jobs.map((j) => (
                      <Link
                        key={j.id}
                        href={`/jobs/${j.id}`}
                        onClick={() => setIsOpen(false)}
                        className="flex items-center justify-between p-2.5 rounded-[2px] hover:bg-zen-paper transition-colors group"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-display font-bold text-sm text-zen-ink group-hover:text-zen-green truncate">
                              {j.title}
                            </span>
                            <JobStatusBadge status={j.status} size="sm" />
                          </div>
                          <p className="text-xs text-zen-muted font-sans truncate m-0">
                            {j.department} • {j.location} • {j.candidateCount} candidat{j.candidateCount > 1 ? "s" : ""}
                          </p>
                        </div>

                        <span className="text-xs font-display font-bold text-zen-green group-hover:translate-x-1 transition-transform pl-3 shrink-0">
                          Gérer →
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
