import { NextRequest, NextResponse } from "next/server";
import { getStorageService } from "@/services/storage/storage.service";

export async function GET(
  _request: NextRequest,
  { params }: { params: { path: string[] } }
) {
  try {
    const fileKey = params.path.join("/");
    const storage = getStorageService();
    const buffer = await storage.getBuffer(fileKey);

    const isPdf = fileKey.toLowerCase().endsWith(".pdf");
    const isDocx = fileKey.toLowerCase().endsWith(".docx");

    const contentType = isPdf
      ? "application/pdf"
      : isDocx
      ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      : "application/octet-stream";

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `inline; filename="${fileKey.split("/").pop()}"`,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Document introuvable ou inaccessible" },
      { status: 404 }
    );
  }
}
