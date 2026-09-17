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
  Cpu,
  Shield,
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
      return "Format de fichier non pris en charge. Veuillez fournir un document PDF ou DOCX.";
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      return "Le document dépasse la limite maximale autorisée de 10 Mo.";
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
      setStatus("processing");

      const response = await fetch("/api/candidates", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Échec lors de l'ingestion du document.");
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
    <div className="w-full relative bg-white border border-zen-line p-6 sm:p-8 shadow-none before:content-[''] before:absolute before:w-[5px] before:top-[-1px] before:bottom-[-1px] before:left-[-1px] before:bg-zen-lime">
      {/* Upload Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-5 border-b border-zen-line gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="font-display text-xs font-extrabold text-zen-lime-dark">01 /</span>
            <h2 className="font-display text-base font-extrabold text-zen-ink uppercase tracking-tight m-0">
              Ingestion de CV Candidat
            </h2>
            <span className="font-display text-[10px] font-bold text-zen-muted bg-zen-paper border border-zen-line px-2 py-0.5 rounded-[2px]">
              AI-01 FACTUEL
            </span>
          </div>
          <p className="text-xs text-zen-muted font-sans m-0">
            Formats acceptés : PDF ou DOCX (limite 10 Mo) • Extraction des faits déclarés sans inférence ni extrapolation
          </p>
        </div>

        <div className="flex items-center gap-2 font-display text-[11px] uppercase tracking-wider text-zen-muted font-bold">
          <Shield className="h-4 w-4 text-zen-green" />
          <span>Supervision Humaine Garantie</span>
        </div>
      </div>

      {/* State 1 & 2: Idle & Selected */}
      {(status === "idle" || status === "selected") && (
        <div className="mt-6 space-y-4">
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => inputRef.current?.click()}
            className={`relative flex flex-col items-center justify-center rounded-[2px] border-2 border-dashed p-10 transition-all cursor-pointer text-center ${
              dragActive
                ? "border-zen-ink bg-zen-paper"
                : file
                ? "border-zen-ink bg-white"
                : "border-zen-line hover:border-zen-ink hover:bg-[#fafaf7] bg-white"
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
              <div className="flex flex-col items-center space-y-3 animate-fadeIn">
                <div className="flex h-12 w-12 items-center justify-center rounded-[2px] bg-zen-ink text-zen-lime font-display">
                  <FileText className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <div className="font-display text-base font-extrabold text-zen-ink">
                    {file.name}
                  </div>
                  <div className="font-sans text-xs text-zen-muted">
                    {(file.size / 1024).toFixed(1)} Ko • Prêt pour l&apos;analyse factuelle
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleReset();
                  }}
                  className="font-display text-xs uppercase tracking-wider text-zen-muted hover:text-zen-ink underline font-bold pt-1"
                >
                  [ Changer de document ]
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center space-y-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-[2px] bg-zen-lime text-zen-ink">
                  <UploadCloud className="h-6 w-6" />
                </div>
                <div>
                  <span className="font-display text-sm font-extrabold uppercase tracking-wider text-zen-ink">
                    Glissez-déposez le document ici
                  </span>
                  <div className="text-xs text-zen-muted mt-1 font-sans">
                    ou cliquez pour parcourir les fichiers de votre ordinateur
                  </div>
                </div>
                <span className="font-display text-[10px] uppercase tracking-widest text-zen-muted/80 font-bold">
                  PDF / DOCX • Jusqu&apos;à 10 Mo
                </span>
              </div>
            )}
          </div>

          {/* Validation Error Banner */}
          {errorMessage && (
            <div className="rounded-[2px] border border-zen-danger bg-zen-danger-soft p-4 text-xs text-zen-danger flex items-start gap-3 animate-fadeIn font-display font-bold">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* File Selected Action Bar */}
          {file && (
            <div className="flex flex-col sm:flex-row items-center justify-between pt-4 border-t border-zen-line gap-3">
              <div className="font-sans text-xs text-zen-muted">
                Document sélectionné avec succès.
              </div>
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={handleReset}
                  className="flex-1 sm:flex-none px-5 py-2.5 rounded-[2px] border border-zen-line bg-white font-display text-xs uppercase font-bold text-zen-ink hover:border-zen-ink transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={handleUpload}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2.5 px-6 py-2.5 rounded-[2px] bg-zen-lime text-zen-ink font-display text-xs font-extrabold uppercase tracking-wider hover:bg-zen-lime-dark transition-all"
                >
                  <Cpu className="h-4 w-4 text-zen-ink" />
                  <span>Extraire les faits →</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* State 3 & 4: Uploading & Processing */}
      {(status === "uploading" || status === "processing") && (
        <div className="mt-6 py-12 px-4 flex flex-col items-center justify-center text-center space-y-4 rounded-[2px] border border-zen-line bg-[#fafaf7]">
          <div className="flex h-12 w-12 items-center justify-center rounded-[2px] bg-zen-ink text-zen-lime">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
          <div className="space-y-1">
            <h3 className="font-display text-base font-extrabold uppercase tracking-tight text-zen-ink m-0">
              {status === "uploading"
                ? "Téléversement sécurisé du document..."
                : "Extraction factuelle par Gemini 3.5 Flash Lite..."}
            </h3>
            <p className="text-xs text-zen-muted max-w-md font-sans">
              {status === "uploading"
                ? "Le document est chiffré et stocké sous protocoles de conformité RGPD."
                : "Extraction des faits vérifiés (expériences, compétences, formations). Zéro score ou extrapolation."}
            </p>
          </div>
          <div className="w-64 h-1.5 bg-zen-line rounded-none overflow-hidden mt-2">
            <div className="h-full bg-zen-lime animate-pulse w-3/4" />
          </div>
        </div>
      )}

      {/* State 5: Success */}
      {status === "success" && (
        <div className="mt-6 py-8 text-center space-y-4 animate-fadeIn border border-zen-line bg-white p-8 rounded-[2px]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[2px] bg-zen-lime text-zen-ink font-display">
            <CheckCircle2 className="h-6 w-6" />
          </div>

          <div className="space-y-1">
            <h3 className="font-display text-lg font-extrabold uppercase tracking-tight text-zen-ink m-0">
              Candidature Ingérée Avec Succès
            </h3>
            <p className="text-xs text-zen-muted font-sans">
              Les faits du CV de <strong className="text-zen-ink font-display font-bold">{createdCandidateName || "Candidat"}</strong> ont été extraits et rattachés à leurs preuves textuelles.
            </p>
          </div>

          {/* Warnings (Duplicate) */}
          {warningMessage && (
            <div className="mx-auto max-w-lg rounded-[2px] border border-zen-danger bg-zen-danger-soft p-3.5 text-left font-display text-xs text-zen-danger flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-zen-danger" />
              <span>{warningMessage}</span>
            </div>
          )}

          <div className="flex items-center justify-center gap-4 pt-2">
            {createdCandidateId && (
              <Link
                href={`/candidates/${createdCandidateId}`}
                className="inline-flex items-center gap-2.5 rounded-[2px] bg-zen-lime px-6 py-2.5 font-display text-xs font-extrabold uppercase tracking-wider text-zen-ink hover:bg-zen-lime-dark transition-all"
              >
                <span>Ouvrir le dossier candidat</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 rounded-[2px] border border-zen-line bg-white px-5 py-2.5 font-display text-xs uppercase font-bold text-zen-ink hover:border-zen-ink transition-colors"
            >
              <RefreshCw className="h-3.5 w-3.5 text-zen-muted" />
              <span>Ajouter un autre CV</span>
            </button>
          </div>
        </div>
      )}

      {/* State 6: Error */}
      {status === "error" && (
        <div className="mt-6 py-8 text-center space-y-4 animate-fadeIn border border-zen-danger bg-zen-danger-soft p-8 rounded-[2px]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[2px] bg-[#fff0ec] text-zen-danger">
            <AlertCircle className="h-6 w-6" />
          </div>
          <div>
            <h3 className="font-display text-base font-extrabold uppercase tracking-tight text-zen-danger m-0">
              Échec de l&apos;ingestion
            </h3>
            <p className="font-sans text-xs text-zen-danger/90 mt-1 max-w-md mx-auto">
              {errorMessage || "Une erreur est survenue lors de l'analyse du document."}
            </p>
          </div>
          <div className="pt-2">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 rounded-[2px] border border-zen-danger bg-white px-5 py-2 font-display text-xs uppercase font-bold text-zen-danger hover:bg-zen-danger-soft transition-colors"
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
