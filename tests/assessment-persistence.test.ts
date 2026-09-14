import { describe, it, expect } from "vitest";
import { overrideAssessmentSchema, createNoteSchema, assignJobSchema } from "../src/types/assessment";
import { AssessmentStatus } from "@prisma/client";

describe("Assessment Overrides and Recruiter Actions Validation", () => {
  it("validates a compliant recruiter manual override", () => {
    const validOverride = {
      status: AssessmentStatus.FOUND,
      humanOverrideNotes: "Le candidat a confirmé lors de l'échange téléphonique initial qu'il a 2 ans d'expérience sur ce framework.",
    };

    const parsed = overrideAssessmentSchema.safeParse(validOverride);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.status).toBe(AssessmentStatus.FOUND);
      expect(parsed.data.humanOverrideNotes).toContain("échange téléphonique");
    }
  });

  it("rejects an override without justification notes", () => {
    const invalidOverride = {
      status: AssessmentStatus.FOUND,
      humanOverrideNotes: " ", // Too short / empty
    };

    const parsed = overrideAssessmentSchema.safeParse(invalidOverride);
    expect(parsed.success).toBe(false);
  });

  it("validates human recruiter note creation", () => {
    const validNote = {
      authorName: "Sarah (Talent Acquisition)",
      content: "Très bonne communication orale, motivé par le projet produit.",
    };

    const parsed = createNoteSchema.safeParse(validNote);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.authorName).toBe("Sarah (Talent Acquisition)");
      expect(parsed.data.content).toBeTruthy();
    }
  });

  it("validates candidate job assignment payload", () => {
    const validAssignment = {
      jobId: "4de2dac0-3276-4365-8177-bd1d4a7a1545",
    };

    const parsed = assignJobSchema.safeParse(validAssignment);
    expect(parsed.success).toBe(true);

    const invalidAssignment = {
      jobId: "not-a-uuid",
    };
    expect(assignJobSchema.safeParse(invalidAssignment).success).toBe(false);
  });
});
