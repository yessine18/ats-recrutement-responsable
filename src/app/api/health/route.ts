import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    app: "ats-recrutement-responsable",
    timestamp: new Date().toISOString(),
    responsibleAI: {
      globalScoring: false,
      automatedRejection: false,
      humanInTheLoop: true,
    },
  });
}
