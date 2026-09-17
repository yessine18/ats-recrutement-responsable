import { describe, it, expect, vi, beforeEach } from "vitest";
import { InterviewService } from "../src/server/domain/interview.service";
import { prisma } from "../src/lib/prisma";
import {
  InterviewFormat,
  InterviewStatus,
  PipelineStatus,
  WorkflowStatus,
} from "@prisma/client";

describe("Interview Conflict Detection Behavior", () => {
  let service: InterviewService;
  const mockCandidate = {
    id: "cand-thomas-123",
    fullName: "Thomas Dubois",
    email: "thomas.dubois@example.com",
    pipelineStatus: PipelineStatus.INTERVIEW,
    job: {
      id: "job-1",
      title: "Senior Fullstack Engineer",
    },
  };

  const baseScheduledAt = "2026-09-20T14:00:00.000Z";
  const closeScheduledAt = "2026-09-20T14:05:00.000Z"; // 5 mins later (+/- 15 min window)

  beforeEach(() => {
    vi.restoreAllMocks();
    service = new InterviewService();

    // Mock candidate lookup
    vi.spyOn(prisma.candidate, "findUnique").mockResolvedValue(mockCandidate as any);
    vi.spyOn(prisma.candidate, "update").mockResolvedValue(mockCandidate as any);

    // Mock n8n dispatch to always succeed in test
    (service as any).n8n.dispatchInterviewScheduled = vi.fn().mockResolvedValue({
      success: true,
      status: WorkflowStatus.DISPATCHED,
      statusCode: 200,
      dispatchedAt: new Date().toISOString(),
    });

    // Mock workflowEvent.create & update
    vi.spyOn(prisma.workflowEvent, "create").mockResolvedValue({
      id: "wf-1",
      status: WorkflowStatus.DISPATCHED,
      createdAt: new Date(),
    } as any);

    vi.spyOn(prisma.workflowEvent, "update").mockResolvedValue({
      id: "wf-1",
      status: WorkflowStatus.DISPATCHED,
      updatedAt: new Date(),
    } as any);

    // Mock interview.create default return
    vi.spyOn(prisma.interview, "create").mockImplementation(((args: any) =>
      Promise.resolve({
        id: "int-new",
        candidateId: mockCandidate.id,
        title: args?.data?.title || "Entretien",
        scheduledAt: args?.data?.scheduledAt || new Date(closeScheduledAt),
        durationMinutes: args?.data?.durationMinutes || 45,
        format: args?.data?.format || InterviewFormat.TECHNICAL,
        meetingUrl: "Google Meet",
        status: InterviewStatus.SCHEDULED,
        completedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        participants: [],
      })) as any);
  });

  // Case A: SCHEDULED blocks new interview within +/- 15 min window
  it("Case A: SCHEDULED interview blocks scheduling a new interview at a close time slot (BLOCK)", async () => {
    // Existing active SCHEDULED interview at 14:00
    const existingScheduled = {
      id: "int-active",
      candidateId: mockCandidate.id,
      status: InterviewStatus.SCHEDULED,
      scheduledAt: new Date(baseScheduledAt),
    };

    const findFirstSpy = vi
      .spyOn(prisma.interview, "findFirst")
      .mockResolvedValue(existingScheduled as any);

    await expect(
      service.scheduleInterview(mockCandidate.id, {
        scheduledAt: closeScheduledAt,
        durationMinutes: 45,
        format: InterviewFormat.TECHNICAL,
        location: "Google Meet",
        notes: "",
      })
    ).rejects.toThrow(
      "Un entretien est déjà planifié pour ce candidat à un créneau horaire identique ou très proche."
    );

    expect(findFirstSpy).toHaveBeenCalledWith({
      where: {
        candidateId: mockCandidate.id,
        status: InterviewStatus.SCHEDULED,
        scheduledAt: {
          gte: expect.any(Date),
          lte: expect.any(Date),
        },
      },
    });

    // Ensure interview was NOT created
    expect(prisma.interview.create).not.toHaveBeenCalled();
  });

  // Case B: CANCELLED interview does NOT block new interview
  it("Case B: CANCELLED interview does not block scheduling a new interview (ALLOW)", async () => {
    // Query with status: SCHEDULED should return null since existing is CANCELLED
    const findFirstSpy = vi
      .spyOn(prisma.interview, "findFirst")
      .mockResolvedValue(null);

    const result = await service.scheduleInterview(mockCandidate.id, {
      scheduledAt: closeScheduledAt,
      durationMinutes: 45,
      format: InterviewFormat.TECHNICAL,
      location: "Google Meet",
      notes: "",
    });

    // Query must filter only status: SCHEDULED
    expect(findFirstSpy).toHaveBeenCalledWith({
      where: {
        candidateId: mockCandidate.id,
        status: InterviewStatus.SCHEDULED,
        scheduledAt: {
          gte: expect.any(Date),
          lte: expect.any(Date),
        },
      },
    });

    expect(result.interview).toBeDefined();
    expect(result.interview.status).toBe(InterviewStatus.SCHEDULED);
    expect(prisma.interview.create).toHaveBeenCalled();
  });

  // Case C: COMPLETED interview does NOT block new interview
  it("Case C: COMPLETED interview does not block scheduling a new interview (ALLOW)", async () => {
    // Query with status: SCHEDULED returns null because existing interview is COMPLETED
    const findFirstSpy = vi
      .spyOn(prisma.interview, "findFirst")
      .mockResolvedValue(null);

    const result = await service.scheduleInterview(mockCandidate.id, {
      scheduledAt: closeScheduledAt,
      durationMinutes: 45,
      format: InterviewFormat.FINAL,
      location: "Google Meet",
      notes: "",
    });

    expect(findFirstSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: InterviewStatus.SCHEDULED,
        }),
      })
    );

    expect(result.interview).toBeDefined();
    expect(result.interview.format).toBe(InterviewFormat.FINAL);
    expect(prisma.interview.create).toHaveBeenCalled();
  });

  // Case D: DECLINED interview does NOT block new interview
  it("Case D: DECLINED interview does not block scheduling a new interview (ALLOW)", async () => {
    // Query with status: SCHEDULED returns null because existing interview was DECLINED
    const findFirstSpy = vi
      .spyOn(prisma.interview, "findFirst")
      .mockResolvedValue(null);

    const result = await service.scheduleInterview(mockCandidate.id, {
      scheduledAt: closeScheduledAt,
      durationMinutes: 30,
      format: InterviewFormat.SCREENING,
      location: "Google Meet",
      notes: "",
    });

    expect(findFirstSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: InterviewStatus.SCHEDULED,
        }),
      })
    );

    expect(result.interview).toBeDefined();
    expect(prisma.interview.create).toHaveBeenCalled();
  });

  // Case E: SCHEDULED interview outside the 15-minute tolerance does NOT block
  it("Case E: SCHEDULED interview outside tolerance window (>15 min) does not block (ALLOW)", async () => {
    const distantScheduledAt = "2026-09-20T16:00:00.000Z"; // 2 hours later

    // Outside window -> findFirst returns null
    vi.spyOn(prisma.interview, "findFirst").mockResolvedValue(null);

    const result = await service.scheduleInterview(mockCandidate.id, {
      scheduledAt: distantScheduledAt,
      durationMinutes: 45,
      format: InterviewFormat.TECHNICAL,
      location: "Google Meet",
      notes: "",
    });

    expect(result.interview).toBeDefined();
    expect(prisma.interview.create).toHaveBeenCalled();
  });
});
