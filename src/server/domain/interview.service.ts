import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { n8nService, N8nService } from "@/server/integrations/n8n/n8n.service";
import {
  CreateInterviewInput,
  createInterviewSchema,
  N8nInterviewScheduledPayload,
  N8nInterviewCompletedPayload,
  N8nInterviewCancelledPayload,
  N8nInterviewRescheduledPayload,
  UpdateInterviewInput,
  N8nDispatchResult,
  CandidateInterviewItem,
  InterviewListItem,
  InterviewDetailData,
  InterviewCounts,
  InterviewFeedbackStatusData,
  N8nInterviewFeedbackOverduePayload,
  FeedbackState,
} from "@/types/interview";
import {
  InterviewStatus,
  ParticipantRole,
  PipelineStatus,
  WorkflowStatus,
  WorkflowType,
} from "@prisma/client";
import { auditService, AuditAction } from "./audit.service";

export class InterviewService {
  constructor(private readonly n8n: N8nService = n8nService) { }

  /**
   * Schedules a new interview for a candidate:
   * 1. Persists local Interview & participants in PostgreSQL (data integrity first).
   * 2. Advances candidate pipelineStatus to INTERVIEW.
   * 3. Dispatches the INTERVIEW_SCHEDULED contract payload to the n8n webhook.
   * 4. Tracks dispatch state in WorkflowEvent (DISPATCHED vs FAILED).
   */
  async scheduleInterview(candidateId: string, rawInput: CreateInterviewInput) {
    // Validate input
    const input = createInterviewSchema.parse(rawInput);
    const scheduledDate = new Date(input.scheduledAt);

    // 1. Fetch candidate with assigned job
    const candidate = await prisma.candidate.findUnique({
      where: { id: candidateId },
      include: {
        job: true,
      },
    });

    if (!candidate) {
      throw new Error("Candidat introuvable.");
    }

    if (!candidate.job) {
      throw new Error(
        "Ce candidat n'est pas encore assigné à un poste. Veuillez d'abord lui assigner une offre d'emploi avant de planifier un entretien."
      );
    }

    if (!candidate.email || candidate.email.trim().length === 0) {
      throw new Error("Le candidat doit posséder une adresse email valide pour recevoir une invitation d'entretien.");
    }

    // 2. Idempotency & Duplicate Protection:
    // Only ACTIVE interviews (status: SCHEDULED) participate in conflict detection.
    // Inactive or historical interviews (CANCELLED, DECLINED, COMPLETED) MUST NOT block new scheduling.
    const existingSameSlot = await prisma.interview.findFirst({
      where: {
        candidateId,
        status: InterviewStatus.SCHEDULED,
        scheduledAt: {
          gte: new Date(scheduledDate.getTime() - 15 * 60000),
          lte: new Date(scheduledDate.getTime() + 15 * 60000),
        },
      },
    });

    if (existingSameSlot) {
      throw new Error(
        "Un entretien est déjà planifié pour ce candidat à un créneau horaire identique ou très proche."
      );
    }

    const recruiterName = input.recruiterName || env.CALENDAR_ORGANIZER_NAME || "Yessine Fakhfakh";
    const recruiterEmail = input.recruiterEmail || env.CALENDAR_ORGANIZER_EMAIL || "yecinefakhfakh@gmail.com";

    const title =
      input.title ||
      `Entretien ${input.format} — ${candidate.fullName} [${candidate.job.title}]`;

    // 3. Persist local Interview and update candidate pipelineStatus atomically
    const interview = await prisma.$transaction(async (tx) => {
      const createdInterview = await tx.interview.create({
        data: {
          candidateId,
          title,
          scheduledAt: scheduledDate,
          durationMinutes: input.durationMinutes,
          format: input.format,
          meetingUrl: input.location,
          status: InterviewStatus.SCHEDULED,
          participants: {
            create: [
              {
                email: candidate.email,
                name: candidate.fullName,
                role: ParticipantRole.CANDIDATE,
              },
              {
                email: recruiterEmail,
                name: recruiterName,
                role: ParticipantRole.INTERVIEWER,
              },
            ],
          },
        },
        include: {
          participants: true,
        },
      });

      if (candidate.pipelineStatus === PipelineStatus.NEW || candidate.pipelineStatus === PipelineStatus.TO_REVIEW) {
        await tx.candidate.update({
          where: { id: candidateId },
          data: { pipelineStatus: PipelineStatus.INTERVIEW },
        });
      }

      return createdInterview;
    });

    // 5. Construct contract payload for n8n
    const n8nPayload: N8nInterviewScheduledPayload = {
      event: "INTERVIEW_SCHEDULED",
      interviewId: interview.id,
      candidate: {
        id: candidate.id,
        name: candidate.fullName,
        email: candidate.email,
      },
      job: {
        id: candidate.job.id,
        title: candidate.job.title,
      },
      interview: {
        format: interview.format,
        scheduledAt: scheduledDate.toISOString(),
        durationMinutes: interview.durationMinutes,
        location: input.location,
        notes: input.notes || "",
      },
      recruiter: {
        name: recruiterName,
        email: recruiterEmail,
      },
    };

    // 6. Record WorkflowEvent in PostgreSQL
    const workflowEvent = await prisma.workflowEvent.create({
      data: {
        candidateId,
        workflowType: WorkflowType.INTERVIEW_SCHEDULED,
        status: WorkflowStatus.PENDING_HUMAN_APPROVAL,
        payload: {
          ...n8nPayload,
          localInterviewId: interview.id,
        },
      },
    });

    // 7. Dispatch payload to n8n webhook
    const dispatchResult: N8nDispatchResult = await this.n8n.dispatchInterviewScheduled(n8nPayload);

    // 8. Update WorkflowEvent status based on dispatch outcome
    await prisma.workflowEvent.update({
      where: { id: workflowEvent.id },
      data: {
        status: dispatchResult.status,
        payload: {
          ...n8nPayload,
          localInterviewId: interview.id,
          calendarEventId: dispatchResult.calendarEventId,
          meetUrl: dispatchResult.meetUrl,
          dispatchResult: {
            statusCode: dispatchResult.statusCode,
            error: dispatchResult.error,
            dispatchedAt: dispatchResult.dispatchedAt,
            calendarEventId: dispatchResult.calendarEventId,
            meetUrl: dispatchResult.meetUrl,
          },
        },
      },
    });

    if (dispatchResult.meetUrl) {
      await prisma.interview.update({
        where: { id: interview.id },
        data: { meetingUrl: dispatchResult.meetUrl },
      });
    }

    await auditService.log({
      actorEmail: recruiterEmail,
      action: AuditAction.INTERVIEW_CREATED,
      targetEntity: "Interview",
      targetId: interview.id,
      metadata: {
        candidateId,
        candidateName: candidate.fullName,
        format: interview.format,
        scheduledAt: scheduledDate.toISOString(),
        durationMinutes: interview.durationMinutes,
      },
    });

    return {
      interview: {
        id: interview.id,
        candidateId: interview.candidateId,
        title: interview.title,
        scheduledAt: interview.scheduledAt.toISOString(),
        durationMinutes: interview.durationMinutes,
        format: interview.format,
        location: interview.meetingUrl,
        status: interview.status,
        createdAt: interview.createdAt.toISOString(),
        workflowEvent: {
          id: workflowEvent.id,
          status: dispatchResult.status,
          createdAt: workflowEvent.createdAt ? workflowEvent.createdAt.toISOString() : new Date().toISOString(),
          error: dispatchResult.error || null,
        },
      },
      dispatchResult,
    };
  }

