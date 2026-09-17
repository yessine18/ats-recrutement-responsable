import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  n8nInterviewScheduledPayloadSchema,
  createInterviewSchema,
  N8nInterviewScheduledPayload,
} from "../src/types/interview";
import { N8nService } from "../src/services/n8n/n8n.service";
import { InterviewFormat, WorkflowStatus } from "@prisma/client";

describe("Slice 3 Step 1: n8n Interview Scheduled Contract & Validation", () => {
  it("validates a compliant n8n INTERVIEW_SCHEDULED contract payload", () => {
    const validPayload: N8nInterviewScheduledPayload = {
      event: "INTERVIEW_SCHEDULED",
      interviewId: "11111111-2222-3333-4444-555555555555",
      candidate: {
        id: "cand-uuid-123",
        name: "Yessine Fakhfakh",
        email: "yecinefakhfakh@gmail.com",
      },
      job: {
        id: "job-uuid-456",
        title: "Junior Fullstack AI Engineer",
      },
      interview: {
        format: "TECHNICAL",
        scheduledAt: "2026-09-20T10:00:00.000Z",
        durationMinutes: 45,
        location: "Google Meet",
        notes: "Étude de cas n8n et architecture Next.js",
      },
      recruiter: {
        name: "ZEN Talent Acquisition",
        email: "recruitment@zen.com",
      },
    };

    const parsed = n8nInterviewScheduledPayloadSchema.safeParse(validPayload);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.event).toBe("INTERVIEW_SCHEDULED");
      expect(parsed.data.candidate.email).toBe("yecinefakhfakh@gmail.com");
      expect(parsed.data.job.title).toBe("Junior Fullstack AI Engineer");
      expect(parsed.data.interview.durationMinutes).toBe(45);
    }
  });

  it("rejects an n8n payload with an invalid event name", () => {
    const invalidPayload = {
      event: "SOMETHING_ELSE",
      interviewId: "123",
      candidate: { id: "c1", name: "Alice", email: "alice@test.com" },
      job: { id: "j1", title: "Dev" },
      interview: {
        format: "TECHNICAL",
        scheduledAt: "2026-09-20T10:00:00.000Z",
        durationMinutes: 45,
        location: "Remote",
        notes: "",
      },
      recruiter: { name: "Bob", email: "bob@test.com" },
    };

    const parsed = n8nInterviewScheduledPayloadSchema.safeParse(invalidPayload);
    expect(parsed.success).toBe(false);
  });

  it("rejects an n8n payload with missing candidate email or job title", () => {
    const missingCandidateEmail = {
      event: "INTERVIEW_SCHEDULED",
      interviewId: "123",
      candidate: { id: "c1", name: "Alice", email: "" },
      job: { id: "j1", title: "Dev" },
      interview: {
        format: "TECHNICAL",
        scheduledAt: "2026-09-20T10:00:00.000Z",
        durationMinutes: 45,
        location: "Remote",
        notes: "",
      },
      recruiter: { name: "Bob", email: "bob@test.com" },
    };

    expect(n8nInterviewScheduledPayloadSchema.safeParse(missingCandidateEmail).success).toBe(false);

    const missingJobTitle = {
      event: "INTERVIEW_SCHEDULED",
      interviewId: "123",
      candidate: { id: "c1", name: "Alice", email: "alice@test.com" },
      job: { id: "j1", title: "" },
      interview: {
        format: "TECHNICAL",
        scheduledAt: "2026-09-20T10:00:00.000Z",
        durationMinutes: 45,
        location: "Remote",
        notes: "",
      },
      recruiter: { name: "Bob", email: "bob@test.com" },
    };

    expect(n8nInterviewScheduledPayloadSchema.safeParse(missingJobTitle).success).toBe(false);
  });

  it("validates recruiter input schema with correct constraints", () => {
    const valid = {
      scheduledAt: "2026-09-22T14:30:00.000Z",
      durationMinutes: 60,
      format: InterviewFormat.TECHNICAL,
      location: "Google Meet",
      notes: "Points techniques à aborder.",
      recruiterName: "Sarah",
      recruiterEmail: "sarah@zen.com",
    };

    const parsed = createInterviewSchema.safeParse(valid);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.durationMinutes).toBe(60);
      expect(parsed.data.format).toBe("TECHNICAL");
    }
  });

  it("rejects recruiter input schema if duration is out of range or date is invalid", () => {
    const invalidDuration = {
      scheduledAt: "2026-09-22T14:30:00.000Z",
      durationMinutes: 5, // minimum is 15
      location: "Office",
    };

    expect(createInterviewSchema.safeParse(invalidDuration).success).toBe(false);

    const invalidDate = {
      scheduledAt: "invalid-date-string",
      durationMinutes: 45,
      location: "Office",
    };

    expect(createInterviewSchema.safeParse(invalidDate).success).toBe(false);
  });
});

