"use client";

import React, { useState, useRef } from "react";
import Link from "next/link";
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Loader2,
  ArrowRight,
  RefreshCw,
  Sparkles,
  ShieldCheck,
  FileCheck2,
} from "lucide-react";

interface CvUploadZoneProps {
  onUploadSuccess?: (candidateId: string) => void;
  jobId?: string;
  compact?: boolean;
}

type UploadState = "idle" | "selected" | "uploading" | "processing" | "success" | "error";

export function CvUploadZone({ onUploadSuccess, jobId, compact = false }: CvUploadZoneProps) {
  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<UploadState>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [warningMessage, setWarningMessage] = useState<string | null>(null);
  const [createdCandidateId, setCreatedCandidateId] = useState<string | null>(null);
  const [createdCandidateName, setCreatedCandidateName] = useState<string | null>(null);
  const [isDuplicate, setIsDuplicate] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const validateFile = (selectedFile: File): string | null => {
    const validTypes = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/docx",
    ];
    const isPdfOrDocx =
      validTypes.includes(selectedFile.type) ||
      selectedFile.name.toLowerCase().endsWith(".pdf") ||
      selectedFile.name.toLowerCase().endsWith(".docx");

    if (!isPdfOrDocx) {
      return "Format non supporté. Veuillez sélectionner un document PDF ou DOCX.";
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      return "Le document dépasse la taille maximale autorisée de 10 Mo.";
    }

    return null;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      const error = validateFile(selected);
      if (error) {
        setErrorMessage(error);
        setFile(null);
        setStatus("idle");
      } else {
        setErrorMessage(null);
        setFile(selected);
        setStatus("selected");
      }
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const dropped = e.dataTransfer.files[0];
      const error = validateFile(dropped);
      if (error) {
        setErrorMessage(error);
        setFile(null);
        setStatus("idle");
      } else {
        setErrorMessage(null);
        setFile(dropped);
        setStatus("selected");
      }
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setStatus("uploading");
    setErrorMessage(null);
    setWarningMessage(null);

    const formData = new FormData();
    formData.append("cvFile", file);
    if (jobId) formData.append("jobId", jobId);

    try {
      // Step 2 indicator: processing text and facts with Gemini
      setStatus("processing");

      const response = await fetch("/api/candidates", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erreur lors du traitement du document.");
      }

      setStatus("success");
      setCreatedCandidateId(data.candidateId);
      setCreatedCandidateName(data.candidate?.fullName || file.name);
      setIsDuplicate(Boolean(data.isDuplicate));

      if (data.warning) {
        setWarningMessage(data.warning);
      }

      if (onUploadSuccess && data.candidateId) {
        onUploadSuccess(data.candidateId);
      }
    } catch (err: any) {
      setStatus("error");
      setErrorMessage(err.message || "Une erreur inattendue est survenue lors de l'ingestion.");
    }
  };

  const handleReset = () => {
    setFile(null);
    setStatus("idle");
    setErrorMessage(null);
    setWarningMessage(null);
    setCreatedCandidateId(null);
    setCreatedCandidateName(null);
    setIsDuplicate(false);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className="w-full rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
      {/* Upload Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold tracking-tight text-slate-900">
              Ingestion de Candidature
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
              <FileCheck2 className="h-3 w-3 text-slate-500" />
              Extraction factuelle
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Formats acceptés : PDF ou DOCX (max. 10 Mo) • Stockage chiffré & respect RGPD
          </p>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
          <span>Zéro décision automatisée</span>
        </div>
      </div>

      {/* State 1 & 2: Idle & Selected */}
      {(status === "idle" || status === "selected") && (
        <div className="mt-4 space-y-4">
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => inputRef.current?.click()}
            className={`relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 transition-all cursor-pointer text-center ${
              dragActive
                ? "border-slate-900 bg-slate-50/80 scale-[0.99]"
                : file
                ? "border-slate-300 bg-slate-50/30"
                : "border-slate-200 hover:border-slate-300 hover:bg-slate-50/40 bg-slate-50/20"
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={handleFileChange}
              className="hidden"
            />

            {file ? (
              <div className="flex flex-col items-center space-y-2 animate-fadeIn">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm">
                  <FileText className="h-6 w-6" />
                </div>
                <div>
                  <span className="text-sm font-semibold text-slate-900">{file.name}</span>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {(file.size / 1024).toFixed(1)} Ko • Fichier prêt pour analyse factuelle
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleReset();
                  }}
                  className="text-xs text-slate-500 hover:text-slate-900 hover:underline pt-1 transition-colors"
                >
                  Changer de fichier
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center space-y-2">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-600 transition-transform group-hover:scale-105">
                  <UploadCloud className="h-6 w-6" />
                </div>
                <div>
                  <span className="text-sm font-semibold text-slate-900">
                    Glissez-déposez le CV ici
                  </span>{" "}
                  <span className="text-sm text-slate-500">ou cliquez pour parcourir</span>
                </div>
                <p className="text-xs text-slate-400">PDF ou DOCX jusqu&apos;à 10 Mo</p>
              </div>
            )}
          </div>

          {/* Validation Error Banner */}
          {errorMessage && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 flex items-start gap-2.5 animate-fadeIn">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0 text-rose-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* File Selected Action Bar */}
          {file && (
            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <span className="text-xs text-slate-500">
                1 document prêt à être ingéré
              </span>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleReset}
                  className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={handleUpload}
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-slate-800 transition-colors"
                >
                  <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Lancer l&apos;extraction factuelle</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* State 3 & 4: Uploading & Processing */}
      {(status === "uploading" || status === "processing") && (
        <div className="mt-6 py-8 px-4 flex flex-col items-center justify-center text-center space-y-4 rounded-xl border border-slate-100 bg-slate-50/50">
          <div className="relative">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm">
              <Loader2 className="h-6 w-6 animate-spin text-emerald-400" />
            </div>
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-slate-900">
              {status === "uploading"
                ? "Téléversement et stockage sécurisé du document..."
                : "Extraction des faits par Google Gemini 3.5 Flash Lite..."}
            </h3>
            <p className="text-xs text-slate-500 max-w-md">
              {status === "uploading"
                ? "Le document est chiffré et stocké de manière sécurisée."
                : "Extraction stricte des faits verbatim (expériences, compétences, diplômes). Aucun score n'est calculé."}
            </p>
          </div>
          <div className="w-48 h-1.5 bg-slate-200 rounded-full overflow-hidden">
            <div className="h-full bg-slate-900 rounded-full animate-pulse w-3/4" />
          </div>
        </div>
      )}

      {/* State 5: Success */}
      {status === "success" && (
        <div className="mt-6 py-6 text-center space-y-4 animate-fadeIn">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-6 w-6" />
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Candidature enregistrée avec succès
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Les faits du CV de <strong>{createdCandidateName || "candidat"}</strong> ont été extraits et indexés avec leurs citations sources.
            </p>
          </div>

          {/* Warnings (Duplicate or Unreadable) */}
          {warningMessage && (
            <div className="mx-auto max-w-lg rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-left text-xs text-amber-900 flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-amber-600" />
              <span>{warningMessage}</span>
            </div>
          )}

          <div className="flex items-center justify-center gap-3 pt-2">
            {createdCandidateId && (
              <Link
                href={`/candidates/${createdCandidateId}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-slate-800 transition-colors"
              >
                <span>Ouvrir le dossier candidat</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <RefreshCw className="h-3.5 w-3.5 text-slate-400" />
              <span>Ajouter un autre CV</span>
            </button>
          </div>
        </div>
      )}

      {/* State 6: Error */}
      {status === "error" && (
        <div className="mt-6 py-6 text-center space-y-4 animate-fadeIn">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
            <AlertCircle className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Échec de l&apos;ingestion
            </h3>
            <p className="text-xs text-rose-600 mt-1 max-w-md mx-auto">
              {errorMessage || "Une erreur est survenue lors du traitement du document."}
            </p>
          </div>
          <div className="pt-2">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Réessayer</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
