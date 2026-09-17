"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  GraduationCap,
  FileText,
  AlertTriangle,
  Download,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Languages,
  Award,
  FolderGit2,
  Sparkles,
  Edit3,
  Trash2,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { PipelineStatusBadge, ParsingStatusBadge, DuplicateAlertBadge } from "@/components/ui/status-badge";
import { SourceEvidencePill } from "@/components/dossier/source-evidence-pill";
import { SkillChip } from "@/components/dossier/skill-chip";
import { AssessmentTab, CriterionAssessmentItem, JobSimple } from "@/components/dossier/assessment-tab";
import { RecruiterNotes, CandidateNoteItem } from "@/components/dossier/recruiter-notes";
import { AnimatedCounter } from "@/components/ui/animated-counter";
import { PipelineStatus, HiringDecision } from "@prisma/client";
import { InterviewQuestionItem } from "@/types/assessment";
import { InterviewScheduler } from "@/components/dossier/interview-scheduler";
import { CandidateInterviewItem } from "@/types/interview";
import { ZenSelect } from "@/components/ui/zen-select";

const HIRING_DECISION_OPTIONS = [
  { value: "PENDING", label: "En cours d'examen", badge: "PENDING", description: "Évaluation en cours" },
  { value: "OFFER_EXTENDED", label: "Offre émise", badge: "OFFRE", description: "Proposition transmise au candidat" },
  { value: "HIRED", label: "Candidat embauché", badge: "EMBAUCHÉ", description: "Recrutement validé" },
  { value: "REJECTED", label: "Non retenu", badge: "REFUS", description: "Candidature non retenue" },
  { value: "WITHDRAWN", label: "Désistement", badge: "DÉSISTÉ", description: "Retrait par le candidat" },
];

const PIPELINE_STATUS_OPTIONS = [
  { value: "NEW", label: "Nouveau (New)", badge: "NEW", description: "Dossier récemment ingéré" },
  { value: "TO_REVIEW", label: "À Analyser (To Review)", badge: "REVIEW", description: "Revue humaine requise" },
  { value: "INTERVIEW", label: "Entretien (Interview)", badge: "INTERVIEW", description: "Session d'entretien programmée" },
  { value: "DECISION", label: "Décision Finale", badge: "DÉCISION", description: "Arbitrage recruteur final" },
];

export interface CandidateWorkspaceProps {
  candidate: {
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
    location: string | null;
    pipelineStatus: PipelineStatus;
    hiringDecision: HiringDecision;
    isDuplicate: boolean;
    duplicateOfId: string | null;
    factualSummary: string | null;
    retentionExpiresAt: string;
    createdAt: string;
    duplicateOf?: {
      id: string;
      fullName: string;
    } | null;
    job: JobSimple | null;
    document: {
      id: string;
      fileName: string;
      mimeType: string;
      fileSize: number;
      parsingStatus: string;
      downloadUrl: string;
    } | null;
    facts: {
      id: string;
      factType: string;
      title: string;
      organization?: string | null;
      startDate?: string | null;
      endDate?: string | null;
      description?: string | null;
      sourceEvidence: string;
    }[];
    assessments: CriterionAssessmentItem[];
    interviewQuestions?: InterviewQuestionItem[];
    interviews?: CandidateInterviewItem[];
    notes: CandidateNoteItem[];
  };
}

