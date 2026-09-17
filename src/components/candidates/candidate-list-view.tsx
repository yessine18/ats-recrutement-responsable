"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Plus,
  ArrowRight,
  Copy,
  Check,
  Download,
  Search,
  Users,
  Briefcase,
} from "lucide-react";
import { PipelineStatusBadge, ParsingStatusBadge, DuplicateAlertBadge } from "@/components/ui/status-badge";
import { CvUploadZone } from "@/components/ingestion/cv-upload-zone";
import { AnimatedCounter } from "@/components/ui/animated-counter";
import { EmptyState } from "@/components/ui/empty-state";

export interface CandidateListItem {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  location: string | null;
  jobId?: string | null;
  jobTitle?: string | null;
  jobDepartment?: string | null;
  pipelineStatus: string;
  isDuplicate: boolean;
  duplicateOfId: string | null;
  factCount: number;
  document: {
    fileName: string;
    parsingStatus: string;
    downloadUrl: string;
  } | null;
  createdAt: string;
}

interface CandidateListViewProps {
  initialCandidates: CandidateListItem[];
}

const STATUS_TABS = [
  { id: "ALL", label: "Tous les profils" },
  { id: "NEW", label: "Nouveaux" },
  { id: "TO_REVIEW", label: "À analyser" },
  { id: "INTERVIEW", label: "En entretien" },
  { id: "DECISION", label: "Décision finale" },
];

