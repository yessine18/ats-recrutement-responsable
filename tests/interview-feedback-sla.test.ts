import { describe, it, expect, vi, beforeEach } from "vitest";
import { InterviewService, interviewService as singletonInterviewService } from "../src/server/domain/interview.service";
import { prisma } from "../src/lib/prisma";
import {
  n8nInterviewFeedbackOverduePayloadSchema,
  feedbackActionSchema,
} from "../src/types/interview";
import { envSchema } from "../src/lib/env";
import {
  InterviewFormat,
  InterviewStatus,
  ParticipantRole,
  PipelineStatus,
  WorkflowStatus,
  WorkflowType,
} from "@prisma/client";

describe("Slice 3D: Interview Feedback SLA, Overdue Detection & Human Approval", () => {
  let interviewService: InterviewService;
  let mockN8nDispatchFeedbackOverdue: any;

  beforeEach(() => {
    vi.restoreAllMocks();
    interviewService = new InterviewService();
    mockN8nDispatchFeedbackOverdue = vi.fn().mockResolvedValue({
      success: true,
      status: WorkflowStatus.DISPATCHED,
      statusCode: 200,
      dispatchedAt: new Date().toISOString(),
    });
    // Replace the private n8n service instance dispatch method
    (interviewService as any).n8n.dispatchInterviewFeedbackOverdue = mockN8nDispatchFeedbackOverdue;
  });

  // ============================================================================
  // CASE 1: Completed 2 days ago, no feedback submitted yet -> PENDING, not overdue
  // ============================================================================
  it("Case 1: Interview completed 2 days ago has feedbackState PENDING and is not overdue", async () => {
    const twoDaysAgo = new Date(Date.now() - 2 * 86400000);
    const threeDaysInFuture = new Date(Date.now() + 3 * 86400000);

    const interview = {
      id: "int-case-1",
      candidateId: "cand-1",
      title: "Entretien RH",
      status: InterviewStatus.COMPLETED,
      scheduledAt: twoDaysAgo,
      completedAt: twoDaysAgo,
      feedbackDueAt: threeDaysInFuture,
      durationMinutes: 30,
      format: InterviewFormat.SCREENING,
      meetingUrl: "https://meet.google.com/test-1",
      participants: [
        { id: "p1", name: "Yessine Fakhfakh", email: "yessine.fakhfakh@enis.tn", role: ParticipantRole.INTERVIEWER },
      ],
    };

    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(interview as any);
    vi.spyOn(prisma.note, "findMany").mockResolvedValue([]); // No notes yet

    const status = await interviewService.getInterviewFeedbackStatus("int-case-1");

    expect(status.feedbackSubmitted).toBe(false);
    expect(status.feedbackState).toBe("PENDING");
    expect(status.overdue).toBe(false);
    expect(status.daysOverdue).toBe(0);
    expect(status.interviewer?.name).toBe("Yessine Fakhfakh");
  });

  // ============================================================================
  // CASE 2: Completed 6 days ago, no feedback submitted yet -> OVERDUE, n8n dispatch
  // ============================================================================
  it("Case 2: Interview completed 6 days ago is detected OVERDUE and dispatches n8n webhook", async () => {
    const sixDaysAgo = new Date(Date.now() - 6 * 86400000);
    const oneDayAgo = new Date(Date.now() - 1 * 86400000); // 5-day SLA exceeded by 1 day

    const overdueInterview = {
      id: "int-case-2",
      candidateId: "cand-2",
      title: "Entretien Technique",
      status: InterviewStatus.COMPLETED,
      scheduledAt: sixDaysAgo,
      completedAt: sixDaysAgo,
      feedbackDueAt: oneDayAgo,
      durationMinutes: 45,
      format: InterviewFormat.TECHNICAL,
      meetingUrl: "https://meet.google.com/test-2",
      candidate: {
        id: "cand-2",
        fullName: "Sarra Mansour",
        email: "sarra@example.com",
        job: { id: "job-1", title: "Fullstack Engineer" },
        notes: [], // No notes!
      },
      participants: [
        { id: "p2", name: "Yessine Fakhfakh", email: "yessine.fakhfakh@enis.tn", role: ParticipantRole.INTERVIEWER },
      ],
    };

    vi.spyOn(prisma.interview, "findMany").mockResolvedValue([overdueInterview] as any);
    vi.spyOn(prisma.workflowEvent, "findMany").mockResolvedValue([]); // No prior reminder
    const mockWorkflowCreate = vi.spyOn(prisma.workflowEvent, "create").mockResolvedValue({ id: "wf-1" } as any);
    const mockAuditCreate = vi.spyOn(prisma.auditEvent, "create").mockResolvedValue({ id: "audit-1" } as any);

    const summary = await interviewService.checkFeedbackSlaOverdue();

    expect(summary.scanned).toBe(1);
    expect(summary.overdueDetected).toBe(1);
    expect(summary.dispatched).toBe(1);
    expect(mockN8nDispatchFeedbackOverdue).toHaveBeenCalledTimes(1);

    // Verify contract payload passed to n8n matches zod schema
    const calledPayload = mockN8nDispatchFeedbackOverdue.mock.calls[0][0];
    const validation = n8nInterviewFeedbackOverduePayloadSchema.safeParse(calledPayload);
    expect(validation.success).toBe(true);
    expect(calledPayload.event).toBe("INTERVIEW_FEEDBACK_OVERDUE");
    expect(calledPayload.candidateName).toBe("Sarra Mansour");
    expect(calledPayload.interviewer.name).toBe("Yessine Fakhfakh");

    // Verify WorkflowEvent and AuditEvent were recorded
    expect(mockWorkflowCreate).toHaveBeenCalledTimes(1);
    expect(mockAuditCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: "INTERVIEW_FEEDBACK_OVERDUE",
          targetEntity: "Interview",
          targetId: "int-case-2",
        }),
      })
    );
  });

  // ============================================================================
  // CASE 3: Idempotency - Same overdue interview scanned a 2nd time -> No duplicate dispatch
  // ============================================================================
  it("Case 3: Second scan of overdue interview skips dispatch idempotently", async () => {
    const sixDaysAgo = new Date(Date.now() - 6 * 86400000);
    const oneDayAgo = new Date(Date.now() - 1 * 86400000);

    const overdueInterview = {
      id: "int-case-3",
      candidateId: "cand-3",
      title: "Entretien Technique",
      status: InterviewStatus.COMPLETED,
      scheduledAt: sixDaysAgo,
      completedAt: sixDaysAgo,
      feedbackDueAt: oneDayAgo,
      candidate: {
        id: "cand-3",
        fullName: "Karim Ben Ali",
        email: "karim@example.com",
        job: { id: "job-1", title: "DevOps Engineer" },
        notes: [],
      },
      participants: [
        { id: "p3", name: "Yessine Fakhfakh", email: "yessine.fakhfakh@enis.tn", role: ParticipantRole.INTERVIEWER },
      ],
    };

    // Simulate existing SLA_REMINDER in database
    const existingWorkflowEvent = {
      id: "wf-sla-1",
      candidateId: "cand-3",
      workflowType: WorkflowType.SLA_REMINDER,
      payload: {
        event: "INTERVIEW_FEEDBACK_OVERDUE",
        localInterviewId: "int-case-3",
      },
    };

    vi.spyOn(prisma.interview, "findMany").mockResolvedValue([overdueInterview] as any);
    vi.spyOn(prisma.workflowEvent, "findMany").mockResolvedValue([existingWorkflowEvent] as any);
    const mockWorkflowCreate = vi.spyOn(prisma.workflowEvent, "create");

    const summary = await interviewService.checkFeedbackSlaOverdue();

    expect(summary.scanned).toBe(1);
    expect(summary.overdueDetected).toBe(1);
    expect(summary.dispatched).toBe(0);
    expect(summary.skippedAlreadyNotified).toBe(1);
    expect(summary.results[0].action).toBe("SKIPPED_ALREADY_NOTIFIED");
    expect(mockN8nDispatchFeedbackOverdue).not.toHaveBeenCalled();
    expect(mockWorkflowCreate).not.toHaveBeenCalled();
  });

  // ============================================================================
  // CASE 4: Completed 6 days ago but feedback submitted on day 2 -> SUBMITTED, not overdue
  // ============================================================================
  it("Case 4: Completed interview with submitted feedback is never overdue", async () => {
    const sixDaysAgo = new Date(Date.now() - 6 * 86400000);
    const fourDaysAgo = new Date(Date.now() - 4 * 86400000); // feedback submitted on day 2
    const oneDayAgo = new Date(Date.now() - 1 * 86400000);

    const completedWithFeedback = {
      id: "int-case-4",
      candidateId: "cand-4",
      title: "Entretien Final",
      status: InterviewStatus.COMPLETED,
      scheduledAt: sixDaysAgo,
      completedAt: sixDaysAgo,
      feedbackDueAt: oneDayAgo,
      candidate: {
        id: "cand-4",
        fullName: "Nadia Trabelsi",
        email: "nadia@example.com",
        job: { id: "job-2", title: "Product Designer" },
        notes: [
          {
            id: "note-1",
            content: "Excellente candidate, valide pour la suite",
            authorName: "Yessine Fakhfakh",
            createdAt: fourDaysAgo,
          },
        ],
      },
      participants: [
        { id: "p4", name: "Yessine Fakhfakh", email: "yessine.fakhfakh@enis.tn", role: ParticipantRole.INTERVIEWER },
      ],
    };

    vi.spyOn(prisma.interview, "findMany").mockResolvedValue([completedWithFeedback] as any);

    const summary = await interviewService.checkFeedbackSlaOverdue();

    expect(summary.scanned).toBe(1);
    expect(summary.overdueDetected).toBe(0);
    expect(summary.dispatched).toBe(0);
    expect(summary.skippedHasFeedback).toBe(1);
    expect(summary.results[0].action).toBe("SKIPPED_HAS_FEEDBACK");
    expect(mockN8nDispatchFeedbackOverdue).not.toHaveBeenCalled();
  });

  // ============================================================================
  // CASE 5: Cancelled interview -> Never eligible for feedback SLA monitoring
  // ============================================================================
  it("Case 5: Cancelled interview is excluded from feedback SLA scanning", async () => {
    const tenDaysAgo = new Date(Date.now() - 10 * 86400000);

    const cancelledInterview = {
      id: "int-case-5",
      candidateId: "cand-5",
      title: "Entretien Annulé",
      status: InterviewStatus.CANCELLED,
      scheduledAt: tenDaysAgo,
      completedAt: null,
      feedbackDueAt: null,
    };

    // checkFeedbackSlaOverdue queries status: COMPLETED only (cancelled interviews excluded)
    vi.spyOn(prisma.interview, "findMany").mockResolvedValue([]);

    const summary = await interviewService.checkFeedbackSlaOverdue();

    expect(summary.scanned).toBe(0);
    expect(summary.overdueDetected).toBe(0);
    expect(summary.dispatched).toBe(0);
    expect(mockN8nDispatchFeedbackOverdue).not.toHaveBeenCalled();
  });

  // ============================================================================
  // CASE 6: Human Recruiter Action: "Valider manuellement" (RESOLVE_MANUALLY)
  // ============================================================================
  it("Case 6: Human action resolveFeedbackManually creates note and AuditEvent", async () => {
    const interview = {
      id: "int-case-6",
      candidateId: "cand-6",
      title: "Entretien Culture Fit",
      status: InterviewStatus.COMPLETED,
    };

    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(interview as any);
    const mockNoteCreate = vi.spyOn(prisma.note, "create").mockResolvedValue({
      id: "note-manual-1",
      candidateId: "cand-6",
      authorName: "Yessine Fakhfakh",
      content: "[Évaluation manuelle - Entretien Entretien Culture Fit]\nCandidat validé manuellement.",
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    const mockAuditCreate = vi.spyOn(prisma.auditEvent, "create").mockResolvedValue({ id: "audit-resolve-1" } as any);

    const result = await interviewService.resolveFeedbackManually(
      "int-case-6",
      "Candidat validé manuellement.",
      "Yessine Fakhfakh",
      "yessine.fakhfakh@enis.tn"
    );

    expect(result.success).toBe(true);
    expect(result.note.id).toBe("note-manual-1");
    expect(mockNoteCreate).toHaveBeenCalledTimes(1);
    expect(mockAuditCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: "FEEDBACK_MANUALLY_RESOLVED",
          actorEmail: "yessine.fakhfakh@enis.tn",
          targetEntity: "Interview",
          targetId: "int-case-6",
        }),
      })
    );
  });

  // ============================================================================
  // CASE 7: Human Recruiter Action: "Prolonger le délai" (EXTEND_SLA)
  // ============================================================================
  it("Case 7: Human action extendFeedbackSla extends feedbackDueAt and creates AuditEvent", async () => {
    const initialDueAt = new Date(Date.now() - 1 * 86400000); // 1 day overdue

    const interview = {
      id: "int-case-7",
      candidateId: "cand-7",
      title: "Entretien Architecture",
      status: InterviewStatus.COMPLETED,
      completedAt: new Date(Date.now() - 6 * 86400000),
      feedbackDueAt: initialDueAt,
    };

    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(interview as any);
    const mockInterviewUpdate = (vi.spyOn(prisma.interview, "update") as any).mockImplementation(async (args: any) => ({
      ...interview,
      feedbackDueAt: args.data.feedbackDueAt,
    }));
    const mockAuditCreate = vi.spyOn(prisma.auditEvent, "create").mockResolvedValue({ id: "audit-ext-1" } as any);

    const result = await interviewService.extendFeedbackSla(
      "int-case-7",
      3,
      "yessine.fakhfakh@enis.tn"
    );

    expect(result.success).toBe(true);
    expect(new Date(result.feedbackDueAt).getTime()).toBeGreaterThan(Date.now());
    expect(mockInterviewUpdate).toHaveBeenCalledTimes(1);
    expect(mockAuditCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: "FEEDBACK_SLA_EXTENDED",
          actorEmail: "yessine.fakhfakh@enis.tn",
          targetEntity: "Interview",
          targetId: "int-case-7",
        }),
      })
    );
  });

  // ============================================================================
  // CASE 8: Rescheduled interview preserves status SCHEDULED & integrity
  // ============================================================================
  it("Case 8: Rescheduled interview remains SCHEDULED and does not have completed feedbackDueAt", async () => {
    const scheduledInterview = {
      id: "int-case-8",
      candidateId: "cand-8",
      title: "Entretien Screening",
      scheduledAt: new Date("2026-10-01T10:00:00.000Z"),
      completedAt: null,
      feedbackDueAt: null,
      durationMinutes: 30,
      format: InterviewFormat.SCREENING,
      meetingUrl: "https://meet.google.com/meet-8",
      status: InterviewStatus.SCHEDULED,
      createdAt: new Date("2026-09-15T08:00:00.000Z"),
      updatedAt: new Date("2026-09-15T08:00:00.000Z"),
      candidate: {
        id: "cand-8",
        fullName: "Leila Ayari",
        email: "leila@example.com",
        job: { id: "job-8", title: "QA Specialist" },
      },
      participants: [
        { id: "p8", name: "Yessine Fakhfakh", email: "yessine.fakhfakh@enis.tn", role: ParticipantRole.INTERVIEWER },
      ],
    };

    (interviewService as any).n8n.dispatchInterviewRescheduled = vi.fn().mockResolvedValue({
      success: true,
      status: WorkflowStatus.DISPATCHED,
      statusCode: 200,
      dispatchedAt: new Date().toISOString(),
      calendarEventId: "gcal-123",
    });

    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(scheduledInterview as any);
    vi.spyOn(prisma.interview, "findFirst").mockResolvedValue(null); // No conflict
    vi.spyOn(prisma.interview, "update").mockResolvedValue({
      ...scheduledInterview,
      scheduledAt: new Date("2026-10-02T14:00:00.000Z"),
      updatedAt: new Date(),
    } as any);
    vi.spyOn(prisma.workflowEvent, "findMany").mockResolvedValue([]);
    vi.spyOn(prisma.workflowEvent, "create").mockResolvedValue({ id: "wf-resched" } as any);

    const rescheduled = await interviewService.rescheduleInterview("int-case-8", {
      scheduledAt: "2026-10-02T14:00:00.000Z",
    });

    expect(rescheduled.status).toBe(InterviewStatus.SCHEDULED);
    expect(rescheduled.interview.status).toBe(InterviewStatus.SCHEDULED);
    expect((rescheduled.interview as any).completedAt).toBeFalsy();
  });

  // ============================================================================
  // BONUS: Feedback Action Schema Validation (Zod Validation)
  // ============================================================================
  it("Bonus: feedbackActionSchema validates all 3 recruiter actions properly", () => {
    // 1. REQUEST_REMINDER
    const v1 = feedbackActionSchema.safeParse({ action: "REQUEST_REMINDER" });
    expect(v1.success).toBe(true);

    // 2. RESOLVE_MANUALLY valid
    const v2 = feedbackActionSchema.safeParse({
      action: "RESOLVE_MANUALLY",
      note: "Entretien satisfaisant, candidat validé pour l'offre.",
      authorName: "Yessine Fakhfakh",
    });
    expect(v2.success).toBe(true);

    // 2b. RESOLVE_MANUALLY empty note fails
    const v2Fail = feedbackActionSchema.safeParse({
      action: "RESOLVE_MANUALLY",
      note: "",
    });
    expect(v2Fail.success).toBe(false);

    // 3. EXTEND_SLA valid
    const v3 = feedbackActionSchema.safeParse({
      action: "EXTEND_SLA",
      additionalDays: 4,
    });
    expect(v3.success).toBe(true);

    // 3b. EXTEND_SLA negative days fails
    const v3Fail = feedbackActionSchema.safeParse({
      action: "EXTEND_SLA",
      additionalDays: 0,
    });
    expect(v3Fail.success).toBe(false);
  });

  // ============================================================================
  // CASE 9: Environment Configuration Validation (Slice 3D)
  // ============================================================================
  it("Case 9: envSchema requires CRON_SECRET with min 16 chars and defaults SLA to 5", () => {
    // 1. Missing CRON_SECRET fails validation (no silent fallback)
    const missingSecretResult = envSchema.safeParse({});
    expect(missingSecretResult.success).toBe(false);
    if (!missingSecretResult.success) {
      const issue = missingSecretResult.error.issues.find((i) => i.path.includes("CRON_SECRET"));
      expect(issue).toBeDefined();
    }

    // 2. Short CRON_SECRET (< 16 chars) fails validation
    const shortSecretResult = envSchema.safeParse({
      CRON_SECRET: "too-short",
    });
    expect(shortSecretResult.success).toBe(false);
    if (!shortSecretResult.success) {
      const issue = shortSecretResult.error.issues.find((i) => i.path.includes("CRON_SECRET"));
      expect(issue?.message).toContain("16");
    }

    // 3. Valid CRON_SECRET defaults INTERVIEW_FEEDBACK_SLA_DAYS to 5 when absent
    const validDefaultResult = envSchema.safeParse({
      CRON_SECRET: "zen-secure-cron-secret-16-chars",
    });
    expect(validDefaultResult.success).toBe(true);
    if (validDefaultResult.success) {
      expect(validDefaultResult.data.INTERVIEW_FEEDBACK_SLA_DAYS).toBe(5);
    }

    // 4. Custom INTERVIEW_FEEDBACK_SLA_DAYS is respected
    const customSlaResult = envSchema.safeParse({
      CRON_SECRET: "zen-secure-cron-secret-16-chars",
      INTERVIEW_FEEDBACK_SLA_DAYS: "7",
    });
    expect(customSlaResult.success).toBe(true);
    if (customSlaResult.success) {
      expect(customSlaResult.data.INTERVIEW_FEEDBACK_SLA_DAYS).toBe(7);
    }
  });

  // ============================================================================
  // CASE 10: Cron Route Security - Missing/incorrect secret rejected, correct accepted
  // ============================================================================
  it("Case 10: /api/cron/interview-feedback-sla enforces CRON_SECRET authorization across headers and query params", async () => {
    const { GET: cronGET, POST: cronPOST } = await import("../src/app/api/cron/interview-feedback-sla/route");
    const { NextRequest } = await import("next/server");

    // Configure CRON_SECRET in environment for test
    const originalSecret = process.env.CRON_SECRET;
    process.env.CRON_SECRET = "super-secret-cron-key-16-chars";

    try {
      // 1. Request with no secret -> 401
      const reqUnauthorized = new NextRequest("http://localhost:3000/api/cron/interview-feedback-sla");
      const resUnauthorized = await cronGET(reqUnauthorized);
      expect(resUnauthorized.status).toBe(401);
      const jsonUnauthorized = await resUnauthorized.json();
      expect(jsonUnauthorized.success).toBe(false);

      // 2. Request with invalid secret in Bearer header -> 401
      const reqInvalid = new NextRequest("http://localhost:3000/api/cron/interview-feedback-sla", {
        headers: { authorization: "Bearer wrong-secret" },
      });
      const resInvalid = await cronGET(reqInvalid);
      expect(resInvalid.status).toBe(401);

      // 3. Request with invalid secret in custom header -> 401
      const reqInvalidHeader = new NextRequest("http://localhost:3000/api/cron/interview-feedback-sla", {
        headers: { "x-cron-secret": "wrong-secret" },
      });
      const resInvalidHeader = await cronGET(reqInvalidHeader);
      expect(resInvalidHeader.status).toBe(401);

      // Mock SLA service for successful runs
      vi.spyOn(singletonInterviewService, "checkFeedbackSlaOverdue").mockResolvedValue({
        scanned: 0,
        overdueDetected: 0,
        dispatched: 0,
        skippedAlreadyNotified: 0,
        skippedHasFeedback: 0,
        results: [],
      });

      // 4. Request with valid secret via Authorization Bearer -> 200
      const reqBearer = new NextRequest("http://localhost:3000/api/cron/interview-feedback-sla", {
        headers: { authorization: "Bearer super-secret-cron-key-16-chars" },
      });
      const resBearer = await cronGET(reqBearer);
      expect(resBearer.status).toBe(200);
      const jsonBearer = await resBearer.json();
      expect(jsonBearer.success).toBe(true);

      // 5. Request with valid secret via x-cron-secret header -> 200
      const reqCustomHeader = new NextRequest("http://localhost:3000/api/cron/interview-feedback-sla", {
        headers: { "x-cron-secret": "super-secret-cron-key-16-chars" },
      });
      const resCustomHeader = await cronGET(reqCustomHeader);
      expect(resCustomHeader.status).toBe(200);

      // 6. Request with valid secret via query param ?key= -> 200
      const reqQueryKey = new NextRequest("http://localhost:3000/api/cron/interview-feedback-sla?key=super-secret-cron-key-16-chars");
      const resQueryKey = await cronGET(reqQueryKey);
      expect(resQueryKey.status).toBe(200);

      // 7. POST method with valid secret -> 200
      const reqPost = new NextRequest("http://localhost:3000/api/cron/interview-feedback-sla", {
        method: "POST",
        headers: { authorization: "Bearer super-secret-cron-key-16-chars" },
      });
      const resPost = await cronPOST(reqPost);
      expect(resPost.status).toBe(200);
    } finally {
      process.env.CRON_SECRET = originalSecret;
    }
  });

  it("Case 11: /api/cron/interview-feedback-sla rejects execution if CRON_SECRET is not configured on server", async () => {
    const { GET: cronGET } = await import("../src/app/api/cron/interview-feedback-sla/route");
    const { NextRequest } = await import("next/server");

    const originalSecret = process.env.CRON_SECRET;
    delete process.env.CRON_SECRET;

    try {
      const req = new NextRequest("http://localhost:3000/api/cron/interview-feedback-sla");
      const res = await cronGET(req);
      // When CRON_SECRET is not configured or empty, it must reject (500 or 401) and never execute unauthenticated
      expect([401, 500]).toContain(res.status);
    } finally {
      process.env.CRON_SECRET = originalSecret;
    }
  });
});
