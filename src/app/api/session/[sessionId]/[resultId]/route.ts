import { NextRequest, NextResponse } from "next/server";
import { getTryOnRecord } from "@/lib/session-store";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ sessionId: string; resultId: string }> }
) {
  const { sessionId, resultId } = await params;
  const record = await getTryOnRecord(sessionId, resultId);
  if (!record) {
    return NextResponse.json(
      { error: "Try-on look has expired or been cleared for privacy." },
      { status: 404 }
    );
  }
  return NextResponse.json(record);
}
