import { NextRequest, NextResponse } from "next/server";
import { getAssessmentService } from "@/server/domain/assessment.service";
import { overrideAssessmentSchema } from "@/types/assessment";

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const parsed = overrideAssessmentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Données de modification d'évaluation invalides.",
          details: parsed.error.format(),
        },
        { status: 400 }
      );
    }

    const assessmentService = getAssessmentService();
    const updated = await assessmentService.overrideCriterionAssessment(params.id, parsed.data);

    return NextResponse.json({ success: true, data: updated });
  } catch (err: any) {
    console.error(`[API Error PATCH /api/assessments/${params.id}]:`, err);
    const isNotFound = err?.message?.toLowerCase().includes("introuvable") || err?.message?.toLowerCase().includes("non trouv");
    if (isNotFound) {
      return NextResponse.json(
        { success: false, error: err.message },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { success: false, error: "Une erreur interne est survenue lors de la modification de l'évaluation." },
      { status: 500 }
    );
  }
}
