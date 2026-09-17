import { NextRequest, NextResponse } from "next/server";
import { getStorageService, PathTraversalError } from "@/server/integrations/storage/storage.service";

export async function GET(
  _request: NextRequest,
  { params }: { params: { path: string[] } }
) {
  try {
    const rawSegments = params?.path;
    if (!rawSegments || !Array.isArray(rawSegments) || rawSegments.length === 0) {
      return NextResponse.json(
        { error: "Chemin de document requis." },
        { status: 400 }
      );
    }

    // Inspect each path segment for null bytes or traversal attempts
    for (const segment of rawSegments) {
      if (!segment || segment.includes("\0") || segment.includes("%00")) {
        return NextResponse.json(
          { error: "Chemin de document invalide ou non autorisé." },
          { status: 400 }
        );
      }

      let decodedSegment = segment;
      try {
        decodedSegment = decodeURIComponent(segment);
      } catch {
        return NextResponse.json(
          { error: "Chemin de document invalide ou non autorisé." },
          { status: 400 }
        );
      }

      if (
        decodedSegment === ".." ||
        decodedSegment.includes("..") ||
        decodedSegment.includes("/") ||
        decodedSegment.includes("\\") ||
        decodedSegment.includes("\0") ||
        /^[a-zA-Z]:/.test(decodedSegment)
      ) {
        return NextResponse.json(
          { error: "Chemin de document invalide ou non autorisé." },
          { status: 400 }
        );
      }
    }

    const fileKey = rawSegments.join("/");

    const storage = getStorageService();
    const buffer = await storage.getBuffer(fileKey);

    const isPdf = fileKey.toLowerCase().endsWith(".pdf");
    const isDocx = fileKey.toLowerCase().endsWith(".docx");

    const contentType = isPdf
      ? "application/pdf"
      : isDocx
      ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      : "application/octet-stream";

    const safeFileName = fileKey.split("/").pop()?.replace(/["\r\n]/g, "") || "document";

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `inline; filename="${safeFileName}"`,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error: any) {
    if (error instanceof PathTraversalError) {
      return NextResponse.json(
        { error: "Chemin de document non autorisé." },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Document introuvable ou inaccessible." },
      { status: 404 }
    );
  }
}
