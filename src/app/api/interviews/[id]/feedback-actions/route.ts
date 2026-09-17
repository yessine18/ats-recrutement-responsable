import { NextRequest, NextResponse } from "next/server";
import { interviewService } from "@/server/domain/interview.service";
import { feedbackActionSchema } from "@/types/interview";
import { ZodError } from "zod";

export const dynamic = "force-dynamic";

/**
 * POST /api/interviews/[id]/feedback-actions
 * Recruiter manual actions for interview feedback governance:
 * - REQUEST_REMINDER: Re-triggers an evaluation reminder to the interviewer
 * - RESOLVE_MANUALLY: Adds a manual evaluation note to complete the feedback requirement
 * - EXTEND_SLA: Extends the SLA deadline by N additional days
 */
export async function POST(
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

    const body = await request.json();
    const validatedInput = feedbackActionSchema.parse(body);

    // In a production app, actorEmail would come from session/JWT.
    // For now we use the header, recruiterEmail from body if provided, or default demo recruiter.
    const actorEmail =
      request.headers.get("x-recruiter-email") ||
      "yessine.fakhfakh@enis.tn";

    let result: any;

    switch (validatedInput.action) {
      case "REQUEST_REMINDER": {
        result = await interviewService.requestFeedbackReminder(interviewId, actorEmail);
        break;
      }
      case "RESOLVE_MANUALLY": {
        result = await interviewService.resolveFeedbackManually(
          interviewId,
          validatedInput.note,
          validatedInput.authorName || "Yessine Fakhfakh",
          actorEmail
        );
        break;
      }
      case "EXTEND_SLA": {
        result = await interviewService.extendFeedbackSla(
          interviewId,
          validatedInput.additionalDays,
          actorEmail
        );
        break;
      }
      default: {
        return NextResponse.json(
          {
            success: false,
            error: "Action inconnue ou non supportée.",
          },
          { status: 400 }
        );
      }
    }

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (err: any) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        {
          success: false,
          error: "Données de formulaire invalides.",
          details: err.issues.map((i) => `${i.path.join(".")}: ${i.message}`),
        },
        { status: 400 }
      );
    }

    if (err.message && err.message.includes("introuvable")) {
      return NextResponse.json(
        {
          success: false,
          error: err.message,
        },
        { status: 404 }
      );
    }

    console.error(`[API Error POST /api/interviews/${params.id}/feedback-actions]:`, err);
    return NextResponse.json(
      {
        success: false,
        error: err.message || "Erreur lors de l'exécution de l'action de feedback.",
      },
      { status: 500 }
    );
  }
}
