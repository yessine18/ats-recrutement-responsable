"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Users,
  Search,
  Filter,
  Plus,
  ArrowRight,
  ExternalLink,
  FileText,
  Copy,
  Check,
  Sparkles,
  Download,
} from "lucide-react";
import { PipelineStatusBadge, ParsingStatusBadge, DuplicateAlertBadge } from "@/components/ui/status-badge";
import { CvUploadZone } from "@/components/ingestion/cv-upload-zone";

export interface CandidateListItem {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  location: string | null;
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

export function CandidateListView({ initialCandidates }: CandidateListViewProps) {
  const [candidates, setCandidates] = useState<CandidateListItem[]>(initialCandidates);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [onlyDuplicates, setOnlyDuplicates] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredCandidates = useMemo(() => {
    return candidates.filter((c) => {
      const matchesSearch =
        searchQuery.trim().length === 0 ||
        c.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (c.phone && c.phone.includes(searchQuery)) ||
        (c.location && c.location.toLowerCase().includes(searchQuery.toLowerCase()));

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
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Candidatures
            </h1>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
              {candidates.length} au total
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Ingestion de CV, extraction factuelle sans biais et revue humaine des compétences.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowUpload(!showUpload)}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold shadow-xs transition-colors ${
            showUpload
              ? "bg-slate-100 text-slate-800 border border-slate-200 hover:bg-slate-200"
              : "bg-slate-900 text-white hover:bg-slate-800"
          }`}
        >
          <Plus className={`h-3.5 w-3.5 transition-transform ${showUpload ? "rotate-45" : ""}`} />
          <span>{showUpload ? "Masquer l'upload" : "Ajouter un candidat"}</span>
        </button>
      </div>

      {/* Collapsible Upload Zone */}
      {showUpload && (
        <div className="animate-fadeIn">
          <CvUploadZone
            onUploadSuccess={() => {
              refreshList();
            }}
          />
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-xs">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher par nom, email, téléphone ou ville..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50/50 py-1.5 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-slate-300 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600"
              >
                Effacer
              </button>
            )}
          </div>

          {/* Filter Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <Filter className="h-3.5 w-3.5" />
              <span>Statut :</span>
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <option value="ALL">Tous les statuts</option>
              <option value="NEW">Nouveau (NEW)</option>
              <option value="TO_REVIEW">À analyser (TO_REVIEW)</option>
              <option value="INTERVIEW">Entretien (INTERVIEW)</option>
              <option value="DECISION">Décision (DECISION)</option>
            </select>

            <button
              type="button"
              onClick={() => setOnlyDuplicates(!onlyDuplicates)}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium border transition-colors ${
                onlyDuplicates
                  ? "bg-amber-100 text-amber-900 border-amber-300"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
            >
              Doublons seuls
            </button>
          </div>
        </div>
      </div>

      {/* Candidate Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {filteredCandidates.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
              <FileText className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-slate-900">
                {searchQuery || statusFilter !== "ALL" || onlyDuplicates
                  ? "Aucun résultat pour ces filtres"
                  : "Aucune candidature enregistrée"}
              </h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                {searchQuery || statusFilter !== "ALL" || onlyDuplicates
                  ? "Essayez de modifier vos critères de recherche ou réinitialisez les filtres."
                  : "Glissez-déposez votre premier CV PDF ou DOCX ci-dessus pour lancer l'analyse factuelle."}
              </p>
            </div>
            {(searchQuery || statusFilter !== "ALL" || onlyDuplicates) && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setStatusFilter("ALL");
                  setOnlyDuplicates(false);
                }}
                className="inline-flex items-center text-xs font-semibold text-slate-900 hover:underline pt-1"
              >
                Réinitialiser les filtres
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 text-slate-500 border-b border-slate-100 uppercase tracking-wider font-semibold text-[10px]">
                <tr>
                  <th className="py-3 px-4">Candidat</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Statut Pipeline</th>
                  <th className="py-3 px-4">Faits Extraits</th>
                  <th className="py-3 px-4">Document</th>
                  <th className="py-3 px-4">Reçu le</th>
                  <th className="py-3 px-4 text-right">Dossier</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCandidates.map((c) => {
                  const initials = c.fullName
                    .split(" ")
                    .map((n) => n[0])
                    .filter(Boolean)
                    .slice(0, 2)
                    .join("")
                    .toUpperCase() || "CD";

                  return (
                    <tr
                      key={c.id}
                      className="group hover:bg-slate-50/70 transition-colors"
                    >
                      {/* Candidate Name & Duplicate */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white font-semibold text-xs shrink-0 shadow-2xs">
                            {initials}
                          </div>
                          <div className="min-w-0">
                            <Link
                              href={`/candidates/${c.id}`}
                              className="font-semibold text-slate-900 hover:underline hover:text-slate-800 flex items-center gap-1.5"
                            >
                              <span className="truncate">{c.fullName}</span>
                            </Link>
                            {c.isDuplicate && (
                              <div className="mt-0.5">
                                <DuplicateAlertBadge size="sm" />
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Contact Info */}
                      <td className="py-3.5 px-4 text-slate-600">
                        <div className="flex items-center gap-1.5 group/email">
                          <span className="truncate max-w-[170px]" title={c.email}>
                            {c.email}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => handleCopyEmail(e, c.email, c.id)}
                            className="opacity-0 group-hover/email:opacity-100 text-slate-400 hover:text-slate-700 transition-opacity"
                            title="Copier l'email"
                          >
                            {copiedId === c.id ? (
                              <Check className="h-3 w-3 text-emerald-600" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </button>
                        </div>
                        {c.phone && <div className="text-[11px] text-slate-400 mt-0.5">{c.phone}</div>}
                      </td>

                      {/* Pipeline Status */}
                      <td className="py-3.5 px-4">
                        <PipelineStatusBadge status={c.pipelineStatus} size="sm" />
                      </td>

                      {/* Facts Count */}
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1 font-medium text-slate-800">
                          <Sparkles className="h-3 w-3 text-emerald-600 shrink-0" />
                          <span className="font-semibold">{c.factCount}</span> faits
                        </span>
                      </td>

                      {/* Document info */}
                      <td className="py-3.5 px-4 text-slate-500">
                        {c.document ? (
                          <div className="flex items-center gap-1.5">
                            <ParsingStatusBadge status={c.document.parsingStatus} size="sm" />
                            <a
                              href={c.document.downloadUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={`Télécharger ${c.document.fileName}`}
                              className="text-slate-400 hover:text-slate-900 transition-colors"
                            >
                              <Download className="h-3 w-3" />
                            </a>
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      {/* Received Date */}
                      <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">
                        {new Date(c.createdAt).toLocaleDateString("fr-FR", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>

                      {/* Action */}
                      <td className="py-3.5 px-4 text-right">
                        <Link
                          href={`/candidates/${c.id}`}
                          className="inline-flex items-center gap-1 text-slate-900 font-semibold hover:underline"
                        >
                          <span>Dossier</span>
                          <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