export function CandidateWorkspace({ candidate: initialCandidate }: CandidateWorkspaceProps) {
  const router = useRouter();
  const [candidate, setCandidate] = useState(initialCandidate);
  const [activeTab, setActiveTab] = useState<"facts" | "assessment" | "interviews" | "notes">("facts");
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [notification, setNotification] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Edit candidate modal state
  const [showEditModal, setShowEditModal] = useState(false);
  const [editFullName, setEditFullName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editLocation, setEditLocation] = useState("");
  const [editJobId, setEditJobId] = useState("");
  const [availableJobs, setAvailableJobs] = useState<{ id: string; title: string; department: string }[]>([]);
  const [isSavingCandidate, setIsSavingCandidate] = useState(false);
  const [editCandidateError, setEditCandidateError] = useState<string | null>(null);

  // Delete candidate modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeletingCandidate, setIsDeletingCandidate] = useState(false);
  const [deleteCandidateError, setDeleteCandidateError] = useState<string | null>(null);

  const document = candidate.document;
  const experiences = candidate.facts.filter((f) => f.factType === "EXPERIENCE");
  const education = candidate.facts.filter((f) => f.factType === "EDUCATION");
  const skills = candidate.facts.filter((f) => f.factType === "SKILL");
  const certifications = candidate.facts.filter((f) => f.factType === "CERTIFICATION");
  const languages = candidate.facts.filter((f) => f.factType === "LANGUAGE");
  const projects = candidate.facts.filter((f) => f.factType === "PROJECT");

  const skillsByCategory = skills.reduce((acc, skill) => {
    const category = skill.organization || "Compétences Générales";
    if (!acc[category]) acc[category] = [];
    acc[category].push(skill);
    return acc;
  }, {} as Record<string, typeof skills>);

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 4500);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  const openEditModal = async () => {
    setEditFullName(candidate.fullName);
    setEditEmail(candidate.email);
    setEditPhone(candidate.phone || "");
    setEditLocation(candidate.location || "");
    setEditJobId(candidate.job?.id || "");
    setEditCandidateError(null);
    setShowEditModal(true);

    if (availableJobs.length === 0) {
      try {
        const res = await fetch("/api/jobs");
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setAvailableJobs(
            json.data.map((j: any) => ({
              id: j.id,
              title: j.title,
              department: j.department,
            }))
          );
        }
      } catch (err) {
        console.error("Failed to load jobs list:", err);
      }
    }
  };

  const handleEditCandidateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editFullName.trim() || !editEmail.trim()) {
      setEditCandidateError("Le nom complet et l'email sont requis.");
      return;
    }
    try {
      setIsSavingCandidate(true);
      setEditCandidateError(null);
      const res = await fetch(`/api/candidates/${candidate.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: editFullName.trim(),
          email: editEmail.trim(),
          phone: editPhone.trim() || null,
          location: editLocation.trim() || null,
          jobId: editJobId || null,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Erreur lors de la mise à jour du profil.");
      }

      const assignedJob = availableJobs.find((j) => j.id === editJobId);
      setCandidate((prev) => ({
        ...prev,
        fullName: data.data.fullName,
        email: data.data.email,
        phone: data.data.phone,
        location: data.data.location,
        job: editJobId
          ? {
              id: editJobId,
              title: assignedJob?.title || prev.job?.title || "Poste",
              department: assignedJob?.department || prev.job?.department || "",
              location: "",
              criteriaCount: prev.job?.criteriaCount || 0,
            }
          : null,
      }));

      setShowEditModal(false);
      setNotification({ type: "success", message: "Profil candidat mis à jour avec succès." });
    } catch (err: any) {
      setEditCandidateError(err.message || "Erreur lors de l'enregistrement.");
    } finally {
      setIsSavingCandidate(false);
    }
  };

  const handleConfirmDeleteCandidate = async () => {
    try {
      setIsDeletingCandidate(true);
      setDeleteCandidateError(null);
      const res = await fetch(`/api/candidates/${candidate.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Impossible de supprimer le candidat.");
      }
      router.push("/candidates");
    } catch (err: any) {
      setDeleteCandidateError(err.message || "Erreur lors de la suppression.");
    } finally {
      setIsDeletingCandidate(false);
    }
  };

  const handleUpdateStatus = async (pipelineStatus?: PipelineStatus, hiringDecision?: HiringDecision) => {
    setIsUpdatingStatus(true);
    try {
      const res = await fetch(`/api/candidates/${candidate.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(pipelineStatus && { pipelineStatus }),
          ...(hiringDecision && { hiringDecision }),
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setCandidate((prev) => ({
          ...prev,
          ...(pipelineStatus && { pipelineStatus }),
          ...(hiringDecision && { hiringDecision }),
        }));
        setNotification({ type: "success", message: "Statut mis à jour avec succès." });
      } else {
        setNotification({ type: "error", message: data.error || "Transition de statut refusée par le serveur." });
      }
    } catch {
      setNotification({ type: "error", message: "Erreur réseau lors de la mise à jour du statut." });
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  return (
    <div className="w-full flex flex-col animate-reveal">
      {/* ========================================================================= */}
      {/* 1. CANDIDATE HERO BANNER (.series-hero style from ZEN site) - FULL WIDTH  */}
      {/* ========================================================================= */}
      <section className="w-full bg-zen-ink text-white py-12 lg:py-16 border-b border-zen-ink-2 relative overflow-hidden">
        {/* Subtle background glow */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-zen-lime/5 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-[1360px] mx-auto px-6 sm:px-10 lg:px-12 space-y-6 relative z-10">
          <Link
            href="/candidates"
            className="inline-flex items-center gap-2 text-xs font-display font-extrabold uppercase tracking-wider text-[#c3ceca] hover:text-zen-lime transition-colors group mb-2"
          >
            <span className="transition-transform group-hover:-translate-x-1">←</span>
            <span>Retour au registre des candidats</span>
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-8 space-y-4">
              <div className="flex items-center gap-3 text-xs text-[#c7cecb] uppercase tracking-[0.14em] font-display font-bold">
                <span>Dossier Candidat</span>
                <span className="w-10 h-[2px] bg-zen-lime shrink-0" />
                <span>ID: {candidate.id.slice(0, 8)}</span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-display font-extrabold text-white tracking-[-0.045em] leading-tight m-0">
                {candidate.fullName}
              </h1>

              <div className="flex flex-wrap items-center gap-5 text-xs font-sans text-[#b8c1bd] pt-2">
                <div className="flex items-center gap-1.5 text-white font-medium">
                  <Mail className="h-3.5 w-3.5 text-zen-lime" />
                  <span>{candidate.email}</span>
                </div>
                {candidate.phone && (
                  <div className="flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-zen-lime" />
                    <span>{candidate.phone}</span>
                  </div>
                )}
                {candidate.location && (
                  <div className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-zen-lime" />
                    <span>{candidate.location}</span>
                  </div>
                )}
                <div className="flex items-center gap-1.5 text-[#91a09a]">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>Reçu le {new Date(candidate.createdAt).toLocaleDateString("fr-FR")}</span>
                </div>
              </div>

              {candidate.job ? (
                <div className="pt-2 flex items-center gap-2">
                  <span className="text-xs text-zen-lime font-display font-bold uppercase tracking-wider">
                    Poste assigné :{" "}
                  </span>
                  <Link
                    href={`/jobs/${candidate.job.id}`}
                    className="text-xs text-white font-display font-bold underline hover:text-zen-lime"
                  >
                    {candidate.job.title} ({candidate.job.department})
                  </Link>
                </div>
              ) : (
                <div className="pt-2 flex items-center gap-2 text-xs">
                  <span className="text-amber-400 font-display font-bold uppercase tracking-wider">
                    ⚠ Aucun poste assigné :
                  </span>
                  <button
                    type="button"
                    onClick={openEditModal}
                    className="text-white underline hover:text-zen-lime font-display font-bold"
                  >
                    Assigner une offre d&apos;emploi
                  </button>
                </div>
              )}

              {/* Visual Recruitment Pipeline Stepper */}
              <div className="pt-4 border-t border-white/15 space-y-2">
                <span className="text-[10px] uppercase font-display font-bold text-[#87958f] tracking-widest block">
                  Progression dans le cycle de recrutement
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { status: "NEW", label: "1. Nouveau", desc: "Ingéré" },
                    { status: "TO_REVIEW", label: "2. À analyser", desc: "Revue RH" },
                    { status: "INTERVIEW", label: "3. Entretien", desc: "Session" },
                    { status: "DECISION", label: "4. Décision", desc: "Arbitrage" },
                  ].map((step) => {
                    const isCurrent = candidate.pipelineStatus === step.status;
                    return (
                      <div
                        key={step.status}
                        className={`p-2.5 rounded-[2px] border text-xs transition-all ${
                          isCurrent
                            ? "bg-zen-lime text-zen-ink border-zen-lime font-bold shadow-sm"
                            : "bg-white/5 border-white/15 text-white/70"
                        }`}
                      >
                        <div className="font-display font-bold text-xs truncate">{step.label}</div>
                        <div className={`text-[10px] truncate ${isCurrent ? "text-zen-ink/80 font-medium" : "text-white/50"}`}>
                          {step.desc}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Quick Advance Contextual Action */}
                <div className="pt-2 flex flex-wrap items-center gap-2">
                  {candidate.pipelineStatus === "NEW" && (
                    <button
                      type="button"
                      disabled={isUpdatingStatus}
                      onClick={() => handleUpdateStatus("TO_REVIEW", undefined)}
                      className="btn-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[2px] bg-zen-lime text-zen-ink text-xs font-display font-bold uppercase tracking-wider hover:bg-zen-lime-hover transition-colors disabled:opacity-50"
                    >
                      {isUpdatingStatus && <Loader2 className="h-3 w-3 animate-spin" />}
                      <span>Passer à l&apos;analyse (To Review) →</span>
                    </button>
                  )}
                  {candidate.pipelineStatus === "TO_REVIEW" && (
                    <>
                      <button
                        type="button"
                        disabled={isUpdatingStatus}
                        onClick={() => setActiveTab("interviews")}
                        className="btn-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[2px] bg-zen-lime text-zen-ink text-xs font-display font-bold uppercase tracking-wider hover:bg-zen-lime-hover transition-colors"
                      >
                        <Calendar className="h-3 w-3" />
                        <span>Planifier un entretien →</span>
                      </button>
                      <button
                        type="button"
                        disabled={isUpdatingStatus}
                        onClick={() => handleUpdateStatus("DECISION", undefined)}
                        className="btn-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[2px] bg-white/10 text-white text-xs font-display font-bold uppercase tracking-wider hover:bg-white/20 border border-white/20 transition-colors disabled:opacity-50"
                      >
                        {isUpdatingStatus && <Loader2 className="h-3 w-3 animate-spin" />}
                        <span>Passer à la décision finale →</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Right Meta Column (.serie-range style) */}
            <aside className="lg:col-span-4 border-l border-white/18 pl-6 lg:pl-8 space-y-4">
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-display font-bold text-[#87958f] tracking-widest block">
                  Statut du Recrutement
                </span>
                <div className="flex items-center gap-2 pt-1">
                  <PipelineStatusBadge status={candidate.pipelineStatus} size="md" />
                  {candidate.isDuplicate && <DuplicateAlertBadge size="md" />}
                </div>
              </div>

              <div className="space-y-1 pt-3 border-t border-white/15">
                <span className="text-[10px] uppercase font-display font-bold text-[#87958f] tracking-widest block">
                  Faits Extraits
                </span>
                <strong className="text-zen-lime font-display font-extrabold text-3xl block">
                  <AnimatedCounter target={candidate.facts.length} /> citations
                </strong>
                <p className="text-xs text-[#adbbb6] font-sans m-0">
                  adossées à des preuves textuelles du CV
                </p>
              </div>

              <div className="pt-2 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={openEditModal}
                  className="btn-press inline-flex items-center gap-2 text-xs font-display font-extrabold text-white hover:text-zen-lime uppercase tracking-wider transition-colors text-left"
                >
                  <Edit3 className="h-3.5 w-3.5 text-zen-lime" />
                  <span>Modifier le profil candidat</span>
                </button>

                  {document?.downloadUrl && (
                    <a
                      href={document.downloadUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-press inline-flex items-center gap-2 text-xs font-display font-extrabold text-white hover:text-zen-lime uppercase tracking-wider transition-colors"
                    >
                      <Download className="h-3.5 w-3.5 text-zen-lime" />
                      <span>Télécharger le CV original</span>
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => setActiveTab("interviews")}
                    className="btn-press inline-flex items-center gap-2 text-xs font-display font-extrabold text-zen-lime hover:text-white uppercase tracking-wider transition-colors text-left"
                  >
                    <Calendar className="h-3.5 w-3.5 text-zen-lime" />
                    <span>Planifier un entretien (n8n) →</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setDeleteCandidateError(null);
                      setShowDeleteModal(true);
                    }}
                    className="btn-press inline-flex items-center gap-2 text-xs font-display font-extrabold text-rose-400 hover:text-rose-300 uppercase tracking-wider transition-colors text-left pt-1"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-rose-400" />
                    <span>Supprimer le dossier candidat</span>
                  </button>
                </div>
              </aside>
          </div>
        </div>
      </section>

      {/* Redesigned Technical Editorial Duplicate Alert Panel */}
      {candidate.isDuplicate && (
        <div className="w-full bg-zen-paper pt-8 pb-2">
          <div className="max-w-[1360px] mx-auto px-6 sm:px-10 lg:px-12">
            <div className="relative overflow-hidden rounded-[2px] bg-[#1a1415] border border-rose-500/30 border-l-[6px] border-l-rose-500 p-6 shadow-md transition-all">
              <div className="absolute top-0 right-0 h-full w-48 bg-gradient-to-l from-rose-500/5 to-transparent pointer-events-none" />
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5 relative z-10">
                <div className="flex items-start gap-4">
                  <div className="h-10 w-10 shrink-0 rounded-[2px] bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400 mt-0.5">
                    <span className="relative flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-500 opacity-75" />
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-600" />
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2.5">
                      <span className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-rose-400">
                        [ Conformité RGPD · Détection de Redondance ]
                      </span>
                      <span className="inline-block px-1.5 py-0.5 text-[9px] font-mono font-bold uppercase tracking-wider bg-rose-500/20 text-rose-300 rounded-[2px]">
                        Alerte Doublon
                      </span>
                    </div>

                    <h4 className="text-base font-display font-extrabold text-white tracking-tight m-0">
                      Collision d&apos;Identité Détectée dans la Base Active
                    </h4>

                    <p className="text-xs text-[#cbd5e1] font-sans m-0 max-w-3xl leading-relaxed">
                      Une candidature avec des coordonnées identiques (email ou téléphone) est déjà enregistrée. Pour garantir l&apos;intégrité de l&apos;audit et éviter les biais d&apos;évaluation multiple, ce profil est consigné en référence secondaire.
                    </p>
                  </div>
                </div>

                {candidate.duplicateOf && (
                  <div className="shrink-0 flex items-center pt-2 md:pt-0">
                    <Link
                      href={`/candidates/${candidate.duplicateOf.id}`}
                      className="btn-press inline-flex items-center gap-2 px-4 py-2.5 rounded-[2px] bg-rose-600 hover:bg-rose-500 text-white font-display text-xs font-bold uppercase tracking-wider shadow-sm transition-all"
                    >
                      <span>Dossier original : {candidate.duplicateOf.fullName}</span>
                      <span className="text-rose-200">#{candidate.duplicateOf.id.slice(0, 8)} →</span>
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. STICKY PROJECT SWITCHER TABS (.project-switcher from ZEN site)         */}
      {/* ========================================================================= */}
      <div className="sticky top-[90px] z-30 w-full bg-white border-b border-zen-line shadow-xs">
        <div className="max-w-[1360px] mx-auto px-6 sm:px-10 lg:px-12 grid grid-cols-2 lg:grid-cols-4">
          <button
            type="button"
            onClick={() => setActiveTab("facts")}
            className={`btn-press min-h-[72px] px-6 py-4 text-left border-r border-zen-line transition-all ${
              activeTab === "facts"
                ? "shadow-[inset_0_-4px_0_#b7d52d] text-zen-ink font-bold"
                : "text-zen-muted hover:text-zen-ink"
            }`}
          >
            <small className="block text-[10px] uppercase font-display font-bold tracking-widest text-zen-muted mb-1">
              Section 01
            </small>
            <strong className="block font-display text-sm sm:text-base truncate">
              Preuves & Faits ({candidate.facts.length})
            </strong>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("assessment")}
            className={`btn-press min-h-[72px] px-6 py-4 text-left border-r border-zen-line transition-all ${
              activeTab === "assessment"
                ? "shadow-[inset_0_-4px_0_#b7d52d] text-zen-ink font-bold"
                : "text-zen-muted hover:text-zen-ink"
            }`}
          >
            <small className="block text-[10px] uppercase font-display font-bold tracking-widest text-zen-muted mb-1">
              Section 02
            </small>
            <strong className="block font-display text-sm sm:text-base truncate">
              Critères Poste ({candidate.assessments.length})
            </strong>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("interviews")}
            className={`btn-press min-h-[72px] px-6 py-4 text-left border-r border-zen-line transition-all ${
              activeTab === "interviews"
                ? "shadow-[inset_0_-4px_0_#b7d52d] text-zen-ink font-bold"
                : "text-zen-muted hover:text-zen-ink"
            }`}
          >
            <small className="block text-[10px] uppercase font-display font-bold tracking-widest text-zen-muted mb-1">
              Section 03
            </small>
            <strong className="block font-display text-sm sm:text-base truncate">
              Entretiens & n8n ({candidate.interviews?.length || 0})
            </strong>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("notes")}
            className={`btn-press min-h-[72px] px-6 py-4 text-left transition-all ${
              activeTab === "notes"
                ? "shadow-[inset_0_-4px_0_#b7d52d] text-zen-ink font-bold"
                : "text-zen-muted hover:text-zen-ink"
            }`}
          >
            <small className="block text-[10px] uppercase font-display font-bold tracking-widest text-zen-muted mb-1">
              Section 04
            </small>
            <strong className="block font-display text-sm sm:text-base truncate">
              Notes RH & Décision ({candidate.notes.length})
            </strong>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. TAB 1: PREUVES & FAITS DU CV                                          */}
      {/* ========================================================================= */}
      {activeTab === "facts" && (
        <div className="w-full bg-zen-paper py-10 lg:py-14">
          <div className="max-w-[1360px] mx-auto px-6 sm:px-10 lg:px-12 space-y-12">
          {/* Factual Summary Banner (.ai-policy style) */}
          {candidate.factualSummary && (
            <div className="p-6 sm:p-7 bg-zen-callout border-l-4 border-zen-lime-dark space-y-2">
              <span className="font-display font-extrabold text-xs uppercase tracking-wider text-zen-green block">
                Synthèse Factuelle Non-Prédictive
              </span>
              <p className="text-sm font-sans text-zen-ink leading-relaxed m-0">
                {candidate.factualSummary}
              </p>
            </div>
          )}

          {/* Section: Experiences */}
          <section className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-[60px_1fr] gap-4">
              <span className="font-display font-extrabold text-zen-lime-dark text-base pt-1">
                01
              </span>
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] font-display font-bold text-zen-muted mb-1">
                  Parcours Professionnel
                </p>
                <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-zen-ink m-0">
                  Expériences & Postes Occupés
                </h2>
              </div>
            </div>

            {experiences.length === 0 ? (
              <div className="ml-0 md:ml-[60px] p-8 border border-zen-line bg-white text-center text-xs text-zen-muted font-sans">
                Aucune expérience professionnelle n&apos;a pu être extraite avec certitude de ce document.
              </div>
            ) : (
              <div className="ml-0 md:ml-[60px] grid grid-cols-1 md:grid-cols-2 border-t border-l border-zen-line">
                {experiences.map((exp) => (
                  <article
                    key={exp.id}
                    className="p-6 bg-white border-r border-b border-zen-line flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-zen-callout text-zen-green flex items-center justify-center font-display font-bold text-xs shrink-0">
                          <Briefcase className="h-3.5 w-3.5" />
                        </div>
                        <span className="text-xs text-zen-muted font-sans">
                          {exp.startDate || "Date non précisée"} — {exp.endDate || "Présent"}
                        </span>
                      </div>

                      <h3 className="font-display font-extrabold text-lg text-zen-ink m-0">
                        {exp.title}
                      </h3>
                      {exp.organization && (
                        <p className="text-xs font-display font-bold text-zen-green uppercase tracking-wider m-0">
                          {exp.organization}
                        </p>
                      )}

                      {exp.description && (
                        <p className="text-xs text-[#4f5c58] font-sans leading-relaxed pt-2 m-0">
                          {exp.description}
                        </p>
                      )}
                    </div>

                    <div className="pt-3 border-t border-zen-line flex items-center justify-between">
                      <span className="text-[10px] uppercase font-display font-bold text-zen-muted">
                        Citation du document
                      </span>
                      <SourceEvidencePill quote={exp.sourceEvidence} factTitle={exp.title} />
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Section: Education */}
          <section className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-[60px_1fr] gap-4">
              <span className="font-display font-extrabold text-zen-lime-dark text-base pt-1">
                02
              </span>
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] font-display font-bold text-zen-muted mb-1">
                  Formation Académique
                </p>
                <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-zen-ink m-0">
                  Diplômes & Cursus Certifiés
                </h2>
              </div>
            </div>

            {education.length === 0 ? (
              <div className="ml-0 md:ml-[60px] p-8 border border-zen-line bg-white text-center text-xs text-zen-muted font-sans">
                Aucune formation formelle n&apos;a été détectée dans le document.
              </div>
            ) : (
              <div className="ml-0 md:ml-[60px] grid grid-cols-1 md:grid-cols-2 border-t border-l border-zen-line">
                {education.map((edu) => (
                  <article
                    key={edu.id}
                    className="p-6 bg-white border-r border-b border-zen-line flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-zen-callout text-zen-green flex items-center justify-center font-display font-bold text-xs shrink-0">
                          <GraduationCap className="h-3.5 w-3.5" />
                        </div>
                        <span className="text-xs text-zen-muted font-sans">
                          {edu.startDate || "Période"} — {edu.endDate || "Obtenu"}
                        </span>
                      </div>

                      <h3 className="font-display font-extrabold text-lg text-zen-ink m-0">
                        {edu.title}
                      </h3>
                      {edu.organization && (
                        <p className="text-xs font-display font-bold text-zen-green uppercase tracking-wider m-0">
                          {edu.organization}
                        </p>
                      )}

                      {edu.description && (
                        <p className="text-xs text-[#4f5c58] font-sans leading-relaxed pt-2 m-0">
                          {edu.description}
                        </p>
                      )}
                    </div>

                    <div className="pt-3 border-t border-zen-line flex items-center justify-between">
                      <span className="text-[10px] uppercase font-display font-bold text-zen-muted">
                        Citation du document
                      </span>
                      <SourceEvidencePill quote={edu.sourceEvidence} factTitle={edu.title} />
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Section: Skills */}
          <section className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-[60px_1fr] gap-4">
              <span className="font-display font-extrabold text-zen-lime-dark text-base pt-1">
                03
              </span>
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] font-display font-bold text-zen-muted mb-1">
                  Compétences Vérifiées
                </p>
                <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-zen-ink m-0">
                  Technologies, Outils & Méthodes
                </h2>
              </div>
            </div>

            {skills.length === 0 ? (
              <div className="ml-0 md:ml-[60px] p-8 border border-zen-line bg-white text-center text-xs text-zen-muted font-sans">
                Aucune compétence spécifique n&apos;a été explicitement listée dans le document.
              </div>
            ) : (
              <div className="ml-0 md:ml-[60px] space-y-6">
                {Object.entries(skillsByCategory).map(([category, items]) => (
                  <div key={category} className="bg-white border border-zen-line p-6 space-y-3">
                    <span className="text-[10px] uppercase font-display font-bold tracking-wider text-zen-green block">
                      {category}
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {items.map((skill) => (
                        <SkillChip
                          key={skill.id}
                          title={skill.title}
                          sourceEvidence={skill.sourceEvidence}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. TAB 2: ÉVALUATION DES CRITÈRES (RESPONSIBLE ASSESSMENT)                 */}
      {/* ========================================================================= */}
      {activeTab === "assessment" && (
        <div className="w-full bg-zen-paper py-10 lg:py-14">
          <div className="max-w-[1360px] mx-auto px-6 sm:px-10 lg:px-12">
            <AssessmentTab
              candidateId={candidate.id}
              candidateName={candidate.fullName}
              job={candidate.job}
              assessments={candidate.assessments}
              interviewQuestions={candidate.interviewQuestions}
              onAssessmentsUpdated={(newAssessments) => {
                setCandidate((prev) => ({ ...prev, assessments: newAssessments }));
              }}
            />
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. TAB 3: ENTRETIENS & AUTOMATISATION N8N                                 */}
      {/* ========================================================================= */}
      {activeTab === "interviews" && (
        <div className="w-full bg-zen-paper py-10 lg:py-14 animate-reveal">
          <div className="max-w-[1360px] mx-auto px-6 sm:px-10 lg:px-12 space-y-8">
            <InterviewScheduler
              candidateId={candidate.id}
              candidateName={candidate.fullName}
              candidateEmail={candidate.email}
              jobTitle={candidate.job?.title}
              initialInterviews={candidate.interviews || []}
              onInterviewScheduled={(newInterview) => {
                setCandidate((prev) => ({
                  ...prev,
                  pipelineStatus: "INTERVIEW",
                  interviews: [newInterview, ...(prev.interviews || [])],
                }));
              }}
            />
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 6. TAB 4: NOTES RH & DÉCISION                                             */}
      {/* ========================================================================= */}
      {activeTab === "notes" && (
        <div className="w-full bg-zen-paper py-10 lg:py-14">
          <div className="max-w-[1360px] mx-auto px-6 sm:px-10 lg:px-12 space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-[60px_1fr] gap-4">
              <span className="font-display font-extrabold text-zen-lime-dark text-base pt-1">
                01
              </span>
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] font-display font-bold text-zen-muted mb-1">
                  Gouvernance Recruteur
                </p>
                <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-zen-ink m-0">
                  Journal de Bord & Décision Finale
                </h2>
              </div>
            </div>

            <div className="ml-0 md:ml-[60px] grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-8">
                <RecruiterNotes
                  candidateId={candidate.id}
                  initialNotes={candidate.notes}
                />
              </div>

              <aside className="lg:col-span-4 bg-zen-ink text-white p-6 border border-white/15 space-y-6">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-zen-lime" />
                  <h3 className="font-display text-sm font-extrabold text-white uppercase tracking-wider m-0">
                    Décision Recruteur
                  </h3>
                </div>

                <p className="text-xs text-[#b8c1bd] font-sans m-0 leading-relaxed">
                  Le système n&apos;émet aucun rejet automatique. La décision finale incombe à l&apos;équipe de recrutement.
                </p>

                <div className="space-y-2 pt-2 border-t border-white/15">
                  <label className="text-[10px] uppercase font-display font-bold tracking-wider text-[#91a09a] block">
                    Décision d&apos;embauche
                  </label>
                  <ZenSelect
                    value={candidate.hiringDecision}
                    disabled={isUpdatingStatus}
                    onChange={(val) => handleUpdateStatus(undefined, val as HiringDecision)}
                    options={HIRING_DECISION_OPTIONS}
                    variant="dark"
                    size="md"
                  />
                </div>

                <div className="space-y-2 pt-2 border-t border-white/15">
                  <label className="text-[10px] uppercase font-display font-bold tracking-wider text-[#91a09a] block">
                    Étape du pipeline
                  </label>
                  <ZenSelect
                    value={candidate.pipelineStatus}
                    disabled={isUpdatingStatus}
                    onChange={(val) => handleUpdateStatus(val as PipelineStatus, undefined)}
                    options={PIPELINE_STATUS_OPTIONS}
                    variant="dark"
                    size="md"
                  />
                </div>
              </aside>
            </div>
          </div>
        </div>
      )}

      {/* Floating Notification Toast */}
      {notification && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-[2px] shadow-lg border animate-reveal bg-zen-ink text-white border-zen-lime">
          {notification.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 text-zen-lime shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
          )}
          <span className="font-sans text-xs font-medium">{notification.message}</span>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: MODIFIER LE PROFIL CANDIDAT                                        */}
      {/* ========================================================================= */}
      {showEditModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zen-ink/75 backdrop-blur-xs animate-reveal"
        >
          <div className="relative w-full max-w-lg rounded-[2px] border border-zen-line bg-white p-6 sm:p-7 shadow-2xl space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-zen-line">
              <div className="space-y-1">
                <span className="font-display text-[10px] font-extrabold uppercase tracking-widest text-zen-lime-dark block">
                  DOSSIER CANDIDAT · ÉDITION
                </span>
                <h3 className="font-display text-lg font-extrabold text-zen-ink m-0">
                  Modifier les informations du candidat
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="rounded-[2px] p-1.5 text-zen-muted hover:text-zen-ink hover:bg-zen-paper transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {editCandidateError && (
              <div className="p-3.5 rounded-[2px] border border-zen-danger bg-zen-danger-soft text-zen-danger text-xs font-sans flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span className="font-medium">{editCandidateError}</span>
              </div>
            )}

            <form onSubmit={handleEditCandidateSubmit} className="space-y-4 font-sans text-xs">
              <div className="space-y-1.5">
                <label className="block font-display text-xs uppercase font-bold text-zen-muted">
                  Nom complet *
                </label>
                <input
                  type="text"
                  required
                  value={editFullName}
                  onChange={(e) => setEditFullName(e.target.value)}
                  className="w-full h-11 rounded-[2px] border border-zen-line bg-white px-3 font-display text-xs text-zen-ink font-bold focus:border-zen-ink focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block font-display text-xs uppercase font-bold text-zen-muted">
                  Adresse email *
                </label>
                <input
                  type="email"
                  required
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full h-11 rounded-[2px] border border-zen-line bg-white px-3 font-sans text-xs text-zen-ink focus:border-zen-ink focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block font-display text-xs uppercase font-bold text-zen-muted">
                    Téléphone
                  </label>
                  <input
                    type="tel"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    placeholder="+33 6 12 34 56 78"
                    className="w-full h-11 rounded-[2px] border border-zen-line bg-white px-3 font-sans text-xs text-zen-ink focus:border-zen-ink focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block font-display text-xs uppercase font-bold text-zen-muted">
                    Localisation
                  </label>
                  <input
                    type="text"
                    value={editLocation}
                    onChange={(e) => setEditLocation(e.target.value)}
                    placeholder="Paris, France"
                    className="w-full h-11 rounded-[2px] border border-zen-line bg-white px-3 font-sans text-xs text-zen-ink focus:border-zen-ink focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block font-display text-xs uppercase font-bold text-zen-muted">
                  Poste assigné
                </label>
                <select
                  value={editJobId}
                  onChange={(e) => setEditJobId(e.target.value)}
                  className="w-full h-11 rounded-[2px] border border-zen-line bg-white px-3 font-sans text-xs text-zen-ink focus:border-zen-ink focus:outline-none"
                >
                  <option value="">-- Aucun poste assigné --</option>
                  {availableJobs.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.title} ({j.department})
                    </option>
                  ))}
                  {candidate.job && !availableJobs.some((j) => j.id === candidate.job?.id) && (
                    <option value={candidate.job.id}>
                      {candidate.job.title} ({candidate.job.department})
                    </option>
                  )}
                </select>
              </div>

              <div className="pt-3 border-t border-zen-line flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="btn-press px-4 py-2 rounded-[2px] border border-zen-line bg-white text-zen-muted hover:text-zen-ink font-display text-xs font-bold uppercase tracking-wider"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={isSavingCandidate}
                  className="btn-press inline-flex items-center gap-2 px-5 py-2 rounded-[2px] bg-zen-lime text-zen-ink font-display text-xs font-extrabold uppercase tracking-wider hover:bg-zen-lime-hover disabled:opacity-50"
                >
                  {isSavingCandidate && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{isSavingCandidate ? "Enregistrement..." : "Enregistrer"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: SUPPRIMER LE CANDIDAT (ACTION DESTRUCTIVE AVEC AVERTISSEMENTS)     */}
      {/* ========================================================================= */}
      {showDeleteModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zen-ink/75 backdrop-blur-xs animate-reveal"
        >
          <div className="relative w-full max-w-lg rounded-[2px] border border-zen-line bg-white p-6 sm:p-7 shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-zen-line">
              <div className="space-y-1">
                <span className="font-display text-[10px] font-extrabold uppercase tracking-widest text-rose-600 block">
                  ACTION DESTRUCTIVE · SUPPRESSION DU DOSSIER
                </span>
                <h3 className="font-display text-base font-extrabold text-zen-ink m-0">
                  Confirmer la suppression du candidat
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="rounded-[2px] p-1.5 text-zen-muted hover:text-zen-ink hover:bg-zen-paper transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {deleteCandidateError && (
              <div className="p-3 rounded-[2px] border border-zen-danger bg-zen-danger-soft text-zen-danger text-xs font-sans">
                {deleteCandidateError}
              </div>
            )}

            <div className="p-4 rounded-[2px] bg-rose-50 border border-rose-200 text-rose-900 space-y-2.5">
              <p className="font-sans text-xs leading-relaxed m-0">
                Êtes-vous certain de vouloir supprimer définitivement le candidat <strong>« {candidate.fullName} »</strong> ({candidate.email}) ?
              </p>
              <div className="text-[11px] font-sans space-y-1.5 pt-1 border-t border-rose-200/80 text-rose-800">
                <p className="font-bold m-0 text-rose-900">Conséquences de cette opération :</p>
                <ul className="list-disc list-inside space-y-0.5">
                  <li>Suppression du profil candidat et de ses coordonnées.</li>
                  <li>Suppression des <strong>{candidate.facts.length} faits textuels</strong> extraits.</li>
                  <li>Suppression des <strong>{candidate.assessments.length} évaluations de critères</strong>.</li>
                  <li>Suppression des <strong>{candidate.notes.length} notes de recrutement</strong>.</li>
                  {candidate.document && (
                    <li>Suppression du document source <strong>« {candidate.document.fileName} »</strong> du stockage sécurisé.</li>
                  )}
                  {candidate.interviews && candidate.interviews.length > 0 && (
                    <li>Suppression de <strong>{candidate.interviews.length} session(s) d&apos;entretien</strong> planifiée(s).</li>
                  )}
                  <li>L&apos;événement d&apos;audit <strong>CANDIDATE_DELETED</strong> sera consigné.</li>
                </ul>
              </div>
            </div>

            <div className="pt-3 border-t border-zen-line flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="btn-press px-4 py-2 rounded-[2px] border border-zen-line bg-white text-zen-muted hover:text-zen-ink font-display text-xs font-bold uppercase tracking-wider"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteCandidate}
                disabled={isDeletingCandidate}
                className="btn-press inline-flex items-center gap-2 px-5 py-2 rounded-[2px] bg-rose-600 text-white font-display text-xs font-extrabold uppercase tracking-wider hover:bg-rose-700 disabled:opacity-50"
              >
                {isDeletingCandidate && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{isDeletingCandidate ? "Suppression en cours..." : "Supprimer définitivement"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
