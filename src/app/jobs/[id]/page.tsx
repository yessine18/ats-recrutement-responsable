"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Users,
  MapPin,
  Building,
  ArrowRight,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  Layers,
  Edit3,
  Archive,
  X,
  Loader2,
} from "lucide-react";
import { JobDetail } from "@/types/job";
import { CriterionCategory, CriterionImportance, JobStatus } from "@prisma/client";
import { PipelineStatusBadge } from "@/components/ui/status-badge";
import { ZenSelect } from "@/components/ui/zen-select";

const CATEGORY_OPTIONS = [
  { value: CriterionCategory.TECHNICAL_SKILL, label: "Technique", description: "Compétences logicielles & frameworks" },
  { value: CriterionCategory.EXPERIENCE, label: "Expérience", description: "Parcours métier & séniorité" },
  { value: CriterionCategory.LANGUAGE, label: "Langue", description: "Maîtrise linguistique écrite/orale" },
  { value: CriterionCategory.ARCHITECTURE, label: "Architecture", description: "Conception de systèmes & patterns" },
  { value: CriterionCategory.AUTOMATION, label: "Automatisation", description: "Workflows & pipelines CI/CD" },
];

const IMPORTANCE_OPTIONS = [
  { value: CriterionImportance.REQUIRED, label: "Obligatoire (Required)", badge: "EXIGÉ" },
  { value: CriterionImportance.PREFERRED, label: "Souhaité (Preferred)", badge: "ATOUT" },
];

