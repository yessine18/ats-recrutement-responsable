import { describe, it, expect, vi, beforeEach } from "vitest";
import { InterviewService } from "../src/server/domain/interview.service";
import { prisma } from "../src/lib/prisma";
import {
  n8nInterviewCompletedPayloadSchema,
  N8nInterviewCompletedPayload,
} from "../src/types/interview";
import {
  InterviewFormat,
  InterviewStatus,
  ParticipantRole,
  PipelineStatus,
  WorkflowStatus,
  WorkflowType,
} from "@prisma/client";

describe("Slice 3C: Interview Completed + Feedback Automation Tests", () => {
  let interviewService: InterviewService;
  let mockN8nDispatchCompleted: any;

  beforeEach(() => {
    vi.restoreAllMocks();
    interviewService = new InterviewService();
    mockN8nDispatchCompleted = vi.fn().mockResolvedValue({
      success: true,
      status: WorkflowStatus.DISPATCHED,
      statusCode: 200,
      dispatchedAt: new Date().toISOString(),
    });
    // Replace the private n8n service instance dispatch method
    (interviewService as any).n8n.dispatchInterviewCompleted = mockN8nDispatchCompleted;
  });

  // 1. SCHEDULED -> COMPLETED succeeds
  it("1. SCHEDULED -> COMPLETED succeeds and returns completed state", async () => {
    const scheduledInterview = {
      id: "int-101",
      candidateId: "cand-101",
      title: "Entretien Technique",
      scheduledAt: new Date("2026-09-20T10:00:00.000Z"),
      completedAt: null,
      durationMinutes: 45,
      format: InterviewFormat.TECHNICAL,
      meetingUrl: "https://meet.google.com/xyz-123",
      status: InterviewStatus.SCHEDULED,
      createdAt: new Date("2026-09-15T08:00:00.000Z"),
      updatedAt: new Date("2026-09-15T08:00:00.000Z"),
      candidate: {
        id: "cand-101",
        fullName: "Amira Ben Salem",
        email: "amira@example.com",
        pipelineStatus: PipelineStatus.INTERVIEW,
        hiringDecision: null,
        job: {
          id: "job-101",
          title: "Senior Backend Developer",
        },
      },
      participants: [
        {
          id: "part-1",
          name: "Amira Ben Salem",
          email: "amira@example.com",
          role: ParticipantRole.CANDIDATE,
        },
        {
          id: "part-2",
          name: "Marc Recruiter",
          email: "marc@zen-rh.com",
          role: ParticipantRole.INTERVIEWER,
        },
      ],
    };

    const completionDate = new Date("2026-09-20T10:45:00.000Z");

    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(scheduledInterview as any);
    vi.spyOn(prisma.interview, "update").mockResolvedValue({
      ...scheduledInterview,
      status: InterviewStatus.COMPLETED,
      completedAt: completionDate,
      updatedAt: completionDate,
    } as any);

    const mockWorkflowEvent = {
      id: "wf-event-1",
      candidateId: "cand-101",
      workflowType: WorkflowType.INTERVIEW_COMPLETED,
      status: WorkflowStatus.DISPATCHED,
      payload: {},
      createdAt: completionDate,
    };
    vi.spyOn(prisma.workflowEvent, "create").mockResolvedValue(mockWorkflowEvent as any);

    const result = await interviewService.completeInterview("int-101");

    expect(result.interview.status).toBe(InterviewStatus.COMPLETED);
    expect(result.interview.completedAt).toBeDefined();
    expect(new Date(result.interview.completedAt!).getTime()).not.toBeNaN();
    expect(result.dispatchResult.success).toBe(true);
    expect(result.interview.workflowEvent?.status).toBe(WorkflowStatus.DISPATCHED);
  });

  // 2. completedAt is persisted
  it("2. completedAt is persisted in PostgreSQL when completing an interview", async () => {
    const scheduledInterview = {
      id: "int-102",
      candidateId: "cand-102",
      title: "Entretien RH",
      scheduledAt: new Date("2026-09-21T14:00:00.000Z"),
      completedAt: null,
      durationMinutes: 30,
      format: InterviewFormat.SCREENING,
      meetingUrl: "https://meet.google.com/hr-123",
      status: InterviewStatus.SCHEDULED,
      createdAt: new Date(),
      updatedAt: new Date(),
      candidate: {
        id: "cand-102",
        fullName: "Karim Trabelsi",
        email: "karim@example.com",
        job: { id: "job-102", title: "Product Manager" },
      },
      participants: [],
    };

    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(scheduledInterview as any);
    const updateSpy = vi.spyOn(prisma.interview, "update").mockResolvedValue({
      ...scheduledInterview,
      status: InterviewStatus.COMPLETED,
      completedAt: new Date(),
    } as any);
    vi.spyOn(prisma.workflowEvent, "create").mockResolvedValue({
      id: "wf-1",
      createdAt: new Date(),
    } as any);

    await interviewService.completeInterview("int-102");

    expect(updateSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "int-102" },
        data: expect.objectContaining({
          status: InterviewStatus.COMPLETED,
          completedAt: expect.any(Date),
        }),
      })
    );
  });

  // 3. CANCELLED -> COMPLETED is rejected
  it("3. CANCELLED -> COMPLETED is rejected with domain error", async () => {
    const cancelledInterview = {
      id: "int-cancelled",
      candidateId: "cand-103",
      title: "Entretien Annulé",
      status: InterviewStatus.CANCELLED,
      scheduledAt: new Date(),
      completedAt: null,
      candidate: { id: "cand-103", fullName: "Test User", email: "test@zen.com", job: null },
      participants: [],
    };

    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(cancelledInterview as any);

    await expect(interviewService.completeInterview("int-cancelled")).rejects.toThrow(
      "Impossible de marquer comme terminé un entretien annulé."
    );
  });

  // 4. DECLINED -> COMPLETED is rejected
  it("4. DECLINED -> COMPLETED is rejected with domain error", async () => {
    const declinedInterview = {
      id: "int-declined",
      candidateId: "cand-104",
      title: "Entretien Décliné",
      status: InterviewStatus.DECLINED,
      scheduledAt: new Date(),
      completedAt: null,
      candidate: { id: "cand-104", fullName: "Test User", email: "test@zen.com", job: null },
      participants: [],
    };

    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(declinedInterview as any);

    await expect(interviewService.completeInterview("int-declined")).rejects.toThrow(
      "Impossible de marquer comme terminé un entretien décliné."
    );
  });

  // 5. COMPLETED -> COMPLETED is idempotent
  it("5. COMPLETED -> COMPLETED is idempotent and does not modify completedAt", async () => {
    const originalCompletedAt = new Date("2026-09-18T11:30:00.000Z");
    const alreadyCompleted = {
      id: "int-completed",
      candidateId: "cand-105",
      title: "Entretien Déjà Fait",
      status: InterviewStatus.COMPLETED,
      scheduledAt: new Date("2026-09-18T11:00:00.000Z"),
      completedAt: originalCompletedAt,
      durationMinutes: 30,
      format: InterviewFormat.FINAL,
      meetingUrl: null,
      createdAt: new Date("2026-09-15T00:00:00.000Z"),
      updatedAt: originalCompletedAt,
      candidate: { id: "cand-105", fullName: "Sami K", email: "sami@zen.com", job: null },
      participants: [],
    };

    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(alreadyCompleted as any);
    const updateSpy = vi.spyOn(prisma.interview, "update");
    vi.spyOn(prisma.workflowEvent, "findFirst").mockResolvedValue({
      id: "wf-prev",
      status: WorkflowStatus.DISPATCHED,
      createdAt: originalCompletedAt,
      payload: {},
    } as any);

    const result = await interviewService.completeInterview("int-completed");

    expect(result.idempotent).toBe(true);
    expect(result.interview.completedAt).toBe(originalCompletedAt.toISOString());
    expect(updateSpy).not.toHaveBeenCalled();
  });

  // 6. Idempotent completion does not dispatch n8n twice
  it("6. Idempotent completion does not dispatch n8n webhook again", async () => {
    const alreadyCompleted = {
      id: "int-completed-2",
      candidateId: "cand-106",
      title: "Entretien",
      status: InterviewStatus.COMPLETED,
      scheduledAt: new Date(),
      completedAt: new Date(),
      durationMinutes: 45,
      format: InterviewFormat.TECHNICAL,
      meetingUrl: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      candidate: { id: "cand-106", fullName: "Nadia", email: "nadia@zen.com", job: null },
      participants: [],
    };

    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(alreadyCompleted as any);
    vi.spyOn(prisma.workflowEvent, "findFirst").mockResolvedValue(null);

    await interviewService.completeInterview("int-completed-2");

    expect(mockN8nDispatchCompleted).not.toHaveBeenCalled();
  });

  // 7. Correct INTERVIEW_COMPLETED payload is generated
  it("7. Generates compliant INTERVIEW_COMPLETED payload matching Zod schema", async () => {
    const scheduledInterview = {
      id: "int-payload-test",
      candidateId: "cand-payload",
      title: "Entretien Payload Test",
      scheduledAt: new Date("2026-09-22T09:00:00.000Z"),
      completedAt: null,
      durationMinutes: 60,
      format: InterviewFormat.TECHNICAL,
      meetingUrl: "https://meet.google.com/payload-test",
      status: InterviewStatus.SCHEDULED,
      createdAt: new Date(),
      updatedAt: new Date(),
      candidate: {
        id: "cand-payload",
        fullName: "Leila Bourguiba",
        email: "leila@example.com",
        job: { id: "job-payload", title: "AI Research Engineer" },
      },
      participants: [
        {
          id: "p-recruiter",
          name: "Farah Recruiter",
          email: "farah@zen.com",
          role: ParticipantRole.INTERVIEWER,
        },
      ],
    };

    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(scheduledInterview as any);
    vi.spyOn(prisma.interview, "update").mockResolvedValue({
      ...scheduledInterview,
      status: InterviewStatus.COMPLETED,
      completedAt: new Date("2026-09-22T10:00:00.000Z"),
    } as any);
    vi.spyOn(prisma.workflowEvent, "create").mockResolvedValue({
      id: "wf-p",
      createdAt: new Date(),
    } as any);

    await interviewService.completeInterview("int-payload-test");

    expect(mockN8nDispatchCompleted).toHaveBeenCalledTimes(1);
    const dispatchedPayload: N8nInterviewCompletedPayload = mockN8nDispatchCompleted.mock.calls[0][0];

    const validation = n8nInterviewCompletedPayloadSchema.safeParse(dispatchedPayload);
    expect(validation.success).toBe(true);

    expect(dispatchedPayload.event).toBe("INTERVIEW_COMPLETED");
    expect(dispatchedPayload.interviewId).toBe("int-payload-test");
    expect(dispatchedPayload.candidate.name).toBe("Leila Bourguiba");
    expect(dispatchedPayload.candidate.email).toBe("leila@example.com");
    expect(dispatchedPayload.job.title).toBe("AI Research Engineer");
    expect(dispatchedPayload.interview.format).toBe("TECHNICAL");
    expect(dispatchedPayload.recruiter.name).toBe("Farah Recruiter");
    expect(dispatchedPayload.feedbackStatusUrl).toContain("/api/interviews/int-payload-test/feedback-status");
  });

  // 8. n8n failure does not undo interview completion
  it("8. n8n failure does not undo interview completion (database completion preserved)", async () => {
    const scheduledInterview = {
      id: "int-failure-test",
      candidateId: "cand-fail",
      title: "Entretien Resilience",
      scheduledAt: new Date("2026-09-23T15:00:00.000Z"),
      completedAt: null,
      durationMinutes: 45,
      format: InterviewFormat.TECHNICAL,
      meetingUrl: null,
      status: InterviewStatus.SCHEDULED,
      createdAt: new Date(),
      updatedAt: new Date(),
      candidate: { id: "cand-fail", fullName: "Youssef", email: "youssef@zen.com", job: null },
      participants: [],
    };

    const completionDate = new Date("2026-09-23T15:45:00.000Z");

    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(scheduledInterview as any);
    vi.spyOn(prisma.interview, "update").mockResolvedValue({
      ...scheduledInterview,
      status: InterviewStatus.COMPLETED,
      completedAt: completionDate,
    } as any);

    // Mock n8n failure (e.g. connection refused or 500)
    mockN8nDispatchCompleted.mockResolvedValueOnce({
      success: false,
      status: WorkflowStatus.FAILED,
      statusCode: 503,
      error: "N8N Service Unavailable (ECONNREFUSED)",
      dispatchedAt: new Date().toISOString(),
    });

    vi.spyOn(prisma.workflowEvent, "create").mockResolvedValue({
      id: "wf-failed-1",
      createdAt: new Date(),
    } as any);

    const result = await interviewService.completeInterview("int-failure-test");

    // Invariant: Interview remains COMPLETED despite n8n failure
    expect(result.interview.status).toBe(InterviewStatus.COMPLETED);
    expect(result.interview.completedAt).toBeDefined();
    expect(new Date(result.interview.completedAt!).getTime()).not.toBeNaN();
    expect(result.dispatchResult.success).toBe(false);
    expect(result.dispatchResult.status).toBe(WorkflowStatus.FAILED);
  });

  // 9. WorkflowEvent becomes FAILED when n8n fails
  it("9. WorkflowEvent is persisted with FAILED status when n8n dispatch fails", async () => {
    const scheduledInterview = {
      id: "int-wf-fail",
      candidateId: "cand-wf-fail",
      title: "Entretien WF Fail",
      scheduledAt: new Date(),
      completedAt: null,
      durationMinutes: 30,
      format: InterviewFormat.SCREENING,
      meetingUrl: null,
      status: InterviewStatus.SCHEDULED,
      createdAt: new Date(),
      updatedAt: new Date(),
      candidate: { id: "cand-wf-fail", fullName: "Tarek", email: "tarek@zen.com", job: null },
      participants: [],
    };

    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(scheduledInterview as any);
    vi.spyOn(prisma.interview, "update").mockResolvedValue({
      ...scheduledInterview,
      status: InterviewStatus.COMPLETED,
      completedAt: new Date(),
    } as any);

    mockN8nDispatchCompleted.mockResolvedValueOnce({
      success: false,
      status: WorkflowStatus.FAILED,
      statusCode: 500,
      error: "Internal Server Error in n8n",
      dispatchedAt: new Date().toISOString(),
    });

    const createSpy = vi.spyOn(prisma.workflowEvent, "create").mockResolvedValue({
      id: "wf-fail",
      status: WorkflowStatus.FAILED,
      createdAt: new Date(),
    } as any);

    await interviewService.completeInterview("int-wf-fail");

    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          workflowType: WorkflowType.INTERVIEW_COMPLETED,
          status: WorkflowStatus.FAILED,
        }),
      })
    );
  });

  // 10. Feedback status returns false with no post-completion notes
  it("10. Feedback status returns false when candidate has zero post-completion notes", async () => {
    const completedInterview = {
      id: "int-fb-empty",
      candidateId: "cand-fb-empty",
      status: InterviewStatus.COMPLETED,
      scheduledAt: new Date("2026-09-20T10:00:00.000Z"),
      completedAt: new Date("2026-09-20T10:45:00.000Z"),
    };

    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(completedInterview as any);
    vi.spyOn(prisma.note, "findMany").mockResolvedValue([]);

    const status = await interviewService.getInterviewFeedbackStatus("int-fb-empty");

    expect(status.feedbackSubmitted).toBe(false);
    expect(status.feedbackCount).toBe(0);
    expect(status.latestFeedbackAt).toBeNull();
    expect(status.interviewStatus).toBe(InterviewStatus.COMPLETED);
    expect(status.completedAt).toBe(completedInterview.completedAt.toISOString());
  });

  // 11. Feedback status returns true with a post-completion note
  it("11. Feedback status returns true when candidate has a note written after completion", async () => {
    const completionDate = new Date("2026-09-20T10:45:00.000Z");
    const noteDate = new Date("2026-09-20T11:15:00.000Z"); // 30 mins after interview completed

    const completedInterview = {
      id: "int-fb-done",
      candidateId: "cand-fb-done",
      status: InterviewStatus.COMPLETED,
      scheduledAt: new Date("2026-09-20T10:00:00.000Z"),
      completedAt: completionDate,
    };

    const mockNote = {
      id: "note-1",
      candidateId: "cand-fb-done",
      authorName: "Marc Recruiter",
      content: "Excellente maîtrise technique sur TypeScript et Docker. Candidat recommandé.",
      createdAt: noteDate,
      updatedAt: noteDate,
    };

    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(completedInterview as any);
    vi.spyOn(prisma.note, "findMany").mockResolvedValue([mockNote] as any);

    const status = await interviewService.getInterviewFeedbackStatus("int-fb-done");

    expect(status.feedbackSubmitted).toBe(true);
    expect(status.feedbackCount).toBe(1);
    expect(status.latestFeedbackAt).toBe(noteDate.toISOString());
  });

  // 12. Older candidate notes do not count as feedback for this interview
  it("12. Older candidate notes created prior to cutoff do not count as feedback", async () => {
    const scheduledDate = new Date("2026-09-20T10:00:00.000Z");
    const completedDate = new Date("2026-09-20T10:50:00.000Z");

    const completedInterview = {
      id: "int-fb-cutoff",
      candidateId: "cand-fb-cutoff",
      status: InterviewStatus.COMPLETED,
      scheduledAt: scheduledDate,
      completedAt: completedDate,
    };

    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(completedInterview as any);
    const noteFindManySpy = vi.spyOn(prisma.note, "findMany").mockResolvedValue([]);

    await interviewService.getInterviewFeedbackStatus("int-fb-cutoff");

    // Check that query enforces gte: completedAt cutoff
    expect(noteFindManySpy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          candidateId: "cand-fb-cutoff",
          createdAt: {
            gte: completedDate,
          },
        },
      })
    );
  });

  // 13. Feedback status returns latestFeedbackAt with multiple notes
  it("13. Feedback status returns latestFeedbackAt corresponding to most recent post-completion note", async () => {
    const completionDate = new Date("2026-09-20T10:45:00.000Z");
    const firstNoteDate = new Date("2026-09-20T11:00:00.000Z");
    const secondNoteDate = new Date("2026-09-20T14:30:00.000Z");

    const completedInterview = {
      id: "int-fb-multi",
      candidateId: "cand-fb-multi",
      status: InterviewStatus.COMPLETED,
      scheduledAt: new Date("2026-09-20T10:00:00.000Z"),
      completedAt: completionDate,
    };

    const mockNotes = [
      {
        id: "note-2",
        candidateId: "cand-fb-multi",
        authorName: "Sarah Tech Lead",
        content: "Deuxième retour : validation du test d'architecture.",
        createdAt: secondNoteDate,
      },
      {
        id: "note-1",
        candidateId: "cand-fb-multi",
        authorName: "Marc Recruiter",
        content: "Premier débriefing positif.",
        createdAt: firstNoteDate,
      },
    ];

    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(completedInterview as any);
    vi.spyOn(prisma.note, "findMany").mockResolvedValue(mockNotes as any);

    const status = await interviewService.getInterviewFeedbackStatus("int-fb-multi");

    expect(status.feedbackSubmitted).toBe(true);
    expect(status.feedbackCount).toBe(2);
    expect(status.latestFeedbackAt).toBe(secondNoteDate.toISOString());
  });

  // 14. Completing the interview does not change Candidate.hiringDecision or Candidate.pipelineStatus
  it("14. Completing an interview strictly preserves candidate hiringDecision and pipelineStatus (Human-in-the-loop)", async () => {
    const scheduledInterview = {
      id: "int-human-control",
      candidateId: "cand-preserved",
      title: "Entretien Décision",
      scheduledAt: new Date("2026-09-22T09:00:00.000Z"),
      completedAt: null,
      durationMinutes: 45,
      format: InterviewFormat.FINAL,
      meetingUrl: null,
      status: InterviewStatus.SCHEDULED,
      createdAt: new Date(),
      updatedAt: new Date(),
      candidate: {
        id: "cand-preserved",
        fullName: "Hedi Chaker",
        email: "hedi@zen.com",
        pipelineStatus: PipelineStatus.INTERVIEW, // Must remain INTERVIEW
        hiringDecision: null,                     // Must remain null (no auto-acceptance/rejection)
        job: null,
      },
      participants: [],
    };

    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(scheduledInterview as any);
    vi.spyOn(prisma.interview, "update").mockResolvedValue({
      ...scheduledInterview,
      status: InterviewStatus.COMPLETED,
      completedAt: new Date(),
    } as any);
    vi.spyOn(prisma.workflowEvent, "create").mockResolvedValue({ id: "wf-1", createdAt: new Date() } as any);

    // Spy on candidate update to guarantee zero automated decisions
    const candidateUpdateSpy = vi.spyOn(prisma.candidate, "update");

    await interviewService.completeInterview("int-human-control");

    // Verify candidate was NEVER updated
    expect(candidateUpdateSpy).not.toHaveBeenCalled();
    expect(scheduledInterview.candidate.pipelineStatus).toBe(PipelineStatus.INTERVIEW);
    expect(scheduledInterview.candidate.hiringDecision).toBeNull();
  });
});
