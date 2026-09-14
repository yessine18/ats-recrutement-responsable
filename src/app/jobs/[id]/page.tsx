"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Briefcase,
  ArrowLeft,
  Plus,
  Trash2,
  Users,
  Layers,
  MapPin,
  Building,
  CheckCircle,
  Clock,
  Archive,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";
import { JobDetail } from "@/types/job";
import { CriterionCategory, CriterionImportance, JobStatus } from "@prisma/client";

export default function JobDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [job, setJob] = useState<JobDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  const handleStatusChange = async (newStatus: JobStatus) => {
    if (!job) return;
    try {
      const res = await fetch(`/api/jobs/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setJob((prev) => (prev ? { ...prev, status: newStatus } : null));
      }
    } catch {
      // Ignore or notify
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
      <div className="space-y-6 animate-pulse max-w-6xl mx-auto">
        <div className="h-6 w-32 bg-slate-200 rounded"></div>
        <div className="h-28 bg-white border border-slate-200 rounded-2xl p-6"></div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-96 bg-white border border-slate-200 rounded-2xl"></div>
          <div className="h-96 bg-white border border-slate-200 rounded-2xl"></div>
        </div>
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="max-w-md mx-auto my-12 rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm">
        <AlertCircle className="mx-auto h-10 w-10 text-rose-500 mb-3" />
        <h2 className="text-base font-semibold text-slate-900">Offre d&apos;emploi introuvable</h2>
        <p className="mt-1 text-sm text-slate-500">{error || "Cette offre n'existe pas ou a été supprimée."}</p>
        <Link
          href="/jobs"
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour aux offres
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-fadeIn pb-12">
      {/* Navigation Breadcrumb */}
      <div>
        <Link
          href="/jobs"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour à la liste des offres
        </Link>
      </div>

      {/* Main Job Header Banner */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">{job.title}</h1>
              {job.status === JobStatus.OPEN && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
                  <CheckCircle className="h-3.5 w-3.5" />
                  Ouvert
                </span>
              )}
              {job.status === JobStatus.DRAFT && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 border border-amber-200">
                  <Clock className="h-3.5 w-3.5" />
                  Brouillon
                </span>
              )}
              {job.status === JobStatus.CLOSED && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 border border-slate-200">
                  <Archive className="h-3.5 w-3.5" />
                  Clôturé
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4 mt-2 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Building className="h-3.5 w-3.5 text-slate-400" />
                {job.department}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-slate-400" />
                {job.location}
              </span>
              <span>• Créé le {new Date(job.createdAt).toLocaleDateString("fr-FR")}</span>
            </div>
          </div>

          {/* Quick Status Toggle */}
          <div className="flex items-center gap-2">
            <label htmlFor="changeStatus" className="text-xs font-medium text-slate-500">
              Statut :
            </label>
            <select
              id="changeStatus"
              value={job.status}
              onChange={(e) => handleStatusChange(e.target.value as JobStatus)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-sm focus:border-slate-900 focus:outline-none"
            >
              <option value={JobStatus.OPEN}>Ouvert (Actif)</option>
              <option value={JobStatus.DRAFT}>Brouillon</option>
              <option value={JobStatus.CLOSED}>Clôturé</option>
            </select>
          </div>
        </div>
      </div>

      {/* Two-Column Workspace Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (Job Description & Criteria) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Description Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">Missions & Description</h2>
            <div className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
              {job.description}
            </div>
          </div>

          {/* Criteria Management Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <Layers className="h-5 w-5 text-indigo-600" />
                  Critères d&apos;Évaluation Factuels ({job.criteria.length})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Référentiel utilisé par Gemini 3.5 Flash Lite pour identifier les preuves explicites dans les CVs.
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                <ShieldCheck className="h-3.5 w-3.5 text-slate-500" />
                Zéro pondération
              </span>
            </div>

            {/* Criteria List */}
            <div className="space-y-3">
              {job.criteria.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
                  Aucun critère d&apos;évaluation défini. Ajoutez vos compétences exigées ci-dessous.
                </div>
              ) : (
                job.criteria.map((crit, idx) => (
                  <div
                    key={crit.id}
                    className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-700">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900">{crit.title}</div>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="inline-flex items-center rounded-md bg-white border border-slate-200 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                            {crit.category}
                          </span>
                          <span
                            className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                              crit.importance === CriterionImportance.REQUIRED
                                ? "bg-rose-50 text-rose-700 border border-rose-200"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {crit.importance === CriterionImportance.REQUIRED ? "Requis" : "Préféré"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteCriterion(crit.id)}
                      title="Supprimer le critère"
                      className="text-slate-400 hover:text-rose-600 p-1.5 rounded-md hover:bg-white transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Add Criterion Inline Form */}
            <form onSubmit={handleAddCriterion} className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                <Plus className="h-3.5 w-3.5" />
                Ajouter un critère d&apos;évaluation
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <div className="sm:col-span-6">
                  <input
                    type="text"
                    required
                    placeholder="Ex: Expérience avec les LLMs et Prompt Engineering..."
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-3">
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as CriterionCategory)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:border-slate-900 focus:outline-none"
                  >
                    <option value={CriterionCategory.TECHNICAL_SKILL}>Compétence Technique</option>
                    <option value={CriterionCategory.ARCHITECTURE}>Architecture</option>
                    <option value={CriterionCategory.AUTOMATION}>Automatisation</option>
                    <option value={CriterionCategory.EXPERIENCE}>Expérience</option>
                    <option value={CriterionCategory.LANGUAGE}>Langue</option>
                  </select>
                </div>

                <div className="sm:col-span-3 flex gap-2">
                  <select
                    value={newImportance}
                    onChange={(e) => setNewImportance(e.target.value as CriterionImportance)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:border-slate-900 focus:outline-none"
                  >
                    <option value={CriterionImportance.REQUIRED}>Requis</option>
                    <option value={CriterionImportance.PREFERRED}>Préféré</option>
                  </select>

                  <button
                    type="submit"
                    disabled={isAddingCrit}
                    className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 transition-colors shrink-0"
                  >
                    {isAddingCrit ? "..." : "Ajouter"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>

        {/* Right Column (Associated Candidates) */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-indigo-600" />
                <h2 className="text-base font-semibold text-slate-900">
                  Candidats Associés ({job.candidates.length})
                </h2>
              </div>
            </div>

            {job.candidates.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500 space-y-2">
                <p>Aucun candidat n&apos;est encore rattaché à cette offre.</p>
                <p className="text-[11px] text-slate-400">
                  Ouvrez un dossier candidat depuis la page Candidats et assignez-le à cette offre pour lancer l&apos;évaluation des critères.
                </p>
                <Link
                  href="/candidates"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800 pt-2"
                >
                  Voir les candidats
                  <ExternalLink className="h-3 w-3" />
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {job.candidates.map((cand) => (
                  <div key={cand.id} className="py-3 flex items-center justify-between gap-3 group">
                    <div className="min-w-0">
                      <Link
                        href={`/candidates/${cand.id}`}
                        className="text-sm font-semibold text-slate-900 hover:text-indigo-600 transition-colors truncate block"
                      >
                        {cand.fullName}
                      </Link>
                      <div className="text-xs text-slate-500 truncate">{cand.email}</div>
                    </div>

                    <Link
                      href={`/candidates/${cand.id}`}
                      className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                    >
                      Dossier
                      <ExternalLink className="h-3 w-3 text-slate-400" />
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Responsible AI Notice */}
          <div className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-5 space-y-2 text-xs text-indigo-900">
            <div className="font-semibold flex items-center gap-1.5 text-indigo-950">
              <ShieldCheck className="h-4 w-4 text-indigo-600 shrink-0" />
              Charte d&apos;Évaluation Responsable
            </div>
            <p className="text-indigo-800/90 leading-relaxed">
              L&apos;IA compare les compétences exigées exclusivement face aux faits déclarés dans le CV. Elle ne calcule aucun score d&apos;élimination et ne classe pas les candidats. Le recruteur conserve l&apos;entière responsabilité de la décision.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