  /**
   * Retrieves all interviews for a candidate with their associated automation dispatch status.
   */
  async getCandidateInterviews(candidateId: string): Promise<CandidateInterviewItem[]> {
    const interviews = await prisma.interview.findMany({
      where: { candidateId },
      orderBy: { scheduledAt: "desc" },
    });

    const workflowEvents = await prisma.workflowEvent.findMany({
      where: {
        candidateId,
        workflowType: {
          in: [WorkflowType.INTERVIEW_SCHEDULED, WorkflowType.INTERVIEW_COMPLETED],
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const notes = await prisma.note.findMany({
      where: { candidateId },
      select: { createdAt: true },
    });

    const now = new Date();
    const slaDays = env.INTERVIEW_FEEDBACK_SLA_DAYS || 5;

    return interviews.map((interview) => {
      // Match latest workflow event for this interview
      const matchingEvent = workflowEvents.find((we) => {
        if (we.payload && typeof we.payload === "object") {
          return (
            (we.payload as any).interviewId === interview.id ||
            (we.payload as any).localInterviewId === interview.id
          );
        }
        return false;
      });

      let feedbackState: FeedbackState | undefined = undefined;
      if (interview.status === InterviewStatus.COMPLETED) {
        const cutoff = interview.completedAt ?? interview.scheduledAt;
        const hasFeedback = notes.some((n) => n.createdAt >= cutoff);
        if (hasFeedback) {
          feedbackState = "SUBMITTED";
        } else {
          const dueAt =
            interview.feedbackDueAt ??
            (interview.completedAt
              ? new Date(interview.completedAt.getTime() + slaDays * 86400000)
              : null);
          feedbackState = dueAt && now.getTime() > dueAt.getTime() ? "OVERDUE" : "PENDING";
        }
      }

      return {
        id: interview.id,
        candidateId: interview.candidateId,
        title: interview.title,
        scheduledAt: interview.scheduledAt.toISOString(),
        completedAt: interview.completedAt ? interview.completedAt.toISOString() : null,
        feedbackDueAt: interview.feedbackDueAt ? interview.feedbackDueAt.toISOString() : null,
        feedbackState,
        durationMinutes: interview.durationMinutes,
        format: interview.format,
        location: interview.meetingUrl,
        status: interview.status,
        createdAt: interview.createdAt.toISOString(),
        workflowEvent: matchingEvent
          ? {
            id: matchingEvent.id,
            status: matchingEvent.status,
            createdAt: matchingEvent.createdAt.toISOString(),
            error: (matchingEvent.payload as any)?.dispatchResult?.error || null,
          }
          : null,
      };
    });
  }

  /**
   * Retrieves all interviews across candidates with candidate and job relations,
   * along with automation status and summary KPI counts.
   */
  async getAllInterviews(filters?: {
    status?: string;
    format?: string;
    search?: string;
  }): Promise<{
    interviews: InterviewListItem[];
    counts: InterviewCounts;
  }> {
    const rawInterviews = await prisma.interview.findMany({
      include: {
        candidate: {
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            location: true,
            job: {
              select: {
                id: true,
                title: true,
                department: true,
              },
            },
            notes: {
              select: {
                createdAt: true,
              },
            },
          },
        },
        participants: true,
      },
      orderBy: { scheduledAt: "asc" },
    });

    const workflowEvents = await prisma.workflowEvent.findMany({
      where: {
        workflowType: {
          in: [WorkflowType.INTERVIEW_SCHEDULED, WorkflowType.INTERVIEW_COMPLETED],
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    let totalCount = 0;
    let upcomingCount = 0;
    let todayCount = 0;
    let completedCount = 0;
    let cancelledCount = 0;

    const mappedList: InterviewListItem[] = rawInterviews.map((interview) => {
      const scheduledTime = new Date(interview.scheduledAt);

      // KPI Counts
      totalCount++;
      if (interview.status === InterviewStatus.SCHEDULED && scheduledTime >= now) {
        upcomingCount++;
      }
      if (scheduledTime >= startOfToday && scheduledTime <= endOfToday) {
        todayCount++;
      }
      if (interview.status === InterviewStatus.COMPLETED) {
        completedCount++;
      }
      if (interview.status === InterviewStatus.CANCELLED || interview.status === InterviewStatus.DECLINED) {
        cancelledCount++;
      }

      const matchingEvent = workflowEvents.find((we) => {
        if (we.payload && typeof we.payload === "object") {
          return (
            (we.payload as any).interviewId === interview.id ||
            (we.payload as any).localInterviewId === interview.id
          );
        }
        return false;
      });

      let feedbackState: FeedbackState | undefined = undefined;
      if (interview.status === InterviewStatus.COMPLETED) {
        const cutoff = interview.completedAt ?? interview.scheduledAt;
        const hasFeedback = (interview.candidate?.notes || []).some((n) => n.createdAt >= cutoff);
        if (hasFeedback) {
          feedbackState = "SUBMITTED";
        } else {
          const slaDays = env.INTERVIEW_FEEDBACK_SLA_DAYS || 5;
          const dueAt =
            interview.feedbackDueAt ??
            (interview.completedAt
              ? new Date(interview.completedAt.getTime() + slaDays * 86400000)
              : null);
          feedbackState = dueAt && now.getTime() > dueAt.getTime() ? "OVERDUE" : "PENDING";
        }
      }

      return {
        id: interview.id,
        candidateId: interview.candidateId,
        candidateName: interview.candidate.fullName,
        candidateEmail: interview.candidate.email,
        candidatePhone: interview.candidate.phone,
        candidateLocation: interview.candidate.location,
        jobId: interview.candidate.job?.id || null,
        jobTitle: interview.candidate.job?.title || "Poste non assigné",
        jobDepartment: interview.candidate.job?.department || null,
        title: interview.title,
        scheduledAt: interview.scheduledAt.toISOString(),
        completedAt: interview.completedAt ? interview.completedAt.toISOString() : null,
        feedbackDueAt: interview.feedbackDueAt ? interview.feedbackDueAt.toISOString() : null,
        feedbackState,
        durationMinutes: interview.durationMinutes,
        format: interview.format,
        location: interview.meetingUrl,
        status: interview.status,
        createdAt: interview.createdAt.toISOString(),
        workflowEvent: matchingEvent
          ? {
            id: matchingEvent.id,
            status: matchingEvent.status,
            createdAt: matchingEvent.createdAt.toISOString(),
            error: (matchingEvent.payload as any)?.dispatchResult?.error || null,
          }
          : null,
      };
    });

    // Optional server-side filtering
    let filtered = mappedList;
    if (filters?.status && filters.status !== "ALL") {
      if (filters.status === "UPCOMING") {
        filtered = filtered.filter(
          (i) => i.status === InterviewStatus.SCHEDULED && new Date(i.scheduledAt) >= now
        );
      } else if (filters.status === "TODAY") {
        filtered = filtered.filter((i) => {
          const d = new Date(i.scheduledAt);
          return d >= startOfToday && d <= endOfToday;
        });
      } else {
        filtered = filtered.filter((i) => i.status === filters.status);
      }
    }

    if (filters?.format && filters.format !== "ALL") {
      filtered = filtered.filter((i) => i.format === filters.format);
    }

    if (filters?.search && filters.search.trim().length > 0) {
      const q = filters.search.trim().toLowerCase();
      filtered = filtered.filter(
        (i) =>
          i.candidateName.toLowerCase().includes(q) ||
          i.candidateEmail.toLowerCase().includes(q) ||
          i.jobTitle.toLowerCase().includes(q)
      );
    }

    return {
      interviews: filtered,
      counts: {
        total: totalCount,
        upcoming: upcomingCount,
        today: todayCount,
        completed: completedCount,
        cancelled: cancelledCount,
      },
    };
  }

  /**
   * Retrieves a single interview by ID with full preparation context:
   * candidate dossier snippet, Slice 2 AI-generated interview questions,
   * criteria assessments with evidence quotes, recruiter notes, and participants.
   */
  async getInterviewById(interviewId: string): Promise<InterviewDetailData | null> {
    const interview = await prisma.interview.findUnique({
      where: { id: interviewId },
      include: {
        participants: true,
        candidate: {
          include: {
            job: {
              include: {
                criteria: {
                  orderBy: { createdAt: "asc" },
                },
              },
            },
            facts: {
              orderBy: { createdAt: "asc" },
            },
            assessments: {
              include: {
                criterion: true,
              },
              orderBy: { createdAt: "asc" },
            },
            notes: {
              orderBy: { createdAt: "desc" },
            },
            workflowEvents: {
              where: { workflowType: WorkflowType.APPLICATION_INGESTION },
              orderBy: { createdAt: "desc" },
              take: 1,
            },
          },
        },
      },
    });

    if (!interview) {
      return null;
    }

    // Find dispatch workflow event for this interview (prefer COMPLETED event if present, else SCHEDULED)
    const workflowEvents = await prisma.workflowEvent.findMany({
      where: {
        candidateId: interview.candidateId,
        workflowType: {
          in: [WorkflowType.INTERVIEW_COMPLETED, WorkflowType.INTERVIEW_SCHEDULED],
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const dispatchEvent = workflowEvents.find((we) => {
      if (we.payload && typeof we.payload === "object") {
        return (
          (we.payload as any).interviewId === interview.id ||
          (we.payload as any).localInterviewId === interview.id
        );
      }
      return false;
    });

    // Extract Slice 2 AI-generated interview questions if available
    const ingestionEvent = interview.candidate.workflowEvents[0];
    const interviewQuestions =
      ingestionEvent?.payload &&
        typeof ingestionEvent.payload === "object" &&
        "interviewQuestions" in ingestionEvent.payload
        ? (ingestionEvent.payload as any).interviewQuestions
        : [];

    let feedbackState: FeedbackState | undefined = undefined;
    if (interview.status === InterviewStatus.COMPLETED) {
      const cutoff = interview.completedAt ?? interview.scheduledAt;
      const hasFeedback = (interview.candidate?.notes || []).some((n) => n.createdAt >= cutoff);
      if (hasFeedback) {
        feedbackState = "SUBMITTED";
      } else {
        const slaDays = env.INTERVIEW_FEEDBACK_SLA_DAYS || 5;
        const now = new Date();
        const dueAt =
          interview.feedbackDueAt ??
          (interview.completedAt
            ? new Date(interview.completedAt.getTime() + slaDays * 86400000)
            : null);
        feedbackState = dueAt && now.getTime() > dueAt.getTime() ? "OVERDUE" : "PENDING";
      }
    }

    return {
      id: interview.id,
      candidateId: interview.candidateId,
      title: interview.title,
      scheduledAt: interview.scheduledAt.toISOString(),
      completedAt: interview.completedAt ? interview.completedAt.toISOString() : null,
      feedbackDueAt: interview.feedbackDueAt ? interview.feedbackDueAt.toISOString() : null,
      feedbackState,
      durationMinutes: interview.durationMinutes,
      format: interview.format,
      location: interview.meetingUrl,
      status: interview.status,
      createdAt: interview.createdAt.toISOString(),
      updatedAt: interview.updatedAt.toISOString(),
      participants: interview.participants.map((p) => ({
        id: p.id,
        email: p.email,
        name: p.name,
        role: p.role,
      })),
      workflowEvent: dispatchEvent
        ? {
          id: dispatchEvent.id,
          status: dispatchEvent.status,
          createdAt: dispatchEvent.createdAt.toISOString(),
          error: (dispatchEvent.payload as any)?.dispatchResult?.error || null,
        }
        : null,
      candidate: {
        id: interview.candidate.id,
        fullName: interview.candidate.fullName,
        email: interview.candidate.email,
        phone: interview.candidate.phone,
        location: interview.candidate.location,
        pipelineStatus: interview.candidate.pipelineStatus,
        hiringDecision: interview.candidate.hiringDecision,
        factualSummary: interview.candidate.factualSummary,
        job: interview.candidate.job
          ? {
            id: interview.candidate.job.id,
            title: interview.candidate.job.title,
            department: interview.candidate.job.department,
            location: interview.candidate.job.location,
          }
          : null,
        facts: interview.candidate.facts.map((f) => ({
          id: f.id,
          factType: f.factType,
          title: f.title,
          organization: f.organization,
          startDate: f.startDate,
          endDate: f.endDate,
          description: f.description,
          sourceEvidence: f.sourceEvidence,
        })),
        assessments: interview.candidate.assessments.map((a) => ({
          id: a.id,
          criterionId: a.criterionId,
          criterionTitle: a.criterion.title,
          criterionCategory: a.criterion.category,
          criterionImportance: a.criterion.importance,
          status: a.status,
          explanation: a.reasoning,
          evidenceQuotes: a.evidenceQuote ? a.evidenceQuote.split("\n\n").filter(Boolean) : [],
        })),
        notes: interview.candidate.notes.map((n) => ({
          id: n.id,
          authorName: n.authorName,
          content: n.content,
          createdAt: n.createdAt.toISOString(),
        })),
        interviewQuestions,
      },
    };
  }

  /**
   * Completes an interview:
   * 1. Loads interview and validates current status.
   * 2. Rejects if CANCELLED or DECLINED.
   * 3. If already COMPLETED: idempotent return without updating completedAt or re-dispatching n8n.
   * 4. If SCHEDULED:
   *    a. Persists status = COMPLETED, completedAt = now() in PostgreSQL first.
   *    b. Dispatches INTERVIEW_COMPLETED to n8n webhook.
   *    c. Records WorkflowEvent with DISPATCHED or FAILED status.
   *    d. Returns completed interview and dispatch result.
   */
  async completeInterview(interviewId: string) {
    const interview = await prisma.interview.findUnique({
      where: { id: interviewId },
      include: {
        candidate: {
          include: {
            job: true,
          },
        },
        participants: true,
      },
    });

    if (!interview) {
      throw new Error(`Entretien avec l'identifiant ${interviewId} introuvable.`);
    }

    // Reject invalid state transitions
    if (interview.status === InterviewStatus.CANCELLED) {
      throw new Error("Impossible de marquer comme terminé un entretien annulé.");
    }

    if (interview.status === InterviewStatus.DECLINED) {
      throw new Error("Impossible de marquer comme terminé un entretien décliné.");
    }

    // Idempotency: If already completed, return existing state without duplicate side-effects
    if (interview.status === InterviewStatus.COMPLETED) {
      const existingEvent = await prisma.workflowEvent.findFirst({
        where: {
          candidateId: interview.candidateId,
          workflowType: WorkflowType.INTERVIEW_COMPLETED,
        },
        orderBy: { createdAt: "desc" },
      });

      return {
        interview: {
          id: interview.id,
          candidateId: interview.candidateId,
          title: interview.title,
          scheduledAt: interview.scheduledAt.toISOString(),
          completedAt: interview.completedAt ? interview.completedAt.toISOString() : interview.updatedAt.toISOString(),
          feedbackDueAt: interview.feedbackDueAt ? interview.feedbackDueAt.toISOString() : null,
          durationMinutes: interview.durationMinutes,
          format: interview.format,
          location: interview.meetingUrl,
          status: interview.status,
          createdAt: interview.createdAt.toISOString(),
          updatedAt: interview.updatedAt.toISOString(),
          workflowEvent: existingEvent
            ? {
              id: existingEvent.id,
              status: existingEvent.status,
              createdAt: existingEvent.createdAt.toISOString(),
              error: (existingEvent.payload as any)?.dispatchResult?.error || null,
            }
            : null,
        },
        idempotent: true,
        dispatchResult: {
          success: true,
          status: existingEvent?.status || WorkflowStatus.DISPATCHED,
        },
      };
    }

    // Status is SCHEDULED -> Transition to COMPLETED
    const completedAt = new Date();
    const slaDays = env.INTERVIEW_FEEDBACK_SLA_DAYS || 5;
    const feedbackDueAt = new Date(completedAt.getTime() + slaDays * 24 * 60 * 60 * 1000);

    // 1. Persist local interview completion FIRST
    const updated = await prisma.interview.update({
      where: { id: interviewId },
      data: {
        status: InterviewStatus.COMPLETED,
        completedAt,
        feedbackDueAt,
      },
      include: {
        participants: true,
        candidate: {
          include: {
            job: true,
          },
        },
      },
    });

    // 2. Build contract payload for n8n
    const participants = updated.participants || [];
    const interviewer = participants.find(
      (p) => p.role === ParticipantRole.INTERVIEWER
    );
    const recruiterName = interviewer?.name || env.CALENDAR_ORGANIZER_NAME || "ZEN Talent Acquisition";
    const recruiterEmail = interviewer?.email || env.CALENDAR_ORGANIZER_EMAIL || "recruitment@zen.com";

    const appBaseUrl =
      process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const feedbackStatusUrl = `${appBaseUrl.replace(/\/$/, "")}/api/interviews/${updated.id}/feedback-status`;

    const candidate = updated.candidate || ({} as any);

    const n8nPayload: N8nInterviewCompletedPayload = {
      event: "INTERVIEW_COMPLETED",
      interviewId: updated.id,
      candidate: {
        id: candidate.id || updated.candidateId,
        name: candidate.fullName || "Candidat",
        email: candidate.email || null,
      },
      job: {
        id: candidate.job?.id || null,
        title: candidate.job?.title || "Poste non assigné",
      },
      interview: {
        format: updated.format,
        scheduledAt: updated.scheduledAt.toISOString(),
        completedAt: completedAt.toISOString(),
        durationMinutes: updated.durationMinutes,
      },
      recruiter: {
        name: recruiterName,
        email: recruiterEmail || null,
      },
      feedbackStatusUrl,
    };

    // 3. Dispatch payload to n8n webhook
    const dispatchResult: N8nDispatchResult = await this.n8n.dispatchInterviewCompleted(n8nPayload);

    // 4. Record WorkflowEvent in PostgreSQL
    const workflowEvent = await prisma.workflowEvent.create({
      data: {
        candidateId: updated.candidateId,
        workflowType: WorkflowType.INTERVIEW_COMPLETED,
        status: dispatchResult.status,
        payload: {
          ...n8nPayload,
          localInterviewId: updated.id,
          dispatchResult: {
            statusCode: dispatchResult.statusCode,
            error: dispatchResult.error,
            dispatchedAt: dispatchResult.dispatchedAt,
          },
        },
      },
    });

    await auditService.log({
      actorEmail: recruiterEmail,
      action: AuditAction.INTERVIEW_COMPLETED,
      targetEntity: "Interview",
      targetId: updated.id,
      metadata: {
        candidateId: updated.candidateId,
        completedAt: completedAt.toISOString(),
        feedbackDueAt: updated.feedbackDueAt?.toISOString() || null,
      },
    });

    return {
      interview: {
        id: updated.id,
        candidateId: updated.candidateId,
        title: updated.title,
        scheduledAt: updated.scheduledAt.toISOString(),
        completedAt: completedAt.toISOString(),
        feedbackDueAt: updated.feedbackDueAt ? updated.feedbackDueAt.toISOString() : null,
        durationMinutes: updated.durationMinutes,
        format: updated.format,
        location: updated.meetingUrl,
        status: updated.status,
        createdAt: updated.createdAt ? updated.createdAt.toISOString() : new Date().toISOString(),
        updatedAt: updated.updatedAt ? updated.updatedAt.toISOString() : new Date().toISOString(),
        workflowEvent: {
          id: workflowEvent.id,
          status: dispatchResult.status,
          createdAt: workflowEvent.createdAt ? workflowEvent.createdAt.toISOString() : new Date().toISOString(),
          error: dispatchResult.error || null,
        },
      },
      dispatchResult,
    };
  }

  /**
   * Retrieves the current feedback status for an interview.
   * A Note counts as feedback for an interview ONLY if:
   *   completedAt exists: note.createdAt >= interview.completedAt
   *   otherwise:          note.createdAt >= interview.scheduledAt
   */
  async getInterviewFeedbackStatus(interviewId: string): Promise<InterviewFeedbackStatusData> {
    const interview = await prisma.interview.findUnique({
      where: { id: interviewId },
      include: {
        participants: true,
      },
    });

    if (!interview) {
      throw new Error(`Entretien avec l'identifiant ${interviewId} introuvable.`);
    }

    // Cutoff rule: completedAt ?? scheduledAt
    const cutoff = interview.completedAt ?? interview.scheduledAt;

    // Query Candidate notes created on or after the cutoff timestamp.
    const notes = await prisma.note.findMany({
      where: {
        candidateId: interview.candidateId,
        createdAt: {
          gte: cutoff,
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    const feedbackSubmitted = notes.length > 0;
    const feedbackCount = notes.length;
    const latestFeedbackAt = notes.length > 0 ? notes[0].createdAt.toISOString() : null;

    const slaDays = env.INTERVIEW_FEEDBACK_SLA_DAYS || 5;
    const now = new Date();

    const dueAt =
      interview.feedbackDueAt ??
      (interview.completedAt
        ? new Date(interview.completedAt.getTime() + slaDays * 86400000)
        : null);

    let feedbackState: FeedbackState = "PENDING";
    let overdue = false;
    let daysOverdue = 0;

    if (feedbackSubmitted) {
      feedbackState = "SUBMITTED";
    } else if (interview.status === InterviewStatus.COMPLETED) {
      if (dueAt && now.getTime() > dueAt.getTime()) {
        feedbackState = "OVERDUE";
        overdue = true;
        daysOverdue = Math.max(0, Math.floor((now.getTime() - dueAt.getTime()) / 86400000));
      } else {
        feedbackState = "PENDING";
      }
    }

    const interviewerParticipant = (interview.participants || []).find(
      (p) => p.role === ParticipantRole.INTERVIEWER
    );

    return {
      interviewId: interview.id,
      candidateId: interview.candidateId,
      interviewStatus: interview.status,
      completedAt: interview.completedAt ? interview.completedAt.toISOString() : null,
      feedbackDueAt: dueAt ? dueAt.toISOString() : null,
      feedbackState,
      overdue,
      daysOverdue,
      slaDays,
      interviewer: interviewerParticipant
        ? {
            name: interviewerParticipant.name,
            email: interviewerParticipant.email,
          }
        : null,
      feedbackSubmitted,
      feedbackCount,
      latestFeedbackAt,
    };
  }

  /**
   * Cancels an interview:
   * 1. Loads interview with candidate (and job) and participants.
   * 2. Idempotent check: If already CANCELLED, returns immediately without duplicate n8n dispatch.
   * 3. Updates Interview.status = CANCELLED in PostgreSQL (record remains in DB for history).
   * 4. Constructs compliant N8nInterviewCancelledPayload with real DB values.
   * 5. Dispatches INTERVIEW_CANCELLED to n8n (triggers Google Calendar delete & Gmail cancellation).
   * 6. Records WorkflowEvent in PostgreSQL.
   */
  async cancelInterview(interviewId: string) {
    const existing = await prisma.interview.findUnique({
      where: { id: interviewId },
      include: {
        candidate: {
          include: {
            job: true,
          },
        },
        participants: true,
      },
    });

    if (!existing) {
      throw new Error(`Entretien avec l'identifiant ${interviewId} introuvable.`);
    }

    // Idempotency: If already CANCELLED, do not re-dispatch or duplicate email
    if (existing.status === InterviewStatus.CANCELLED) {
      return {
        id: existing.id,
        status: existing.status,
        updatedAt: existing.updatedAt.toISOString(),
        interview: {
          id: existing.id,
          candidateId: existing.candidateId,
          title: existing.title,
          scheduledAt: existing.scheduledAt.toISOString(),
          durationMinutes: existing.durationMinutes,
          format: existing.format,
          location: existing.meetingUrl,
          status: existing.status,
          createdAt: existing.createdAt.toISOString(),
          updatedAt: existing.updatedAt.toISOString(),
        },
        dispatchResult: {
          success: true,
          status: WorkflowStatus.DISPATCHED,
        },
        idempotent: true,
      };
    }

    // 1. Update status in PostgreSQL (record is NEVER deleted)
    const updated = await prisma.interview.update({
      where: { id: interviewId },
      data: { status: InterviewStatus.CANCELLED },
      include: {
        candidate: {
          include: {
            job: true,
          },
        },
        participants: true,
      },
    });

    // 2. Resolve recruiter details
    const candidate = updated.candidate;
    const interviewerParticipant = updated.participants.find(
      (p) => p.role === ParticipantRole.INTERVIEWER
    );
    const recruiterName =
      interviewerParticipant?.name || env.CALENDAR_ORGANIZER_NAME || "Yessine Fakhfakh";
    const recruiterEmail =
      interviewerParticipant?.email || env.CALENDAR_ORGANIZER_EMAIL || "yecinefakhfakh@gmail.com";

    // 3. Look up existing calendarEventId from previous workflow events
    const candidateEvents = await prisma.workflowEvent.findMany({
      where: { candidateId: candidate.id },
      orderBy: { createdAt: "desc" },
    });
    const matchingEvent = candidateEvents.find((e) => {
      const p = e.payload as any;
      return p?.localInterviewId === updated.id || p?.interviewId === updated.id;
    });
    const prevPayload = matchingEvent?.payload as any;
    const calendarEventId =
      prevPayload?.calendarEventId ||
      prevPayload?.dispatchResult?.calendarEventId ||
      undefined;

    // 4. Construct n8n contract payload
    const n8nPayload: N8nInterviewCancelledPayload = {
      event: "INTERVIEW_CANCELLED",
      interviewId: updated.id,
      calendarEventId,
      candidate: {
        id: candidate.id,
        name: candidate.fullName,
        email: candidate.email,
      },
      job: {
        id: candidate.job?.id || "unassigned-job",
        title: candidate.job?.title || "Poste non assigné",
      },
      interview: {
        format: updated.format,
        scheduledAt: updated.scheduledAt.toISOString(),
        durationMinutes: updated.durationMinutes,
        location: updated.meetingUrl || "Google Meet",
      },
      recruiter: {
        name: recruiterName,
        email: recruiterEmail,
      },
    };

    // 5. Dispatch to n8n webhook (Google Calendar Delete & Gmail Interview Cancelled)
    const dispatchResult: N8nDispatchResult = await this.n8n.dispatchInterviewCancelled(n8nPayload);

    // 6. Record WorkflowEvent in PostgreSQL
    const workflowEvent = await prisma.workflowEvent.create({
      data: {
        candidateId: candidate.id,
        workflowType: WorkflowType.INTERVIEW_SCHEDULED,
        status: dispatchResult.status,
        payload: {
          ...n8nPayload,
          calendarEventId,
          localInterviewId: updated.id,
          dispatchResult: {
            statusCode: dispatchResult.statusCode,
            error: dispatchResult.error,
            dispatchedAt: dispatchResult.dispatchedAt,
            calendarEventId,
          },
        },
      },
    });

    await auditService.log({
      actorEmail: recruiterEmail,
      action: AuditAction.INTERVIEW_CANCELLED,
      targetEntity: "Interview",
      targetId: updated.id,
      metadata: {
        candidateId: candidate.id,
        candidateName: candidate.fullName,
        scheduledAt: updated.scheduledAt.toISOString(),
      },
    });

    return {
      id: updated.id,
      status: updated.status,
      updatedAt: updated.updatedAt ? updated.updatedAt.toISOString() : new Date().toISOString(),
      interview: {
        id: updated.id,
        candidateId: updated.candidateId,
        title: updated.title,
        scheduledAt: updated.scheduledAt.toISOString(),
        durationMinutes: updated.durationMinutes,
        format: updated.format,
        location: updated.meetingUrl,
        status: updated.status,
        createdAt: updated.createdAt ? updated.createdAt.toISOString() : new Date().toISOString(),
        updatedAt: updated.updatedAt ? updated.updatedAt.toISOString() : new Date().toISOString(),
      },
      dispatchResult,
      workflowEvent: {
        id: workflowEvent.id,
        status: workflowEvent.status,
        createdAt: workflowEvent.createdAt ? workflowEvent.createdAt.toISOString() : new Date().toISOString(),
      },
    };
  }

  /**
   * Modifies / reschedules an existing scheduled interview:
   * 1. Validates existing interview exists and is currently SCHEDULED.
   * 2. Checks scheduling conflicts:
   *    - Excludes current interview itself (id != interviewId).
   *    - Only interviews with status SCHEDULED block the slot.
   *    - Inactive interviews (CANCELLED, DECLINED, COMPLETED) do NOT block.
   *    - Other SCHEDULED interviews in +/- 15 min window block.
   * 3. Updates interview fields in PostgreSQL (ID remains unchanged, status remains SCHEDULED).
   * 4. Constructs N8nInterviewRescheduledPayload.
   * 5. Dispatches INTERVIEW_RESCHEDULED to n8n (updates existing Google Calendar event and emails candidate).
   * 6. Records WorkflowEvent in PostgreSQL.
   */
  async rescheduleInterview(interviewId: string, rawInput: UpdateInterviewInput) {
    const existing = await prisma.interview.findUnique({
      where: { id: interviewId },
      include: {
        candidate: {
          include: {
            job: true,
          },
        },
        participants: true,
      },
    });

    if (!existing) {
      throw new Error(`Entretien avec l'identifiant ${interviewId} introuvable.`);
    }

    if (existing.status !== InterviewStatus.SCHEDULED) {
      throw new Error(
        `Seul un entretien au statut SCHEDULED peut être modifié ou replanifié (statut actuel: ${existing.status}).`
      );
    }

    const newScheduledDate = rawInput.scheduledAt
      ? new Date(rawInput.scheduledAt)
      : existing.scheduledAt;

    // Conflict detection: Exclude current interview itself, and only check SCHEDULED interviews
    const conflict = await prisma.interview.findFirst({
      where: {
        candidateId: existing.candidateId,
        id: { not: interviewId }, // Exclude current interview itself!
        status: InterviewStatus.SCHEDULED, // Only active SCHEDULED interviews block
        scheduledAt: {
          gte: new Date(newScheduledDate.getTime() - 15 * 60000),
          lte: new Date(newScheduledDate.getTime() + 15 * 60000),
        },
      },
    });

    if (conflict) {
      throw new Error(
        "Un entretien est déjà planifié pour ce candidat à un créneau horaire identique ou très proche."
      );
    }

    const updated = await prisma.interview.update({
      where: { id: interviewId },
      data: {
        scheduledAt: newScheduledDate,
        durationMinutes: rawInput.durationMinutes ?? existing.durationMinutes,
        format: rawInput.format ?? existing.format,
        meetingUrl: rawInput.location ?? existing.meetingUrl,
        title: rawInput.title ?? existing.title,
        status: InterviewStatus.SCHEDULED,
      },
      include: {
        candidate: {
          include: {
            job: true,
          },
        },
        participants: true,
      },
    });

    const candidate = updated.candidate;
    const interviewerParticipant = updated.participants.find(
      (p) => p.role === ParticipantRole.INTERVIEWER
    );
    const recruiterName =
      rawInput.recruiterName ||
      interviewerParticipant?.name ||
      env.CALENDAR_ORGANIZER_NAME ||
      "Yessine Fakhfakh";
    const recruiterEmail =
      rawInput.recruiterEmail ||
      interviewerParticipant?.email ||
      env.CALENDAR_ORGANIZER_EMAIL ||
      "yecinefakhfakh@gmail.com";

    const candidateEvents = await prisma.workflowEvent.findMany({
      where: { candidateId: candidate.id },
      orderBy: { createdAt: "desc" },
    });
    const matchingEvent = candidateEvents.find((e) => {
      const p = e.payload as any;
      return p?.localInterviewId === updated.id || p?.interviewId === updated.id;
    });
    const prevPayload = matchingEvent?.payload as any;
    const calendarEventId =
      prevPayload?.calendarEventId ||
      prevPayload?.dispatchResult?.calendarEventId ||
      undefined;

    const n8nPayload: N8nInterviewRescheduledPayload = {
      event: "INTERVIEW_RESCHEDULED",
      interviewId: updated.id,
      calendarEventId,
      candidate: {
        id: candidate.id,
        name: candidate.fullName,
        email: candidate.email,
      },
      job: {
        id: candidate.job?.id || "unassigned-job",
        title: candidate.job?.title || "Poste non assigné",
      },
      interview: {
        format: updated.format,
        scheduledAt: updated.scheduledAt.toISOString(),
        durationMinutes: updated.durationMinutes,
        location: updated.meetingUrl || "Google Meet",
        notes: rawInput.notes || "",
      },
      recruiter: {
        name: recruiterName,
        email: recruiterEmail,
      },
    };

    const dispatchResult: N8nDispatchResult = await this.n8n.dispatchInterviewRescheduled(n8nPayload);

    const finalCalendarEventId = dispatchResult.calendarEventId || calendarEventId;
    const workflowEvent = await prisma.workflowEvent.create({
      data: {
        candidateId: candidate.id,
        workflowType: WorkflowType.INTERVIEW_SCHEDULED,
        status: dispatchResult.status,
        payload: {
          ...n8nPayload,
          calendarEventId: finalCalendarEventId,
          localInterviewId: updated.id,
          dispatchResult: {
            statusCode: dispatchResult.statusCode,
            error: dispatchResult.error,
            dispatchedAt: dispatchResult.dispatchedAt,
            calendarEventId: finalCalendarEventId,
            meetUrl: dispatchResult.meetUrl,
          },
        },
      },
    });

    if (dispatchResult.meetUrl) {
      await prisma.interview.update({
        where: { id: updated.id },
        data: { meetingUrl: dispatchResult.meetUrl },
      });
    }

    await auditService.log({
      actorEmail: recruiterEmail,
      action: AuditAction.INTERVIEW_RESCHEDULED,
      targetEntity: "Interview",
      targetId: updated.id,
      metadata: {
        candidateId: candidate.id,
        previousScheduledAt: existing.scheduledAt.toISOString(),
        newScheduledAt: updated.scheduledAt.toISOString(),
      },
    });

    return {
      id: updated.id,
      status: updated.status,
      scheduledAt: updated.scheduledAt.toISOString(),
      durationMinutes: updated.durationMinutes,
      format: updated.format,
      location: updated.meetingUrl,
      updatedAt: updated.updatedAt.toISOString(),
      interview: {
        id: updated.id,
        candidateId: updated.candidateId,
        title: updated.title,
        scheduledAt: updated.scheduledAt.toISOString(),
        durationMinutes: updated.durationMinutes,
        format: updated.format,
        location: updated.meetingUrl,
        status: updated.status,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      },
      dispatchResult,
      workflowEvent: {
        id: workflowEvent.id,
        status: workflowEvent.status,
        createdAt: workflowEvent.createdAt ? workflowEvent.createdAt.toISOString() : new Date().toISOString(),
      },
    };
  }

  /**
   * Updates an interview's status (CANCELLED, DECLINED, etc.).
   */
  async updateInterviewStatus(
    interviewId: string,
    status: InterviewStatus
  ): Promise<{
    id: string;
    status: InterviewStatus;
    updatedAt: string;
  }> {
    const existing = await prisma.interview.findUnique({
      where: { id: interviewId },
    });

    if (!existing) {
      throw new Error(`Entretien avec l'identifiant ${interviewId} introuvable.`);
    }

    const updated = await prisma.interview.update({
      where: { id: interviewId },
      data: { status },
    });

    return {
      id: updated.id,
      status: updated.status,
      updatedAt: updated.updatedAt.toISOString(),
    };
  }

  /**
   * Slice 3D: Detects completed interviews with overdue feedback SLA.
   * Dispatches INTERVIEW_FEEDBACK_OVERDUE to n8n webhook idempotently.
   * Records WorkflowEvent (SLA_REMINDER) and AuditEvent.
   */
  async checkFeedbackSlaOverdue(): Promise<{
    scanned: number;
    overdueDetected: number;
    dispatched: number;
    skippedAlreadyNotified: number;
    skippedHasFeedback: number;
    results: Array<{
      interviewId: string;
      candidateId: string;
      candidateName: string;
      feedbackDueAt: string;
      daysOverdue: number;
      action: "DISPATCHED" | "SKIPPED_ALREADY_NOTIFIED" | "SKIPPED_HAS_FEEDBACK" | "DISPATCH_FAILED";
    }>;
  }> {
    const completedInterviews = await prisma.interview.findMany({
      where: {
        status: InterviewStatus.COMPLETED,
      },
      include: {
        candidate: {
          select: {
            id: true,
            fullName: true,
            email: true,
            job: {
              select: {
                id: true,
                title: true,
              },
            },
            notes: {
              select: {
                createdAt: true,
              },
            },
          },
        },
        participants: true,
      },
    });

    const now = new Date();
    const slaDays = env.INTERVIEW_FEEDBACK_SLA_DAYS || 5;

    let scanned = 0;
    let overdueDetected = 0;
    let dispatched = 0;
    let skippedAlreadyNotified = 0;
    let skippedHasFeedback = 0;
    const results: Array<{
      interviewId: string;
      candidateId: string;
      candidateName: string;
      feedbackDueAt: string;
      daysOverdue: number;
      action: "DISPATCHED" | "SKIPPED_ALREADY_NOTIFIED" | "SKIPPED_HAS_FEEDBACK" | "DISPATCH_FAILED";
    }> = [];

    for (const interview of completedInterviews) {
      scanned++;

      const dueAt =
        interview.feedbackDueAt ??
        (interview.completedAt
          ? new Date(interview.completedAt.getTime() + slaDays * 86400000)
          : null);

      if (!dueAt) continue;

      // 1. Check if feedback has already been submitted
      const cutoff = interview.completedAt ?? interview.scheduledAt;
      const hasFeedback = interview.candidate.notes.some((n) => n.createdAt >= cutoff);
      if (hasFeedback) {
        skippedHasFeedback++;
        results.push({
          interviewId: interview.id,
          candidateId: interview.candidate.id,
          candidateName: interview.candidate.fullName,
          feedbackDueAt: dueAt.toISOString(),
          daysOverdue: 0,
          action: "SKIPPED_HAS_FEEDBACK",
        });
        continue;
      }

      // 2. Check if overdue
      if (now.getTime() <= dueAt.getTime()) {
        // Still within SLA
        continue;
      }

      overdueDetected++;
      const daysOverdue = Math.max(0, Math.floor((now.getTime() - dueAt.getTime()) / 86400000));

      // 3. Idempotency Check: Has an SLA_REMINDER already been dispatched for this interview?
      const existingEvents = await prisma.workflowEvent.findMany({
        where: {
          candidateId: interview.candidate.id,
          workflowType: WorkflowType.SLA_REMINDER,
        },
      });

      const alreadyNotified = existingEvents.some((e) => {
        const p = e.payload as any;
        return p?.localInterviewId === interview.id || p?.interviewId === interview.id;
      });

      if (alreadyNotified) {
        skippedAlreadyNotified++;
        results.push({
          interviewId: interview.id,
          candidateId: interview.candidate.id,
          candidateName: interview.candidate.fullName,
          feedbackDueAt: dueAt.toISOString(),
          daysOverdue,
          action: "SKIPPED_ALREADY_NOTIFIED",
        });
        continue;
      }

      // 4. Dispatch INTERVIEW_FEEDBACK_OVERDUE to n8n
      const interviewerParticipant = interview.participants.find(
        (p) => p.role === ParticipantRole.INTERVIEWER
      );
      const interviewerName =
        interviewerParticipant?.name || env.CALENDAR_ORGANIZER_NAME || "ZEN Talent Acquisition";
      const interviewerEmail =
        interviewerParticipant?.email || env.CALENDAR_ORGANIZER_EMAIL || "recruitment@zen.com";

      const appBaseUrl =
        process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
      const feedbackStatusUrl = `${appBaseUrl.replace(/\/$/, "")}/api/interviews/${interview.id}/feedback-status`;

      const payload: N8nInterviewFeedbackOverduePayload = {
        event: "INTERVIEW_FEEDBACK_OVERDUE",
        interviewId: interview.id,
        candidateId: interview.candidate.id,
        candidateName: interview.candidate.fullName,
        candidate: {
          id: interview.candidate.id,
          name: interview.candidate.fullName,
          email: interview.candidate.email || null,
        },
        jobId: interview.candidate.job?.id || null,
        jobTitle: interview.candidate.job?.title || "Poste non assigné",
        job: {
          id: interview.candidate.job?.id || null,
          title: interview.candidate.job?.title || "Poste non assigné",
        },
        interview: {
          format: interview.format,
          scheduledAt: interview.scheduledAt.toISOString(),
          completedAt: (interview.completedAt || new Date()).toISOString(),
          durationMinutes: interview.durationMinutes,
        },
        interviewer: {
          name: interviewerName,
          email: interviewerEmail,
        },
        recruiter: {
          name: interviewerName,
          email: interviewerEmail,
        },
        completedAt: (interview.completedAt || new Date()).toISOString(),
        feedbackDueAt: dueAt.toISOString(),
        overdueAt: dueAt.toISOString(),
        daysOverdue,
        feedbackStatusUrl,
      };

      const dispatchResult = await this.n8n.dispatchInterviewFeedbackOverdue(payload);

      // 5. Record WorkflowEvent in PostgreSQL
      await prisma.workflowEvent.create({
        data: {
          candidateId: interview.candidate.id,
          workflowType: WorkflowType.SLA_REMINDER,
          status: dispatchResult.status,
          payload: {
            ...payload,
            localInterviewId: interview.id,
            dispatchResult: {
              statusCode: dispatchResult.statusCode,
              error: dispatchResult.error,
              dispatchedAt: dispatchResult.dispatchedAt,
            },
          },
        },
      });

      // 6. Record AuditEvent
      await auditService.log({
        actorEmail: "system@cron",
        action: AuditAction.INTERVIEW_FEEDBACK_OVERDUE,
        targetEntity: "Interview",
        targetId: interview.id,
        metadata: {
          candidateId: interview.candidate.id,
          candidateName: interview.candidate.fullName,
          feedbackDueAt: dueAt.toISOString(),
          daysOverdue,
          dispatchedAt: dispatchResult.dispatchedAt,
        },
      });

      if (dispatchResult.success) {
        dispatched++;
        results.push({
          interviewId: interview.id,
          candidateId: interview.candidate.id,
          candidateName: interview.candidate.fullName,
          feedbackDueAt: dueAt.toISOString(),
          daysOverdue,
          action: "DISPATCHED",
        });
      } else {
        results.push({
          interviewId: interview.id,
          candidateId: interview.candidate.id,
          candidateName: interview.candidate.fullName,
          feedbackDueAt: dueAt.toISOString(),
          daysOverdue,
          action: "DISPATCH_FAILED",
        });
      }
    }

    return {
      scanned,
      overdueDetected,
      dispatched,
      skippedAlreadyNotified,
      skippedHasFeedback,
      results,
    };
  }

  /**
   * Slice 3D: Recruiter manual action to re-trigger an interviewer reminder.
   */
  async requestFeedbackReminder(interviewId: string, actorEmail: string) {
    const interview = await prisma.interview.findUnique({
      where: { id: interviewId },
      include: {
        candidate: {
          include: {
            job: true,
          },
        },
        participants: true,
      },
    });

    if (!interview) {
      throw new Error(`Entretien avec l'identifiant ${interviewId} introuvable.`);
    }

    if (interview.status !== InterviewStatus.COMPLETED) {
      throw new Error("Seul un entretien terminé (COMPLETED) peut faire l'objet d'une relance d'évaluation.");
    }

    const interviewerParticipant = interview.participants.find(
      (p) => p.role === ParticipantRole.INTERVIEWER
    );
    const interviewerName =
      interviewerParticipant?.name || env.CALENDAR_ORGANIZER_NAME || "ZEN Talent Acquisition";
    const interviewerEmail =
      interviewerParticipant?.email || env.CALENDAR_ORGANIZER_EMAIL || "recruitment@zen.com";

    const slaDays = env.INTERVIEW_FEEDBACK_SLA_DAYS || 5;
    const dueAt =
      interview.feedbackDueAt ??
      (interview.completedAt
        ? new Date(interview.completedAt.getTime() + slaDays * 86400000)
        : new Date());

    const now = new Date();
    const daysOverdue = Math.max(0, Math.floor((now.getTime() - dueAt.getTime()) / 86400000));

    const appBaseUrl =
      process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const feedbackStatusUrl = `${appBaseUrl.replace(/\/$/, "")}/api/interviews/${interview.id}/feedback-status`;

    const payload: N8nInterviewFeedbackOverduePayload = {
      event: "INTERVIEW_FEEDBACK_OVERDUE",
      interviewId: interview.id,
      candidateId: interview.candidate.id,
      candidateName: interview.candidate.fullName,
      candidate: {
        id: interview.candidate.id,
        name: interview.candidate.fullName,
        email: interview.candidate.email || null,
      },
      jobId: interview.candidate.job?.id || null,
      jobTitle: interview.candidate.job?.title || "Poste non assigné",
      job: {
        id: interview.candidate.job?.id || null,
        title: interview.candidate.job?.title || "Poste non assigné",
      },
      interview: {
        format: interview.format,
        scheduledAt: interview.scheduledAt.toISOString(),
        completedAt: (interview.completedAt || new Date()).toISOString(),
        durationMinutes: interview.durationMinutes,
      },
      interviewer: {
        name: interviewerName,
        email: interviewerEmail,
      },
      recruiter: {
        name: interviewerName,
        email: interviewerEmail,
      },
      completedAt: (interview.completedAt || new Date()).toISOString(),
      feedbackDueAt: dueAt.toISOString(),
      overdueAt: dueAt.toISOString(),
      daysOverdue,
      feedbackStatusUrl,
    };

    const dispatchResult = await this.n8n.dispatchInterviewFeedbackOverdue(payload);

    await prisma.workflowEvent.create({
      data: {
        candidateId: interview.candidate.id,
        workflowType: WorkflowType.SLA_REMINDER,
        status: dispatchResult.status,
        payload: {
          ...payload,
          localInterviewId: interview.id,
          manualTrigger: true,
          triggeredBy: actorEmail,
          dispatchResult: {
            statusCode: dispatchResult.statusCode,
            error: dispatchResult.error,
            dispatchedAt: dispatchResult.dispatchedAt,
          },
        },
      },
    });

    await auditService.log({
      actorEmail: actorEmail || "recruiter@ats",
      action: AuditAction.FEEDBACK_REMINDER_REQUESTED,
      targetEntity: "Interview",
      targetId: interview.id,
      metadata: {
        triggeredBy: actorEmail,
        dispatchStatus: dispatchResult.status,
        timestamp: new Date().toISOString(),
      },
    });

    return {
      success: dispatchResult.success,
      message: dispatchResult.success
        ? "Relance envoyée avec succès à l'évaluateur."
        : "Échec de l'envoi de la relance à l'évaluateur.",
      dispatchResult,
    };
  }

  /**
   * Slice 3D: Recruiter manual action to resolve feedback manually by adding an evaluation note.
   */
  async resolveFeedbackManually(
    interviewId: string,
    noteContent: string,
    authorName: string,
    actorEmail: string
  ) {
    const interview = await prisma.interview.findUnique({
      where: { id: interviewId },
    });

    if (!interview) {
      throw new Error(`Entretien avec l'identifiant ${interviewId} introuvable.`);
    }

    if (!noteContent || noteContent.trim().length === 0) {
      throw new Error("Le contenu de la note d'évaluation est requis.");
    }

    const note = await prisma.note.create({
      data: {
        candidateId: interview.candidateId,
        authorName: authorName || "Recruteur",
        content: `[Évaluation manuelle - Entretien ${interview.title}]\n${noteContent.trim()}`,
      },
    });

    await auditService.log({
      actorEmail: actorEmail || "recruiter@ats",
      action: AuditAction.FEEDBACK_RESOLVED_MANUALLY,
      targetEntity: "Interview",
      targetId: interview.id,
      metadata: {
        noteId: note.id,
        resolvedBy: authorName || "Recruteur",
        timestamp: new Date().toISOString(),
      },
    });

    return {
      success: true,
      message: "Évaluation enregistrée et validée manuellement avec succès.",
      note: {
        id: note.id,
        authorName: note.authorName,
        content: note.content,
        createdAt: note.createdAt.toISOString(),
      },
    };
  }

  /**
   * Slice 3D: Recruiter manual action to extend feedback SLA.
   */
  async extendFeedbackSla(interviewId: string, additionalDays: number, actorEmail: string) {
    const interview = await prisma.interview.findUnique({
      where: { id: interviewId },
    });

    if (!interview) {
      throw new Error(`Entretien avec l'identifiant ${interviewId} introuvable.`);
    }

    if (interview.status !== InterviewStatus.COMPLETED) {
      throw new Error("Seul un entretien terminé peut avoir son délai prolongé.");
    }

    if (typeof additionalDays !== "number" || additionalDays < 1) {
      throw new Error("Le nombre de jours supplémentaires doit être au moins de 1.");
    }

    const now = new Date();
    const slaDays = env.INTERVIEW_FEEDBACK_SLA_DAYS || 5;
    const baseDueAt =
      interview.feedbackDueAt ??
      (interview.completedAt
        ? new Date(interview.completedAt.getTime() + slaDays * 86400000)
        : now);

    // If currently past due, extend from today; otherwise extend from existing due date
    const startPoint = baseDueAt.getTime() < now.getTime() ? now : baseDueAt;
    const newDueAt = new Date(startPoint.getTime() + additionalDays * 86400000);

    const updated = await prisma.interview.update({
      where: { id: interviewId },
      data: {
        feedbackDueAt: newDueAt,
      },
    });

    await auditService.log({
      actorEmail: actorEmail || "recruiter@ats",
      action: AuditAction.FEEDBACK_SLA_EXTENDED,
      targetEntity: "Interview",
      targetId: interview.id,
      metadata: {
        additionalDays,
        previousDueAt: baseDueAt.toISOString(),
        newDueAt: newDueAt.toISOString(),
        extendedBy: actorEmail,
        timestamp: new Date().toISOString(),
      },
    });

    return {
      success: true,
      message: `Délai d'évaluation prolongé de ${additionalDays} jour(s) avec succès.`,
      feedbackDueAt: newDueAt.toISOString(),
    };
  }
}

export const interviewService = new InterviewService();
