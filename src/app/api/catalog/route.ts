import { NextRequest, NextResponse } from "next/server";
import {
  addCatalogProduct,
  isAdminAuthorized,
  listCatalog,
} from "@/lib/catalog-store";
import type { Garment } from "@/lib/types";

const MAX_GARMENT_BYTES = 10 * 1024 * 1024;
const VALID_CATEGORIES = new Set<Garment["category"]>([
  "outerwear",
  "tops",
  "dresses",
  "bottoms",
]);

export async function GET(req: NextRequest) {
  const activeOnly = req.nextUrl.searchParams.get("active") === "true";
  const items = await listCatalog({ activeOnly });
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const pin = req.headers.get("x-admin-pin");
  if (!isAdminAuthorized(pin)) {
    return NextResponse.json({ error: "Invalid admin PIN." }, { status: 401 });
  }

  try {
    const form = await req.formData();
    const name = String(form.get("name") ?? "").trim();
    const brand = String(form.get("brand") ?? "ATELIER VUE").trim();
    const price = Number(form.get("price") ?? 0);
    const rawCat = String(form.get("category") ?? "tops").trim() as Garment["category"];
    const category = VALID_CATEGORIES.has(rawCat) ? rawCat : "tops";
    const color = String(form.get("color") ?? "Studio Edit").trim();
    const sizesRaw = String(form.get("sizes") ?? "S,M,L,XL");
    const description = String(form.get("description") ?? "").trim();
    const active = String(form.get("active") ?? "true") !== "false";
    const file = form.get("image");

    if (!name) {
      return NextResponse.json(
        { error: "Product name is required." },
        { status: 400 }
      );
    }

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json(
        { error: "Product image file is required." },
        { status: 400 }
      );
    }

    if (file.size > MAX_GARMENT_BYTES) {
      return NextResponse.json(
        { error: "Product image exceeds 10MB limit." },
        { status: 413 }
      );
    }

    const sizes = sizesRaw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const imageBuffer = Buffer.from(await file.arrayBuffer());
    const created = await addCatalogProduct({
      name,
      brand,
      price,
      category,
      color,
      sizes,
      description,
      active,
      imageBuffer,
    });

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to add product";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
