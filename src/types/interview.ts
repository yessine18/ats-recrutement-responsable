import { z } from "zod";
import { InterviewFormat, InterviewStatus, WorkflowStatus } from "@prisma/client";

// ==============================================================================
// 1. Recruiter Scheduling Input Schema
// ==============================================================================

export const createInterviewSchema = z.object({
  scheduledAt: z.string().refine(
    (val) => !isNaN(Date.parse(val)),
    { message: "Date et heure invalides (format ISO 8601 requis)." }
  ),
  durationMinutes: z.coerce.number().int().min(15, "Durée minimale : 15 min").max(240, "Durée maximale : 240 min").default(45),
  format: z.nativeEnum(InterviewFormat).default(InterviewFormat.TECHNICAL),
  location: z.string().min(1, "Le lieu ou lien visio est requis.").default("Google Meet"),
  notes: z.string().default(""),
  title: z.string().optional(),
  recruiterName: z.string().optional(),
  recruiterEmail: z.string().email("Email recruteur invalide").optional(),
});

export type CreateInterviewInput = z.infer<typeof createInterviewSchema>;

// ==============================================================================
// 2. n8n INTERVIEW_SCHEDULED Webhook Payload Contract
// ==============================================================================

export const n8nInterviewScheduledPayloadSchema = z.object({
  event: z.literal("INTERVIEW_SCHEDULED"),
  interviewId: z.string().min(1, "interviewId requis"),
  candidate: z.object({
    id: z.string().min(1, "candidate.id requis"),
    name: z.string().min(1, "candidate.name requis"),
    email: z.string().min(1, "candidate.email requis"),
  }),
  job: z.object({
    id: z.string().min(1, "job.id requis"),
    title: z.string().min(1, "job.title requis"),
  }),
  interview: z.object({
    format: z.string().min(1, "interview.format requis"),
    scheduledAt: z.string().refine(
      (val) => !isNaN(Date.parse(val)),
      { message: "interview.scheduledAt doit être une date valide" }
    ),
    durationMinutes: z.number().int().positive("durationMinutes doit être positif"),
    location: z.string(),
    notes: z.string(),
  }),
  recruiter: z.object({
    name: z.string(),
    email: z.string(),
  }),
});

export type N8nInterviewScheduledPayload = z.infer<typeof n8nInterviewScheduledPayloadSchema>;

// ==============================================================================
// 3. n8n INTERVIEW_COMPLETED Webhook Payload Contract
// ==============================================================================

export const n8nInterviewCompletedPayloadSchema = z.object({
  event: z.literal("INTERVIEW_COMPLETED"),
  interviewId: z.string().min(1, "interviewId requis"),
  candidate: z.object({
    id: z.string().min(1, "candidate.id requis"),
    name: z.string().min(1, "candidate.name requis"),
    email: z.string().nullable(),
  }),
  job: z.object({
    id: z.string().nullable(),
    title: z.string().min(1, "job.title requis"),
  }),
  interview: z.object({
    format: z.nativeEnum(InterviewFormat),
    scheduledAt: z.string().refine(
      (val) => !isNaN(Date.parse(val)),
      { message: "interview.scheduledAt doit être une date valide" }
    ),
    completedAt: z.string().refine(
      (val) => !isNaN(Date.parse(val)),
      { message: "interview.completedAt doit être une date valide" }
    ),
    durationMinutes: z.number().int().positive("durationMinutes doit être positif"),
  }),
  recruiter: z.object({
    name: z.string().min(1, "recruiter.name requis"),
    email: z.string().nullable(),
  }),
  feedbackStatusUrl: z.string().url("feedbackStatusUrl doit être une URL valide"),
});

export type N8nInterviewCompletedPayload = z.infer<typeof n8nInterviewCompletedPayloadSchema>;

// ==============================================================================
// 4. n8n Dispatch Outcome Contract
// ==============================================================================

export interface N8nDispatchResult {
  success: boolean;
  status: WorkflowStatus;
  statusCode?: number;
  error?: string;
  dispatchedAt?: string;
  calendarEventId?: string | null;
  meetUrl?: string | null;
  rawResponse?: Record<string, any> | null;
}

// ==============================================================================
// 5. Candidate Interview View Model (ATS UI)
// ==============================================================================

export type FeedbackState = "PENDING" | "SUBMITTED" | "OVERDUE";

export interface CandidateInterviewItem {
  id: string;
  candidateId: string;
  title: string;
  scheduledAt: string;
  completedAt?: string | null;
  feedbackDueAt?: string | null;
  feedbackState?: FeedbackState;
  durationMinutes: number;
  format: InterviewFormat;
  location: string | null;
  status: InterviewStatus;
  createdAt: string;
  workflowEvent?: {
    id: string;
    status: WorkflowStatus;
    createdAt: string;
    error?: string | null;
  } | null;
}

// ==============================================================================
// 6. Global Interview List & Counters (ATS /entretiens)
// ==============================================================================

