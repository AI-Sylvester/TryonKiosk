import { NextRequest, NextResponse } from "next/server";
import { deleteSession } from "@/lib/session-store";

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const { sessionId } = await params;
  const deleted = await deleteSession(sessionId);
  return NextResponse.json({ deleted, sessionId });
}
