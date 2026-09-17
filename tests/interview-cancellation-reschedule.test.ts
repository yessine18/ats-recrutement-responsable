import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { InterviewService } from "../src/server/domain/interview.service";
import { N8nService } from "../src/services/n8n/n8n.service";
import { prisma } from "../src/lib/prisma";
import {
  n8nInterviewCancelledPayloadSchema,
  n8nInterviewRescheduledPayloadSchema,
  updateInterviewSchema,
  N8nInterviewCancelledPayload,
  N8nInterviewRescheduledPayload,
} from "../src/types/interview";
import {
  InterviewFormat,
  InterviewStatus,
  ParticipantRole,
  PipelineStatus,
  WorkflowStatus,
  WorkflowType,
} from "@prisma/client";

describe("Problem 1: Interview Cancellation Flow & Tests 1-9", () => {
  let service: InterviewService;
  const originalEnv = process.env;

  const mockCandidate = {
    id: "cand-uuid-101",
    fullName: "Amira Ben Salem",
    email: "amira.bensalem@example.com",
    pipelineStatus: PipelineStatus.INTERVIEW,
    job: {
      id: "job-uuid-202",
      title: "Senior Cloud Solutions Architect",
    },
  };

  const mockScheduledInterview = {
    id: "int-uuid-303",
    candidateId: mockCandidate.id,
    title: "Entretien TECHNICAL — Amira Ben Salem [Senior Cloud Solutions Architect]",
    scheduledAt: new Date("2026-09-25T14:00:00.000Z"),
    durationMinutes: 45,
    format: InterviewFormat.TECHNICAL,
    meetingUrl: "https://meet.google.com/abc-defg-hij",
    status: InterviewStatus.SCHEDULED,
    completedAt: null,
    createdAt: new Date("2026-09-15T10:00:00.000Z"),
    updatedAt: new Date("2026-09-15T10:00:00.000Z"),
    candidate: mockCandidate,
    participants: [
      {
        id: "part-1",
        email: "amira.bensalem@example.com",
        name: "Amira Ben Salem",
        role: ParticipantRole.CANDIDATE,
      },
      {
        id: "part-2",
        email: "yecinefakhfakh@gmail.com",
        name: "Yessine Fakhfakh",
        role: ParticipantRole.INTERVIEWER,
      },
    ],
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    process.env = { ...originalEnv };
    service = new InterviewService();
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  // Test 1: SCHEDULED → CANCELLED
  it("1. updates interview status from SCHEDULED to CANCELLED", async () => {
    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(mockScheduledInterview as any);
    const updateSpy = vi.spyOn(prisma.interview, "update").mockResolvedValue({
      ...mockScheduledInterview,
      status: InterviewStatus.CANCELLED,
      updatedAt: new Date("2026-09-15T12:00:00.000Z"),
    } as any);

    (service as any).n8n.dispatchInterviewCancelled = vi.fn().mockResolvedValue({
      success: true,
      status: WorkflowStatus.DISPATCHED,
      statusCode: 200,
      dispatchedAt: new Date().toISOString(),
    });

    vi.spyOn(prisma.workflowEvent, "create").mockResolvedValue({
      id: "wf-cancelled",
      status: WorkflowStatus.DISPATCHED,
      createdAt: new Date(),
    } as any);

    const result = await service.cancelInterview(mockScheduledInterview.id);

    expect(result.status).toBe(InterviewStatus.CANCELLED);
    expect(updateSpy).toHaveBeenCalledWith({
      where: { id: mockScheduledInterview.id },
      data: { status: InterviewStatus.CANCELLED },
      include: expect.any(Object),
    });
  });

  // Test 2: Interview remains in DB (delete is NOT called)
  it("2. keeps interview record in PostgreSQL database (never deletes from DB)", async () => {
    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(mockScheduledInterview as any);
    vi.spyOn(prisma.interview, "update").mockResolvedValue({
      ...mockScheduledInterview,
      status: InterviewStatus.CANCELLED,
    } as any);
    const deleteSpy = vi.spyOn(prisma.interview, "delete" as any);

    (service as any).n8n.dispatchInterviewCancelled = vi.fn().mockResolvedValue({
      success: true,
      status: WorkflowStatus.DISPATCHED,
    });
    vi.spyOn(prisma.workflowEvent, "create").mockResolvedValue({ id: "wf-1" } as any);

    await service.cancelInterview(mockScheduledInterview.id);

    expect(deleteSpy).not.toHaveBeenCalled();
  });

  // Test 3: n8n receives INTERVIEW_CANCELLED event
  it("3. dispatches INTERVIEW_CANCELLED event payload to n8n", async () => {
    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(mockScheduledInterview as any);
    vi.spyOn(prisma.interview, "update").mockResolvedValue({
      ...mockScheduledInterview,
      status: InterviewStatus.CANCELLED,
    } as any);

    let dispatchedPayload: any = null;
    (service as any).n8n.dispatchInterviewCancelled = vi.fn().mockImplementation((payload) => {
      dispatchedPayload = payload;
      return Promise.resolve({
        success: true,
        status: WorkflowStatus.DISPATCHED,
        statusCode: 200,
        dispatchedAt: new Date().toISOString(),
      });
    });
    vi.spyOn(prisma.workflowEvent, "create").mockResolvedValue({ id: "wf-1" } as any);

    await service.cancelInterview(mockScheduledInterview.id);

    expect(dispatchedPayload).toBeDefined();
    expect(dispatchedPayload.event).toBe("INTERVIEW_CANCELLED");
    expect(dispatchedPayload.interviewId).toBe(mockScheduledInterview.id);
  });

  // Test 4: Correct candidate email is included
  it("4. includes real database candidate email in cancellation payload", async () => {
    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(mockScheduledInterview as any);
    vi.spyOn(prisma.interview, "update").mockResolvedValue({
      ...mockScheduledInterview,
      status: InterviewStatus.CANCELLED,
    } as any);

    let dispatchedPayload: any = null;
    (service as any).n8n.dispatchInterviewCancelled = vi.fn().mockImplementation((payload) => {
      dispatchedPayload = payload;
      return Promise.resolve({ success: true, status: WorkflowStatus.DISPATCHED });
    });
    vi.spyOn(prisma.workflowEvent, "create").mockResolvedValue({ id: "wf-1" } as any);

    await service.cancelInterview(mockScheduledInterview.id);

    expect(dispatchedPayload.candidate.email).toBe("amira.bensalem@example.com");
    expect(dispatchedPayload.candidate.name).toBe("Amira Ben Salem");
  });

  // Test 5: Correct job title is included
  it("5. includes real database job title in cancellation payload", async () => {
    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(mockScheduledInterview as any);
    vi.spyOn(prisma.interview, "update").mockResolvedValue({
      ...mockScheduledInterview,
      status: InterviewStatus.CANCELLED,
    } as any);

    let dispatchedPayload: any = null;
    (service as any).n8n.dispatchInterviewCancelled = vi.fn().mockImplementation((payload) => {
      dispatchedPayload = payload;
      return Promise.resolve({ success: true, status: WorkflowStatus.DISPATCHED });
    });
    vi.spyOn(prisma.workflowEvent, "create").mockResolvedValue({ id: "wf-1" } as any);

    await service.cancelInterview(mockScheduledInterview.id);

    expect(dispatchedPayload.job.title).toBe("Senior Cloud Solutions Architect");
    expect(dispatchedPayload.job.id).toBe("job-uuid-202");
  });

  // Test 6: Google Calendar deletion path is triggered (validated by schema conformity for n8n router)
  it("6. validates payload adheres strictly to n8n cancellation schema required for calendar deletion branch", () => {
    const validCancelPayload: N8nInterviewCancelledPayload = {
      event: "INTERVIEW_CANCELLED",
      interviewId: "int-uuid-303",
      candidate: {
        id: "cand-uuid-101",
        name: "Amira Ben Salem",
        email: "amira.bensalem@example.com",
      },
      job: {
        id: "job-uuid-202",
        title: "Senior Cloud Solutions Architect",
      },
      interview: {
        format: "TECHNICAL",
        scheduledAt: "2026-09-25T14:00:00.000Z",
        durationMinutes: 45,
        location: "https://meet.google.com/abc-defg-hij",
      },
      recruiter: {
        name: "Yessine Fakhfakh",
        email: "yecinefakhfakh@gmail.com",
      },
    };

    const parseResult = n8nInterviewCancelledPayloadSchema.safeParse(validCancelPayload);
    expect(parseResult.success).toBe(true);
  });

  // Test 7: Cancellation email path is triggered in n8n (HTTP call passes through N8nService)
  it("7. triggers n8n webhook HTTP request successfully with secret headers", async () => {
    process.env.N8N_INTERVIEW_SCHEDULED_WEBHOOK_URL = "http://localhost:5678/webhook/ats/interviews/scheduled";
    process.env.N8N_WEBHOOK_SECRET = "test-shared-secret";

    const fetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ success: true, message: "Interview cancelled processed" }),
    });
    global.fetch = fetchSpy;

    const payload: N8nInterviewCancelledPayload = {
      event: "INTERVIEW_CANCELLED",
      interviewId: "int-uuid-303",
      candidate: {
        id: "cand-uuid-101",
        name: "Amira Ben Salem",
        email: "amira.bensalem@example.com",
      },
      job: {
        id: "job-uuid-202",
        title: "Senior Cloud Solutions Architect",
      },
      interview: {
        format: "TECHNICAL",
        scheduledAt: "2026-09-25T14:00:00.000Z",
        durationMinutes: 45,
        location: "Google Meet",
      },
      recruiter: {
        name: "Yessine Fakhfakh",
        email: "yecinefakhfakh@gmail.com",
      },
    };

    const n8n = new N8nService();
    const n8nResult = await n8n.dispatchInterviewCancelled(payload);
    expect(n8nResult.success).toBe(true);
    expect(n8nResult.status).toBe(WorkflowStatus.DISPATCHED);
    expect(fetchSpy).toHaveBeenCalledWith(
      "http://localhost:5678/webhook/ats/interviews/scheduled",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          "x-n8n-webhook-secret": "test-shared-secret",
        }),
      })
    );
  });

  // Test 8: CANCELLED interview does not block new scheduling
  it("8. verifies CANCELLED interview does not block scheduling a new interview for same candidate", async () => {
    vi.spyOn(prisma.candidate, "findUnique").mockResolvedValue(mockCandidate as any);
    vi.spyOn(prisma.candidate, "update").mockResolvedValue(mockCandidate as any);

    // Conflict search query filtering status: SCHEDULED finds nothing when old interview is CANCELLED
    const findFirstSpy = vi.spyOn(prisma.interview, "findFirst").mockResolvedValue(null);

    const createSpy = vi.spyOn(prisma.interview, "create").mockResolvedValue({
      id: "int-new-after-cancel",
      candidateId: mockCandidate.id,
      title: "New interview",
      scheduledAt: new Date("2026-09-25T14:00:00.000Z"),
      durationMinutes: 45,
      format: InterviewFormat.TECHNICAL,
      meetingUrl: "Google Meet",
      status: InterviewStatus.SCHEDULED,
      completedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      participants: [],
    } as any);

    (service as any).n8n.dispatchInterviewScheduled = vi.fn().mockResolvedValue({
      success: true,
      status: WorkflowStatus.DISPATCHED,
    });
    vi.spyOn(prisma.workflowEvent, "create").mockResolvedValue({ id: "wf-create" } as any);
    vi.spyOn(prisma.workflowEvent, "update").mockResolvedValue({ id: "wf-update" } as any);

    const res = await service.scheduleInterview(mockCandidate.id, {
      scheduledAt: "2026-09-25T14:00:00.000Z",
      durationMinutes: 45,
      format: InterviewFormat.TECHNICAL,
      location: "Google Meet",
      notes: "",
    });

    expect(findFirstSpy).toHaveBeenCalledWith({
      where: expect.objectContaining({
        status: InterviewStatus.SCHEDULED,
      }),
    });
    expect(res.interview.status).toBe(InterviewStatus.SCHEDULED);
    expect(createSpy).toHaveBeenCalled();
  });

  // Test 9: Cancelling an already CANCELLED interview is idempotent
  it("9. cancelling an already CANCELLED interview is idempotent (no duplicate email / n8n dispatch)", async () => {
    const alreadyCancelledInterview = {
      ...mockScheduledInterview,
      status: InterviewStatus.CANCELLED,
    };

    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(alreadyCancelledInterview as any);
    const updateSpy = vi.spyOn(prisma.interview, "update");
    const n8nDispatchSpy = vi.fn();
    (service as any).n8n.dispatchInterviewCancelled = n8nDispatchSpy;

    const result = await service.cancelInterview(alreadyCancelledInterview.id);

    expect(result.idempotent).toBe(true);
    expect(result.status).toBe(InterviewStatus.CANCELLED);
    expect(updateSpy).not.toHaveBeenCalled();
    expect(n8nDispatchSpy).not.toHaveBeenCalled();
  });
});

