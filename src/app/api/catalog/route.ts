import { NextRequest, NextResponse } from "next/server";
import {
  addCatalogProduct,
  isAdminAuthorized,
  listCatalog,
  type NewVariantInput,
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
    const brand = String(form.get("brand") ?? "SS Geeenie").trim();
    const price = Number(form.get("price") ?? 0);
    const rawCat = String(form.get("category") ?? "tops").trim() as Garment["category"];
    const category = VALID_CATEGORIES.has(rawCat) ? rawCat : "tops";
    const color = String(form.get("color") ?? "Studio Edit").trim();
    const sizesRaw = String(form.get("sizes") ?? "S,M,L,XL");
    const description = String(form.get("description") ?? "").trim();
    const active = String(form.get("active") ?? "true") !== "false";

    // Multi-color variants metadata + optional per-variant images
    const variantsRaw = form.get("variantsMeta");
    const variants: NewVariantInput[] = [];
    if (typeof variantsRaw === "string" && variantsRaw.trim()) {
      const parsed = JSON.parse(variantsRaw) as Array<{
        colorName?: string;
        colorHex?: string;
      }>;
      if (Array.isArray(parsed)) {
        for (let i = 0; i < parsed.length; i += 1) {
          const vFile = form.get(`variantImage_${i}`);
          let buf: Buffer | null = null;
          if (vFile instanceof File && vFile.size > 0) {
            if (vFile.size > MAX_GARMENT_BYTES) {
              return NextResponse.json(
                { error: `Variant ${i + 1} image exceeds 10MB limit.` },
                { status: 413 }
              );
            }
            buf = Buffer.from(await vFile.arrayBuffer());
          }
          variants.push({
            colorName: String(parsed[i].colorName ?? "").trim() || `Color ${i + 1}`,
            colorHex: String(parsed[i].colorHex ?? "#D4AF37").trim(),
            imageBuffer: buf,
          });
        }
      }
    }

    const primaryFile = form.get("image");
    let primaryBuffer: Buffer | null = null;
    if (primaryFile instanceof File && primaryFile.size > 0) {
      if (primaryFile.size > MAX_GARMENT_BYTES) {
        return NextResponse.json(
          { error: "Product image exceeds 10MB limit." },
          { status: 413 }
        );
      }
      primaryBuffer = Buffer.from(await primaryFile.arrayBuffer());
    } else if (variants[0]?.imageBuffer) {
      primaryBuffer = variants[0].imageBuffer;
    }

    if (!name) {
      return NextResponse.json(
        { error: "Product name is required." },
        { status: 400 }
      );
    }

    if (!primaryBuffer) {
      return NextResponse.json(
        { error: "At least one product garment image is required." },
        { status: 400 }
      );
    }

    const sizes = sizesRaw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const created = await addCatalogProduct({
      name,
      brand,
      price,
      category,
      color,
      sizes,
      variants,
      description,
      active,
      imageBuffer: primaryBuffer,
    });

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to add product";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
