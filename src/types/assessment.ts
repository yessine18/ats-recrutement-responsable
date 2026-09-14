import { z } from "zod";
import { AssessmentStatus } from "@prisma/client";

// ==============================================================================
// Gemini AI Assessment Output Schemas (Strict Structured Output)
// ==============================================================================

export const criterionEvaluationSchema = z.object({
  criterionId: z.string().describe("The ID of the evaluated job criterion"),
  status: z.enum(["FOUND", "NOT_FOUND", "UNCLEAR"]).describe(
    "FOUND: explicit evidence exists in candidate facts. NOT_FOUND: no mention in submitted CV. UNCLEAR: ambiguous or incomplete info."
  ),
  explanation: z.string().describe("Factual justification of the classification. Never claim unproven skills. Never use negative adjectives."),
  evidenceQuotes: z.array(z.string()).default([]).describe("Verbatim quotes from candidate facts supporting this classification, or empty if NOT_FOUND."),
});

export type CriterionEvaluation = z.infer<typeof criterionEvaluationSchema>;

export const criteriaAssessmentResultSchema = z.object({
  evaluations: z.array(criterionEvaluationSchema),
});

export type CriteriaAssessmentResult = z.infer<typeof criteriaAssessmentResultSchema>;

// ==============================================================================
// Gemini AI Interview Questions Schemas
// ==============================================================================

export const interviewQuestionItemSchema = z.object({
  question: z.string().describe("Professional, job-relevant interview question targeting a gap, ambiguity, or technical verification."),
  relatedCriterionId: z.string().describe("The ID of the related criterion"),
  relatedCriterionTitle: z.string().describe("The title of the related criterion"),
  rationale: z.string().describe("Recruiter rationale explaining why this question clarifies the candidate's experience without asking for sensitive personal info."),
});

export type InterviewQuestionItem = z.infer<typeof interviewQuestionItemSchema>;

export const interviewQuestionsResultSchema = z.object({
  questions: z.array(interviewQuestionItemSchema).min(1).max(8),
});

export type InterviewQuestionsResult = z.infer<typeof interviewQuestionsResultSchema>;

// ==============================================================================
// Factual Summary Schema (AI-03)
// ==============================================================================

export const factualSummaryResultSchema = z.object({
  summary: z.string().describe("Objective 3-4 sentence summary of career history. Zero evaluative adjectives, zero scoring."),
});

export type FactualSummaryResult = z.infer<typeof factualSummaryResultSchema>;

// ==============================================================================
// Recruiter Actions & Human Overrides
// ==============================================================================

export const overrideAssessmentSchema = z.object({
  status: z.nativeEnum(AssessmentStatus),
  humanOverrideNotes: z.string().min(2, "Une justification est requise pour modifier manuellement l'évaluation."),
});

export type OverrideAssessmentInput = z.infer<typeof overrideAssessmentSchema>;

export const createNoteSchema = z.object({
  authorName: z.string().min(1, "Le nom de l'auteur est requis").default("Recruteur RH"),
  content: z.string().min(1, "Le contenu de la note est requis"),
});

export type CreateNoteInput = z.infer<typeof createNoteSchema>;

export const assignJobSchema = z.object({
  jobId: z.string().uuid("L'identifiant du poste est invalide"),
});

export type AssignJobInput = z.infer<typeof assignJobSchema>;
