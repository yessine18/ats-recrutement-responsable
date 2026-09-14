"use client";

import React, { useState } from "react";
import { MessageSquare, Plus, Clock, User, Send, AlertCircle } from "lucide-react";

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
  const [authorName, setAuthorName] = useState("Recruteur RH");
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
          authorName: authorName.trim() || "Recruteur RH",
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
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-6 animate-fadeIn">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-indigo-600" />
            Notes Internes du Recruteur ({notes.length})
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Observations strictement humaines, indépendantes des analyses automatisées de l&apos;IA.
          </p>
        </div>
        <span className="inline-flex items-center rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
          Tier 3 — Notes Humaines
        </span>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
          {error}
        </div>
      )}

      {/* Add note form */}
      <form onSubmit={handleAddNote} className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="sm:w-1/3">
            <label htmlFor="author" className="block text-[11px] font-semibold text-slate-600 mb-1">
              Auteur de la note
            </label>
            <div className="relative">
              <User className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                id="author"
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Votre nom ou rôle"
                className="w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="sm:w-2/3">
            <label htmlFor="noteContent" className="block text-[11px] font-semibold text-slate-600 mb-1">
              Observation ou débriefing d&apos;entretien
            </label>
            <textarea
              id="noteContent"
              rows={2}
              required
              placeholder="Ex: Candidat très à l'aise sur l'architecture backend, point d'attention sur les délais de disponibilité..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={isSubmitting || !content.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 transition-colors"
          >
            {isSubmitting ? (
              "Enregistrement..."
            ) : (
              <>
                <Send className="h-3.5 w-3.5" />
                Ajouter la note
              </>
            )}
          </button>
        </div>
      </form>

      {/* Notes Chronological Feed */}
      <div className="space-y-3">
        {notes.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
            Aucune note rédigée pour ce candidat. Utilisez le formulaire ci-dessus pour consigner vos retours.
          </div>
        ) : (
          notes.map((note) => (
            <div
              key={note.id}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2 hover:border-slate-300 transition-colors"
            >
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-semibold text-slate-900 flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-slate-500" />
                  {note.authorName}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                  <Clock className="h-3 w-3" />
                  {new Date(note.createdAt).toLocaleString("fr-FR", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </span>
              </div>
              <div className="text-xs text-slate-700 whitespace-pre-line leading-relaxed pl-5 border-l-2 border-slate-200">
                {note.content}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
