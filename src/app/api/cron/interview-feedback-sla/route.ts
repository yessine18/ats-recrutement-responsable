import { NextRequest, NextResponse } from "next/server";
import { env } from "@/lib/env";
import { interviewService } from "@/server/domain/interview.service";

/**
 * Protected cron handler for checking interview feedback SLA.
 * Can be triggered periodically by an external scheduler (e.g. Vercel Cron, GitHub Actions, cron job).
 *
 * Security:
 * Requires CRON_SECRET via:
 * - Authorization: Bearer <secret>
 * - x-cron-secret: <secret>
 * - Query parameter: ?key=<secret>
 */
export async function GET(req: NextRequest) {
  return handleCron(req);
}

export async function POST(req: NextRequest) {
  return handleCron(req);
}

async function handleCron(req: NextRequest) {
  const expectedSecret = process.env.CRON_SECRET || env.CRON_SECRET;

  if (!expectedSecret || expectedSecret.trim().length === 0) {
    return NextResponse.json(
      {
        success: false,
        error: "Configuration serveur incomplète : secret cron non configuré.",
      },
      { status: 500 }
    );
  }

  const authHeader = req.headers.get("authorization");
  const customHeader = req.headers.get("x-cron-secret");
  const queryKey = req.nextUrl.searchParams.get("key");

  let providedToken: string | null = null;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    providedToken = authHeader.substring(7).trim();
  } else if (customHeader) {
    providedToken = customHeader.trim();
  } else if (queryKey) {
    providedToken = queryKey.trim();
  }

  if (!providedToken || providedToken !== expectedSecret) {
    return NextResponse.json(
      {
        success: false,
        error: "Non autorisé : secret cron manquant ou invalide.",
      },
      { status: 401 }
    );
  }

  try {
    const summary = await interviewService.checkFeedbackSlaOverdue();

    return NextResponse.json(
      {
        success: true,
        timestamp: new Date().toISOString(),
        ...summary,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("[CRON interview-feedback-sla] Erreur d'exécution:", error);
    return NextResponse.json(
      {
        success: false,
        error: error?.message || "Erreur interne du serveur lors de la vérification du SLA.",
      },
      { status: 500 }
    );
  }
}
