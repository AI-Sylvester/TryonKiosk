import { NextRequest, NextResponse } from "next/server";
import {
  deleteCatalogProduct,
  isAdminAuthorized,
  updateCatalogProduct,
} from "@/lib/catalog-store";
import type { Garment } from "@/lib/types";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const pin = req.headers.get("x-admin-pin");
  if (!isAdminAuthorized(pin)) {
    return NextResponse.json({ error: "Invalid admin PIN." }, { status: 401 });
  }

  const { id } = await params;
  const body = (await req.json()) as Partial<
    Pick<
      Garment,
      "active" | "name" | "brand" | "price" | "category" | "color" | "description"
    >
  >;

  const updated = await updateCatalogProduct(id, body);
  if (!updated) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }
  return NextResponse.json({ item: updated });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const pin = req.headers.get("x-admin-pin");
  if (!isAdminAuthorized(pin)) {
    return NextResponse.json({ error: "Invalid admin PIN." }, { status: 401 });
  }

  const { id } = await params;
  const deleted = await deleteCatalogProduct(id);
  if (!deleted) {
    return NextResponse.json(
      { error: "Custom product not found (built-in items can be deactivated)." },
      { status: 404 }
    );
  }
  return NextResponse.json({ deleted: true, id });
}
