import { describe, it, expect } from "vitest";

describe("Duplicate Candidate Detection Logic", () => {
  const existingCandidates = [
    { id: "cand-1", email: "alexandre.dupont@example.com", phone: "+33612345678" },
    { id: "cand-2", email: "sarah.connor@example.com", phone: "+33698765432" },
  ];

  function detectDuplicate(
    incomingEmail: string | null,
    incomingPhone: string | null
  ): { isDuplicate: boolean; duplicateOfId: string | null } {
    if (incomingEmail) {
      const match = existingCandidates.find(
        (c) => c.email.toLowerCase() === incomingEmail.toLowerCase().trim()
      );
      if (match) return { isDuplicate: true, duplicateOfId: match.id };
    }

    if (incomingPhone) {
      const normalizedIncoming = incomingPhone.replace(/\s+/g, "");
      const match = existingCandidates.find(
        (c) => c.phone.replace(/\s+/g, "") === normalizedIncoming
      );
      if (match) return { isDuplicate: true, duplicateOfId: match.id };
    }

    return { isDuplicate: false, duplicateOfId: null };
  }

  it("detects a duplicate candidate when the email matches exactly", () => {
    const result = detectDuplicate("Alexandre.Dupont@example.com", null);
    expect(result.isDuplicate).toBe(true);
    expect(result.duplicateOfId).toBe("cand-1");
  });

  it("detects a duplicate candidate when the phone number matches", () => {
    const result = detectDuplicate("other.email@example.com", "+33 6 12 34 56 78");
    expect(result.isDuplicate).toBe(true);
    expect(result.duplicateOfId).toBe("cand-1");
  });

  it("identifies a novel candidate as non-duplicate", () => {
    const result = detectDuplicate("nouveau.candidat@zen.com", "+33 7 00 00 00 00");
    expect(result.isDuplicate).toBe(false);
    expect(result.duplicateOfId).toBeNull();
  });
});
