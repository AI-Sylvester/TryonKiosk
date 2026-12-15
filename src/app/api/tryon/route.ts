import { promises as fs } from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";
import {
  getCatalogGarmentById,
  getCatalogImageBuffer,
} from "@/lib/catalog-store";
import { saveTryOnResult } from "@/lib/session-store";
import {
  normalizeGarmentImage,
  normalizePersonImage,
  recolorStudioGarment,
  resolveActiveProvider,
} from "@/lib/tryon/providers";

const MAX_UPLOAD_BYTES = 12 * 1024 * 1024; // 12 MB

function decodeDataUrl(dataUrl: string): Buffer {
  const match = /^data:image\/[a-zA-Z0-9+.-]+;base64,(.+)$/.exec(dataUrl);
  if (!match) {
    throw new Error("Invalid base64 image data URL");
  }
  return Buffer.from(match[1], "base64");
}

async function loadPublicAsset(publicUrl: string, origin: string): Promise<Buffer> {
  if (!publicUrl.startsWith("/")) {
    throw new Error("Invalid local asset path");
  }
  const publicRoot = path.resolve(process.cwd(), "public");
  const resolved = path.resolve(publicRoot, publicUrl.slice(1));
  if (!resolved.startsWith(publicRoot + path.sep)) {
    throw new Error("Disallowed asset path");
  }
  try {
    return await fs.readFile(resolved);
  } catch {
    // On serverless hosts where public/ assets live on CDN, fetch over HTTP
    const res = await fetch(`${origin}${publicUrl}`);
    if (!res.ok) {
      throw new Error(`Unable to load asset ${publicUrl} (${res.status})`);
    }
    return Buffer.from(await res.arrayBuffer());
  }
}

export async function POST(req: NextRequest) {
  try {
    const origin = req.nextUrl.origin;
    const contentType = req.headers.get("content-type") ?? "";
    let sessionId = "";
    let garmentId = "";
    let variantId = "";
    let selectedSize = "";
    let requestedProvider: string | null = null;
    let personRawBuffer: Buffer | null = null;

    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      sessionId = String(form.get("sessionId") ?? "");
      garmentId = String(form.get("garmentId") ?? "");
      variantId = String(form.get("variantId") ?? "");
      selectedSize = String(form.get("selectedSize") ?? "");
      requestedProvider = form.get("provider") ? String(form.get("provider")) : null;

      const file = form.get("personImage");
      const sampleUrl = form.get("personSampleUrl");
      if (file instanceof File && file.size > 0) {
        if (file.size > MAX_UPLOAD_BYTES) {
          return NextResponse.json(
            { error: "Captured photo exceeds 12MB size limit." },
            { status: 413 }
          );
        }
        personRawBuffer = Buffer.from(await file.arrayBuffer());
      } else if (typeof sampleUrl === "string" && sampleUrl.startsWith("/samples/")) {
        personRawBuffer = await loadPublicAsset(sampleUrl, origin);
      }
    } else {
      const body = (await req.json()) as {
        sessionId?: string;
        garmentId?: string;
        variantId?: string;
        selectedSize?: string;
        provider?: string;
        personDataUrl?: string;
        personSampleUrl?: string;
      };
      sessionId = body.sessionId ?? "";
      garmentId = body.garmentId ?? "";
      variantId = body.variantId ?? "";
      selectedSize = body.selectedSize ?? "";
      requestedProvider = body.provider ?? null;

      if (body.personDataUrl) {
        personRawBuffer = decodeDataUrl(body.personDataUrl);
      } else if (body.personSampleUrl?.startsWith("/samples/")) {
        personRawBuffer = await loadPublicAsset(body.personSampleUrl, origin);
      }
    }

    if (!sessionId || !/^[a-zA-Z0-9_-]{6,64}$/.test(sessionId)) {
      return NextResponse.json(
        { error: "Missing or invalid kiosk sessionId." },
        { status: 400 }
      );
    }

    const garment = await getCatalogGarmentById(garmentId);
    if (!garment || !garment.active) {
      return NextResponse.json(
        { error: "Selected garment is unavailable or inactive." },
        { status: 404 }
      );
    }

    if (!personRawBuffer || personRawBuffer.byteLength === 0) {
      return NextResponse.json(
        { error: "No captured or sample person image provided." },
        { status: 400 }
      );
    }

    if (personRawBuffer.byteLength > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "Captured photo exceeds 12MB size limit." },
        { status: 413 }
      );
    }

    const activeVariant =
      garment.variants?.find((v) => v.id === variantId) ??
      garment.variants?.[0] ??
      null;
    const effectiveColor = activeVariant?.colorName ?? garment.color;
    const effectiveHex = activeVariant?.colorHex;
    const effectiveImageUrl = activeVariant?.imageUrl ?? garment.imageUrl;

    let garmentRawBuffer: Buffer | null = null;
    if (effectiveImageUrl.startsWith("/api/catalog/")) {
      garmentRawBuffer = await getCatalogImageBuffer(
        garment.id,
        activeVariant?.hasCustomImage ? activeVariant.id : null
      );
    }
    if (!garmentRawBuffer) {
      garmentRawBuffer = await loadPublicAsset(effectiveImageUrl, origin);
    }

    const [personImageBuffer, normalizedGarment] = await Promise.all([
      normalizePersonImage(personRawBuffer),
      normalizeGarmentImage(garmentRawBuffer),
    ]);

    const garmentImageBuffer =
      activeVariant && !activeVariant.hasCustomImage && effectiveHex
        ? await recolorStudioGarment(normalizedGarment, effectiveHex)
        : normalizedGarment;

    const effectiveGarment = {
      ...garment,
      color: effectiveColor,
    };

    const provider = resolveActiveProvider(requestedProvider);
    const output = await provider.run({
      personImageBuffer,
      garment: effectiveGarment,
      garmentImageBuffer,
    });

    const record = await saveTryOnResult({
      sessionId,
      garmentId: garment.id,
      garmentName: garment.name,
      garmentBrand: garment.brand,
      garmentPrice: garment.price,
      garmentCurrency: garment.currency,
      garmentImageUrl: effectiveImageUrl,
      provider: output.provider,
      modeLabel: output.modeLabel,
      elapsedMs: output.elapsedMs,
      imageBuffer: output.imageBuffer,
    });

    const sharePath = `/share/${record.sessionId}/${record.id}`;
    const sharePageUrl = `${origin}${sharePath}`;
    const resultImageUrl = `/api/session/${record.sessionId}/${record.id}/image`;

    const qrDataUrl = await QRCode.toDataURL(sharePageUrl, {
      margin: 1,
      width: 280,
      color: {
        dark: "#09090b",
        light: "#ffffff",
      },
    });

    return NextResponse.json({
      id: record.id,
      sessionId: record.sessionId,
      garment: effectiveGarment,
      selectedColor: effectiveColor,
      selectedColorHex: effectiveHex,
      selectedSize: selectedSize || garment.sizes[0],
      variantId: activeVariant?.id,
      provider: record.provider,
      modeLabel: record.modeLabel,
      resultImageUrl,
      sharePageUrl,
      qrDataUrl,
      elapsedMs: record.elapsedMs,
      createdAt: record.createdAt,
      expiresAt: record.expiresAt,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to generate try-on preview";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