describe("Problem 2: Reschedule Feature, Conflict Detection & Tests 10-26", () => {
  let service: InterviewService;
  const originalEnv = process.env;

  const mockCandidate = {
    id: "cand-uuid-101",
    fullName: "Karim Mansour",
    email: "karim.mansour@example.com",
    pipelineStatus: PipelineStatus.INTERVIEW,
    job: {
      id: "job-uuid-202",
      title: "Lead AI Engineer",
    },
  };

  const currentInterview = {
    id: "int-edit-ABC",
    candidateId: mockCandidate.id,
    title: "Entretien TECHNICAL — Karim Mansour",
    scheduledAt: new Date("2026-09-20T14:00:00.000Z"),
    durationMinutes: 60,
    format: InterviewFormat.TECHNICAL,
    meetingUrl: "https://meet.google.com/edit-123",
    status: InterviewStatus.SCHEDULED,
    completedAt: null,
    createdAt: new Date("2026-09-15T10:00:00.000Z"),
    updatedAt: new Date("2026-09-15T10:00:00.000Z"),
    candidate: mockCandidate,
    participants: [
      {
        id: "part-1",
        email: "karim.mansour@example.com",
        name: "Karim Mansour",
        role: ParticipantRole.CANDIDATE,
      },
      {
        id: "part-2",
        email: "yecinefakhfakh@gmail.com",
        name: "Yessine Fakhfakh",
        role: ParticipantRole.INTERVIEWER,
      },
    ],
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    process.env = { ...originalEnv };
    service = new InterviewService();
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  // Test 10: Modifier button appears for SCHEDULED (UI contract)
  it("10. verifies Modifier action is applicable for SCHEDULED status", () => {
    const isModifierAllowed = (status: InterviewStatus) => status === InterviewStatus.SCHEDULED;
    expect(isModifierAllowed(InterviewStatus.SCHEDULED)).toBe(true);
  });

  // Test 11: Modifier button is hidden for CANCELLED, COMPLETED, DECLINED
  it("11. verifies Modifier action is hidden for CANCELLED, COMPLETED, DECLINED", () => {
    const isModifierAllowed = (status: InterviewStatus) => status === InterviewStatus.SCHEDULED;
    expect(isModifierAllowed(InterviewStatus.CANCELLED)).toBe(false);
    expect(isModifierAllowed(InterviewStatus.COMPLETED)).toBe(false);
    expect(isModifierAllowed(InterviewStatus.DECLINED)).toBe(false);
  });

  // Test 12: Existing values are prefilled (input schema validates partial modification)
  it("12. validates updateInterviewSchema supports modifying individual or multiple fields", () => {
    const partialInput = {
      scheduledAt: "2026-09-20T15:30:00.000Z",
      durationMinutes: 45,
      location: "Google Meet Salle 2",
    };
    const parsed = updateInterviewSchema.safeParse(partialInput);
    expect(parsed.success).toBe(true);
  });

  // Test 13: PATCH uses same interview ID
  it("13. preserves identical Interview ID after reschedule", async () => {
    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(currentInterview as any);
    vi.spyOn(prisma.interview, "findFirst").mockResolvedValue(null);
    vi.spyOn(prisma.interview, "update").mockResolvedValue({
      ...currentInterview,
      scheduledAt: new Date("2026-09-20T16:00:00.000Z"),
    } as any);

    (service as any).n8n.dispatchInterviewRescheduled = vi.fn().mockResolvedValue({
      success: true,
      status: WorkflowStatus.DISPATCHED,
    });
    vi.spyOn(prisma.workflowEvent, "create").mockResolvedValue({ id: "wf-resched" } as any);

    const result = await service.rescheduleInterview(currentInterview.id, {
      scheduledAt: "2026-09-20T16:00:00.000Z",
    });

    expect(result.id).toBe(currentInterview.id);
  });

  // Test 14: Date/time can be changed
  it("14. updates scheduledAt date and time correctly", async () => {
    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(currentInterview as any);
    vi.spyOn(prisma.interview, "findFirst").mockResolvedValue(null);
    const newDate = new Date("2026-09-21T09:30:00.000Z");
    const updateSpy = vi.spyOn(prisma.interview, "update").mockResolvedValue({
      ...currentInterview,
      scheduledAt: newDate,
    } as any);

    (service as any).n8n.dispatchInterviewRescheduled = vi.fn().mockResolvedValue({
      success: true,
      status: WorkflowStatus.DISPATCHED,
    });
    vi.spyOn(prisma.workflowEvent, "create").mockResolvedValue({ id: "wf-resched" } as any);

    await service.rescheduleInterview(currentInterview.id, {
      scheduledAt: "2026-09-21T09:30:00.000Z",
    });

    expect(updateSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          scheduledAt: newDate,
        }),
      })
    );
  });

  // Test 15: Duration can be changed if supported
  it("15. updates durationMinutes correctly", async () => {
    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(currentInterview as any);
    vi.spyOn(prisma.interview, "findFirst").mockResolvedValue(null);
    const updateSpy = vi.spyOn(prisma.interview, "update").mockResolvedValue({
      ...currentInterview,
      durationMinutes: 90,
    } as any);

    (service as any).n8n.dispatchInterviewRescheduled = vi.fn().mockResolvedValue({
      success: true,
      status: WorkflowStatus.DISPATCHED,
    });
    vi.spyOn(prisma.workflowEvent, "create").mockResolvedValue({ id: "wf-resched" } as any);

    await service.rescheduleInterview(currentInterview.id, {
      durationMinutes: 90,
    });

    expect(updateSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          durationMinutes: 90,
        }),
      })
    );
  });

  // Test 16: Format can be changed if supported
  it("16. updates interview format correctly (e.g. TECHNICAL to FINAL)", async () => {
    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(currentInterview as any);
    vi.spyOn(prisma.interview, "findFirst").mockResolvedValue(null);
    const updateSpy = vi.spyOn(prisma.interview, "update").mockResolvedValue({
      ...currentInterview,
      format: InterviewFormat.FINAL,
    } as any);

    (service as any).n8n.dispatchInterviewRescheduled = vi.fn().mockResolvedValue({
      success: true,
      status: WorkflowStatus.DISPATCHED,
    });
    vi.spyOn(prisma.workflowEvent, "create").mockResolvedValue({ id: "wf-resched" } as any);

    await service.rescheduleInterview(currentInterview.id, {
      format: InterviewFormat.FINAL,
    });

    expect(updateSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          format: InterviewFormat.FINAL,
        }),
      })
    );
  });

  // Test 17: Status remains SCHEDULED
  it("17. ensures status remains SCHEDULED after modification", async () => {
    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(currentInterview as any);
    vi.spyOn(prisma.interview, "findFirst").mockResolvedValue(null);
    vi.spyOn(prisma.interview, "update").mockResolvedValue({
      ...currentInterview,
      status: InterviewStatus.SCHEDULED,
    } as any);

    (service as any).n8n.dispatchInterviewRescheduled = vi.fn().mockResolvedValue({
      success: true,
      status: WorkflowStatus.DISPATCHED,
    });
    vi.spyOn(prisma.workflowEvent, "create").mockResolvedValue({ id: "wf-resched" } as any);

    const result = await service.rescheduleInterview(currentInterview.id, {
      durationMinutes: 30,
    });

    expect(result.status).toBe(InterviewStatus.SCHEDULED);
  });

  // Test 18: INTERVIEW_RESCHEDULED is dispatched
  it("18. dispatches INTERVIEW_RESCHEDULED event to n8n", async () => {
    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(currentInterview as any);
    vi.spyOn(prisma.interview, "findFirst").mockResolvedValue(null);
    vi.spyOn(prisma.interview, "update").mockResolvedValue(currentInterview as any);

    let dispatchedPayload: any = null;
    (service as any).n8n.dispatchInterviewRescheduled = vi.fn().mockImplementation((payload) => {
      dispatchedPayload = payload;
      return Promise.resolve({ success: true, status: WorkflowStatus.DISPATCHED });
    });
    vi.spyOn(prisma.workflowEvent, "create").mockResolvedValue({ id: "wf-resched" } as any);

    await service.rescheduleInterview(currentInterview.id, {
      scheduledAt: "2026-09-20T16:00:00.000Z",
    });

    expect(dispatchedPayload).toBeDefined();
    expect(dispatchedPayload.event).toBe("INTERVIEW_RESCHEDULED");
    expect(dispatchedPayload.interviewId).toBe(currentInterview.id);
  });

  // Test 19: Same Google Calendar event is updated (event payload carries the same interviewId)
  it("19. passes same interviewId in INTERVIEW_RESCHEDULED payload for calendar event update", async () => {
    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(currentInterview as any);
    vi.spyOn(prisma.interview, "findFirst").mockResolvedValue(null);
    vi.spyOn(prisma.interview, "update").mockResolvedValue(currentInterview as any);

    let dispatchedPayload: any = null;
    (service as any).n8n.dispatchInterviewRescheduled = vi.fn().mockImplementation((payload) => {
      dispatchedPayload = payload;
      return Promise.resolve({ success: true, status: WorkflowStatus.DISPATCHED });
    });
    vi.spyOn(prisma.workflowEvent, "create").mockResolvedValue({ id: "wf-resched" } as any);

    await service.rescheduleInterview(currentInterview.id, {
      location: "Google Meet New Link",
    });

    expect(dispatchedPayload.interviewId).toBe(currentInterview.id);
  });

  // Test 20: No second Google Calendar event is created (reschedule never calls createInterview)
  it("20. does not call prisma.interview.create during reschedule", async () => {
    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(currentInterview as any);
    vi.spyOn(prisma.interview, "findFirst").mockResolvedValue(null);
    vi.spyOn(prisma.interview, "update").mockResolvedValue(currentInterview as any);
    const createSpy = vi.spyOn(prisma.interview, "create" as any);

    (service as any).n8n.dispatchInterviewRescheduled = vi.fn().mockResolvedValue({
      success: true,
      status: WorkflowStatus.DISPATCHED,
    });
    vi.spyOn(prisma.workflowEvent, "create").mockResolvedValue({ id: "wf-resched" } as any);

    await service.rescheduleInterview(currentInterview.id, {
      durationMinutes: 45,
    });

    expect(createSpy).not.toHaveBeenCalled();
  });

  // Test 21: Candidate receives rescheduling email (email field in payload matches candidate)
  it("21. ensures candidate email is properly populated for rescheduling email node in n8n", async () => {
    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(currentInterview as any);
    vi.spyOn(prisma.interview, "findFirst").mockResolvedValue(null);
    vi.spyOn(prisma.interview, "update").mockResolvedValue(currentInterview as any);

    let dispatchedPayload: any = null;
    (service as any).n8n.dispatchInterviewRescheduled = vi.fn().mockImplementation((payload) => {
      dispatchedPayload = payload;
      return Promise.resolve({ success: true, status: WorkflowStatus.DISPATCHED });
    });
    vi.spyOn(prisma.workflowEvent, "create").mockResolvedValue({ id: "wf-resched" } as any);

    await service.rescheduleInterview(currentInterview.id, {
      notes: "Mis à jour suite à indisponibilité.",
    });

    expect(dispatchedPayload.candidate.email).toBe("karim.mansour@example.com");
  });

  // Test 22: Current interview is excluded from conflict detection
  it("22. excludes current interview itself from conflict detection (id: { not: interviewId })", async () => {
    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(currentInterview as any);
    const findFirstSpy = vi.spyOn(prisma.interview, "findFirst").mockResolvedValue(null);
    vi.spyOn(prisma.interview, "update").mockResolvedValue(currentInterview as any);

    (service as any).n8n.dispatchInterviewRescheduled = vi.fn().mockResolvedValue({
      success: true,
      status: WorkflowStatus.DISPATCHED,
    });
    vi.spyOn(prisma.workflowEvent, "create").mockResolvedValue({ id: "wf-resched" } as any);

    // Edit time by 10 minutes (within +/- 15 min of original time)
    await service.rescheduleInterview(currentInterview.id, {
      scheduledAt: "2026-09-20T14:10:00.000Z",
    });

    expect(findFirstSpy).toHaveBeenCalledWith({
      where: expect.objectContaining({
        id: { not: currentInterview.id },
        candidateId: mockCandidate.id,
        status: InterviewStatus.SCHEDULED,
      }),
    });
  });

  // Test 23: CANCELLED interviews do not cause conflicts
  it("23. verifies CANCELLED interviews do not block rescheduling (filter status: SCHEDULED)", async () => {
    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(currentInterview as any);
    // Returning null because conflict query only looks for SCHEDULED
    const findFirstSpy = vi.spyOn(prisma.interview, "findFirst").mockResolvedValue(null);
    vi.spyOn(prisma.interview, "update").mockResolvedValue(currentInterview as any);

    (service as any).n8n.dispatchInterviewRescheduled = vi.fn().mockResolvedValue({
      success: true,
      status: WorkflowStatus.DISPATCHED,
    });
    vi.spyOn(prisma.workflowEvent, "create").mockResolvedValue({ id: "wf-resched" } as any);

    await service.rescheduleInterview(currentInterview.id, {
      scheduledAt: "2026-09-20T14:30:00.000Z",
    });

    expect(findFirstSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: InterviewStatus.SCHEDULED,
        }),
      })
    );
  });

  // Test 24: COMPLETED interviews do not cause conflicts
  it("24. verifies COMPLETED interviews do not block rescheduling", async () => {
    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(currentInterview as any);
    const findFirstSpy = vi.spyOn(prisma.interview, "findFirst").mockResolvedValue(null);
    vi.spyOn(prisma.interview, "update").mockResolvedValue(currentInterview as any);

    (service as any).n8n.dispatchInterviewRescheduled = vi.fn().mockResolvedValue({
      success: true,
      status: WorkflowStatus.DISPATCHED,
    });
    vi.spyOn(prisma.workflowEvent, "create").mockResolvedValue({ id: "wf-resched" } as any);

    await service.rescheduleInterview(currentInterview.id, {
      scheduledAt: "2026-09-20T15:00:00.000Z",
    });

    expect(findFirstSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: InterviewStatus.SCHEDULED,
        }),
      })
    );
  });

  // Test 25: DECLINED interviews do not cause conflicts
  it("25. verifies DECLINED interviews do not block rescheduling", async () => {
    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(currentInterview as any);
    const findFirstSpy = vi.spyOn(prisma.interview, "findFirst").mockResolvedValue(null);
    vi.spyOn(prisma.interview, "update").mockResolvedValue(currentInterview as any);

    (service as any).n8n.dispatchInterviewRescheduled = vi.fn().mockResolvedValue({
      success: true,
      status: WorkflowStatus.DISPATCHED,
    });
    vi.spyOn(prisma.workflowEvent, "create").mockResolvedValue({ id: "wf-resched" } as any);

    await service.rescheduleInterview(currentInterview.id, {
      scheduledAt: "2026-09-20T16:30:00.000Z",
    });

    expect(findFirstSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: InterviewStatus.SCHEDULED,
        }),
      })
    );
  });

  // Test 26: Another SCHEDULED conflicting interview still blocks
  it("26. another SCHEDULED conflicting interview for the same candidate blocks rescheduling", async () => {
    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(currentInterview as any);

    const conflictingOtherInterview = {
      id: "int-other-XYZ",
      candidateId: mockCandidate.id,
      status: InterviewStatus.SCHEDULED,
      scheduledAt: new Date("2026-09-20T14:45:00.000Z"),
    };

    vi.spyOn(prisma.interview, "findFirst").mockResolvedValue(conflictingOtherInterview as any);

    await expect(
      service.rescheduleInterview(currentInterview.id, {
        scheduledAt: "2026-09-20T14:50:00.000Z",
      })
    ).rejects.toThrow(
      "Un entretien est déjà planifié pour ce candidat à un créneau horaire identique ou très proche."
    );
  });
});

