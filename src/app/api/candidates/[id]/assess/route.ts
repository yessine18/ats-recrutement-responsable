import { NextRequest, NextResponse } from "next/server";
import { getAssessmentService } from "@/server/domain/assessment.service";
import { GeminiApiError, GeminiConfigurationError } from "@/server/integrations/ai/gemini.service";

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    let jobIdOverride: string | undefined;
    try {
      const body = await request.json();
      if (body && typeof body.jobId === "string") {
        jobIdOverride = body.jobId;
      }
    } catch {
      // Body is optional
    }

    const assessmentService = getAssessmentService();
    const assessmentResult = await assessmentService.runCandidateAssessment(params.id, jobIdOverride);

    return NextResponse.json({
      success: true,
      data: assessmentResult,
    });
  } catch (err: any) {
    console.error(`[API Error POST /api/candidates/${params.id}/assess]:`, err);

    if (err instanceof GeminiConfigurationError) {
      return NextResponse.json(
        { success: false, error: err.message },
        { status: 503 }
      );
    }

    if (err instanceof GeminiApiError) {
      return NextResponse.json(
        { success: false, error: err.message },
        { status: 502 }
      );
    }

    if (err.message && err.message.includes("introuvable")) {
      return NextResponse.json(
        { success: false, error: err.message },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: false, error: "Une erreur interne est survenue lors de l'évaluation des critères." },
      { status: 500 }
    );
  }
}
