"use client";

import React, { useState } from "react";
import { Send, AlertCircle, Clock } from "lucide-react";

export interface CandidateNoteItem {
  id: string;
  authorName: string;
  content: string;
  createdAt: string;
}

interface RecruiterNotesProps {
  candidateId: string;
  initialNotes: CandidateNoteItem[];
}

export function RecruiterNotes({ candidateId, initialNotes }: RecruiterNotesProps) {
  const [notes, setNotes] = useState<CandidateNoteItem[]>(initialNotes);
  const [content, setContent] = useState("");
  const [authorName, setAuthorName] = useState("Yessine Fakhfakh");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`/api/candidates/${candidateId}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          authorName: authorName.trim() || "Yessine Fakhfakh",
          content: content.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Erreur lors de l'enregistrement de la note.");
      }

      setNotes([
        {
          id: data.data.id,
          authorName: data.data.authorName,
          content: data.data.content,
          createdAt: data.data.createdAt,
        },
        ...notes,
      ]);

      setContent("");
    } catch (err: any) {
      setError(err.message || "Impossible d'ajouter la note.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white border border-zen-line p-6 sm:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-zen-line gap-2">
        <div className="space-y-1">
          <h3 className="font-display text-lg font-extrabold text-zen-ink m-0">
            Journal de Bord des Recruteurs ({notes.length})
          </h3>
          <p className="text-xs text-zen-muted font-sans m-0">
            Observations d&apos;entretien et avis collégiaux. Ces notes restent confidentielles pour l&apos;équipe RH.
          </p>
        </div>
        <span className="font-display text-[10px] text-zen-green uppercase px-2.5 py-1 rounded-[2px] bg-zen-paper border border-zen-line font-bold self-start sm:self-center">
          Supervision Humaine
        </span>
      </div>

      {error && (
        <div className="rounded-[2px] border border-zen-danger bg-zen-danger-soft p-3 text-xs text-zen-danger font-display font-bold flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Add Note Form (.finder-card style) */}
      <form onSubmit={handleAddNote} className="space-y-4 rounded-[2px] border border-zen-line bg-zen-paper p-5">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="sm:w-1/3 space-y-1.5">
            <label htmlFor="author" className="block font-display text-xs uppercase text-zen-muted font-bold">
              Auteur de la note
            </label>
            <input
              id="author"
              type="text"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="Ex : Sarah (Lead Tech)"
              className="w-full h-11 rounded-[2px] border border-zen-line bg-white px-3 font-display text-xs text-zen-ink font-bold focus:border-zen-ink focus:outline-none"
            />
          </div>

          <div className="sm:w-2/3 space-y-1.5">
            <label htmlFor="noteContent" className="block font-display text-xs uppercase text-zen-muted font-bold">
              Observation ou débriefing
            </label>
            <textarea
              id="noteContent"
              rows={2}
              required
              placeholder="Ex : Très bon échange sur l'architecture. Points de confirmation sur les compétences en automatisation..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full rounded-[2px] border border-zen-line bg-white p-3 font-sans text-xs text-zen-ink focus:border-zen-ink focus:outline-none"
            />
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={isSubmitting || !content.trim()}
            className="btn-press inline-flex items-center gap-2.5 px-6 py-2.5 rounded-[2px] bg-zen-lime text-zen-ink font-display text-xs font-extrabold uppercase tracking-wider hover:bg-zen-lime-dark disabled:opacity-50 transition-all"
          >
            {isSubmitting ? (
              "Enregistrement..."
            ) : (
              <>
                <Send className="h-3.5 w-3.5 text-zen-ink" />
                <span>Ajouter la note →</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Notes Chronological Feed */}
      <div className="space-y-4">
        {notes.length === 0 ? (
          <div className="rounded-[2px] border border-dashed border-zen-line p-8 text-center font-sans text-xs text-zen-muted">
            Aucune note rédigée pour ce candidat pour l&apos;instant.
          </div>
        ) : (
          notes.map((note) => (
            <article
              key={note.id}
              className="card-lift rounded-[2px] border border-zen-line bg-white p-5 space-y-2 hover:border-zen-ink transition-colors"
            >
              <div className="flex items-center justify-between pb-2 border-b border-zen-line text-xs">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-6 w-6 items-center justify-center rounded-[2px] bg-zen-ink text-zen-lime font-display text-xs font-extrabold">
                    {note.authorName.slice(0, 1).toUpperCase()}
                  </div>
                  <span className="font-display font-bold text-zen-ink">
                    {note.authorName}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-zen-muted font-sans">
                  <Clock className="h-3.5 w-3.5" />
                  <span>
                    {new Date(note.createdAt).toLocaleString("fr-FR", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </span>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-zen-ink font-sans leading-relaxed whitespace-pre-line m-0 pt-1">
                {note.content}
              </p>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
