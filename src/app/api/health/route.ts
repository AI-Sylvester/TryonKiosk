import { NextRequest, NextResponse } from "next/server";
import { getStore } from "@netlify/blobs";
import { getProviderStatuses, resolveActiveProvider } from "@/lib/tryon/providers";

export async function GET(req: NextRequest) {
  const active = resolveActiveProvider();
  const checkBlobs = req.nextUrl.searchParams.get("blobs") === "1";

  let blobsDebug: Record<string, unknown> | undefined;
  if (checkBlobs) {
    const rawCtx = process.env.NETLIFY_BLOBS_CONTEXT;
    const globalCtx = (globalThis as Record<string, unknown>).netlifyBlobsContext;
    let parsedKeys: string[] = [];
    if (typeof rawCtx === "string" && rawCtx) {
      try {
        parsedKeys = Object.keys(
          JSON.parse(Buffer.from(rawCtx, "base64").toString("utf8")) as Record<
            string,
            unknown
          >
        );
      } catch {
        parsedKeys = ["parse_error"];
      }
    }

    let eventualResult = "skipped";
    let strongResult = "skipped";
    try {
      const store = getStore({
        name: "tryon-catalog",
        fetch: (input, init) =>
          fetch(input, { ...init, signal: AbortSignal.timeout(2500) }),
      });
      const val = await Promise.race([
        store.get("catalog.json", { type: "text" }),
        new Promise<string>((r) => setTimeout(() => r("timeout"), 3000)),
      ]);
      eventualResult = val === null ? "ok_null" : String(val).slice(0, 40);
    } catch (e) {
      eventualResult = e instanceof Error ? e.message : String(e);
    }

    try {
      const store = getStore({
        name: "tryon-catalog",
        consistency: "strong",
        fetch: (input, init) =>
          fetch(input, { ...init, signal: AbortSignal.timeout(2500) }),
      });
      const val = await Promise.race([
        store.get("catalog.json", { type: "text", consistency: "strong" }),
        new Promise<string>((r) => setTimeout(() => r("timeout"), 3000)),
      ]);
      strongResult = val === null ? "ok_null" : String(val).slice(0, 40);
    } catch (e) {
      strongResult = e instanceof Error ? e.message : String(e);
    }

    blobsDebug = {
      hasEnvCtx: Boolean(rawCtx),
      hasGlobalCtx: Boolean(globalCtx),
      ctxKeys: parsedKeys,
      eventualResult,
      strongResult,
    };
  }

  return NextResponse.json({
    ok: true,
    activeProvider: active.id,
    activeProviderLabel: active.label,
    providers: getProviderStatuses(),
    ...(blobsDebug ? { blobsDebug } : {}),
  });
}
