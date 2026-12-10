import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthorized } from "@/lib/catalog-store";

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as { pin?: string };
  if (!isAdminAuthorized(body.pin)) {
    return NextResponse.json({ ok: false, error: "Invalid PIN" }, { status: 401 });
  }
  return NextResponse.json({ ok: true });
}
