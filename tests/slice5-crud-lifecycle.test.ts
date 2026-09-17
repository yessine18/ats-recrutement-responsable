import { describe, it, expect, vi, beforeEach } from "vitest";
import { prisma } from "../src/lib/prisma";
import { auditService, AuditAction } from "../src/server/domain/audit.service";
import { JobService } from "../src/server/domain/job.service";
import { JobStatus, PipelineStatus, HiringDecision } from "@prisma/client";
import { NextRequest } from "next/server";
import { PATCH as jobPATCH, DELETE as jobDELETE } from "../src/app/api/jobs/[id]/route";
import { PATCH as candidatePATCH, DELETE as candidateDELETE } from "../src/app/api/candidates/[id]/route";
import { isValidPipelineTransition, VALID_PIPELINE_TRANSITIONS } from "../src/types/candidate";
import * as storageModule from "../src/services/storage/storage.service";

describe("SLICE 5: CRUD & Lifecycle Completion", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // ============================================================================
  // 1. JOB CRUD & LIFECYCLE
  // ============================================================================
  describe("Job Lifecycle & CRUD Operations", () => {
    const jobService = new JobService();

    it("successfully edits job details and emits JOB_UPDATED audit event", async () => {
      const mockAudit = vi.spyOn(auditService, "log").mockResolvedValue({ success: true, eventId: "aud-job-edit" });

      vi.spyOn(prisma.job, "findUnique")
        .mockResolvedValueOnce({
          id: "job-1",
          title: "Ancien Titre",
          department: "Engineering",
          location: "Paris",
          description: "Ancienne description longue et détaillée.",
          status: JobStatus.OPEN,
          createdAt: new Date(),
          updatedAt: new Date(),
        } as any)
        .mockResolvedValueOnce({
          id: "job-1",
          title: "Nouveau Titre Lead Fullstack",
          department: "Tech & AI",
          location: "Lyon (Hybride)",
          description: "Nouvelle description longue et détaillée.",
          status: JobStatus.OPEN,
          createdAt: new Date(),
          updatedAt: new Date(),
          criteria: [],
          candidates: [],
          _count: { criteria: 0, candidates: 0 },
        } as any);

      vi.spyOn(prisma.job, "update").mockResolvedValue({
        id: "job-1",
        title: "Nouveau Titre Lead Fullstack",
        department: "Tech & AI",
        location: "Lyon (Hybride)",
        description: "Nouvelle description longue et détaillée.",
        status: JobStatus.OPEN,
      } as any);

      const updated = await jobService.updateJob(
        "job-1",
        {
          title: "Nouveau Titre Lead Fullstack",
          department: "Tech & AI",
          location: "Lyon (Hybride)",
          description: "Nouvelle description longue et détaillée.",
        },
        "recruiter@zen.com"
      );

      expect(updated.title).toBe("Nouveau Titre Lead Fullstack");
      expect(mockAudit).toHaveBeenCalledWith(
        expect.objectContaining({
          actorEmail: "recruiter@zen.com",
          action: AuditAction.JOB_UPDATED,
          targetEntity: "Job",
          targetId: "job-1",
        })
      );
    });

    it("emits JOB_ARCHIVED audit event when job status is changed to CLOSED", async () => {
      const mockAudit = vi.spyOn(auditService, "log").mockResolvedValue({ success: true, eventId: "aud-job-arch" });

      vi.spyOn(prisma.job, "findUnique")
        .mockResolvedValueOnce({
          id: "job-2",
          title: "DevOps Engineer",
          status: JobStatus.OPEN,
        } as any)
        .mockResolvedValueOnce({
          id: "job-2",
          title: "DevOps Engineer",
          department: "Infrastructure",
          location: "Remote",
          description: "Poste infrastructure cloud et automatisation CI/CD.",
          status: JobStatus.CLOSED,
          createdAt: new Date(),
          updatedAt: new Date(),
          criteria: [],
          candidates: [],
          _count: { criteria: 0, candidates: 0 },
        } as any);

      vi.spyOn(prisma.job, "update").mockResolvedValue({
        id: "job-2",
        status: JobStatus.CLOSED,
      } as any);

      const updated = await jobService.updateJob("job-2", { status: JobStatus.CLOSED }, "recruiter@zen.com");

      expect(updated.status).toBe(JobStatus.CLOSED);
      expect(mockAudit).toHaveBeenCalledWith(
        expect.objectContaining({
          action: AuditAction.JOB_ARCHIVED,
          targetEntity: "Job",
          targetId: "job-2",
        })
      );
    });

    it("rejects invalid job edit through PATCH /api/jobs/[id] with 400", async () => {
      const req = new NextRequest("http://localhost:3000/api/jobs/job-1", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description: "Court", // minimum 10 characters required
        }),
      });

      const res = await jobPATCH(req, { params: { id: "job-1" } });
      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.success).toBe(false);
      expect(json.error).toContain("invalides");
    });

    it("blocks physical job deletion when candidate count > 0 and returns 400", async () => {
      const mockAudit = vi.spyOn(auditService, "log");

      vi.spyOn(prisma.job, "findUnique").mockResolvedValue({
        id: "job-with-candidates",
        title: "Frontend Architect",
        _count: { candidates: 3 },
      } as any);

      const req = new NextRequest("http://localhost:3000/api/jobs/job-with-candidates", {
        method: "DELETE",
        headers: { "x-recruiter-email": "recruiter@zen.com" },
      });

      const res = await jobDELETE(req, { params: { id: "job-with-candidates" } });
      expect(res.status).toBe(400);

      const json = await res.json();
      expect(json.success).toBe(false);
      expect(json.error).toContain("Impossible de supprimer un poste avec des candidats associés");

      // No misleading JOB_DELETED event should be created
      expect(mockAudit).not.toHaveBeenCalledWith(
        expect.objectContaining({ action: AuditAction.JOB_DELETED })
      );
    });

    it("permits physical job deletion when candidate count === 0 and emits JOB_DELETED", async () => {
      const mockAudit = vi.spyOn(auditService, "log").mockResolvedValue({ success: true, eventId: "aud-job-del" });

      vi.spyOn(prisma.job, "findUnique").mockResolvedValue({
        id: "job-empty",
        title: "Empty Job Role",
        department: "Product",
        _count: { candidates: 0 },
      } as any);

      const mockDelete = vi.fn().mockResolvedValue({ id: "job-empty" });
      vi.spyOn(prisma, "$transaction").mockImplementation(async (callback: any) => {
        return callback({ job: { delete: mockDelete } });
      });

      const req = new NextRequest("http://localhost:3000/api/jobs/job-empty", {
        method: "DELETE",
        headers: { "x-recruiter-email": "recruiter@zen.com" },
      });

      const res = await jobDELETE(req, { params: { id: "job-empty" } });
      expect(res.status).toBe(200);

      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.message).toContain("supprimée avec succès");

      expect(mockAudit).toHaveBeenCalledWith(
        expect.objectContaining({
          actorEmail: "recruiter@zen.com",
          action: AuditAction.JOB_DELETED,
          targetEntity: "Job",
          targetId: "job-empty",
          metadata: expect.objectContaining({
            title: "Empty Job Role",
          }),
        }),
        expect.anything()
      );
    });
  });

  // ============================================================================
  // 2. CANDIDATE CRUD & RELATION INTEGRITY
  // ============================================================================
  describe("Candidate CRUD & Referential Integrity", () => {
    it("successfully updates candidate profile fields and emits CANDIDATE_UPDATED", async () => {
      const mockAudit = vi.spyOn(auditService, "log").mockResolvedValue({ success: true, eventId: "aud-cand-edit" });

      vi.spyOn(prisma.candidate, "findUnique").mockResolvedValue({
        id: "cand-1",
        fullName: "Sarah Connor",
        email: "sarah.connor@example.com",
        phone: "+33 6 00 00 00 00",
        location: "Lyon",
        jobId: null,
        pipelineStatus: PipelineStatus.TO_REVIEW,
        hiringDecision: HiringDecision.PENDING,
      } as any);

      vi.spyOn(prisma.candidate, "update").mockResolvedValue({
        id: "cand-1",
        fullName: "Sarah Connor-Reese",
        email: "sarah.connor@example.com",
        phone: "+33 6 99 99 99 99",
        location: "Paris, France",
        jobId: null,
        pipelineStatus: PipelineStatus.TO_REVIEW,
        hiringDecision: HiringDecision.PENDING,
        updatedAt: new Date(),
      } as any);

      const req = new NextRequest("http://localhost:3000/api/candidates/cand-1", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-recruiter-email": "recruiter@zen.com",
        },
        body: JSON.stringify({
          fullName: "Sarah Connor-Reese",
          phone: "+33 6 99 99 99 99",
          location: "Paris, France",
        }),
      });

      const res = await candidatePATCH(req, { params: { id: "cand-1" } });
      expect(res.status).toBe(200);

      expect(mockAudit).toHaveBeenCalledWith(
        expect.objectContaining({
          actorEmail: "recruiter@zen.com",
          action: AuditAction.CANDIDATE_UPDATED,
          targetEntity: "Candidate",
          targetId: "cand-1",
          metadata: expect.objectContaining({
            changedFields: expect.arrayContaining(["fullName", "phone", "location"]),
            candidateName: "Sarah Connor-Reese",
          }),
        })
      );
    });

    it("rejects candidate update with invalid email format", async () => {
      const req = new NextRequest("http://localhost:3000/api/candidates/cand-1", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "not-a-valid-email",
        }),
      });

      const res = await candidatePATCH(req, { params: { id: "cand-1" } });
      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.success).toBe(false);
    });

    it("safely nullifies duplicateOf references and cleans storage when candidate is deleted", async () => {
      const mockAudit = vi.spyOn(auditService, "log").mockResolvedValue({ success: true, eventId: "aud-cand-del" });
      const mockStorageDelete = vi.fn().mockResolvedValue(undefined);
      vi.spyOn(storageModule, "getStorageService").mockReturnValue({
        delete: mockStorageDelete,
      } as any);

      vi.spyOn(prisma.candidate, "findUnique").mockResolvedValue({
        id: "cand-to-delete",
        fullName: "John Doe",
        email: "john.doe@example.com",
        jobId: "job-1",
        documents: [{ fileKey: "cvs/cand-to-delete/cv.pdf" }],
      } as any);

      const mockUpdateMany = vi.spyOn(prisma.candidate, "updateMany").mockResolvedValue({ count: 1 });
      const mockDelete = vi.spyOn(prisma.candidate, "delete").mockResolvedValue({ id: "cand-to-delete" } as any);

      const req = new NextRequest("http://localhost:3000/api/candidates/cand-to-delete", {
        method: "DELETE",
        headers: { "x-recruiter-email": "recruiter@zen.com" },
      });

      const res = await candidateDELETE(req, { params: { id: "cand-to-delete" } });
      expect(res.status).toBe(200);

      // Verify duplicateOf references were detached
      expect(mockUpdateMany).toHaveBeenCalledWith({
        where: { duplicateOfId: "cand-to-delete" },
        data: { duplicateOfId: null },
      });

      // Verify storage was cleaned up
      expect(mockStorageDelete).toHaveBeenCalledWith("cvs/cand-to-delete/cv.pdf");

      // Verify database deletion
      expect(mockDelete).toHaveBeenCalledWith({
        where: { id: "cand-to-delete" },
      });

      // Verify audit trail
      expect(mockAudit).toHaveBeenCalledWith(
        expect.objectContaining({
          actorEmail: "recruiter@zen.com",
          action: AuditAction.CANDIDATE_DELETED,
          targetEntity: "Candidate",
          targetId: "cand-to-delete",
        })
      );
    });
  });

  // ============================================================================
  // 3. APPLICATION STATUS LIFECYCLE & TRANSITIONS
  // ============================================================================
  describe("Application Status Lifecycle State Machine", () => {
    it("validates allowed and forbidden status transitions in domain rules", () => {
      // Allowed transitions
      expect(isValidPipelineTransition(PipelineStatus.NEW, PipelineStatus.TO_REVIEW)).toBe(true);
      expect(isValidPipelineTransition(PipelineStatus.NEW, PipelineStatus.DECISION)).toBe(true);
      expect(isValidPipelineTransition(PipelineStatus.TO_REVIEW, PipelineStatus.INTERVIEW)).toBe(true);
      expect(isValidPipelineTransition(PipelineStatus.TO_REVIEW, PipelineStatus.DECISION)).toBe(true);
      expect(isValidPipelineTransition(PipelineStatus.INTERVIEW, PipelineStatus.DECISION)).toBe(true);
      expect(isValidPipelineTransition(PipelineStatus.INTERVIEW, PipelineStatus.TO_REVIEW)).toBe(true);

      // Forbidden jumps
      expect(isValidPipelineTransition(PipelineStatus.NEW, PipelineStatus.INTERVIEW)).toBe(false);
      expect(isValidPipelineTransition(PipelineStatus.DECISION, PipelineStatus.NEW)).toBe(false);

      // Same status is a no-op
      expect(isValidPipelineTransition(PipelineStatus.NEW, PipelineStatus.NEW)).toBe(true);
    });

    it("accepts valid status transition NEW -> TO_REVIEW and emits APPLICATION_STATUS_CHANGED", async () => {
      const mockAudit = vi.spyOn(auditService, "log").mockResolvedValue({ success: true, eventId: "aud-status-ok" });

      vi.spyOn(prisma.candidate, "findUnique").mockResolvedValue({
        id: "cand-lifecycle-1",
        fullName: "Camille Dupont",
        pipelineStatus: PipelineStatus.NEW,
        hiringDecision: HiringDecision.PENDING,
      } as any);

      vi.spyOn(prisma.candidate, "update").mockResolvedValue({
        id: "cand-lifecycle-1",
        fullName: "Camille Dupont",
        pipelineStatus: PipelineStatus.TO_REVIEW,
        hiringDecision: HiringDecision.PENDING,
        updatedAt: new Date(),
      } as any);

      const req = new NextRequest("http://localhost:3000/api/candidates/cand-lifecycle-1", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-recruiter-email": "recruiter@zen.com",
        },
        body: JSON.stringify({ pipelineStatus: "TO_REVIEW" }),
      });

      const res = await candidatePATCH(req, { params: { id: "cand-lifecycle-1" } });
      expect(res.status).toBe(200);

      expect(mockAudit).toHaveBeenCalledWith(
        expect.objectContaining({
          action: AuditAction.APPLICATION_STATUS_CHANGED,
          targetEntity: "Candidate",
          targetId: "cand-lifecycle-1",
          metadata: expect.objectContaining({
            previousStatus: PipelineStatus.NEW,
            newStatus: PipelineStatus.TO_REVIEW,
          }),
        })
      );
    });

    it("rejects invalid status jump NEW -> INTERVIEW with HTTP 400 and clear error", async () => {
      const mockAudit = vi.spyOn(auditService, "log");

      vi.spyOn(prisma.candidate, "findUnique").mockResolvedValue({
        id: "cand-lifecycle-2",
        fullName: "Marc Petit",
        pipelineStatus: PipelineStatus.NEW,
        hiringDecision: HiringDecision.PENDING,
      } as any);

      const req = new NextRequest("http://localhost:3000/api/candidates/cand-lifecycle-2", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-recruiter-email": "recruiter@zen.com",
        },
        body: JSON.stringify({ pipelineStatus: "INTERVIEW" }),
      });

      const res = await candidatePATCH(req, { params: { id: "cand-lifecycle-2" } });
      expect(res.status).toBe(400);

      const json = await res.json();
      expect(json.success).toBe(false);
      expect(json.error).toContain("Transition de statut invalide");
      expect(json.error).toContain("NEW");
      expect(json.error).toContain("INTERVIEW");

      // No successful audit event must be emitted on failure
      expect(mockAudit).not.toHaveBeenCalledWith(
        expect.objectContaining({ action: AuditAction.APPLICATION_STATUS_CHANGED })
      );
    });

    it("rejects invalid regression jump DECISION -> NEW with HTTP 400", async () => {
      vi.spyOn(prisma.candidate, "findUnique").mockResolvedValue({
        id: "cand-lifecycle-3",
        fullName: "Julie Bertin",
        pipelineStatus: PipelineStatus.DECISION,
        hiringDecision: HiringDecision.PENDING,
      } as any);

      const req = new NextRequest("http://localhost:3000/api/candidates/cand-lifecycle-3", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ pipelineStatus: "NEW" }),
      });

      const res = await candidatePATCH(req, { params: { id: "cand-lifecycle-3" } });
      expect(res.status).toBe(400);

      const json = await res.json();
      expect(json.success).toBe(false);
      expect(json.error).toContain("Transition de statut invalide");
    });
  });
});
