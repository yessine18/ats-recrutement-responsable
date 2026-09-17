import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  calculateSlaBreakdown,
  formatSlaRemaining,
  formatSlaOverdue,
} from "../src/lib/sla-utils";
import { GET as searchRouteHandler } from "../src/app/api/search/route";
import { prisma } from "../src/lib/prisma";
import { NextRequest } from "next/server";

describe("Slice 7 — UX Simplicity, State Communication & SLA Presentation", () => {
  describe("1. Dynamic SLA Duration Formatting (Exact Human-Readable Times)", () => {
    const fixedNow = new Date("2026-09-16T10:00:00.000Z");

    it("formats minutes remaining under 60 minutes correctly", () => {
      // 9 minutes in the future
      const dueAt9m = new Date(fixedNow.getTime() + 9 * 60000);
      expect(formatSlaRemaining(dueAt9m, fixedNow)).toBe("9 min restantes");

      // 1 minute in the future
      const dueAt1m = new Date(fixedNow.getTime() + 1 * 60000);
      expect(formatSlaRemaining(dueAt1m, fixedNow)).toBe("1 min restante");
    });

    it("formats exact hours remaining under 24 hours correctly", () => {
      // Exactly 2 hours in the future
      const dueAt2h = new Date(fixedNow.getTime() + 2 * 3600000);
      expect(formatSlaRemaining(dueAt2h, fixedNow)).toBe("2 h restantes");

      // 1 hour in the future
      const dueAt1h = new Date(fixedNow.getTime() + 1 * 3600000);
      expect(formatSlaRemaining(dueAt1h, fixedNow)).toBe("1 h restante");
    });

    it("formats mixed days and minutes / hours remaining correctly", () => {
      // 1 day + 30 minutes in the future
      const dueAt1d30m = new Date(fixedNow.getTime() + 24 * 3600000 + 30 * 60000);
      expect(formatSlaRemaining(dueAt1d30m, fixedNow)).toBe("1 j 30 min restantes");

      // 1 day + 4 hours in the future
      const dueAt1d4h = new Date(fixedNow.getTime() + 28 * 3600000);
      expect(formatSlaRemaining(dueAt1d4h, fixedNow)).toBe("1 j 4 h restantes");

      // Exactly 3 days in the future
      const dueAt3d = new Date(fixedNow.getTime() + 3 * 86400000);
      expect(formatSlaRemaining(dueAt3d, fixedNow)).toBe("3 j restants");
    });

    it("formats overdue minutes correctly", () => {
      // 15 minutes overdue
      const overdue15m = new Date(fixedNow.getTime() - 15 * 60000);
      expect(formatSlaOverdue(overdue15m, fixedNow)).toBe("15 min de retard");
    });

    it("formats overdue hours correctly", () => {
      // 3 hours overdue
      const overdue3h = new Date(fixedNow.getTime() - 3 * 3600000);
      expect(formatSlaOverdue(overdue3h, fixedNow)).toBe("3 h de retard");
    });

    it("formats overdue days and hours correctly", () => {
      // 1 day and 4 hours overdue
      const overdue1d4h = new Date(fixedNow.getTime() - 28 * 3600000);
      expect(formatSlaOverdue(overdue1d4h, fixedNow)).toBe("1 j 4 h de retard");

      // Exactly 2 days overdue
      const overdue2d = new Date(fixedNow.getTime() - 2 * 86400000);
      expect(formatSlaOverdue(overdue2d, fixedNow)).toBe("2 j de retard");
    });

    it("detects when deadline has passed", () => {
      const past = new Date(fixedNow.getTime() - 1000);
      expect(formatSlaRemaining(past, fixedNow)).toBe("Délai dépassé");
      expect(calculateSlaBreakdown(past, fixedNow).isOverdue).toBe(true);
    });
  });

  describe("2. Quick Search API (/api/search)", () => {
    beforeEach(() => {
      vi.restoreAllMocks();
    });

    it("returns empty arrays if query is missing or whitespace", async () => {
      const req = new NextRequest("http://localhost:3000/api/search?q=");
      const res = await searchRouteHandler(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.candidates).toEqual([]);
      expect(json.data.jobs).toEqual([]);
    });

    it("queries candidates and jobs matching the keyword", async () => {
      const mockCandidates = [
        {
          id: "cand-123",
          fullName: "Alexandre Dupont",
          email: "alexandre@test.com",
          location: "Tunis",
          pipelineStatus: "TO_REVIEW",
          job: {
            id: "job-1",
            title: "Lead Fullstack & AI Automation",
            department: "Engineering",
          },
        },
      ];

      const mockJobs = [
        {
          id: "job-1",
          title: "Lead Fullstack & AI Automation",
          department: "Engineering",
          location: "Sfax",
          status: "OPEN",
          _count: { candidates: 4 },
        },
      ];

      vi.spyOn(prisma.candidate, "findMany").mockResolvedValue(mockCandidates as any);
      vi.spyOn(prisma.job, "findMany").mockResolvedValue(mockJobs as any);

      const req = new NextRequest("http://localhost:3000/api/search?q=Fullstack");
      const res = await searchRouteHandler(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.candidates.length).toBe(1);
      expect(json.data.candidates[0].fullName).toBe("Alexandre Dupont");
      expect(json.data.candidates[0].jobTitle).toBe("Lead Fullstack & AI Automation");
      expect(json.data.jobs.length).toBe(1);
      expect(json.data.jobs[0].title).toBe("Lead Fullstack & AI Automation");
      expect(json.data.jobs[0].candidateCount).toBe(4);
    });

    it("handles database exceptions gracefully with 500 status", async () => {
      vi.spyOn(prisma.candidate, "findMany").mockRejectedValue(new Error("DB Connection Error"));

      const req = new NextRequest("http://localhost:3000/api/search?q=Test");
      const res = await searchRouteHandler(req);
      const json = await res.json();

      expect(res.status).toBe(500);
      expect(json.success).toBe(false);
      expect(json.error).toBeDefined();
    });
  });
});