describe("Slice 3 Step 1: N8nService Webhook Dispatch", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.resetModules();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  const samplePayload: N8nInterviewScheduledPayload = {
    event: "INTERVIEW_SCHEDULED",
    interviewId: "test-int-uuid",
    candidate: {
      id: "c-1",
      name: "Test Candidate",
      email: "candidate@example.com",
    },
    job: {
      id: "j-1",
      title: "Fullstack Engineer",
    },
    interview: {
      format: "TECHNICAL",
      scheduledAt: "2026-09-20T10:00:00.000Z",
      durationMinutes: 45,
      location: "Google Meet",
      notes: "Test notes",
    },
    recruiter: {
      name: "Recruiter Test",
      email: "recruiter@example.com",
    },
  };

  it("successfully dispatches payload when n8n returns HTTP 200", async () => {
    process.env.N8N_INTERVIEW_SCHEDULED_WEBHOOK_URL = "http://localhost:5678/webhook/test-route";

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ message: "Workflow was started" }),
    });

    const service = new N8nService();
    const result = await service.dispatchInterviewScheduled(samplePayload);

    expect(result.success).toBe(true);
    expect(result.status).toBe(WorkflowStatus.DISPATCHED);
    expect(result.statusCode).toBe(200);
    expect(result.dispatchedAt).toBeDefined();

    expect(global.fetch).toHaveBeenCalledWith(
      "http://localhost:5678/webhook/test-route",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({ "Content-Type": "application/json" }),
      })
    );
  });

  it("handles missing n8n webhook URL gracefully without crashing", async () => {
    delete process.env.N8N_INTERVIEW_SCHEDULED_WEBHOOK_URL;
    delete process.env.N8N_WEBHOOK_BASE_URL;

    const service = new N8nService();
    const result = await service.dispatchInterviewScheduled(samplePayload);

    expect(result.success).toBe(false);
    expect(result.status).toBe(WorkflowStatus.FAILED);
    expect(result.error).toContain("URL webhook n8n non configurée");
  });

  it("handles HTTP 4xx response from n8n cleanly", async () => {
    process.env.N8N_INTERVIEW_SCHEDULED_WEBHOOK_URL = "http://localhost:5678/webhook/test-route";

    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      text: async () => "Webhook not registered",
    });

    const service = new N8nService();
    const result = await service.dispatchInterviewScheduled(samplePayload);

    expect(result.success).toBe(false);
    expect(result.status).toBe(WorkflowStatus.FAILED);
    expect(result.statusCode).toBe(404);
    expect(result.error).toContain("404");
  });

  it("handles HTTP 5xx response from n8n cleanly", async () => {
    process.env.N8N_INTERVIEW_SCHEDULED_WEBHOOK_URL = "http://localhost:5678/webhook/test-route";

    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 502,
      text: async () => "Bad Gateway",
    });

    const service = new N8nService();
    const result = await service.dispatchInterviewScheduled(samplePayload);

    expect(result.success).toBe(false);
    expect(result.status).toBe(WorkflowStatus.FAILED);
    expect(result.statusCode).toBe(502);
    expect(result.error).toContain("502");
  });

  it("handles network failure or timeout cleanly without leaking secrets", async () => {
    process.env.N8N_INTERVIEW_SCHEDULED_WEBHOOK_URL = "http://localhost:5678/webhook/test-route";

    global.fetch = vi.fn().mockRejectedValue(new Error("connect ECONNREFUSED 127.0.0.1:5678"));

    const service = new N8nService();
    const result = await service.dispatchInterviewScheduled(samplePayload);

    expect(result.success).toBe(false);
    expect(result.status).toBe(WorkflowStatus.FAILED);
    expect(result.error).toContain("Erreur réseau");
    expect(result.error).toContain("ECONNREFUSED");
  });
});
