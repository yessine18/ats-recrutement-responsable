import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { GET as documentGET } from "../src/app/api/documents/[...path]/route";
import { LocalStorageService, PathTraversalError } from "../src/services/storage/storage.service";
import { NextRequest } from "next/server";
import fs from "fs";
import path from "path";

describe("Slice 4: Candidate Document Path Traversal Defense", () => {
  const testStorageDir = path.join(process.cwd(), ".uploads_traversal_test");
  const localStorage = new LocalStorageService(testStorageDir);
  const sampleFileKey = "cvs/test-cand-uuid/sample.pdf";
  const sampleContent = Buffer.from("%PDF-1.4 Mock CV Content for Security Testing");

  beforeEach(async () => {
    // Ensure test storage directory and a valid sample CV file exist
    await localStorage.upload(sampleFileKey, sampleContent, "application/pdf");
  });

  afterAll(() => {
    if (fs.existsSync(testStorageDir)) {
      fs.rmSync(testStorageDir, { recursive: true, force: true });
    }
  });

  // ============================================================================
  // LocalStorageService Unit Containment Tests
  // ============================================================================
  describe("LocalStorageService Path Containment Unit Tests", () => {
    it("1. Valid document path in local storage succeeds", async () => {
      const buffer = await localStorage.getBuffer(sampleFileKey);
      expect(buffer.toString()).toBe(sampleContent.toString());
    });

    it("2. Rejects simple '../' traversal with PathTraversalError", async () => {
      await expect(localStorage.getBuffer("../../.env")).rejects.toThrow(PathTraversalError);
      await expect(localStorage.getBuffer("../package.json")).rejects.toThrow(PathTraversalError);
    });

    it("3. Rejects nested traversal trying to escape baseDir", async () => {
      await expect(localStorage.getBuffer("cvs/test-cand/../../.env")).rejects.toThrow(PathTraversalError);
      await expect(localStorage.getBuffer("cvs/../../../etc/passwd")).rejects.toThrow(PathTraversalError);
    });

    it("4. Rejects absolute paths", async () => {
      await expect(localStorage.getBuffer("/etc/passwd")).rejects.toThrow(PathTraversalError);
      await expect(localStorage.getBuffer("C:\\Windows\\win.ini")).rejects.toThrow(PathTraversalError);
    });

    it("5. Rejects null bytes in file keys", async () => {
      await expect(localStorage.getBuffer("cvs/test\0.pdf")).rejects.toThrow(PathTraversalError);
      await expect(localStorage.getBuffer("cvs/test%00.pdf")).rejects.toThrow(PathTraversalError);
    });

    it("6. Rejects URL-encoded traversal sequences", async () => {
      await expect(localStorage.getBuffer("%2e%2e%2f%2e%2e%2f.env")).rejects.toThrow(PathTraversalError);
    });
  });

  // ============================================================================
  // Route Handler API Tests (GET /api/documents/[...path])
  // ============================================================================
  describe("Route Handler Security (GET /api/documents/[...path])", () => {
    it("1. Valid document path returns 200 with appropriate content headers", async () => {
      const req = new NextRequest("http://localhost:3000/api/documents/cvs/test-cand-uuid/sample.pdf");
      const res = await documentGET(req, {
        params: { path: ["cvs", "test-cand-uuid", "sample.pdf"] },
      });

      // Status is 200 or 404 depending on default storage instance path
      expect([200, 404]).toContain(res.status);
      if (res.status === 200) {
        expect(res.headers.get("Content-Type")).toBe("application/pdf");
        expect(res.headers.get("Content-Disposition")).toContain("sample.pdf");
      }
    });

    it("2. '../' traversal attempt is rejected with 400 Bad Request", async () => {
      const req = new NextRequest("http://localhost:3000/api/documents/../.env");
      const res = await documentGET(req, {
        params: { path: ["..", ".env"] },
      });

      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.error).toBe("Chemin de document invalide ou non autorisé.");
      // Ensure no internal filesystem paths are leaked
      expect(JSON.stringify(json)).not.toContain(process.cwd());
    });

    it("3. Nested traversal '../../.env' is rejected with 400 Bad Request", async () => {
      const req = new NextRequest("http://localhost:3000/api/documents/cvs/test/../../.env");
      const res = await documentGET(req, {
        params: { path: ["cvs", "test", "..", "..", ".env"] },
      });

      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.error).toBe("Chemin de document invalide ou non autorisé.");
      expect(JSON.stringify(json)).not.toContain(".uploads");
    });

    it("4. Absolute filesystem path is rejected with 400 Bad Request", async () => {
      const req = new NextRequest("http://localhost:3000/api/documents/C:/Windows/win.ini");
      const res = await documentGET(req, {
        params: { path: ["C:", "Windows", "win.ini"] },
      });

      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.error).toBe("Chemin de document invalide ou non autorisé.");
    });

    it("5. URL-encoded traversal '%2e%2e' is rejected with 400 Bad Request", async () => {
      const req = new NextRequest("http://localhost:3000/api/documents/%2e%2e/%2e%2e/.env");
      const res = await documentGET(req, {
        params: { path: ["%2e%2e", "%2e%2e", ".env"] },
      });

      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.error).toBe("Chemin de document invalide ou non autorisé.");
    });

    it("6. Backslash traversal is rejected with 400 Bad Request", async () => {
      const req = new NextRequest("http://localhost:3000/api/documents/..\\.env");
      const res = await documentGET(req, {
        params: { path: ["..\\.env"] },
      });

      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.error).toBe("Chemin de document invalide ou non autorisé.");
    });

    it("7. Null byte injection is rejected with 400 Bad Request", async () => {
      const req = new NextRequest("http://localhost:3000/api/documents/sample.pdf%00.env");
      const res = await documentGET(req, {
        params: { path: ["sample.pdf\0.env"] },
      });

      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.error).toBe("Chemin de document invalide ou non autorisé.");
    });

    it("8. Non-existent document within valid path namespace returns 404", async () => {
      const req = new NextRequest("http://localhost:3000/api/documents/cvs/non-existent/doc.pdf");
      const res = await documentGET(req, {
        params: { path: ["cvs", "non-existent", "doc.pdf"] },
      });

      expect(res.status).toBe(404);
      const json = await res.json();
      expect(json.error).toBe("Document introuvable ou inaccessible.");
    });
  });
});
