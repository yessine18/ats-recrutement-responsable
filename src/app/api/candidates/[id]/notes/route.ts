import { NextRequest, NextResponse } from "next/server";
import { getAssessmentService } from "@/server/domain/assessment.service";
import { createNoteSchema } from "@/types/assessment";

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const assessmentService = getAssessmentService();
    const notes = await assessmentService.listCandidateNotes(params.id);
    return NextResponse.json({ success: true, data: notes });
  } catch (err: any) {
    console.error(`[API Error GET /api/candidates/${params.id}/notes]:`, err);
    return NextResponse.json(
      { success: false, error: "Erreur lors de la récupération des notes." },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const parsed = createNoteSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Données de la note invalides.",
          details: parsed.error.format(),
        },
        { status: 400 }
      );
    }

    const assessmentService = getAssessmentService();
    const note = await assessmentService.addCandidateNote(params.id, parsed.data);

    return NextResponse.json(
      { success: true, data: note },
      { status: 201 }
    );
  } catch (err: any) {
    if (err.message && err.message.includes("introuvable")) {
      return NextResponse.json({ success: false, error: err.message }, { status: 404 });
    }
    console.error(`[API Error POST /api/candidates/${params.id}/notes]:`, err);
    return NextResponse.json(
      { success: false, error: "Une erreur interne est survenue lors de l'ajout de la note." },
      { status: 500 }
    );
  }
}
