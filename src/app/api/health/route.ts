import { NextResponse } from "next/server";
import { getProviderStatuses, resolveActiveProvider } from "@/lib/tryon/providers";

export async function GET() {
  const active = resolveActiveProvider();
  return NextResponse.json({
    ok: true,
    activeProvider: active.id,
    activeProviderLabel: active.label,
    providers: getProviderStatuses(),
  });
}