export interface InterviewListItem {
  id: string;
  candidateId: string;
  candidateName: string;
  candidateEmail: string;
  candidatePhone?: string | null;
  candidateLocation?: string | null;
  jobId?: string | null;
  jobTitle: string;
  jobDepartment?: string | null;
  title: string;
  scheduledAt: string;
  completedAt?: string | null;
  feedbackDueAt?: string | null;
  feedbackState?: FeedbackState;
  durationMinutes: number;
  format: InterviewFormat;
  location: string | null;
  status: InterviewStatus;
  createdAt: string;
  workflowEvent?: {
    id: string;
    status: WorkflowStatus;
    createdAt: string;
    error?: string | null;
  } | null;
}

export interface InterviewCounts {
  total: number;
  upcoming: number;
  today: number;
  completed: number;
  cancelled: number;
}

// ==============================================================================
// 7. Interview Detail Model (/entretiens/[id])
// ==============================================================================

export interface InterviewDetailData {
  id: string;
  candidateId: string;
  title: string;
  scheduledAt: string;
  completedAt?: string | null;
  feedbackDueAt?: string | null;
  feedbackState?: FeedbackState;
  durationMinutes: number;
  format: InterviewFormat;
  location: string | null;
  status: InterviewStatus;
  createdAt: string;
  updatedAt: string;
  participants: Array<{
    id: string;
    email: string;
    name: string;
    role: string;
  }>;
  workflowEvent?: {
    id: string;
    status: WorkflowStatus;
    createdAt: string;
    error?: string | null;
  } | null;
  candidate: {
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
    location: string | null;
    pipelineStatus: string;
    hiringDecision: string;
    factualSummary: string | null;
    job: {
      id: string;
      title: string;
      department: string;
      location: string;
    } | null;
    facts: Array<{
      id: string;
      factType: string;
      title: string;
      organization: string | null;
      startDate: string | null;
      endDate: string | null;
      description: string | null;
      sourceEvidence: string;
    }>;
    assessments: Array<{
      id: string;
      criterionId: string;
      criterionTitle: string;
      criterionCategory: string;
      criterionImportance: string;
      status: string;
      explanation: string;
      evidenceQuotes: string[];
    }>;
    notes: Array<{
      id: string;
      authorName: string;
      content: string;
      createdAt: string;
    }>;
    interviewQuestions: Array<{
      question: string;
      relatedCriterionTitle?: string;
      rationale?: string;
    }>;
  };
}

// ==============================================================================
// 3b. n8n INTERVIEW_CANCELLED Webhook Payload Contract
// ==============================================================================

export const n8nInterviewCancelledPayloadSchema = z.object({
  event: z.literal("INTERVIEW_CANCELLED"),
  interviewId: z.string().min(1, "interviewId requis"),
  calendarEventId: z.string().optional().nullable(),
  candidate: z.object({
    id: z.string().min(1, "candidate.id requis"),
    name: z.string().min(1, "candidate.name requis"),
    email: z.string().min(1, "candidate.email requis"),
  }),
  job: z.object({
    id: z.string().min(1, "job.id requis"),
    title: z.string().min(1, "job.title requis"),
  }),
  interview: z.object({
    format: z.string().min(1, "interview.format requis"),
    scheduledAt: z.string().refine(
      (val) => !isNaN(Date.parse(val)),
      { message: "interview.scheduledAt doit être une date valide" }
    ),
    durationMinutes: z.number().int().positive("durationMinutes doit être positif"),
    location: z.string(),
  }),
  recruiter: z.object({
    name: z.string(),
    email: z.string(),
  }),
});

export type N8nInterviewCancelledPayload = z.infer<typeof n8nInterviewCancelledPayloadSchema>;

// ==============================================================================
// 3c. n8n INTERVIEW_RESCHEDULED Webhook Payload Contract
// ==============================================================================

export const n8nInterviewRescheduledPayloadSchema = z.object({
  event: z.literal("INTERVIEW_RESCHEDULED"),
  interviewId: z.string().min(1, "interviewId requis"),
  calendarEventId: z.string().optional().nullable(),
  candidate: z.object({
    id: z.string().min(1, "candidate.id requis"),
    name: z.string().min(1, "candidate.name requis"),
    email: z.string().min(1, "candidate.email requis"),
  }),
  job: z.object({
    id: z.string().min(1, "job.id requis"),
    title: z.string().min(1, "job.title requis"),
  }),
  interview: z.object({
    format: z.string().min(1, "interview.format requis"),
    scheduledAt: z.string().refine(
      (val) => !isNaN(Date.parse(val)),
      { message: "interview.scheduledAt doit être une date valide" }
    ),
    durationMinutes: z.number().int().positive("durationMinutes doit être positif"),
    location: z.string(),
    notes: z.string().optional().default(""),
  }),
  recruiter: z.object({
    name: z.string(),
    email: z.string(),
  }),
});