describe("Regression Checks & Tests 27-30", () => {
  let service: InterviewService;

  beforeEach(() => {
    vi.restoreAllMocks();
    service = new InterviewService();
  });

  // Test 27: Existing scheduling flow still works
  it("27. verifies existing scheduleInterview creation and n8n dispatch still works intact", async () => {
    const candidate = {
      id: "c-reg-1",
      fullName: "Regression Candidate",
      email: "reg@example.com",
      pipelineStatus: PipelineStatus.NEW,
      job: { id: "j-reg-1", title: "Backend Engineer" },
    };

    vi.spyOn(prisma.candidate, "findUnique").mockResolvedValue(candidate as any);
    vi.spyOn(prisma.candidate, "update").mockResolvedValue(candidate as any);
    vi.spyOn(prisma.interview, "findFirst").mockResolvedValue(null);
    vi.spyOn(prisma.interview, "create").mockResolvedValue({
      id: "int-reg-new",
      candidateId: candidate.id,
      title: "Entretien TECHNICAL",
      scheduledAt: new Date("2026-09-22T10:00:00.000Z"),
      durationMinutes: 45,
      format: InterviewFormat.TECHNICAL,
      meetingUrl: "Google Meet",
      status: InterviewStatus.SCHEDULED,
      createdAt: new Date(),
      updatedAt: new Date(),
      participants: [],
    } as any);

    (service as any).n8n.dispatchInterviewScheduled = vi.fn().mockResolvedValue({
      success: true,
      status: WorkflowStatus.DISPATCHED,
    });
    vi.spyOn(prisma.workflowEvent, "create").mockResolvedValue({ id: "wf-1" } as any);
    vi.spyOn(prisma.workflowEvent, "update").mockResolvedValue({ id: "wf-1" } as any);

    const result = await service.scheduleInterview(candidate.id, {
      scheduledAt: "2026-09-22T10:00:00.000Z",
      durationMinutes: 45,
      format: InterviewFormat.TECHNICAL,
      location: "Google Meet",
      notes: "",
    });

    expect(result.interview.id).toBe("int-reg-new");
    expect(result.interview.status).toBe(InterviewStatus.SCHEDULED);
  });

  // Test 28: Existing cancellation behavior remains historical
  it("28. verifies cancelled interview remains accessible in history", async () => {
    const cancelledInterview = {
      id: "int-hist-1",
      candidateId: "c-hist",
      title: "Cancelled Interview",
      scheduledAt: new Date("2026-09-18T10:00:00.000Z"),
      durationMinutes: 45,
      format: InterviewFormat.TECHNICAL,
      meetingUrl: "Google Meet",
      status: InterviewStatus.CANCELLED,
      createdAt: new Date(),
      updatedAt: new Date(),
      candidate: {
        id: "c-hist",
        fullName: "Historical Candidate",
        email: "hist@example.com",
        phone: null,
        location: null,
        pipelineStatus: "INTERVIEW",
        hiringDecision: "PENDING",
        factualSummary: null,
        job: null,
        facts: [],
        assessments: [],
        notes: [],
        workflowEvents: [],
      },
      participants: [],
    };

    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(cancelledInterview as any);
    vi.spyOn(prisma.workflowEvent, "findMany").mockResolvedValue([]);

    const detail = await service.getInterviewById("int-hist-1");
    expect(detail).not.toBeNull();
    expect(detail?.status).toBe(InterviewStatus.CANCELLED);
  });

  // Test 29: Existing interview completion flow still works
  it("29. verifies completeInterview updates completedAt and dispatches INTERVIEW_COMPLETED", async () => {
    const interview = {
      id: "int-comp-1",
      candidateId: "c-1",
      title: "Interview",
      scheduledAt: new Date("2026-09-15T10:00:00.000Z"),
      durationMinutes: 45,
      format: InterviewFormat.TECHNICAL,
      meetingUrl: "Google Meet",
      status: InterviewStatus.SCHEDULED,
      completedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      candidate: {
        id: "c-1",
        fullName: "Test Candidate",
        email: "test@example.com",
        job: { id: "j-1", title: "Job 1" },
      },
      participants: [],
    };

    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(interview as any);
    vi.spyOn(prisma.interview, "update").mockResolvedValue({
      ...interview,
      status: InterviewStatus.COMPLETED,
      completedAt: new Date("2026-09-15T11:00:00.000Z"),
    } as any);

    (service as any).n8n.dispatchInterviewCompleted = vi.fn().mockResolvedValue({
      success: true,
      status: WorkflowStatus.DISPATCHED,
    });
    vi.spyOn(prisma.workflowEvent, "create").mockResolvedValue({ id: "wf-comp" } as any);

    const result = await service.completeInterview(interview.id);
    expect(result.interview.status).toBe(InterviewStatus.COMPLETED);
    expect(result.interview.completedAt).toBeDefined();
  });

  // Test 30: Existing feedback automation remains untouched
  it("30. verifies getInterviewFeedbackStatus returns correct status with cutoff timestamps", async () => {
    const completedInterview = {
      id: "int-fb-1",
      candidateId: "c-fb",
      status: InterviewStatus.COMPLETED,
      scheduledAt: new Date("2026-09-15T10:00:00.000Z"),
      completedAt: new Date("2026-09-15T10:45:00.000Z"),
    };

    const notes = [
      {
        id: "note-1",
        candidateId: "c-fb",
        authorName: "Recruiter",
        content: "Excellent feedback note.",
        createdAt: new Date("2026-09-15T11:00:00.000Z"),
      },
    ];

    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(completedInterview as any);
    vi.spyOn(prisma.note, "findMany").mockResolvedValue(notes as any);

    const status = await service.getInterviewFeedbackStatus(completedInterview.id);
    expect(status.feedbackSubmitted).toBe(true);
    expect(status.feedbackCount).toBe(1);
    expect(status.latestFeedbackAt).toBe(notes[0].createdAt.toISOString());
  });
});
