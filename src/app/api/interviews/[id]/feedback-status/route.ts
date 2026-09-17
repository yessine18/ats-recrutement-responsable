import { NextRequest, NextResponse } from "next/server";
import { interviewService } from "@/server/domain/interview.service";

export const dynamic = "force-dynamic";

/**
 * GET /api/interviews/[id]/feedback-status
 * Retrieves the current real-time feedback status for an interview.
 * Polled by external automation (n8n) after an interview completion.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const interviewId = params.id;
    if (!interviewId || interviewId.trim().length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Identifiant d'entretien manquant ou invalide.",
        },
        { status: 400 }
      );
    }

    // Optional shared secret verification if provided by n8n
    const configuredSecret = process.env.N8N_WEBHOOK_SECRET;
    const incomingSecret = request.headers.get("x-n8n-webhook-secret");
    if (
      configuredSecret &&
      incomingSecret &&
      configuredSecret !== "ats-n8n-shared-secret-placeholder" &&
      incomingSecret !== configuredSecret
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Non autorisé : secret d'intégration n8n invalide.",
        },
        { status: 401 }
      );
    }

    const data = await interviewService.getInterviewFeedbackStatus(interviewId);

    return NextResponse.json({
      success: true,
      data,
    });
  } catch (err: any) {
    if (err.message && err.message.includes("introuvable")) {
      return NextResponse.json(
        {
          success: false,
          error: err.message,
        },
        { status: 404 }
      );
    }

    console.error(`[API Error GET /api/interviews/${params.id}/feedback-status]:`, err);
    return NextResponse.json(
      {
        success: false,
        error: "Une erreur interne est survenue lors de la récupération du statut du feedback.",
      },
      { status: 500 }
    );
  }
}