export type N8nInterviewRescheduledPayload = z.infer<typeof n8nInterviewRescheduledPayloadSchema>;

// ==============================================================================
// 7. Recruiter Status Update Schema
// ==============================================================================

export const updateInterviewStatusSchema = z.object({
  status: z.nativeEnum(InterviewStatus, {
    errorMap: () => ({ message: "Statut d'entretien invalide (SCHEDULED, COMPLETED, CANCELLED, DECLINED)." }),
  }),
});

export type UpdateInterviewStatusInput = z.infer<typeof updateInterviewStatusSchema>;

export const updateInterviewSchema = z.object({
  status: z.nativeEnum(InterviewStatus, {
    errorMap: () => ({ message: "Statut d'entretien invalide (SCHEDULED, COMPLETED, CANCELLED, DECLINED)." }),
  }).optional(),
  scheduledAt: z
    .string()
    .refine((val) => !isNaN(Date.parse(val)), {
      message: "Date et heure invalides (format ISO 8601 requis).",
    })
    .optional(),
  durationMinutes: z.coerce
    .number()
    .int()
    .min(15, "Durée minimale : 15 min")
    .max(240, "Durée maximale : 240 min")
    .optional(),
  format: z.nativeEnum(InterviewFormat).optional(),
  location: z.string().min(1, "Le lieu ou lien visio est requis.").optional(),
  notes: z.string().optional(),
  title: z.string().optional(),
  recruiterName: z.string().optional(),
  recruiterEmail: z.string().email("Email recruteur invalide").optional(),
});

export type UpdateInterviewInput = z.infer<typeof updateInterviewSchema>;

// ==============================================================================
// 9. Interview Feedback Status Response & Slice 3D Contracts
// ==============================================================================

export interface InterviewFeedbackStatusData {
  interviewId: string;
  candidateId: string;
  interviewStatus: InterviewStatus;
  completedAt: string | null;
  feedbackDueAt: string | null;
  feedbackSubmitted: boolean;
  feedbackCount: number;
  latestFeedbackAt: string | null;
  feedbackState: FeedbackState;
  overdue: boolean;
  daysOverdue: number;
  slaDays: number;
  interviewer?: {
    name: string;
    email: string | null;
  } | null;
}

export interface InterviewFeedbackStatusResponse {
  success: boolean;
  data: InterviewFeedbackStatusData;
  error?: string;
}

// ==============================================================================
// 10. n8n INTERVIEW_FEEDBACK_OVERDUE Webhook Payload Contract
// ==============================================================================

export const n8nInterviewFeedbackOverduePayloadSchema = z.object({
  event: z.literal("INTERVIEW_FEEDBACK_OVERDUE"),
  interviewId: z.string().min(1, "interviewId requis"),
  candidateId: z.string().min(1, "candidateId requis"),
  candidateName: z.string().min(1, "candidateName requis"),
  candidate: z
    .object({
      id: z.string().optional(),
      name: z.string().optional(),
      email: z.string().nullable().optional(),
    })
    .optional(),
  jobId: z.string().nullable(),
  jobTitle: z.string().min(1, "jobTitle requis"),
  job: z
    .object({
      id: z.string().nullable().optional(),
      title: z.string().optional(),
    })
    .optional(),
  interview: z
    .object({
      format: z.string().optional(),
      scheduledAt: z.string().optional(),
      completedAt: z.string().optional(),
      durationMinutes: z.number().optional(),
    })
    .optional(),
  interviewer: z.object({
    name: z.string().min(1, "interviewer.name requis"),
    email: z.string().nullable(),
  }),
  recruiter: z
    .object({
      name: z.string().optional(),
      email: z.string().nullable().optional(),
    })
    .optional(),
  completedAt: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: "completedAt doit être une date valide",
  }),
  feedbackDueAt: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: "feedbackDueAt doit être une date valide",
  }),
  overdueAt: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: "overdueAt doit être une date valide",
  }),
  daysOverdue: z.number().optional(),
  feedbackStatusUrl: z.string().optional(),
});

export type N8nInterviewFeedbackOverduePayload = z.infer<typeof n8nInterviewFeedbackOverduePayloadSchema>;

// ==============================================================================
// 11. Human Recruiter Feedback Action Schemas
// ==============================================================================

export const feedbackActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("REQUEST_REMINDER"),
    actorEmail: z.string().email().optional(),
  }),
  z.object({
    action: z.literal("RESOLVE_MANUALLY"),
    note: z.string().min(1, "La note de résolution est requise"),
    authorName: z.string().optional(),
    actorEmail: z.string().email().optional(),
  }),
  z.object({
    action: z.literal("EXTEND_SLA"),
    additionalDays: z.number().int().min(1).max(30).default(5),
    actorEmail: z.string().email().optional(),
  }),
]);

export type FeedbackActionInput = z.infer<typeof feedbackActionSchema>;

