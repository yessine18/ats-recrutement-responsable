"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Briefcase,
  Search,
  Plus,
  ArrowRight,
  CheckCircle,
  Clock,
  Archive,
  Layers,
  Users,
} from "lucide-react";
import { JobListItem } from "@/types/job";
import { JobStatus } from "@prisma/client";

interface JobListViewProps {
  initialJobs: JobListItem[];
}

export function JobListView({ initialJobs }: JobListViewProps) {
  const [jobs] = useState<JobListItem[]>(initialJobs);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  const filteredJobs = useMemo(() => {
    return jobs.filter((j) => {
      const matchesSearch =
        searchQuery.trim().length === 0 ||
        j.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        j.department.toLowerCase().includes(searchQuery.toLowerCase()) ||
        j.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
        j.description.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesStatus = statusFilter === "ALL" || j.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [jobs, searchQuery, statusFilter]);

  const openCount = jobs.filter((j) => j.status === JobStatus.OPEN).length;
  const draftCount = jobs.filter((j) => j.status === JobStatus.DRAFT).length;
  const closedCount = jobs.filter((j) => j.status === JobStatus.CLOSED).length;

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Offres d&apos;Emploi & Critères
            </h1>
            <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-800">
              {jobs.length}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Définissez les postes et leurs critères d&apos;évaluation factuels pour l&apos;analyse responsable des candidatures.
          </p>
        </div>

        <Link
          href="/jobs/new"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Créer une offre
        </Link>
      </div>

      {/* Metric Quick Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Postes Ouverts</span>
            <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{openCount}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Brouillons</span>
            <span className="h-2 w-2 rounded-full bg-amber-500"></span>
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{draftCount}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Clôturés</span>
            <span className="h-2 w-2 rounded-full bg-slate-400"></span>
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{closedCount}</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-white p-3 rounded-xl border border-slate-200 shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Rechercher par titre, département, localisation..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-lg border border-slate-200 pl-9 pr-4 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 transition-colors"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 transition-colors"
          >
            <option value="ALL">Tous les statuts ({jobs.length})</option>
            <option value={JobStatus.OPEN}>Ouvert ({openCount})</option>
            <option value={JobStatus.DRAFT}>Brouillon ({draftCount})</option>
            <option value={JobStatus.CLOSED}>Clôturé ({closedCount})</option>
          </select>
        </div>
      </div>

      {/* Jobs List / Table */}
      {filteredJobs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500 mb-4">
            <Briefcase className="h-6 w-6" />
          </div>
          <h3 className="text-base font-semibold text-slate-900">
            {searchQuery || statusFilter !== "ALL"
              ? "Aucune offre ne correspond aux critères de recherche"
              : "Aucune offre d'emploi enregistrée"}
          </h3>
          <p className="mt-1.5 text-sm text-slate-500 max-w-md mx-auto">
            {searchQuery || statusFilter !== "ALL"
              ? "Essayez de modifier vos filtres ou de réinitialiser la recherche."
              : "Créez une offre de recrutement et définissez les compétences exigées pour évaluer objectivement les candidats."}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            {searchQuery || statusFilter !== "ALL" ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setStatusFilter("ALL");
                }}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Réinitialiser les filtres
              </button>
            ) : (
              <Link
                href="/jobs/new"
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
              >
                <Plus className="h-4 w-4" />
                Créer la première offre
              </Link>
            )}
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-left">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th scope="col" className="py-3.5 pl-6 pr-3">Intitulé du poste</th>
                <th scope="col" className="px-3 py-3.5">Département & Lieu</th>
                <th scope="col" className="px-3 py-3.5">Statut</th>
                <th scope="col" className="px-3 py-3.5">Critères définis</th>
                <th scope="col" className="px-3 py-3.5">Candidatures</th>
                <th scope="col" className="relative py-3.5 pl-3 pr-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {filteredJobs.map((job) => {
                const isOpened = job.status === JobStatus.OPEN;
                const isDraft = job.status === JobStatus.DRAFT;

                return (
                  <tr key={job.id} className="hover:bg-slate-50/80 transition-colors group">
                    <td className="py-4 pl-6 pr-3">
                      <Link
                        href={`/jobs/${job.id}`}
                        className="font-semibold text-slate-900 hover:text-indigo-600 transition-colors"
                      >
                        {job.title}
                      </Link>
                      <div className="text-xs text-slate-500 line-clamp-1 max-w-sm mt-0.5">
                        {job.description}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 text-slate-600">
                      <div className="font-medium text-slate-900">{job.department}</div>
                      <div className="text-xs text-slate-500">{job.location}</div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-4">
                      {isOpened && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 border border-emerald-200">
                          <CheckCircle className="h-3 w-3" />
                          Ouvert
                        </span>
                      )}
                      {isDraft && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700 border border-amber-200">
                          <Clock className="h-3 w-3" />
                          Brouillon
                        </span>
                      )}
                      {job.status === JobStatus.CLOSED && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 border border-slate-200">
                          <Archive className="h-3 w-3" />
                          Clôturé
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 text-slate-600">
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700">
                        <Layers className="h-3 w-3 text-slate-500" />
                        {job._count.criteria} critère{job._count.criteria > 1 ? "s" : ""}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 text-slate-600">
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-indigo-50 px-2 py-1 text-xs font-medium text-indigo-700 border border-indigo-100">
                        <Users className="h-3 w-3 text-indigo-500" />
                        {job._count.candidates} candidat{job._count.candidates > 1 ? "s" : ""}
                      </span>
                    </td>
                    <td className="whitespace-nowrap py-4 pl-3 pr-6 text-right">
                      <Link
                        href={`/jobs/${job.id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition-colors"
                      >
                        Consulter
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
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
  );
}
