import { NextResponse } from "next/server";
import { isAdminAuthorized } from "@/lib/catalog-store";
import { getUiSettings, updateUiSettings } from "@/lib/settings-store";
import type { AppUiSettings } from "@/lib/types";

export async function GET() {
  const settings = await getUiSettings();
  return NextResponse.json(
    { settings },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}

export async function POST(req: Request) {
  const pin = req.headers.get("x-admin-pin");
  if (!isAdminAuthorized(pin)) {
    return NextResponse.json({ error: "Invalid admin PIN." }, { status: 401 });
  }

  try {
    const body = (await req.json()) as Partial<AppUiSettings>;
    const settings = await updateUiSettings(body);
    return NextResponse.json({ settings });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Could not save settings.",
      },
      { status: 400 }
    );
  }
}
