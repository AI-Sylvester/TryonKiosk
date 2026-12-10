import { NextRequest, NextResponse } from "next/server";
import { getTryOnImageBuffer } from "@/lib/session-store";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ sessionId: string; resultId: string }> }
) {
  const { sessionId, resultId } = await params;
  const buffer = await getTryOnImageBuffer(sessionId, resultId);
  if (!buffer) {
    return NextResponse.json(
      { error: "Try-on image not found or expired." },
      { status: 404 }
    );
  }

  const download = req.nextUrl.searchParams.get("download") === "1";
  const headers: Record<string, string> = {
    "Content-Type": "image/png",
    "Cache-Control": "private, no-store, max-age=0",
  };
  if (download) {
    headers["Content-Disposition"] = `attachment; filename="tryon-${resultId}.png"`;
  }

  return new NextResponse(new Uint8Array(buffer), { status: 200, headers });
}
