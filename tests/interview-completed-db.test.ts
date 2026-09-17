import { describe, it, expect, afterAll } from "vitest";
import { prisma } from "../src/lib/prisma";
import { InterviewService } from "../src/server/domain/interview.service";
import {
  InterviewFormat,
  InterviewStatus,
  PipelineStatus,
  WorkflowType,
} from "@prisma/client";

describe("Slice 3C: Real Database & Integration Verification", { timeout: 30000 }, () => {
  const service = new InterviewService();
  let candidateId: string;
  let interviewId: string;
  let noteId: string;
  let eventId: string | null = null;
  let initialPipelineStatus: PipelineStatus;
  let initialHiringDecision: string | null;

  it("1. Verifies interview starts as SCHEDULED with null completedAt", async () => {
    // Ensure we have a valid candidate
    let candidate = await prisma.candidate.findFirst({
      include: { job: true },
    });

    if (!candidate) {
      let job = await prisma.job.findFirst();
      if (!job) {
        job = await prisma.job.create({
          data: {
            title: "Ingénieur Test Fullstack",
            department: "Ingénierie",
            location: "Tunis, Tunisie",
            description: "Poste de test pour E2E",
          },
        });
      }

      candidate = await prisma.candidate.create({
        data: {
          fullName: "E2E Candidate Test",
          email: "e2e.test@zen-ats.com",
          pipelineStatus: PipelineStatus.INTERVIEW,
          jobId: job.id,
          retentionExpiresAt: new Date(Date.now() + 730 * 86400000),
        },
        include: { job: true },
      });
    }

    if (!candidate) {
      throw new Error("Impossible de trouver ou créer un candidat pour le test.");
    }

    candidateId = candidate.id;
    initialPipelineStatus = candidate.pipelineStatus;
    initialHiringDecision = candidate.hiringDecision;

    // Create interview in SCHEDULED state
    const created = await prisma.interview.create({
      data: {
        candidateId: candidate.id,
        title: "Entretien E2E Slice 3C",
        format: InterviewFormat.TECHNICAL,
        durationMinutes: 45,
        scheduledAt: new Date(Date.now() + 3600 * 1000),
        status: InterviewStatus.SCHEDULED,
        meetingUrl: "https://meet.google.com/e2e-slice3c",
        participants: {
          create: [
            {
              name: candidate.fullName,
              email: candidate.email || "test@zen.com",
              role: "CANDIDATE",
            },
            {
              name: "ZEN Talent Recruiter",
              email: "recruitment@zen.com",
              role: "INTERVIEWER",
            },
          ],
        },
      },
    });

    interviewId = created.id;

    expect(created.status).toBe(InterviewStatus.SCHEDULED);
    expect(created.completedAt).toBeNull();
  });

  it(
    "2 & 3 & 4. Completing interview persists COMPLETED status and completedAt in PostgreSQL",
    async () => {
      const result = await service.completeInterview(interviewId);

      expect(result.interview.status).toBe(InterviewStatus.COMPLETED);
      expect(result.interview.completedAt).toBeDefined();

      // Verify directly in database
      const dbInterview = await prisma.interview.findUnique({
        where: { id: interviewId },
      });

      expect(dbInterview?.status).toBe(InterviewStatus.COMPLETED);
      expect(dbInterview?.completedAt).not.toBeNull();
    },
    25000
  );

  it("5 & 6. Records the automation dispatch in WorkflowEvent", async () => {
    const recordedEvent = await prisma.workflowEvent.findFirst({
      where: {
        candidateId,
        workflowType: WorkflowType.INTERVIEW_COMPLETED,
      },
      orderBy: { createdAt: "desc" },
    });

    expect(recordedEvent).toBeDefined();
    expect(recordedEvent?.workflowType).toBe(WorkflowType.INTERVIEW_COMPLETED);
    expect(["DISPATCHED", "FAILED"]).toContain(recordedEvent?.status);

    if (recordedEvent) {
      eventId = recordedEvent.id;
    }
  });

  it("7. Feedback-status endpoint returns feedbackSubmitted = false before notes", async () => {
    const feedbackStatus = await service.getInterviewFeedbackStatus(interviewId);

    expect(feedbackStatus.feedbackSubmitted).toBe(false);
    expect(feedbackStatus.feedbackCount).toBe(0);
    expect(feedbackStatus.latestFeedbackAt).toBeNull();
    expect(feedbackStatus.interviewStatus).toBe(InterviewStatus.COMPLETED);
    expect(feedbackStatus.completedAt).not.toBeNull();
  });

  it("8 & 9 & 10. Adding a recruiter Note updates feedbackSubmitted to true with count and timestamp", async () => {
    const dbInterview = await prisma.interview.findUnique({
      where: { id: interviewId },
    });

    const note = await prisma.note.create({
      data: {
        candidateId,
        authorName: "Recruteur Test E2E",
        content: "Retour positif suite à l'entretien technique.",
        createdAt: new Date((dbInterview?.completedAt?.getTime() || Date.now()) + 5000),
      },
    });

    noteId = note.id;

    const feedbackStatus = await service.getInterviewFeedbackStatus(interviewId);

    expect(feedbackStatus.feedbackSubmitted).toBe(true);
    expect(feedbackStatus.feedbackCount).toBeGreaterThanOrEqual(1);
    expect(feedbackStatus.latestFeedbackAt).toBeDefined();
  });

  it("11. Verifies candidate hiringDecision and pipelineStatus remain unchanged", async () => {
    const candidate = await prisma.candidate.findUnique({
      where: { id: candidateId },
    });

    expect(candidate?.pipelineStatus).toBe(initialPipelineStatus);
    expect(candidate?.hiringDecision).toBe(initialHiringDecision);
  });

  afterAll(async () => {
    // Clean up created test entities
    if (noteId) {
      await prisma.note.delete({ where: { id: noteId } }).catch(() => {});
    }
    if (interviewId) {
      await prisma.interview.delete({ where: { id: interviewId } }).catch(() => {});
    }
    if (eventId) {
      await prisma.workflowEvent.delete({ where: { id: eventId } }).catch(() => {});
    }
    await prisma.$disconnect();
  });
});
