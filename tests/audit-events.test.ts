import { describe, it, expect, vi, beforeEach } from "vitest";
import { prisma } from "../src/lib/prisma";
import { auditService, AuditAction, sanitizeAuditMetadata } from "../src/server/domain/audit.service";
import { InterviewService } from "../src/server/domain/interview.service";
import { JobService } from "../src/server/domain/job.service";
import { InterviewFormat, InterviewStatus, PipelineStatus, JobStatus, WorkflowStatus } from "@prisma/client";
import { NextRequest } from "next/server";
import { PATCH as candidatePATCH, DELETE as candidateDELETE } from "../src/app/api/candidates/[id]/route";

describe("Slice 4: AuditEvent Activation & Compliance Tracking", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // ============================================================================
  // 1. Metadata Sanitization & Secret Redaction
  // ============================================================================
  describe("Audit Metadata Sanitization", () => {
    it("strips passwords, api keys, cron secrets, and authorization tokens", () => {
      const rawMetadata = {
        candidateName: "Yessine Fakhfakh",
        userPassword: "PlainPassword123!",
        apiKey: "AQ.SecretApiKey9999",
        cron_secret: "zen-secret-token",
        authorizationHeader: "Bearer super-secret-jwt",
        normalKey: "Safe Value",
      };

      const sanitized = sanitizeAuditMetadata(rawMetadata);

      expect(sanitized.candidateName).toBe("Yessine Fakhfakh");
      expect(sanitized.normalKey).toBe("Safe Value");
      expect(sanitized.userPassword).toBe("[REDACTED]");
      expect(sanitized.apiKey).toBe("[REDACTED]");
      expect(sanitized.cron_secret).toBe("[REDACTED]");
      expect(sanitized.authorizationHeader).toBe("[REDACTED]");
    });

    it("truncates excessively long text payloads (> 500 chars)", () => {
      const rawLongText = "A".repeat(800);
      const sanitized = sanitizeAuditMetadata({ cvFullText: rawLongText });

      expect(sanitized.cvFullText.length).toBeLessThan(550);
      expect(sanitized.cvFullText).toContain("... [truncated]");
    });

    it("redacts raw binary buffers without throwing", () => {
      const buffer = Buffer.from("Binary document bytes");
      const sanitized = sanitizeAuditMetadata({ fileBuffer: buffer });
      expect(sanitized.fileBuffer).toBe("[REDACTED]");
    });
  });

  // ============================================================================
  // 2. AuditService Unit & Resilience
  // ============================================================================
  describe("AuditService Core Logging & Resilience", () => {
    it("successfully creates AuditEvent with proper actor, action, and target", async () => {
      const mockCreate = vi.spyOn(prisma.auditEvent, "create").mockResolvedValue({
        id: "audit-uuid-1",
        actorEmail: "recruiter@zen.com",
        action: AuditAction.CANDIDATE_CREATED,
        targetEntity: "Candidate",
        targetId: "cand-123",
        metadata: { fullName: "Alexandre Martin" },
        timestamp: new Date(),
      } as any);

      const result = await auditService.log({
        actorEmail: "recruiter@zen.com",
        action: AuditAction.CANDIDATE_CREATED,
        targetEntity: "Candidate",
        targetId: "cand-123",
        metadata: { fullName: "Alexandre Martin" },
      });

      expect(result.success).toBe(true);
      expect(result.eventId).toBe("audit-uuid-1");
      expect(mockCreate).toHaveBeenCalledWith({
        data: expect.objectContaining({
          actorEmail: "recruiter@zen.com",
          action: AuditAction.CANDIDATE_CREATED,
          targetEntity: "Candidate",
          targetId: "cand-123",
        }),
      });
    });

    it("falls back to system@ats.local when no actorEmail is provided", async () => {
      const mockCreate = vi.spyOn(prisma.auditEvent, "create").mockResolvedValue({ id: "audit-2" } as any);

      await auditService.log({
        action: AuditAction.INTERVIEW_COMPLETED,
        targetEntity: "Interview",
        targetId: "int-456",
      });

      expect(mockCreate).toHaveBeenCalledWith({
        data: expect.objectContaining({
          actorEmail: "system@ats.local",
        }),
      });
    });

    it("is resilient: catches database errors and returns success: false without crashing", async () => {
      vi.spyOn(prisma.auditEvent, "create").mockRejectedValue(new Error("DB connection offline"));

      const result = await auditService.log({
        action: AuditAction.JOB_CREATED,
        targetEntity: "Job",
        targetId: "job-789",
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("DB connection offline");
    });
  });

  // ============================================================================
  // 3. Candidate Actions: Status Update & Deletion Audit
  // ============================================================================
  describe("Candidate Lifecycle Audit Events", () => {
    it("records APPLICATION_STATUS_CHANGED when pipelineStatus is updated via PATCH", async () => {
      const mockAudit = vi.spyOn(auditService, "log").mockResolvedValue({ success: true, eventId: "aud-cand-patch" });

      vi.spyOn(prisma.candidate, "findUnique").mockResolvedValue({
        id: "cand-uuid-1",
        fullName: "Marc Dupont",
        pipelineStatus: PipelineStatus.NEW,
        hiringDecision: "PENDING",
      } as any);

      vi.spyOn(prisma.candidate, "update").mockResolvedValue({
        id: "cand-uuid-1",
        pipelineStatus: PipelineStatus.TO_REVIEW,
        hiringDecision: "PENDING",
      } as any);

      const req = new NextRequest("http://localhost:3000/api/candidates/cand-uuid-1", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-recruiter-email": "yecinefakhfakh@gmail.com",
        },
        body: JSON.stringify({ pipelineStatus: "TO_REVIEW" }),
      });

      const res = await candidatePATCH(req, { params: { id: "cand-uuid-1" } });
      expect(res.status).toBe(200);

      expect(mockAudit).toHaveBeenCalledWith(
        expect.objectContaining({
          actorEmail: "yecinefakhfakh@gmail.com",
          action: AuditAction.APPLICATION_STATUS_CHANGED,
          targetEntity: "Candidate",
          targetId: "cand-uuid-1",
          metadata: expect.objectContaining({
            previousStatus: PipelineStatus.NEW,
            newStatus: PipelineStatus.TO_REVIEW,
          }),
        })
      );
    });

    it("records CANDIDATE_DELETED when candidate is deleted via DELETE", async () => {
      const mockAudit = vi.spyOn(auditService, "log").mockResolvedValue({ success: true, eventId: "aud-cand-del" });

      vi.spyOn(prisma.candidate, "findUnique").mockResolvedValue({
        id: "cand-del-1",
        fullName: "Claire Denis",
        email: "claire.denis@example.com",
        jobId: "job-1",
        documents: [{ fileKey: "cvs/cand-del-1/cv.pdf" }],
      } as any);

      vi.spyOn(prisma.candidate, "delete").mockResolvedValue({ id: "cand-del-1" } as any);

      const req = new NextRequest("http://localhost:3000/api/candidates/cand-del-1", {
        method: "DELETE",
        headers: {
          "x-recruiter-email": "recruiter@zen.com",
        },
      });

      const res = await candidateDELETE(req, { params: { id: "cand-del-1" } });
      expect(res.status).toBe(200);

      expect(mockAudit).toHaveBeenCalledWith(
        expect.objectContaining({
          actorEmail: "recruiter@zen.com",
          action: AuditAction.CANDIDATE_DELETED,
          targetEntity: "Candidate",
          targetId: "cand-del-1",
          metadata: expect.objectContaining({
            fullName: "Claire Denis",
            email: "claire.denis@example.com",
          }),
        })
      );
    });
  });

  // ============================================================================
  // 4. Interview Actions: Created, Rescheduled, Cancelled, Completed Audit
  // ============================================================================
  describe("Interview Lifecycle Audit Events", () => {
    it("records INTERVIEW_CREATED on scheduleInterview", async () => {
      const mockAudit = vi.spyOn(auditService, "log").mockResolvedValue({ success: true, eventId: "aud-int-create" });
      const interviewService = new InterviewService();

      vi.spyOn(prisma.candidate, "findUnique").mockResolvedValue({
        id: "cand-int-1",
        fullName: "Sarah Connor",
        email: "sarah@example.com",
        job: { id: "job-1", title: "Lead AI Architect" },
        pipelineStatus: PipelineStatus.TO_REVIEW,
      } as any);

      vi.spyOn(prisma.interview, "findFirst").mockResolvedValue(null); // No conflict

      const scheduledDate = new Date(Date.now() + 86400000);
      vi.spyOn(prisma.interview, "create").mockResolvedValue({
        id: "int-created-1",
        candidateId: "cand-int-1",
        title: "Entretien Technique",
        scheduledAt: scheduledDate,
        durationMinutes: 45,
        format: InterviewFormat.TECHNICAL,
        meetingUrl: "https://meet.google.com/test",
        status: InterviewStatus.SCHEDULED,
        createdAt: new Date(),
      } as any);

      vi.spyOn(prisma.candidate, "update").mockResolvedValue({} as any);
      vi.spyOn(prisma.workflowEvent, "create").mockResolvedValue({ id: "wf-1" } as any);
      vi.spyOn(prisma.workflowEvent, "update").mockResolvedValue({} as any);

      // Mock n8n dispatch
      (interviewService as any).n8n.dispatchInterviewScheduled = vi.fn().mockResolvedValue({
        success: true,
        status: WorkflowStatus.DISPATCHED,
        statusCode: 200,
      });

      await interviewService.scheduleInterview("cand-int-1", {
        scheduledAt: scheduledDate.toISOString(),
        durationMinutes: 45,
        format: InterviewFormat.TECHNICAL,
        location: "Google Meet",
        notes: "Test notes",
        recruiterEmail: "recruiter@zen.com",
      });

      expect(mockAudit).toHaveBeenCalledWith(
        expect.objectContaining({
          action: AuditAction.INTERVIEW_CREATED,
          targetEntity: "Interview",
          targetId: "int-created-1",
          actorEmail: "recruiter@zen.com",
        })
      );
    });

    it("records INTERVIEW_COMPLETED on completeInterview", async () => {
      const mockAudit = vi.spyOn(auditService, "log").mockResolvedValue({ success: true, eventId: "aud-int-comp" });
      const interviewService = new InterviewService();

      const scheduledDate = new Date(Date.now() - 3600000);
      const mockInterview = {
        id: "int-comp-1",
        candidateId: "cand-1",
        title: "Entretien RH",
        status: InterviewStatus.SCHEDULED,
        scheduledAt: scheduledDate,
        durationMinutes: 30,
        format: InterviewFormat.SCREENING,
        meetingUrl: "https://meet.google.com/test",
        candidate: {
          id: "cand-1",
          fullName: "Thomas Dubois",
          email: "thomas@example.com",
          job: { id: "job-1", title: "Software Engineer" },
        },
        participants: [
          { role: "INTERVIEWER", name: "Recruteur Test", email: "recruteur@zen.com" },
        ],
      };

      vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(mockInterview as any);
      vi.spyOn(prisma.interview, "update").mockResolvedValue({
        ...mockInterview,
        status: InterviewStatus.COMPLETED,
        completedAt: new Date(),
        feedbackDueAt: new Date(Date.now() + 5 * 86400000),
      } as any);

      vi.spyOn(prisma.workflowEvent, "create").mockResolvedValue({ id: "wf-comp" } as any);
      (interviewService as any).n8n.dispatchInterviewCompleted = vi.fn().mockResolvedValue({
        success: true,
        status: WorkflowStatus.DISPATCHED,
        statusCode: 200,
      });

      await interviewService.completeInterview("int-comp-1");

      expect(mockAudit).toHaveBeenCalledWith(
        expect.objectContaining({
          action: AuditAction.INTERVIEW_COMPLETED,
          targetEntity: "Interview",
          targetId: "int-comp-1",
          actorEmail: "recruteur@zen.com",
        })
      );
    });

    it("records INTERVIEW_CANCELLED on cancelInterview", async () => {
      const mockAudit = vi.spyOn(auditService, "log").mockResolvedValue({ success: true, eventId: "aud-int-cancel" });
      const interviewService = new InterviewService();

      const mockInterview = {
        id: "int-cancel-1",
        candidateId: "cand-1",
        title: "Entretien Technique",
        status: InterviewStatus.SCHEDULED,
        scheduledAt: new Date(Date.now() + 86400000),
        durationMinutes: 60,
        format: InterviewFormat.TECHNICAL,
        meetingUrl: "https://meet.google.com/test",
        candidate: {
          id: "cand-1",
          fullName: "Thomas Dubois",
          email: "thomas@example.com",
        },
        participants: [
          { role: "INTERVIEWER", name: "Recruteur Test", email: "recruteur@zen.com" },
        ],
      };

      vi.spyOn(prisma.interview, "findUnique").mockResolvedValue(mockInterview as any);
      vi.spyOn(prisma.interview, "update").mockResolvedValue({
        ...mockInterview,
        status: InterviewStatus.CANCELLED,
      } as any);

      vi.spyOn(prisma.workflowEvent, "findMany").mockResolvedValue([]);
      vi.spyOn(prisma.workflowEvent, "create").mockResolvedValue({ id: "wf-cancel" } as any);

      (interviewService as any).n8n.dispatchInterviewCancelled = vi.fn().mockResolvedValue({
        success: true,
        status: WorkflowStatus.DISPATCHED,
        statusCode: 200,
      });

      await interviewService.cancelInterview("int-cancel-1");

      expect(mockAudit).toHaveBeenCalledWith(
        expect.objectContaining({
          action: AuditAction.INTERVIEW_CANCELLED,
          targetEntity: "Interview",
          targetId: "int-cancel-1",
          actorEmail: "recruteur@zen.com",
        })
      );
    });
  });

  // ============================================================================
  // 5. Job Actions: Created, Updated, Archived Audit
  // ============================================================================
  describe("Job Lifecycle Audit Events", () => {
    it("records JOB_CREATED on jobService.createJob", async () => {
      const mockAudit = vi.spyOn(auditService, "log").mockResolvedValue({ success: true, eventId: "aud-job-create" });
      const jobService = new JobService();

      vi.spyOn(prisma, "$transaction").mockImplementation(async (callback: any) => {
        const tx = {
          job: {
            create: vi.fn().mockResolvedValue({
              id: "job-new-1",
              title: "Senior Cloud Engineer",
              department: "Engineering",
              location: "Paris",
              status: JobStatus.OPEN,
            }),
          },
          jobCriterion: {
            createMany: vi.fn().mockResolvedValue({ count: 1 }),
          },
        };
        return callback(tx);
      });

      vi.spyOn(jobService, "getJobById").mockResolvedValue({
        id: "job-new-1",
        title: "Senior Cloud Engineer",
        department: "Engineering",
        location: "Paris",
        description: "Job desc",
        status: JobStatus.OPEN,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        criteria: [],
        candidates: [],
        _count: { criteria: 0, candidates: 0 },
      });

      await jobService.createJob(
        {
          title: "Senior Cloud Engineer",
          department: "Engineering",
          location: "Paris",
          description: "Cloud infrastructure lead role",
          status: JobStatus.OPEN,
        },
        "hr.director@zen.com"
      );

      expect(mockAudit).toHaveBeenCalledWith(
        expect.objectContaining({
          actorEmail: "hr.director@zen.com",
          action: AuditAction.JOB_CREATED,
          targetEntity: "Job",
          targetId: "job-new-1",
        }),
        expect.anything() // tx passed
      );
    });

    it("records JOB_ARCHIVED when job status is changed to CLOSED", async () => {
      const mockAudit = vi.spyOn(auditService, "log").mockResolvedValue({ success: true, eventId: "aud-job-arch" });
      const jobService = new JobService();

      vi.spyOn(prisma.job, "findUnique").mockResolvedValue({
        id: "job-arch-1",
        title: "Data Scientist",
        status: JobStatus.OPEN,
      } as any);

      vi.spyOn(prisma.job, "update").mockResolvedValue({
        id: "job-arch-1",
        status: JobStatus.CLOSED,
      } as any);

      vi.spyOn(jobService, "getJobById").mockResolvedValue({
        id: "job-arch-1",
        title: "Data Scientist",
        department: "AI Lab",
        location: "Tunis",
        description: "Desc",
        status: JobStatus.CLOSED,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        criteria: [],
        candidates: [],
        _count: { criteria: 0, candidates: 0 },
      });

      await jobService.updateJob("job-arch-1", { status: JobStatus.CLOSED }, "admin@zen.com");

      expect(mockAudit).toHaveBeenCalledWith(
        expect.objectContaining({
          actorEmail: "admin@zen.com",
          action: AuditAction.JOB_ARCHIVED,
          targetEntity: "Job",
          targetId: "job-arch-1",
          metadata: expect.objectContaining({
            previousStatus: JobStatus.OPEN,
            newStatus: JobStatus.CLOSED,
          }),
        })
      );
    });
  });
});