export function CandidateListView({ initialCandidates }: CandidateListViewProps) {
  const [candidates, setCandidates] = useState<CandidateListItem[]>(initialCandidates);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [onlyDuplicates, setOnlyDuplicates] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredCandidates = useMemo(() => {
    return candidates.filter((c) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        q.length === 0 ||
        c.fullName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (c.phone && c.phone.includes(q)) ||
        (c.location && c.location.toLowerCase().includes(q)) ||
        (c.jobTitle && c.jobTitle.toLowerCase().includes(q)) ||
        (c.jobDepartment && c.jobDepartment.toLowerCase().includes(q));

      const matchesStatus = statusFilter === "ALL" || c.pipelineStatus === statusFilter;
      const matchesDuplicate = !onlyDuplicates || c.isDuplicate;

      return matchesSearch && matchesStatus && matchesDuplicate;
    });
  }, [candidates, searchQuery, statusFilter, onlyDuplicates]);

  const handleCopyEmail = (e: React.MouseEvent, email: string, id: string) => {
    e.stopPropagation();
    navigator.clipboard.writeText(email);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const refreshList = async () => {
    try {
      const res = await fetch("/api/candidates");
      const json = await res.json();
      if (json.success && json.data) {
        setCandidates(json.data);
      }
    } catch (err) {
      console.error("Failed to refresh candidate list:", err);
    }
  };

  return (
    <div className="w-full max-w-[1360px] mx-auto px-6 sm:px-10 lg:px-12 py-10 lg:py-14 space-y-8 animate-reveal">
      {/* Section Intro */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-6 border-b border-zen-line">
        <div className="grid grid-cols-1 md:grid-cols-[60px_1fr] gap-4">
          <span className="font-display font-extrabold text-zen-lime-dark text-base pt-1">
            01
          </span>
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] font-display font-bold text-zen-muted mb-2">
              Registre des Candidatures
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-extrabold text-zen-ink leading-tight">
              Tous les profils qualifiés.<br />
              Preuves factuelles extraites.
            </h1>
            <p className="text-sm text-zen-muted mt-2 font-sans max-w-2xl">
              Extraction factuelle par IA avec traçabilité verbatim des sources originales. Zéro score algorithmique.
            </p>
          </div>
        </div>

        <div className="shrink-0">
          <button
            type="button"
            onClick={() => setShowUpload(!showUpload)}
            className="btn-press inline-flex items-center gap-3 px-6 min-h-[48px] bg-zen-lime text-zen-ink font-display font-bold text-xs uppercase tracking-wider hover:bg-zen-lime-dark transition-colors rounded-[2px]"
          >
            <Plus className="h-4 w-4 text-zen-ink font-extrabold" />
            <span>{showUpload ? "Masquer l'ingestion" : "Ingestion Nouveau CV"}</span>
          </button>
        </div>
      </div>

      {/* Expandable CV Ingestion Zone */}
      {showUpload && (
        <div className="animate-reveal">
          <CvUploadZone
            onUploadSuccess={() => {
              refreshList();
            }}
          />
        </div>
      )}

      {/* Quick Metrics Bar with contextual recruiter labels */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-l border-zen-line">
        <div className="p-5 bg-white border-r border-b border-zen-line card-lift">
          <span className="text-[10px] uppercase font-display font-bold text-zen-muted tracking-wider block">
            Vivier Total
          </span>
          <div className="font-display text-2xl font-extrabold text-zen-ink mt-1">
            <AnimatedCounter target={candidates.length} />
          </div>
          <p className="text-[11px] text-zen-muted font-sans mt-1">Dossiers conformes RGPD</p>
        </div>

        <div className="p-5 bg-white border-r border-b border-zen-line card-lift">
          <span className="text-[10px] uppercase font-display font-bold text-zen-muted tracking-wider block">
            Nouveaux Profils
          </span>
          <div className="font-display text-2xl font-extrabold text-zen-ink mt-1">
            <AnimatedCounter target={candidates.filter((c) => c.pipelineStatus === "NEW").length} />
          </div>
          <p className="text-[11px] text-zen-muted font-sans mt-1">En attente de qualification</p>
        </div>

        <div className="p-5 bg-white border-r border-b border-zen-line card-lift">
          <span className="text-[10px] uppercase font-display font-bold text-zen-green tracking-wider block">
            À Analyser (RH)
          </span>
          <div className="font-display text-2xl font-extrabold text-zen-green mt-1">
            <AnimatedCounter target={candidates.filter((c) => c.pipelineStatus === "TO_REVIEW").length} />
          </div>
          <p className="text-[11px] text-zen-muted font-sans mt-1">Revue humaine prioritaire</p>
        </div>

        <div className="p-5 bg-white border-r border-b border-zen-line card-lift">
          <span className="text-[10px] uppercase font-display font-bold text-zen-danger tracking-wider block">
            Doublons Détectés
          </span>
          <div className="font-display text-2xl font-extrabold text-zen-danger mt-1">
            <AnimatedCounter target={candidates.filter((c) => c.isDuplicate).length} />
          </div>
          <p className="text-[11px] text-zen-muted font-sans mt-1">Email ou tél. récurrent</p>
        </div>
      </div>

      {/* Finder-style Search Card */}
      <div className="relative bg-white border border-zen-line p-5 sm:p-7 before:content-[''] before:absolute before:w-[5px] before:top-[-1px] before:bottom-[-1px] before:left-[-1px] before:bg-zen-lime focus-within:border-zen-ink focus-within:shadow-xs transition-all group">
        <label htmlFor="search-input" className="block font-display font-bold text-xs uppercase tracking-wider text-zen-muted mb-2 group-focus-within:text-zen-ink transition-colors">
          Rechercher un candidat par nom, poste, compétence ou ville
        </label>
        <div className="search-focus-line relative flex items-center border-b-2 border-zen-line group-focus-within:border-zen-ink transition-colors">
          <input
            id="search-input"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Ex. Alexandre Dupont, Lead Fullstack, Tunis..."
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

      {/* Filter Chips Bar with Natural Recruiter Terminology */}
      <div className="flex flex-wrap items-center justify-between gap-4 font-sans text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] uppercase font-display font-bold text-zen-muted tracking-wider mr-1">
            Étape du recrutement :
          </span>
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`pill-press px-3.5 py-1.5 rounded-[2px] font-display text-xs uppercase tracking-wider transition-colors ${
                statusFilter === tab.id
                  ? "bg-zen-ink text-white font-bold border border-zen-ink shadow-xs"
                  : "bg-white border border-zen-line text-zen-muted hover:border-zen-ink hover:text-zen-ink"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div>
          <button
            type="button"
            onClick={() => setOnlyDuplicates(!onlyDuplicates)}
            className={`pill-press px-3 py-1.5 rounded-[2px] font-display text-xs uppercase tracking-wider transition-colors ${
              onlyDuplicates
                ? "bg-zen-danger-soft border border-zen-danger text-zen-danger font-bold"
                : "bg-white border border-zen-line text-zen-muted hover:border-zen-ink hover:text-zen-ink"
            }`}
          >
            {onlyDuplicates ? "✓ Doublons uniquement" : "Afficher doublons"}
          </button>
        </div>
      </div>

      {/* Scannable Candidate Table with Clear Information Hierarchy */}
      <div className="border border-zen-line bg-white overflow-hidden shadow-none">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zen-line bg-zen-paper font-display text-[11px] uppercase tracking-wider text-zen-muted">
                <th className="py-3.5 px-5 font-bold">Candidat & Poste Rattaché</th>
                <th className="py-3.5 px-5 font-bold">Contact & Localisation</th>
                <th className="py-3.5 px-5 font-bold">Statut Actuel</th>
                <th className="py-3.5 px-5 font-bold text-center">Faits Vérifiés</th>
                <th className="py-3.5 px-5 font-bold">CV Source</th>
                <th className="py-3.5 px-5 font-bold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zen-line font-sans text-xs">
              {filteredCandidates.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 px-5">
                    <EmptyState
                      icon={Users}
                      title="Aucun candidat trouvé"
                      description={
                        searchQuery
                          ? `Aucun profil ne correspond à « ${searchQuery} » avec les filtres sélectionnés.`
                          : "Aucune candidature ne correspond à l'étape sélectionnée."
                      }
                      resetLabel="Réinitialiser les filtres"
                      onReset={() => {
                        setSearchQuery("");
                        setStatusFilter("ALL");
                        setOnlyDuplicates(false);
                      }}
                    />
                  </td>
                </tr>
              ) : (
                filteredCandidates.map((c) => {
                  const initials = c.fullName
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase();

                  return (
                    <tr
                      key={c.id}
                      className="group hover:bg-[#fafaf7] transition-colors"
                    >
                      {/* Candidate Name & Associated Job */}
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3.5">
                          <div className="flex h-10 w-10 items-center justify-center rounded-[2px] bg-zen-lime text-zen-ink font-display font-extrabold text-xs shrink-0">
                            {initials}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <Link
                                href={`/candidates/${c.id}`}
                                className="font-display font-extrabold text-zen-ink hover:text-zen-green hover:underline text-sm truncate"
                              >
                                {c.fullName}
                              </Link>
                              {c.isDuplicate && <DuplicateAlertBadge size="sm" />}
                            </div>

                            <div className="flex items-center gap-1.5 mt-0.5 text-xs">
                              <Briefcase className="h-3 w-3 text-zen-muted shrink-0" />
                              <span className="text-zen-muted font-medium truncate">
                                {c.jobTitle
                                  ? `${c.jobTitle}${c.jobDepartment ? ` · ${c.jobDepartment}` : ""}`
                                  : "Non assigné"}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Contact & Location */}
                      <td className="py-4 px-5 text-zen-muted text-xs">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <span className="text-zen-ink font-medium truncate">{c.email}</span>
                            <button
                              type="button"
                              onClick={(e) => handleCopyEmail(e, c.email, c.id)}
                              className="text-zen-muted hover:text-zen-ink"
                              title="Copier l'email"
                            >
                              {copiedId === c.id ? (
                                <Check className="h-3 w-3 text-zen-green" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                            </button>
                          </div>
                          <div>{c.phone || "—"}</div>
                          <div className="text-[11px] text-zen-muted/80">
                            {c.location || "Localisation non précisée"}
                          </div>
                        </div>
                      </td>

                      {/* Primary Pipeline Status */}
                      <td className="py-4 px-5">
                        <PipelineStatusBadge status={c.pipelineStatus} size="sm" />
                      </td>

                      {/* Extracted Facts Count */}
                      <td className="py-4 px-5 text-center">
                        <span className="inline-block px-2.5 py-1 rounded-[2px] bg-zen-paper border border-zen-line text-xs font-display font-bold text-zen-ink">
                          {c.factCount} faits prouvés
                        </span>
                      </td>

                      {/* Source Document */}
                      <td className="py-4 px-5">
                        {c.document ? (
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <ParsingStatusBadge status={c.document.parsingStatus} size="sm" />
                              {c.document.downloadUrl && (
                                <a
                                  href={c.document.downloadUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-zen-muted hover:text-zen-ink"
                                  title="Télécharger le document"
                                >
                                  <Download className="h-3.5 w-3.5" />
                                </a>
                              )}
                            </div>
                            <div className="text-[11px] text-zen-muted font-mono truncate max-w-[170px]">
                              {c.document.fileName}
                            </div>
                          </div>
                        ) : (
                          <span className="text-[11px] text-zen-muted font-mono">
                            AUCUN DOCUMENT
                          </span>
                        )}
                      </td>

                      {/* Contextual Action */}
                      <td className="py-4 px-5 text-right">
                        <Link
                          href={`/candidates/${c.id}`}
                          className="btn-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[2px] bg-zen-ink text-white font-display text-xs font-bold uppercase tracking-wider hover:bg-zen-ink-2 transition-colors"
                        >
                          <span>Examiner</span>
                          <ArrowRight className="h-3.5 w-3.5 text-zen-lime transition-transform group-hover:translate-x-0.5" />
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