export default function JobDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [job, setJob] = useState<JobDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Edit Job modal state
  const [showEditModal, setShowEditModal] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editDepartment, setEditDepartment] = useState("");
  const [editLocation, setEditLocation] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Archive Job modal state
  const [showArchiveModal, setShowArchiveModal] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);
  const [archiveError, setArchiveError] = useState<string | null>(null);

  // Delete Job modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // New criterion state
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState<CriterionCategory>(CriterionCategory.TECHNICAL_SKILL);
  const [newImportance, setNewImportance] = useState<CriterionImportance>(CriterionImportance.REQUIRED);
  const [isAddingCrit, setIsAddingCrit] = useState(false);

  const fetchJob = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/jobs/${id}`);
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Impossible de charger l'offre.");
      }
      setJob(data.data);
    } catch (err: any) {
      setError(err.message || "Erreur de chargement.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchJob();
  }, [fetchJob]);

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  const openEditModal = () => {
    if (!job) return;
    setEditTitle(job.title);
    setEditDepartment(job.department);
    setEditLocation(job.location);
    setEditDescription(job.description);
    setEditError(null);
    setShowEditModal(true);
  };

  const handleEditJobSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTitle.trim() || !editDepartment.trim() || !editLocation.trim() || !editDescription.trim()) {
      setEditError("Tous les champs sont requis.");
      return;
    }
    try {
      setIsSavingEdit(true);
      setEditError(null);
      const res = await fetch(`/api/jobs/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle.trim(),
          department: editDepartment.trim(),
          location: editLocation.trim(),
          description: editDescription.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Erreur lors de la mise à jour de l'offre.");
      }
      setJob((prev) => (prev ? { ...prev, ...data.data } : null));
      setShowEditModal(false);
      setNotification({ type: "success", message: "Offre d'emploi mise à jour avec succès." });
    } catch (err: any) {
      setEditError(err.message || "Erreur lors de l'enregistrement.");
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleConfirmArchive = async () => {
    try {
      setIsArchiving(true);
      setArchiveError(null);
      const res = await fetch(`/api/jobs/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: JobStatus.CLOSED }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Erreur lors de l'archivage de l'offre.");
      }
      setJob((prev) => (prev ? { ...prev, status: JobStatus.CLOSED } : null));
      setShowArchiveModal(false);
      setNotification({ type: "success", message: "Offre d'emploi archivée (statut Clôturé)." });
    } catch (err: any) {
      setArchiveError(err.message || "Erreur lors de l'archivage.");
    } finally {
      setIsArchiving(false);
    }
  };

  const handleConfirmDelete = async () => {
    try {
      setIsDeleting(true);
      setDeleteError(null);
      const res = await fetch(`/api/jobs/${id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Impossible de supprimer l'offre.");
      }
      router.push("/jobs");
    } catch (err: any) {
      setDeleteError(err.message || "Erreur lors de la suppression.");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleStatusChange = async (newStatus: JobStatus) => {
    if (!job) return;
    if (newStatus === JobStatus.CLOSED && job.status !== JobStatus.CLOSED) {
      setShowArchiveModal(true);
      return;
    }
    try {
      const res = await fetch(`/api/jobs/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setJob((prev) => (prev ? { ...prev, status: newStatus } : null));
        setNotification({ type: "success", message: `Statut modifié en ${newStatus === "OPEN" ? "Ouvert" : "Brouillon"}.` });
      }
    } catch {
      setNotification({ type: "error", message: "Erreur lors de la modification du statut." });
    }
  };

  const handleAddCriterion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    try {
      setIsAddingCrit(true);
      const res = await fetch(`/api/jobs/${id}/criteria`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle.trim(),
          category: newCategory,
          importance: newImportance,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Erreur lors de l'ajout du critère.");
      }

      setNewTitle("");
      await fetchJob();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsAddingCrit(false);
    }
  };

  const handleDeleteCriterion = async (criterionId: string) => {
    if (!confirm("Voulez-vous vraiment supprimer ce critère ?")) return;

    try {
      const res = await fetch(`/api/jobs/${id}/criteria/${criterionId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        await fetchJob();
      }
    } catch {
      alert("Erreur lors de la suppression du critère.");
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 max-w-[1240px] mx-auto animate-pulse">
        <div className="h-4 w-40 bg-zen-line rounded-[2px]" />
        <div className="h-48 bg-zen-ink rounded-[2px] p-8" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 h-96 bg-white border border-zen-line rounded-[2px]" />
          <div className="lg:col-span-4 h-96 bg-white border border-zen-line rounded-[2px]" />
        </div>
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="max-w-md mx-auto my-16 rounded-[2px] border-l-4 border-l-zen-danger border border-zen-line bg-white p-8 text-center">
        <AlertCircle className="mx-auto h-8 w-8 text-zen-danger mb-3" />
        <h2 className="font-display text-sm font-bold uppercase tracking-wider text-zen-ink">
          Offre d&apos;emploi introuvable
        </h2>
        <p className="mt-2 text-xs text-zen-muted">{error || "Cette offre n'existe pas ou a été archivée."}</p>
        <Link
          href="/jobs"
          className="mt-6 inline-flex items-center gap-2 rounded-[2px] bg-zen-ink px-5 py-2.5 text-xs font-display font-bold uppercase tracking-wider text-white hover:bg-zen-ink-2 transition-colors"
        >
          <ArrowLeft className="h-4 w-4 text-zen-lime" />
          <span>Retour aux offres</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col animate-reveal">
      {/* Signature ZEN Full-Width Specification Hero Banner */}
      <section className="w-full bg-zen-ink text-white py-12 sm:py-16 border-b border-zen-ink-2 relative overflow-hidden">
        {/* Subtle background glow */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-zen-lime/5 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-[1360px] mx-auto px-6 sm:px-10 lg:px-12 space-y-6 relative z-10">
          {/* Breadcrumb Navigation & Reference Tag */}
          <div className="flex items-center justify-between pb-2">
            <Link
              href="/jobs"
              className="inline-flex items-center gap-2 font-display text-xs font-extrabold uppercase tracking-[0.06em] text-white/70 hover:text-zen-lime transition-colors group"
            >
              <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
              <span>Retour aux offres d&apos;emploi</span>
            </Link>

            <div className="flex items-center gap-2 text-[11px] font-display uppercase tracking-wider text-white/60">
              <span>Réf.</span>
              <span className="font-black text-zen-ink bg-zen-lime px-2 py-0.5 rounded-[2px]">
                {job.id.slice(0, 8)}
              </span>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-8">
            <div className="space-y-4 max-w-3xl">
              {/* Eyebrow with Lime Line */}
              <div className="flex items-center gap-3">
                <span className="w-10 h-[2px] bg-zen-lime inline-block" />
                <span className="font-display text-[11px] font-extrabold uppercase tracking-[0.14em] text-zen-lime">
                  02 · Spécification du poste & Critères
                </span>
              </div>

              {/* Job Title & Status */}
              <div className="flex flex-wrap items-center gap-4 pt-1">
                <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-[-0.04em] text-white">
                  {job.title}
                </h1>
                <span
                  className={`font-display text-[10px] px-3 py-1 rounded-[2px] uppercase font-extrabold tracking-wider ${
                    job.status === "OPEN"
                      ? "bg-zen-lime text-zen-ink"
                      : job.status === "DRAFT"
                      ? "bg-amber-400 text-zen-ink"
                      : "bg-white/10 text-white/70 border border-white/20"
                  }`}
                >
                  {job.status === "OPEN" ? "Poste ouvert" : job.status === "DRAFT" ? "Brouillon" : "Clôturé"}
                </span>
              </div>

              {/* Metadata telemetry line */}
              <div className="flex flex-wrap items-center gap-6 font-display text-xs text-white/80 pt-2">
                <div className="flex items-center gap-1.5 text-zen-lime">
                  <Building className="h-3.5 w-3.5" />
                  <span className="font-bold text-white">{job.department}</span>
                </div>
                <div className="flex items-center gap-1.5 text-white/70">
                  <MapPin className="h-3.5 w-3.5 text-zen-lime" />
                  <span>{job.location}</span>
                </div>
                <div className="text-white/60 text-[11px]">
                  Créé le {new Date(job.createdAt).toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" })}
                </div>
              </div>

              {/* Job Description */}
              <p className="text-sm text-white/75 font-sans leading-relaxed pt-3 border-t border-white/10 max-w-2xl">
                {job.description}
              </p>
            </div>

            {/* Status Switcher & Management Actions Panel */}
            <div className="bg-zen-ink-2/95 border border-white/12 p-5 rounded-[2px] space-y-4 self-start lg:min-w-[280px] shadow-sm">
              <div className="space-y-2">
                <span className="font-display text-[10px] uppercase text-white/60 font-extrabold tracking-[0.1em] block">
                  Gouvernance du statut :
                </span>
                <div className="flex gap-1.5">
                  {[JobStatus.OPEN, JobStatus.DRAFT, JobStatus.CLOSED].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => handleStatusChange(st)}
                      className={`flex-1 px-3 py-2 text-[10px] font-display font-extrabold uppercase tracking-wider rounded-[2px] transition-all ${
                        job.status === st
                          ? "bg-zen-lime text-zen-ink shadow-sm"
                          : "bg-white/5 border border-white/10 text-white/70 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      {st === "OPEN" ? "Ouvert" : st === "DRAFT" ? "Brouillon" : "Fermé"}
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-white/50 font-sans leading-tight pt-1">
                  {job.status === "OPEN"
                    ? "L'offre accepte les candidatures et déclenche l'évaluation factuelle."
                    : job.status === "DRAFT"
                    ? "Poste en cours de rédaction préliminaire."
                    : "Poste archivé / clôturé. Aucune nouvelle candidature acceptée."}
                </p>
              </div>

              {/* Action Buttons Toolbar */}
              <div className="pt-3 border-t border-white/10 flex flex-col gap-2">
                <span className="font-display text-[10px] uppercase text-white/60 font-extrabold tracking-[0.1em] block">
                  Actions de gestion :
                </span>

                <button
                  type="button"
                  onClick={openEditModal}
                  className="btn-press flex items-center justify-center gap-2 w-full py-2 px-3 rounded-[2px] bg-white/10 text-white hover:bg-white/20 border border-white/15 font-display text-xs font-bold uppercase tracking-wider transition-all"
                >
                  <Edit3 className="h-3.5 w-3.5 text-zen-lime" />
                  <span>Modifier l&apos;offre</span>
                </button>

                {job.status !== JobStatus.CLOSED && (
                  <button
                    type="button"
                    onClick={() => setShowArchiveModal(true)}
                    className="btn-press flex items-center justify-center gap-2 w-full py-2 px-3 rounded-[2px] bg-white/5 text-white/80 hover:bg-white/10 border border-white/10 font-display text-xs font-bold uppercase tracking-wider transition-all"
                  >
                    <Archive className="h-3.5 w-3.5 text-amber-300" />
                    <span>Archiver le poste</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setDeleteError(null);
                    setShowDeleteModal(true);
                  }}
                  className="btn-press flex items-center justify-center gap-2 w-full py-2 px-3 rounded-[2px] bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 border border-rose-500/30 font-display text-xs font-bold uppercase tracking-wider transition-all"
                >
                  <Trash2 className="h-3.5 w-3.5 text-rose-400" />
                  <span>Supprimer le poste</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Floating Notification Toast */}
      {notification && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-[2px] shadow-lg border animate-reveal bg-zen-ink text-white border-zen-lime">
          {notification.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 text-zen-lime" />
          ) : (
            <AlertCircle className="h-4 w-4 text-rose-400" />
          )}
          <span className="font-sans text-xs font-medium">{notification.message}</span>
        </div>
      )}

      {/* Main Grid: Criteria Specification (8 cols) + Enrolled Candidates (4 cols) */}
      <section className="w-full bg-zen-paper py-10 lg:py-14">
        <div className="max-w-[1360px] mx-auto px-6 sm:px-10 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Criteria Management */}
        <div className="lg:col-span-8 space-y-6">
          {/* Section Heading */}
          <div className="flex items-center justify-between pb-3 border-b border-zen-line">
            <div className="flex items-center gap-3">
              <span className="font-display text-xs font-black text-zen-lime-dark">01</span>
              <h2 className="font-display text-base font-extrabold uppercase tracking-[-0.02em] text-zen-ink">
                Critères d&apos;évaluation factuels ({job.criteria.length})
              </h2>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-display font-bold uppercase tracking-wider text-zen-forest bg-zen-forest/10 px-2.5 py-1 rounded-[2px]">
              <Sparkles className="h-3 w-3 text-zen-forest" />
              <span>Analysés par Gemini 3.5 Flash Lite</span>
            </div>
          </div>

          {/* Finder-Card Style: Add Criterion Form with 5px Lime Bar */}
          <div className="relative rounded-[2px] border border-zen-line bg-white shadow-sm overflow-hidden before:absolute before:top-0 before:bottom-0 before:left-0 before:w-[5px] before:bg-zen-lime">
            <div className="p-6 pl-8 space-y-4">
              <div className="space-y-1">
                <span className="font-display text-[10px] font-extrabold uppercase tracking-[0.14em] text-zen-lime-dark block">
                  Configuration de critère
                </span>
                <h3 className="font-display text-sm font-extrabold uppercase tracking-tight text-zen-ink">
                  Ajouter un critère d&apos;évaluation factuel
                </h3>
              </div>

              <form onSubmit={handleAddCriterion} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-6">
                    <label className="font-display text-[10px] font-extrabold uppercase tracking-wider text-zen-muted block mb-1">
                      Intitulé du critère
                    </label>
                    <input
                      type="text"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="Ex: Expérience avec Next.js App Router..."
                      className="w-full h-10 rounded-[2px] border border-zen-line bg-zen-paper px-3 font-sans text-xs text-zen-ink placeholder:text-zen-muted/60 focus:border-zen-ink focus:bg-white focus:outline-none transition-colors"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label className="font-display text-[10px] font-extrabold uppercase tracking-wider text-zen-muted block mb-1">
                      Catégorie
                    </label>
                    <ZenSelect
                      value={newCategory}
                      onChange={(val) => setNewCategory(val as CriterionCategory)}
                      options={CATEGORY_OPTIONS}
                      variant="paper"
                      size="md"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label className="font-display text-[10px] font-extrabold uppercase tracking-wider text-zen-muted block mb-1">
                      Niveau
                    </label>
                    <ZenSelect
                      value={newImportance}
                      onChange={(val) => setNewImportance(val as CriterionImportance)}
                      options={IMPORTANCE_OPTIONS}
                      variant="paper"
                      size="md"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <p className="text-[11px] text-zen-muted font-sans italic">
                    Chaque critère sera audité avec citation exacte et explications factuelles.
                  </p>
                  <button
                    type="submit"
                    disabled={isAddingCrit || !newTitle.trim()}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[2px] bg-zen-lime text-zen-ink font-display text-xs font-extrabold uppercase tracking-wider hover:bg-zen-lime-hover disabled:opacity-40 transition-colors shadow-sm"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{isAddingCrit ? "Ajout en cours..." : "Ajouter le critère"}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Criteria List */}
          <div className="space-y-3">
            {job.criteria.length === 0 ? (
              <div className="p-8 rounded-[2px] border border-dashed border-zen-line bg-white text-center">
                <p className="font-sans text-xs text-zen-muted">
                  Aucun critère n&apos;a été configuré pour ce poste. Utilisez le formulaire ci-dessus pour définir les critères requis.
                </p>
              </div>
            ) : (
              <div className="border-t border-l border-zen-line">
                {job.criteria.map((c, idx) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between p-4 bg-white border-r border-b border-zen-line hover:bg-zen-paper/60 transition-colors"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <span className="font-display font-extrabold text-xs text-zen-lime-dark w-6">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display font-bold text-sm text-zen-ink">
                            {c.title}
                          </span>
                          <span className="text-[10px] font-display font-extrabold uppercase px-2 py-0.5 rounded-[2px] bg-zen-paper border border-zen-line text-zen-muted">
                            {c.category}
                          </span>
                          <span
                            className={`text-[10px] font-display font-extrabold uppercase px-2 py-0.5 rounded-[2px] ${
                              c.importance === "REQUIRED"
                                ? "bg-zen-ink text-zen-lime"
                                : "bg-zen-callout text-zen-ink-2 border border-zen-lime-dark/30"
                            }`}
                          >
                            {c.importance === "REQUIRED" ? "Requis" : "Optionnel"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteCriterion(c.id)}
                      className="p-1.5 text-zen-muted hover:text-zen-danger hover:bg-zen-danger-soft rounded-[2px] transition-colors"
                      title="Supprimer le critère"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Enrolled Candidates */}
        <div className="lg:col-span-4 space-y-6">
          {/* Section Heading */}
          <div className="flex items-center justify-between pb-3 border-b border-zen-line">
            <div className="flex items-center gap-3">
              <span className="font-display text-xs font-black text-zen-lime-dark">02</span>
              <h3 className="font-display text-base font-extrabold uppercase tracking-[-0.02em] text-zen-ink">
                Candidats associés ({job.candidates.length})
              </h3>
            </div>
            <Users className="h-4 w-4 text-zen-muted" />
          </div>

          <div className="rounded-[2px] border border-zen-line bg-white shadow-sm overflow-hidden">
            {job.candidates.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <Users className="h-6 w-6 text-zen-muted mx-auto opacity-40" />
                <p className="font-sans text-xs text-zen-muted">
                  Aucun candidat n&apos;est actuellement assigné à ce poste.
                </p>
                <Link
                  href="/candidates"
                  className="inline-block pt-2 font-display text-[11px] font-extrabold uppercase tracking-wider text-zen-ink hover:text-zen-forest hover:underline"
                >
                  Téléverser un CV →
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-zen-line">
                {job.candidates.map((cand) => {
                  const initials = cand.fullName
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase();

                  return (
                    <div
                      key={cand.id}
                      className="p-4 hover:bg-zen-paper/60 transition-colors space-y-2"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="h-7 w-7 shrink-0 rounded-[2px] bg-zen-ink text-zen-lime flex items-center justify-center font-display font-black text-[11px] border border-zen-ink">
                            {initials}
                          </div>
                          <Link
                            href={`/candidates/${cand.id}`}
                            className="font-display font-bold text-xs text-zen-ink hover:text-zen-forest truncate"
                          >
                            {cand.fullName}
                          </Link>
                        </div>
                        <PipelineStatusBadge status={cand.pipelineStatus} size="sm" />
                      </div>

                      <div className="flex items-center justify-between text-[11px] font-sans text-zen-muted pt-1">
                        <span className="truncate max-w-[180px]">{cand.email}</span>
                        <Link
                          href={`/candidates/${cand.id}`}
                          className="inline-flex items-center gap-1 font-display text-[10px] font-extrabold uppercase tracking-wider text-zen-ink hover:text-zen-forest shrink-0"
                        >
                          <span>Dossier</span>
                          <ArrowRight className="h-2.5 w-2.5" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* MODAL: MODIFIER LE POSTE                                                 */}
      {/* ========================================================================= */}
      {showEditModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zen-ink/75 backdrop-blur-xs animate-reveal"
        >
          <div className="relative w-full max-w-xl rounded-[2px] border border-zen-line bg-white p-6 sm:p-7 shadow-2xl space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-zen-line">
              <div className="space-y-1">
                <span className="font-display text-[10px] font-extrabold uppercase tracking-widest text-zen-lime-dark block">
                  ÉDITION · OFFRE D&apos;EMPLOI
                </span>
                <h3 className="font-display text-lg font-extrabold text-zen-ink m-0">
                  Modifier les détails du poste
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

            {editError && (
              <div className="p-3.5 rounded-[2px] border border-zen-danger bg-zen-danger-soft text-zen-danger text-xs font-sans flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span className="font-medium">{editError}</span>
              </div>
            )}

            <form onSubmit={handleEditJobSubmit} className="space-y-4 font-sans text-xs">
              <div className="space-y-1.5">
                <label className="block font-display text-xs uppercase font-bold text-zen-muted">
                  Intitulé du poste *
                </label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full h-11 rounded-[2px] border border-zen-line bg-white px-3 font-display text-xs text-zen-ink font-bold focus:border-zen-ink focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block font-display text-xs uppercase font-bold text-zen-muted">
                    Département *
                  </label>
                  <input
                    type="text"
                    required
                    value={editDepartment}
                    onChange={(e) => setEditDepartment(e.target.value)}
                    className="w-full h-11 rounded-[2px] border border-zen-line bg-white px-3 font-sans text-xs text-zen-ink focus:border-zen-ink focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block font-display text-xs uppercase font-bold text-zen-muted">
                    Localisation *
                  </label>
                  <input
                    type="text"
                    required
                    value={editLocation}
                    onChange={(e) => setEditLocation(e.target.value)}
                    className="w-full h-11 rounded-[2px] border border-zen-line bg-white px-3 font-sans text-xs text-zen-ink focus:border-zen-ink focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block font-display text-xs uppercase font-bold text-zen-muted">
                  Description détaillée du rôle * (min 10 caractères)
                </label>
                <textarea
                  rows={4}
                  required
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full rounded-[2px] border border-zen-line bg-white p-3 font-sans text-xs text-zen-ink focus:border-zen-ink focus:outline-none leading-relaxed"
                />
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
                  disabled={isSavingEdit}
                  className="btn-press inline-flex items-center gap-2 px-5 py-2 rounded-[2px] bg-zen-lime text-zen-ink font-display text-xs font-extrabold uppercase tracking-wider hover:bg-zen-lime-hover disabled:opacity-50"
                >
                  {isSavingEdit && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{isSavingEdit ? "Enregistrement..." : "Enregistrer les modifications"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: CONFIRMER L'ARCHIVAGE DU POSTE                                     */}
      {/* ========================================================================= */}
      {showArchiveModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zen-ink/75 backdrop-blur-xs animate-reveal"
        >
          <div className="relative w-full max-w-md rounded-[2px] border border-zen-line bg-white p-6 sm:p-7 shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-zen-line">
              <div className="space-y-1">
                <span className="font-display text-[10px] font-extrabold uppercase tracking-widest text-amber-600 block">
                  GOUVERNANCE DU STATUT
                </span>
                <h3 className="font-display text-base font-extrabold text-zen-ink m-0">
                  Confirmer l&apos;archivage du poste
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowArchiveModal(false)}
                className="rounded-[2px] p-1.5 text-zen-muted hover:text-zen-ink hover:bg-zen-paper transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {archiveError && (
              <div className="p-3 rounded-[2px] border border-zen-danger bg-zen-danger-soft text-zen-danger text-xs font-sans">
                {archiveError}
              </div>
            )}

            <div className="p-4 rounded-[2px] bg-amber-500/10 border border-amber-500/20 text-amber-900 space-y-2">
              <p className="font-sans text-xs leading-relaxed m-0">
                Le poste passera au statut <strong>Clôturé (CLOSED)</strong>.
              </p>
              <ul className="font-sans text-[11px] list-disc list-inside space-y-1 text-amber-800/90">
                <li>Toutes les candidatures et critères actuels sont intégralement préservés.</li>
                <li>Le poste n&apos;acceptera plus de nouvelles candidatures.</li>
                <li>L&apos;événement d&apos;audit <strong>JOB_ARCHIVED</strong> sera consigné.</li>
              </ul>
            </div>

            <div className="pt-3 border-t border-zen-line flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowArchiveModal(false)}
                className="btn-press px-4 py-2 rounded-[2px] border border-zen-line bg-white text-zen-muted hover:text-zen-ink font-display text-xs font-bold uppercase tracking-wider"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleConfirmArchive}
                disabled={isArchiving}
                className="btn-press inline-flex items-center gap-2 px-5 py-2 rounded-[2px] bg-amber-500 text-white font-display text-xs font-extrabold uppercase tracking-wider hover:bg-amber-600 disabled:opacity-50"
              >
                {isArchiving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{isArchiving ? "Archivage..." : "Confirmer l'archivage"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: SUPPRESSION DU POSTE (AVEC CONTRÔLE DE SÉCURITÉ RELATIONNELLE)      */}
      {/* ========================================================================= */}
      {showDeleteModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zen-ink/75 backdrop-blur-xs animate-reveal"
        >
          <div className="relative w-full max-w-md rounded-[2px] border border-zen-line bg-white p-6 sm:p-7 shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-zen-line">
              <div className="space-y-1">
                <span className="font-display text-[10px] font-extrabold uppercase tracking-widest text-rose-600 block">
                  ACTION DESTRUCTIVE · INTÉGRITÉ RÉFÉRENTIELLE
                </span>
                <h3 className="font-display text-base font-extrabold text-zen-ink m-0">
                  Suppression du poste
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

            {deleteError && (
              <div className="p-3 rounded-[2px] border border-zen-danger bg-zen-danger-soft text-zen-danger text-xs font-sans">
                {deleteError}
              </div>
            )}

            {job.candidates.length > 0 ? (
              /* Scenario 1: Deletion BLOCKED because candidates are enrolled */
              <div className="space-y-4">
                <div className="p-4 rounded-[2px] bg-rose-50 border border-rose-200 text-rose-900 space-y-2.5">
                  <div className="flex items-center gap-2 text-rose-700 font-display text-xs font-extrabold uppercase tracking-wider">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>Suppression physique bloquée</span>
                  </div>
                  <p className="font-sans text-xs leading-relaxed m-0 text-rose-800">
                    Ce poste est associé à <strong>{job.candidates.length} candidat(s)</strong>. Supprimer ce poste détruirait le contexte de recrutement et les évaluations de critères associées.
                  </p>
                  <p className="font-sans text-[11px] leading-relaxed m-0 text-rose-700 font-medium">
                    Conformément aux règles d&apos;intégrité du domaine, vous devez <strong>archiver</strong> le poste plutôt que de le supprimer.
                  </p>
                </div>

                <div className="pt-2 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowDeleteModal(false)}
                    className="btn-press px-4 py-2 rounded-[2px] border border-zen-line bg-white text-zen-muted hover:text-zen-ink font-display text-xs font-bold uppercase tracking-wider"
                  >
                    Fermer
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowDeleteModal(false);
                      setShowArchiveModal(true);
                    }}
                    className="btn-press inline-flex items-center gap-2 px-4 py-2 rounded-[2px] bg-amber-500 text-white font-display text-xs font-extrabold uppercase tracking-wider hover:bg-amber-600"
                  >
                    <Archive className="h-3.5 w-3.5" />
                    <span>Archiver le poste à la place</span>
                  </button>
                </div>
              </div>
            ) : (
              /* Scenario 2: 0 candidates -> Safe deletion permitted */
              <div className="space-y-4">
                <div className="p-4 rounded-[2px] bg-rose-50 border border-rose-200 text-rose-900 space-y-2">
                  <p className="font-sans text-xs leading-relaxed m-0">
                    Êtes-vous certain de vouloir supprimer définitivement le poste <strong>« {job.title} »</strong> ?
                  </p>
                  <p className="font-sans text-[11px] leading-relaxed m-0 text-rose-700">
                    Ce poste ne contient aucun candidat. Les {job.criteria.length} critères associés seront également supprimés et l&apos;événement <strong>JOB_DELETED</strong> sera consigné. Cette action est irréversible.
                  </p>
                </div>

                <div className="pt-2 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowDeleteModal(false)}
                    className="btn-press px-4 py-2 rounded-[2px] border border-zen-line bg-white text-zen-muted hover:text-zen-ink font-display text-xs font-bold uppercase tracking-wider"
                  >
                    Annuler
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmDelete}
                    disabled={isDeleting}
                    className="btn-press inline-flex items-center gap-2 px-5 py-2 rounded-[2px] bg-rose-600 text-white font-display text-xs font-extrabold uppercase tracking-wider hover:bg-rose-700 disabled:opacity-50"
                  >
                    {isDeleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>{isDeleting ? "Suppression..." : "Supprimer définitivement"}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
