import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { InterviewService } from "../src/server/domain/interview.service";
import { prisma } from "../src/lib/prisma";
import { updateInterviewStatusSchema } from "../src/types/interview";
import { InterviewFormat, InterviewStatus, WorkflowStatus, WorkflowType } from "@prisma/client";

describe("Slice 3B: Interview Management Workspace & Service Logic", () => {
  const service = new InterviewService();

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("1. validates updateInterviewStatusSchema with valid and invalid values", () => {
    // Valid values
    expect(updateInterviewStatusSchema.safeParse({ status: "SCHEDULED" }).success).toBe(true);
    expect(updateInterviewStatusSchema.safeParse({ status: "COMPLETED" }).success).toBe(true);
    expect(updateInterviewStatusSchema.safeParse({ status: "CANCELLED" }).success).toBe(true);
    expect(updateInterviewStatusSchema.safeParse({ status: "DECLINED" }).success).toBe(true);

    // Invalid values
    expect(updateInterviewStatusSchema.safeParse({ status: "UNKNOWN" }).success).toBe(false);
    expect(updateInterviewStatusSchema.safeParse({ status: "" }).success).toBe(false);
    expect(updateInterviewStatusSchema.safeParse({}).success).toBe(false);
  });

  it("2. retrieves interview list with candidate, job, and calculated counts", async () => {
    const mockInterviews = [
      {
        id: "int-1",
        candidateId: "cand-1",
        title: "Entretien TECHNICAL",
        scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // tomorrow (upcoming)
        durationMinutes: 45,
        format: InterviewFormat.TECHNICAL,
        meetingUrl: "https://meet.google.com/abc-defg-hij",
        status: InterviewStatus.SCHEDULED,
        createdAt: new Date(),
        candidate: {
          id: "cand-1",
          fullName: "Alice Dupont",
          email: "alice@zen.com",
          phone: "+33 6 00 00 00 00",
          location: "Paris",
          job: {
            id: "job-1",
            title: "Senior Fullstack Engineer",
            department: "Produit",
          },
        },
        participants: [
          { id: "p-1", email: "alice@zen.com", name: "Alice Dupont", role: "CANDIDATE" },
          { id: "p-2", email: "recruitment@zen.com", name: "ZEN Talent", role: "INTERVIEWER" },
        ],
      },
      {
        id: "int-2",
        candidateId: "cand-2",
        title: "Entretien SCREENING",
        scheduledAt: new Date(Date.now() - 24 * 60 * 60 * 1000), // yesterday
        durationMinutes: 30,
        format: InterviewFormat.SCREENING,
        meetingUrl: "https://meet.google.com/xyz",
        status: InterviewStatus.COMPLETED,
        createdAt: new Date(),
        candidate: {
          id: "cand-2",
          fullName: "Bob Martin",
          email: "bob@zen.com",
          phone: null,
          location: "Tunis",
          job: {
            id: "job-2",
            title: "Chef de Projet",
            department: "Opérations",
          },
        },
        participants: [],
      },
    ];

    const mockWorkflowEvents = [
      {
        id: "we-1",
        candidateId: "cand-1",
        workflowType: WorkflowType.INTERVIEW_SCHEDULED,
        status: WorkflowStatus.DISPATCHED,
        payload: { interviewId: "int-1", dispatchResult: { statusCode: 200 } },
        createdAt: new Date(),
      },
    ];

    vi.spyOn(prisma.interview, "findMany").mockResolvedValue(mockInterviews as any);
    vi.spyOn(prisma.workflowEvent, "findMany").mockResolvedValue(mockWorkflowEvents as any);

    const result = await service.getAllInterviews();

    expect(result.interviews.length).toBe(2);
    expect(result.counts.total).toBe(2);
    expect(result.counts.upcoming).toBe(1);
    expect(result.counts.completed).toBe(1);

    const first = result.interviews[0];
    expect(first.candidateName).toBe("Alice Dupont");
    expect(first.jobTitle).toBe("Senior Fullstack Engineer");
    expect(first.workflowEvent?.status).toBe(WorkflowStatus.DISPATCHED);
  });

  it("3. handles empty interview list gracefully without error", async () => {
    vi.spyOn(prisma.interview, "findMany").mockResolvedValue([]);
    vi.spyOn(prisma.workflowEvent, "findMany").mockResolvedValue([]);

    const result = await service.getAllInterviews();

    expect(result.interviews).toEqual([]);
    expect(result.counts.total).toBe(0);
    expect(result.counts.upcoming).toBe(0);
    expect(result.counts.today).toBe(0);
    expect(result.counts.completed).toBe(0);
  });

  it("4. filters interviews by status correctly (UPCOMING, COMPLETED)", async () => {
    const mockInterviews = [
      {
        id: "int-1",
        candidateId: "cand-1",
        title: "Entretien 1",
        scheduledAt: new Date(Date.now() + 48 * 60 * 60 * 1000), // in 2 days
        durationMinutes: 45,
        format: InterviewFormat.TECHNICAL,
        meetingUrl: "Meet",
        status: InterviewStatus.SCHEDULED,
        createdAt: new Date(),
        candidate: { id: "c1", fullName: "A", email: "a@test.com", job: { id: "j1", title: "Dev" } },
        participants: [],
      },
      {
        id: "int-2",
        candidateId: "cand-2",
        title: "Entretien 2",
        scheduledAt: new Date(Date.now() - 48 * 60 * 60 * 1000), // 2 days ago
        durationMinutes: 45,
        format: InterviewFormat.TECHNICAL,
        meetingUrl: "Meet",
        status: InterviewStatus.COMPLETED,
        createdAt: new Date(),
        candidate: { id: "c2", fullName: "B", email: "b@test.com", job: { id: "j1", title: "Dev" } },
        participants: [],
      },
    ];

    vi.spyOn(prisma.interview, "findMany").mockResolvedValue(mockInterviews as any);
    vi.spyOn(prisma.workflowEvent, "findMany").mockResolvedValue([]);

    const upcomingResult = await service.getAllInterviews({ status: "UPCOMING" });
    expect(upcomingResult.interviews.length).toBe(1);
    expect(upcomingResult.interviews[0].id).toBe("int-1");

    const completedResult = await service.getAllInterviews({ status: "COMPLETED" });
    expect(completedResult.interviews.length).toBe(1);
    expect(completedResult.interviews[0].id).toBe("int-2");
  });

  it("5. filters interviews by search term (candidate name, email, or job title)", async () => {
    const mockInterviews = [
      {
        id: "int-1",
        candidateId: "cand-1",
        title: "Int 1",
        scheduledAt: new Date(),
        durationMinutes: 45,
        format: InterviewFormat.TECHNICAL,
        meetingUrl: "Meet",
        status: InterviewStatus.SCHEDULED,
        createdAt: new Date(),
        candidate: { id: "c1", fullName: "Yessine Fakhfakh", email: "yessine@zen.com", job: { id: "j1", title: "AI Engineer" } },
        participants: [],
      },
      {
        id: "int-2",
        candidateId: "cand-2",
        title: "Int 2",
        scheduledAt: new Date(),
        durationMinutes: 45,
        format: InterviewFormat.FINAL,
        meetingUrl: "Meet",
        status: InterviewStatus.SCHEDULED,
        createdAt: new Date(),
        candidate: { id: "c2", fullName: "Sarah Connor", email: "sarah@zen.com", job: { id: "j2", title: "Product Manager" } },
        participants: [],
      },
    ];

    vi.spyOn(prisma.interview, "findMany").mockResolvedValue(mockInterviews as any);
    vi.spyOn(prisma.workflowEvent, "findMany").mockResolvedValue([]);

    // Search by name
    const byName = await service.getAllInterviews({ search: "yessine" });
    expect(byName.interviews.length).toBe(1);
    expect(byName.interviews[0].candidateName).toBe("Yessine Fakhfakh");

    // Search by email
    const byEmail = await service.getAllInterviews({ search: "sarah@" });
    expect(byEmail.interviews.length).toBe(1);
    expect(byEmail.interviews[0].candidateName).toBe("Sarah Connor");

    // Search by job title
    const byJob = await service.getAllInterviews({ search: "Engineer" });
    expect(byJob.interviews.length).toBe(1);
    expect(byJob.interviews[0].jobTitle).toBe("AI Engineer");
  });

  it("6. retrieves complete interview detail by ID with Slice 2 preparation questions", async () => {
    const mockInterview = {
      id: "int-detail-1",
      candidateId: "cand-1",
      title: "Entretien TECHNICAL",
      scheduledAt: new Date("2026-09-20T10:00:00.000Z"),
      durationMinutes: 60,
      format: InterviewFormat.TECHNICAL,
      meetingUrl: "https://meet.google.com/test",
      status: InterviewStatus.SCHEDULED,
      createdAt: new Date("2026-09-15T12:00:00.000Z"),
      updatedAt: new Date("2026-09-15T12:00:00.000Z"),
      participants: [
        { id: "p1", email: "c@test.com", name: "Candidate One", role: "CANDIDATE" },
        { id: "p2", email: "r@test.com", name: "Recruiter One", role: "INTERVIEWER" },
      ],
      candidate: {
        id: "cand-1",
        fullName: "Candidate One",
        email: "c@test.com",
        phone: "+33 6 12 34 56 78",
        location: "Paris",
        pipelineStatus: "INTERVIEW",
        hiringDecision: "PENDING",
        factualSummary: "3 ans d'expérience en fullstack.",
        job: {
          id: "job-1",
          title: "Fullstack Developer",
          department: "IT",
          location: "Paris",
          criteria: [{ id: "crit-1", title: "React & Next.js" }],
        },
        facts: [
          {
            id: "fact-1",
            factType: "EXPERIENCE",
            title: "Lead Dev",
            organization: "Tech Corp",
            startDate: "2021",
            endDate: "2024",
            description: "Dev apps",
            sourceEvidence: "Lead Dev chez Tech Corp",
          },
        ],
        assessments: [
          {
            id: "ass-1",
            criterionId: "crit-1",
            criterion: { title: "React & Next.js", category: "TECHNICAL_SKILL", importance: "REQUIRED" },
            status: "FOUND",
            reasoning: "Solide maîtrise constatée dans le CV.",
            evidenceQuote: "3 ans de développement Next.js",
          },
        ],
        notes: [
          {
            id: "note-1",
            authorName: "Recruteur RH",
            content: "Excellent profil technique.",
            createdAt: new Date(),
          },
        ],
        workflowEvents: [
          {
            id: "we-ingest",
            workflowType: "APPLICATION_INGESTION",
            payload: {
              interviewQuestions: [
                {
                  question: "Comment avez-vous configuré le SSR sur Next.js ?",
                  relatedCriterionTitle: "React & Next.js",
                  rationale: "Vérification des connaissances avancées.",
                },
              ],
            },
          },
        ],
      },
    };

    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(mockInterview as any);
    vi.spyOn(prisma.workflowEvent, "findMany").mockResolvedValue([
      {
        id: "we-disp",
        candidateId: "cand-1",
        workflowType: WorkflowType.INTERVIEW_SCHEDULED,
        status: WorkflowStatus.DISPATCHED,
        payload: { interviewId: "int-detail-1" },
        createdAt: new Date(),
      } as any,
    ]);

    const result = await service.getInterviewById("int-detail-1");

    expect(result).not.toBeNull();
    if (result) {
      expect(result.id).toBe("int-detail-1");
      expect(result.candidate.fullName).toBe("Candidate One");
      expect(result.candidate.interviewQuestions.length).toBe(1);
      expect(result.candidate.interviewQuestions[0].question).toContain("SSR sur Next.js");
      expect(result.candidate.assessments[0].criterionTitle).toBe("React & Next.js");
      expect(result.participants.length).toBe(2);
      expect(result.workflowEvent?.status).toBe(WorkflowStatus.DISPATCHED);
    }
  });

  it("7. returns null when interview ID is not found", async () => {
    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(null);

    const result = await service.getInterviewById("non-existent-id");
    expect(result).toBeNull();
  });

  it("8. updates interview status successfully", async () => {
    const existing = {
      id: "int-update",
      status: InterviewStatus.SCHEDULED,
    };

    const updated = {
      id: "int-update",
      status: InterviewStatus.COMPLETED,
      updatedAt: new Date(),
    };

    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(existing as any);
    vi.spyOn(prisma.interview, "update").mockResolvedValue(updated as any);

    const result = await service.updateInterviewStatus("int-update", InterviewStatus.COMPLETED);

    expect(result.id).toBe("int-update");
    expect(result.status).toBe(InterviewStatus.COMPLETED);
    expect(prisma.interview.update).toHaveBeenCalledWith({
      where: { id: "int-update" },
      data: { status: InterviewStatus.COMPLETED },
    });
  });

  it("9. throws error when attempting to update a non-existent interview", async () => {
    vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(null);

    await expect(
      service.updateInterviewStatus("missing-id", InterviewStatus.CANCELLED)
    ).rejects.toThrow("introuvable");
  });

  it("10. preserves existing scheduled interviews without data mutation", async () => {
    const existing = {
      id: "int-existing",
      candidateId: "c-1",
      title: "Title",
      scheduledAt: new Date("2026-09-22T14:00:00Z"),
      durationMinutes: 45,
      format: InterviewFormat.TECHNICAL,
      meetingUrl: "Meet",
      status: InterviewStatus.SCHEDULED,
      createdAt: new Date(),
      candidate: { id: "c-1", fullName: "Yessine", email: "y@test.com", job: { id: "j1", title: "Dev" } },
      participants: [],
    };

    vi.spyOn(prisma.interview, "findMany").mockResolvedValue([existing] as any);
    vi.spyOn(prisma.workflowEvent, "findMany").mockResolvedValue([]);

    const result = await service.getAllInterviews();
    expect(result.interviews.length).toBe(1);
    expect(result.interviews[0].id).toBe("int-existing");
    expect(result.interviews[0].scheduledAt).toBe("2026-09-22T14:00:00.000Z");
  });
});
