import { NextRequest, NextResponse } from "next/server";
import { getAssessmentService } from "@/server/domain/assessment.service";
import { assignJobSchema } from "@/types/assessment";

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const parsed = assignJobSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: "ID de poste invalide.",
          details: parsed.error.format(),
        },
        { status: 400 }
      );
    }

    const assessmentService = getAssessmentService();
    const updated = await assessmentService.assignCandidateToJob(params.id, parsed.data.jobId);

    return NextResponse.json({ success: true, data: updated });
  } catch (err: any) {
    if (err.message && err.message.includes("introuvable")) {
      return NextResponse.json({ success: false, error: err.message }, { status: 404 });
    }
    console.error(`[API Error POST /api/candidates/${params.id}/assign-job]:`, err);
    return NextResponse.json(
      { success: false, error: "Une erreur interne est survenue lors de l'assignation du candidat au poste." },
      { status: 500 }
    );
  }
}
