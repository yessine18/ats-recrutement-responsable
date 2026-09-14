import { describe, it, expect } from "vitest";
import {
  DocumentExtractorService,
  UnsupportedFormatError,
  UnreadableDocumentError,
} from "../src/services/parsing/extractor.service";
import { LocalStorageService } from "../src/services/storage/storage.service";
import fs from "fs";
import path from "path";

describe("Document Text Extraction & Storage", () => {
  const extractor = new DocumentExtractorService();
  const testStorageDir = path.join(process.cwd(), ".uploads_test");
  const storage = new LocalStorageService(testStorageDir);

  it("throws UnsupportedFormatError for unsupported files (e.g., .exe, .jpg)", async () => {
    const fakeBuffer = Buffer.from("fake binary content");
    await expect(
      extractor.extractText(fakeBuffer, "image/jpeg", "photo.jpg")
    ).rejects.toThrow(UnsupportedFormatError);
  });

  it("throws UnreadableDocumentError when extracted content is empty or unreadable", async () => {
    // Empty text buffer
    const emptyBuffer = Buffer.from("");
    await expect(
      extractor.extractText(emptyBuffer, "application/pdf", "empty.pdf")
    ).rejects.toThrow(UnreadableDocumentError);
  });

  it("stores and retrieves file buffers securely through the storage abstraction", async () => {
    const testKey = "cvs/test-candidate/sample.pdf";
    const testContent = Buffer.from("PDF Mock Content for Ingestion Test");

    const uploadedKey = await storage.upload(testKey, testContent, "application/pdf");
    expect(uploadedKey).toBe(testKey);

    const retrievedBuffer = await storage.getBuffer(testKey);
    expect(retrievedBuffer.toString()).toBe("PDF Mock Content for Ingestion Test");

    const url = await storage.getUrl(testKey);
    expect(url).toBe(`/api/documents/${testKey}`);

    await storage.delete(testKey);
    await expect(storage.getBuffer(testKey)).rejects.toThrow();

    // Clean up test dir
    if (fs.existsSync(testStorageDir)) {
      fs.rmSync(testStorageDir, { recursive: true, force: true });
    }
  });
});
