"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Briefcase,
  ArrowLeft,
  Plus,
  Trash2,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  Layers,
} from "lucide-react";
import { CriterionCategory, CriterionImportance, JobStatus } from "@prisma/client";

interface CriterionDraft {
  id: string;
  title: string;
  category: CriterionCategory;
  importance: CriterionImportance;
}

export default function NewJobPage() {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [department, setDepartment] = useState("");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<JobStatus>(JobStatus.OPEN);

  // Criteria Builder state
  const [criteria, setCriteria] = useState<CriterionDraft[]>([
    {
      id: "1",
      title: "Expérience développement C# / ASP.NET Core",
      category: CriterionCategory.TECHNICAL_SKILL,
      importance: CriterionImportance.REQUIRED,
    },
    {
      id: "2",
      title: "Conception d'APIs REST et architecture modulaire",
      category: CriterionCategory.ARCHITECTURE,
      importance: CriterionImportance.REQUIRED,
    },
    {
      id: "3",
      title: "Maîtrise de l'anglais professionnel",
      category: CriterionCategory.LANGUAGE,
      importance: CriterionImportance.PREFERRED,
    },
  ]);

  const [newCritTitle, setNewCritTitle] = useState("");
  const [newCritCategory, setNewCritCategory] = useState<CriterionCategory>(CriterionCategory.TECHNICAL_SKILL);
  const [newCritImportance, setNewCritImportance] = useState<CriterionImportance>(CriterionImportance.REQUIRED);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAddCriterion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCritTitle.trim()) return;

    setCriteria([
      ...criteria,
      {
        id: Math.random().toString(36).substring(2, 9),
        title: newCritTitle.trim(),
        category: newCritCategory,
        importance: newCritImportance,
      },
    ]);

    setNewCritTitle("");
  };

  const handleRemoveCriterion = (id: string) => {
    setCriteria(criteria.filter((c) => c.id !== id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim() || !department.trim() || !location.trim() || !description.trim()) {
      setError("Veuillez remplir tous les champs obligatoires du poste.");
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          department: department.trim(),
          location: location.trim(),
          description: description.trim(),
          status,
          criteria: criteria.map((c) => ({
            title: c.title,
            category: c.category,
            importance: c.importance,
          })),
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Erreur lors de la création du poste.");
      }

      router.push(`/jobs/${data.data.id}`);
    } catch (err: any) {
      setError(err.message || "Impossible d'enregistrer l'offre.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fadeIn pb-12">
      {/* Back Link */}
      <div>
        <Link
          href="/jobs"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour aux offres
        </Link>
      </div>

      {/* Page Header */}
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
          <Briefcase className="h-6 w-6 text-slate-700" />
          Nouvelle Offre de Recrutement
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Définissez l&apos;intitulé du poste et les critères d&apos;évaluation factuels qui guideront l&apos;analyse éthique des candidatures.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 flex items-start gap-3 text-rose-800">
          <AlertCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="text-sm font-medium">{error}</div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Section 1: Informations Générales */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-slate-900">1. Informations Générales du Poste</h2>
            <p className="text-xs text-slate-500 mt-0.5">Détails administratifs et organisationnels du recrutement.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="title" className="block text-xs font-semibold text-slate-700">
                Intitulé du poste <span className="text-rose-500">*</span>
              </label>
              <input
                id="title"
                type="text"
                required
                placeholder="Ex: Ingénieur Fullstack IA / Python"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="department" className="block text-xs font-semibold text-slate-700">
                Département / Équipe <span className="text-rose-500">*</span>
              </label>
              <input
                id="department"
                type="text"
                required
                placeholder="Ex: R&D / Ingénierie"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="location" className="block text-xs font-semibold text-slate-700">
                Localisation <span className="text-rose-500">*</span>
              </label>
              <input
                id="location"
                type="text"
                required
                placeholder="Ex: Paris (Hybride) ou Télétravail"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="status" className="block text-xs font-semibold text-slate-700">
                Statut de publication
              </label>
              <select
                id="status"
                value={status}
                onChange={(e) => setStatus(e.target.value as JobStatus)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
              >
                <option value={JobStatus.OPEN}>Ouvert aux candidatures (Actif)</option>
                <option value={JobStatus.DRAFT}>Brouillon (Non visible)</option>
                <option value={JobStatus.CLOSED}>Clôturé</option>
              </select>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="description" className="block text-xs font-semibold text-slate-700">
                Description du poste & Missions <span className="text-rose-500">*</span>
              </label>
              <textarea
                id="description"
                required
                rows={4}
                placeholder="Décrivez les objectifs du rôle, les missions clés et l'environnement technique..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Critères d'Évaluation Factuels */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                <Layers className="h-5 w-5 text-indigo-600" />
                2. Critères d&apos;Évaluation Factuels
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Chaque critère sera évalué indépendamment par l&apos;IA (Preuve trouvée, Flou, ou Non mentionné) sans score global.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 border border-indigo-100">
              <ShieldCheck className="h-3.5 w-3.5" />
              Zéro score algorithmique
            </span>
          </div>

          {/* Existing criteria list */}
          <div className="space-y-2.5">
            {criteria.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                Aucun critère défini pour le moment. Ajoutez au moins un critère ci-dessous.
              </div>
            ) : (
              criteria.map((crit, idx) => (
                <div
                  key={crit.id}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-700">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 truncate">{crit.title}</div>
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
                          {crit.importance === CriterionImportance.REQUIRED ? "Exigé (Required)" : "Apprécié (Preferred)"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoveCriterion(crit.id)}
                    aria-label="Supprimer le critère"
                    className="text-slate-400 hover:text-rose-600 p-1 rounded-md transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Add new criterion sub-form */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
              <Plus className="h-3.5 w-3.5" />
              Ajouter un nouveau critère
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-6">
                <input
                  type="text"
                  placeholder="Intitulé du critère (ex: Expérience pratique de Docker...)"
                  value={newCritTitle}
                  onChange={(e) => setNewCritTitle(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-3">
                <select
                  value={newCritCategory}
                  onChange={(e) => setNewCritCategory(e.target.value as CriterionCategory)}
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
                  value={newCritImportance}
                  onChange={(e) => setNewCritImportance(e.target.value as CriterionImportance)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:border-slate-900 focus:outline-none"
                >
                  <option value={CriterionImportance.REQUIRED}>Requis</option>
                  <option value={CriterionImportance.PREFERRED}>Préféré</option>
                </select>

                <button
                  type="button"
                  onClick={handleAddCriterion}
                  className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors shrink-0"
                >
                  Ajouter
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
          <Link
            href="/jobs"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Annuler
          </Link>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 disabled:opacity-50 transition-colors"
          >
            {isSubmitting ? (
              <>
                <span className="h-4 w-4 rounded-full border-2 border-white/20 border-t-white animate-spin"></span>
                Création en cours...
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Enregistrer l&apos;offre
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
