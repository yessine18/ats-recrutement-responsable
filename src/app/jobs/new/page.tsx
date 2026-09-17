"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Plus,
  Trash2,
  AlertCircle,
  Cpu,
} from "lucide-react";
import { CriterionCategory, CriterionImportance, JobStatus } from "@prisma/client";
import { ZenSelect } from "@/components/ui/zen-select";

const CATEGORY_OPTIONS = [
  { value: CriterionCategory.TECHNICAL_SKILL, label: "Compétence Technique", description: "Outils, langages, stacks" },
  { value: CriterionCategory.EXPERIENCE, label: "Expérience Métier", description: "Années d'expérience, réalisations" },
  { value: CriterionCategory.LANGUAGE, label: "Langue", description: "Niveau de langue" },
  { value: CriterionCategory.ARCHITECTURE, label: "Architecture", description: "Patterns & conception logicielle" },
  { value: CriterionCategory.AUTOMATION, label: "Automatisation", description: "Pipelines, agents, CI/CD" },
];

const IMPORTANCE_OPTIONS = [
  { value: CriterionImportance.REQUIRED, label: "Required (Exigé)", badge: "EXIGÉ" },
  { value: CriterionImportance.PREFERRED, label: "Preferred (Souhaité)", badge: "ATOUT" },
];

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
      setError(err.message || "Erreur inattendue.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-[1100px] mx-auto px-6 sm:px-10 py-10 lg:py-14 space-y-8 animate-reveal">
      {/* Back Link */}
      <Link
        href="/jobs"
        className="inline-flex items-center gap-2 font-display text-xs text-zen-muted hover:text-zen-ink uppercase tracking-wider font-bold transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Retour aux offres d&apos;emploi</span>
      </Link>

      {/* Header matching ZEN site */}
      <div className="pb-6 border-b border-zen-line space-y-2">
        <div className="flex items-center gap-2">
          <span className="font-display text-xs font-extrabold text-zen-lime-dark">02 / SPÉCIFICATION</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-display font-extrabold tracking-tight text-zen-ink m-0">
          Nouvelle Offre d&apos;Emploi & Critères
        </h1>
        <p className="text-sm text-zen-muted font-sans m-0">
          Configurez l&apos;offre et ses critères d&apos;évaluation factuels pour l&apos;analyse responsable des candidatures.
        </p>
      </div>

      {error && (
        <div className="rounded-[2px] border border-zen-danger bg-zen-danger-soft p-4 font-display text-xs text-zen-danger font-bold flex items-center gap-2.5">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Section 1: General Info */}
        <div className="relative bg-white border border-zen-line p-6 sm:p-8 before:content-[''] before:absolute before:w-[5px] before:top-[-1px] before:bottom-[-1px] before:left-[-1px] before:bg-zen-lime space-y-6">
          <div className="pb-3 border-b border-zen-line font-display text-xs font-bold text-zen-ink uppercase tracking-wider">
            01 / Informations Générales du Poste
          </div>

          <div className="space-y-5">
            <div className="space-y-2">
              <label className="text-xs uppercase font-display font-bold text-zen-muted block">
                Intitulé du poste *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex : Senior Fullstack Engineer — Cloud & AI"
                className="w-full h-12 rounded-[2px] border border-zen-line bg-white px-3.5 font-display text-sm font-bold text-zen-ink focus:border-zen-ink focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-2">
                <label className="text-xs uppercase font-display font-bold text-zen-muted block">
                  Département / Pôle *
                </label>
                <input
                  type="text"
                  required
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="Ex : Ingénierie Produit"
                  className="w-full h-12 rounded-[2px] border border-zen-line bg-white px-3.5 font-display text-sm font-bold text-zen-ink focus:border-zen-ink focus:outline-none"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs uppercase font-display font-bold text-zen-muted block">
                  Localisation *
                </label>
                <input
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Ex : Tunis, Sousse (Hybride) ou Télétravail"
                  className="w-full h-12 rounded-[2px] border border-zen-line bg-white px-3.5 font-display text-sm font-bold text-zen-ink focus:border-zen-ink focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs uppercase font-display font-bold text-zen-muted block">
                Description du poste & contexte *
              </label>
              <textarea
                required
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Décrivez les missions, le contexte technique et les responsabilités du rôle..."
                className="w-full rounded-[2px] border border-zen-line bg-white p-3.5 font-sans text-xs sm:text-sm text-zen-ink focus:border-zen-ink focus:outline-none"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs uppercase font-display font-bold text-zen-muted block">
                Statut initial de l&apos;offre
              </label>
              <div className="flex flex-wrap gap-2">
                {[
                  { val: JobStatus.OPEN, label: "OPEN — Ouvert aux candidatures" },
                  { val: JobStatus.DRAFT, label: "DRAFT — Brouillon interne" },
                ].map((s) => (
                  <button
                    key={s.val}
                    type="button"
                    onClick={() => setStatus(s.val)}
                    className={`px-4 py-2.5 rounded-[2px] font-display text-xs uppercase font-bold tracking-wider transition-colors ${
                      status === s.val
                        ? "bg-zen-ink text-zen-lime border border-zen-ink"
                        : "bg-white border border-zen-line text-zen-muted hover:border-zen-ink hover:text-zen-ink"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: Criteria Builder */}
        <div className="bg-white border border-zen-line p-6 sm:p-8 space-y-6">
          <div className="space-y-1 pb-3 border-b border-zen-line">
            <span className="font-display font-bold text-xs text-zen-ink uppercase tracking-wider block">
              02 / Critères d&apos;Évaluation Factuels ({criteria.length})
            </span>
            <p className="text-xs text-zen-muted font-sans m-0">
              Ces critères seront évalués face aux faits extraits du CV par Gemini 3.5 Flash Lite sans notation globale.
            </p>
          </div>

          {/* Add Criterion Sub-Form (.finder-card style) */}
          <div className="p-5 rounded-[2px] border border-zen-line bg-zen-paper space-y-4">
            <span className="text-xs uppercase font-display font-bold text-zen-muted block">
              Ajouter un critère d&apos;évaluation
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-6">
                <input
                  type="text"
                  value={newCritTitle}
                  onChange={(e) => setNewCritTitle(e.target.value)}
                  placeholder="Intitulé du critère (ex: PostgreSQL, Docker, Anglais C1)..."
                  className="w-full h-11 rounded-[2px] border border-zen-line bg-white px-3 font-display text-xs text-zen-ink font-bold focus:border-zen-ink focus:outline-none"
                />
              </div>

              <div className="sm:col-span-3">
                <ZenSelect
                  value={newCritCategory}
                  onChange={(val) => setNewCritCategory(val as CriterionCategory)}
                  options={CATEGORY_OPTIONS}
                  size="lg"
                  variant="default"
                />
              </div>

              <div className="sm:col-span-3">
                <ZenSelect
                  value={newCritImportance}
                  onChange={(val) => setNewCritImportance(val as CriterionImportance)}
                  options={IMPORTANCE_OPTIONS}
                  size="lg"
                  variant="default"
                />
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={handleAddCriterion}
                disabled={!newCritTitle.trim()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[2px] bg-zen-ink text-zen-lime font-display text-xs font-bold uppercase tracking-wider hover:bg-zen-ink-2 disabled:opacity-40 transition-colors"
              >
                <Plus className="h-4 w-4" />
                <span>Ajouter le critère</span>
              </button>
            </div>
          </div>

          {/* Current Criteria Specification List */}
          <div className="space-y-3">
            {criteria.length === 0 ? (
              <p className="text-xs text-zen-muted italic py-4 font-sans m-0">
                Aucun critère défini pour ce poste. Ajoutez au moins 1 critère pour permettre l&apos;évaluation IA.
              </p>
            ) : (
              criteria.map((crit, idx) => (
                <div
                  key={crit.id}
                  className="flex items-center justify-between p-4 rounded-[2px] border border-zen-line bg-white hover:border-zen-ink transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="font-display font-extrabold text-sm text-zen-lime-dark">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-display font-bold text-sm text-zen-ink">{crit.title}</span>
                      <span className="text-[10px] uppercase font-display font-bold px-2 py-0.5 rounded-[2px] bg-zen-paper border border-zen-line text-zen-green">
                        {crit.category}
                      </span>
                      <span
                        className={`text-[10px] uppercase font-display font-bold px-2 py-0.5 rounded-[2px] ${
                          crit.importance === "REQUIRED"
                            ? "bg-zen-ink text-white"
                            : "bg-zen-paper border border-zen-line text-zen-muted"
                        }`}
                      >
                        {crit.importance === "REQUIRED" ? "Requis" : "Souhaité"}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoveCriterion(crit.id)}
                    className="text-zen-muted hover:text-zen-danger p-1.5 transition-colors"
                    title="Supprimer ce critère"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Submit Actions */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-zen-line">
          <Link
            href="/jobs"
            className="px-6 py-3 rounded-[2px] border border-zen-line bg-white text-zen-muted hover:text-zen-ink font-display text-xs uppercase font-bold tracking-wider"
          >
            Annuler
          </Link>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2.5 rounded-[2px] bg-zen-lime px-7 py-3 font-display text-xs font-extrabold uppercase tracking-wider text-zen-ink hover:bg-zen-lime-dark transition-all disabled:opacity-50"
          >
            <Cpu className="h-4 w-4 text-zen-ink" />
            <span>{isSubmitting ? "Création en cours..." : "Publier l'offre & les critères →"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
