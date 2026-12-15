import { NextRequest, NextResponse } from "next/server";
import { getCatalogImageBuffer } from "@/lib/catalog-store";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const variant = req.nextUrl.searchParams.get("variant");
  const buffer = await getCatalogImageBuffer(id, variant);
  if (!buffer) {
    return NextResponse.json({ error: "Product image not found." }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
