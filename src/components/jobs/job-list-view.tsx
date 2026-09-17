"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Search,
  Plus,
  ArrowRight,
  Briefcase,
  MapPin,
  Building,
} from "lucide-react";
import { JobListItem } from "@/types/job";
import { JobStatus } from "@prisma/client";
import { AnimatedCounter } from "@/components/ui/animated-counter";
import { JobStatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/empty-state";

interface JobListViewProps {
  initialJobs: JobListItem[];
}

const STATUS_TABS = [
  { id: "ALL", label: "Toutes les offres" },
  { id: JobStatus.OPEN, label: "Postes ouverts" },
  { id: JobStatus.DRAFT, label: "Brouillons" },
  { id: JobStatus.CLOSED, label: "Clôturés" },
];

export function JobListView({ initialJobs }: JobListViewProps) {
  const [jobs] = useState<JobListItem[]>(initialJobs);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  const filteredJobs = useMemo(() => {
    return jobs.filter((j) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        q.length === 0 ||
        j.title.toLowerCase().includes(q) ||
        j.department.toLowerCase().includes(q) ||
        j.location.toLowerCase().includes(q) ||
        j.description.toLowerCase().includes(q);

      const matchesStatus = statusFilter === "ALL" || j.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [jobs, searchQuery, statusFilter]);

  const openCount = jobs.filter((j) => j.status === JobStatus.OPEN).length;
  const draftCount = jobs.filter((j) => j.status === JobStatus.DRAFT).length;
  const closedCount = jobs.filter((j) => j.status === JobStatus.CLOSED).length;

  return (
    <div className="w-full max-w-[1360px] mx-auto px-6 sm:px-10 lg:px-12 py-10 lg:py-14 space-y-10 animate-reveal">
      {/* Section Intro */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-6 border-b border-zen-line">
        <div className="grid grid-cols-1 md:grid-cols-[60px_1fr] gap-4">
          <span className="font-display font-extrabold text-zen-lime-dark text-base pt-1">
            02
          </span>
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] font-display font-bold text-zen-muted mb-2">
              Postes & Critères d&apos;Évaluation
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-extrabold text-zen-ink leading-tight">
              Offres d&apos;emploi actives.<br />
              Critères responsables définis.
            </h1>
            <p className="text-sm text-zen-muted mt-2 font-sans max-w-2xl">
              Définition des compétences requises et souhaitées pour chaque poste. L&apos;IA évalue strictement la présence factuelle de ces critères.
            </p>
          </div>
        </div>

        <div className="shrink-0">
          <Link
            href="/jobs/new"
            className="btn-press inline-flex items-center gap-3 px-6 min-h-[48px] bg-zen-lime text-zen-ink font-display font-bold text-xs uppercase tracking-wider hover:bg-zen-lime-dark transition-colors rounded-[2px]"
          >
            <Plus className="h-4 w-4 text-zen-ink font-extrabold" />
            <span>Créer une offre d&apos;emploi</span>
          </Link>
        </div>
      </div>

      {/* Metrics Row with Contextual Recruiter Labels */}
      <div className="grid grid-cols-1 sm:grid-cols-3 border-t border-l border-zen-line">
        <div className="p-5 bg-white border-r border-b border-zen-line card-lift">
          <span className="text-[10px] uppercase font-display font-bold text-zen-green tracking-wider block">
            Postes Ouverts
          </span>
          <div className="font-display text-3xl font-extrabold text-zen-green mt-1">
            <AnimatedCounter target={openCount} />
          </div>
          <p className="text-[11px] text-zen-muted font-sans mt-1">Actifs pour attribution candidat</p>
        </div>

        <div className="p-5 bg-white border-r border-b border-zen-line card-lift">
          <span className="text-[10px] uppercase font-display font-bold text-amber-700 tracking-wider block">
            Brouillons
          </span>
          <div className="font-display text-3xl font-extrabold text-amber-700 mt-1">
            <AnimatedCounter target={draftCount} />
          </div>
          <p className="text-[11px] text-zen-muted font-sans mt-1">En cours de configuration</p>
        </div>

        <div className="p-5 bg-white border-r border-b border-zen-line card-lift">
          <span className="text-[10px] uppercase font-display font-bold text-zen-muted tracking-wider block">
            Clôturés / Archivés
          </span>
          <div className="font-display text-3xl font-extrabold text-zen-muted mt-1">
            <AnimatedCounter target={closedCount} />
          </div>
          <p className="text-[11px] text-zen-muted font-sans mt-1">Campagnes terminées</p>
        </div>
      </div>

      {/* Finder-style Search Card */}
      <div className="relative bg-white border border-zen-line p-5 sm:p-7 before:content-[''] before:absolute before:w-[5px] before:top-[-1px] before:bottom-[-1px] before:left-[-1px] before:bg-zen-lime focus-within:border-zen-ink focus-within:shadow-xs transition-all group">
        <label htmlFor="search-jobs" className="block font-display font-bold text-xs uppercase tracking-wider text-zen-muted mb-2 group-focus-within:text-zen-ink transition-colors">
          Rechercher une offre d&apos;emploi par titre, département ou compétence
        </label>
        <div className="search-focus-line relative flex items-center border-b-2 border-zen-line group-focus-within:border-zen-ink transition-colors">
          <input
            id="search-jobs"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Ex. Lead Fullstack, Ingénierie, Sfax, Docker..."
            className="w-full bg-transparent border-none outline-none ring-0 shadow-none focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 py-2.5 font-display text-lg sm:text-2xl font-bold text-zen-ink placeholder:text-[#c8cdca]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="btn-press px-2.5 py-1 mr-2 rounded-[2px] bg-zen-paper hover:bg-zen-callout text-zen-ink font-display text-[11px] uppercase font-bold tracking-wider transition-colors border border-zen-line"
            >
              Effacer
            </button>
          )}
          <div className="flex items-center px-2 text-zen-muted group-focus-within:text-zen-lime-dark transition-colors">
            <Search className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Filter Chips Bar with Natural Labels */}
      <div className="flex items-center gap-2 font-sans text-xs">
        <span className="text-[10px] uppercase font-display font-bold text-zen-muted tracking-wider mr-1">
          Statut de l&apos;offre :
        </span>
        {STATUS_TABS.map((st) => (
          <button
            key={st.id}
            type="button"
            onClick={() => setStatusFilter(st.id)}
            className={`pill-press px-3.5 py-1.5 rounded-[2px] font-display text-xs uppercase tracking-wider transition-colors ${
              statusFilter === st.id
                ? "bg-zen-ink text-white font-bold border border-zen-ink shadow-xs"
                : "bg-white border border-zen-line text-zen-muted hover:border-zen-ink hover:text-zen-ink"
            }`}
          >
            {st.label}
          </button>
        ))}
      </div>

      {/* Scannable Job Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 border-t border-l border-zen-line">
        {filteredJobs.length === 0 ? (
          <div className="col-span-full border-r border-b border-zen-line">
            <EmptyState
              icon={Briefcase}
              title="Aucune offre d'emploi trouvée"
              description={
                searchQuery
                  ? `Aucun poste ne correspond à votre recherche « ${searchQuery} » avec le filtre sélectionné.`
                  : "Aucune offre d'emploi n'est actuellement répertoriée dans cette catégorie."
              }
              actionLabel="Créer une nouvelle offre"
              actionHref="/jobs/new"
              resetLabel={searchQuery || statusFilter !== "ALL" ? "Réinitialiser les filtres" : undefined}
              onReset={() => {
                setSearchQuery("");
                setStatusFilter("ALL");
              }}
            />
          </div>
        ) : (
          filteredJobs.map((job) => {
            return (
              <Link
                key={job.id}
                href={`/jobs/${job.id}`}
                className="card-lift group relative flex flex-col justify-between p-8 bg-white/80 hover:bg-zen-ink-2 hover:text-white border-r border-b border-zen-line transition-all duration-200 min-h-[260px]"
              >
                <div className="space-y-4">
                  {/* Top Bar: Department & Location + JobStatusBadge */}
                  <div className="flex items-center justify-between text-xs text-zen-muted group-hover:text-[#b8c1bd] font-sans">
                    <div className="flex items-center gap-2 font-display text-xs uppercase font-bold tracking-wider">
                      <Building className="h-3.5 w-3.5 text-zen-green group-hover:text-zen-lime" />
                      <span>{job.department}</span>
                      <span>•</span>
                      <span className="font-normal text-zen-muted group-hover:text-[#b8c1bd] flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {job.location}
                      </span>
                    </div>

                    <JobStatusBadge status={job.status} size="sm" />
                  </div>

                  {/* Primary Title */}
                  <h3 className="font-display font-extrabold text-2xl text-zen-ink group-hover:text-white m-0 leading-tight">
                    {job.title}
                  </h3>

                  {/* Description Preview */}
                  <p className="text-xs text-zen-muted group-hover:text-[#b8c1bd] font-sans line-clamp-2 m-0 leading-relaxed max-w-[92%]">
                    {job.description}
                  </p>
                </div>

                {/* Footer: Candidate Count + Action Link */}
                <div className="pt-6 mt-6 border-t border-zen-line group-hover:border-white/15 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-4 text-zen-muted group-hover:text-[#b8c1bd] font-display">
                    <span className="font-bold text-zen-ink group-hover:text-white">
                      {job._count.candidates} candidat{job._count.candidates > 1 ? "s" : ""}
                    </span>
                    <span>•</span>
                    <span>{job._count.criteria} critères d&apos;évaluation</span>
                  </div>

                  <span className="inline-flex items-center gap-1 font-display font-bold text-xs uppercase tracking-wider text-zen-green group-hover:text-zen-lime">
                    <span>Gérer</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            );
          })
        )}
      </div>
    </div>
  );
}
