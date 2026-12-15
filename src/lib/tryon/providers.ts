import crypto from "node:crypto";
import sharp from "sharp";
import { formatPrice } from "../catalog";
import type { TryOnProviderId } from "../types";
import type { TryOnInferenceInput, TryOnInferenceOutput, TryOnProvider } from "./types";

const TARGET_WIDTH = 768;
const TARGET_HEIGHT = 1024;

/**
 * Normalizes an uploaded/captured image: fixes EXIF orientation, strips metadata,
 * and fits into a consistent 3:4 portrait frame for AI try-on inference.
 */
export async function normalizePersonImage(inputBuffer: Buffer): Promise<Buffer> {
  return sharp(inputBuffer)
    .rotate()
    .resize(TARGET_WIDTH, TARGET_HEIGHT, {
      fit: "cover",
      position: "attention",
    })
    .png({ quality: 92 })
    .toBuffer();
}

export async function normalizeGarmentImage(inputBuffer: Buffer): Promise<Buffer> {
  return sharp(inputBuffer)
    .rotate()
    .resize(TARGET_WIDTH, TARGET_HEIGHT, {
      fit: "contain",
      background: { r: 245, g: 245, b: 244, alpha: 1 },
    })
    .png({ quality: 92 })
    .toBuffer();
}

function parseHexRgb(hex: string): { r: number; g: number; b: number } | null {
  const m = /^#?([0-9a-fA-F]{6})$/.exec(hex.trim());
  if (!m) return null;
  const num = parseInt(m[1], 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

/**
 * Recolors garment pixels toward a target swatch hex while preserving fabric
 * texture/shading and keeping the light neutral studio background untouched.
 */
export async function recolorStudioGarment(
  normalizedGarmentPng: Buffer,
  targetHex: string
): Promise<Buffer> {
  const target = parseHexRgb(targetHex);
  if (!target) return normalizedGarmentPng;

  const { data, info } = await sharp(normalizedGarmentPng)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const maxCh = Math.max(r, g, b);
    const minCh = Math.min(r, g, b);

    // Leave light neutral studio background untouched
    if (minCh > 218 && maxCh - minCh < 18) {
      continue;
    }

    // Preserve relative garment shading/luminance while shifting hue to targetHex
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    const shade = 0.45 + lum * 0.78;
    data[i] = Math.min(255, Math.max(0, Math.round(target.r * shade)));
    data[i + 1] = Math.min(255, Math.max(0, Math.round(target.g * shade)));
    data[i + 2] = Math.min(255, Math.max(0, Math.round(target.b * shade)));
  }

  return sharp(data, {
    raw: {
      width: info.width,
      height: info.height,
      channels: 4,
    },
  })
    .png()
    .toBuffer();
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Converts near-white/light-neutral studio flat-lay backgrounds into alpha
 * transparency so the demo composite cleanly drapes the garment cutout.
 */
async function makeStudioCutout(imageBuffer: Buffer, width: number, height: number): Promise<Buffer> {
  const { data, info } = await sharp(imageBuffer)
    .resize(width, height, {
      fit: "contain",
      background: { r: 245, g: 245, b: 244, alpha: 1 },
    })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const maxCh = Math.max(r, g, b);
    const minCh = Math.min(r, g, b);
    // Light neutral studio background: high luminance + low chroma
    if (minCh > 218 && maxCh - minCh < 18) {
      data[i + 3] = 0;
    } else if (minCh > 195 && maxCh - minCh < 16) {
      data[i + 3] = Math.round(data[i + 3] * 0.45);
    }
  }

  return sharp(data, {
    raw: {
      width: info.width,
      height: info.height,
      channels: 4,
    },
  })
    .png()
    .toBuffer();
}

/**
 * Built-in local demo/preview adapter so the full kiosk capture -> catalog ->
 * compare -> QR share flow works offline with zero external API keys.
 */
const mockTryOnProvider: TryOnProvider = {
  id: "mock",
  label: "Demo Preview Engine (Local)",
  isConfigured: () => true,
  async run(input: TryOnInferenceInput): Promise<TryOnInferenceOutput> {
    const start = Date.now();

    const basePerson = await sharp(input.personImageBuffer)
      .resize(TARGET_WIDTH, TARGET_HEIGHT, { fit: "cover" })
      .modulate({ brightness: 1.02, saturation: 1.04 })
      .toBuffer();

    const garmentHeight = input.garment.tryOnCategory === "dresses" ? 560 : 420;
    const garmentWidth = 370;
    const garmentCutout = await makeStudioCutout(
      input.garmentImageBuffer,
      garmentWidth,
      garmentHeight
    );

    const badgeSvg = Buffer.from(
      `<svg width="${TARGET_WIDTH}" height="${TARGET_HEIGHT}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#09090b" stop-opacity="0"/>
            <stop offset="100%" stop-color="#09090b" stop-opacity="0.82"/>
          </linearGradient>
        </defs>
        <rect x="0" y="${TARGET_HEIGHT - 210}" width="${TARGET_WIDTH}" height="210" fill="url(#fade)" />
        <rect x="28" y="28" width="292" height="42" rx="21" fill="#09090b" fill-opacity="0.76" stroke="#ffffff" stroke-opacity="0.22"/>
        <circle cx="52" cy="49" r="5" fill="#34d399"/>
        <text x="68" y="54" fill="#fafafa" font-family="Arial, sans-serif" font-size="13" font-weight="700" letter-spacing="1">AI TRY-ON • DEMO COMPOSITE</text>
        <rect x="28" y="${TARGET_HEIGHT - 134}" width="${TARGET_WIDTH - 56}" height="104" rx="20" fill="#18181b" fill-opacity="0.85" stroke="#ffffff" stroke-opacity="0.16"/>
        <text x="52" y="${TARGET_HEIGHT - 92}" fill="#a1a1aa" font-family="Arial, sans-serif" font-size="13" font-weight="600" letter-spacing="1.4">${escapeXml(input.garment.brand.toUpperCase())}</text>
        <text x="52" y="${TARGET_HEIGHT - 64}" fill="#ffffff" font-family="Arial, sans-serif" font-size="22" font-weight="700">${escapeXml(input.garment.name)}</text>
        <text x="52" y="${TARGET_HEIGHT - 42}" fill="#d4d4d8" font-family="Arial, sans-serif" font-size="14">${escapeXml(input.garment.color)} • ${escapeXml(formatPrice(input.garment.price, input.garment.currency))}</text>
      </svg>`
    );

    const cardInset = await sharp(input.garmentImageBuffer)
      .resize(132, 170, {
        fit: "contain",
        background: { r: 245, g: 245, b: 244, alpha: 1 },
      })
      .png()
      .toBuffer();

    const torsoY = input.garment.tryOnCategory === "dresses" ? 215 : 185;

    const composited = await sharp(basePerson)
      .composite([
        {
          input: garmentCutout,
          top: torsoY,
          left: Math.round((TARGET_WIDTH - garmentWidth) / 2),
          blend: "over",
        },
        {
          input: badgeSvg,
          top: 0,
          left: 0,
        },
        {
          input: cardInset,
          top: 28,
          left: TARGET_WIDTH - 160,
        },
      ])
      .png()
      .toBuffer();

    // Small realistic delay so the kiosk scan animation feels intentional
    const elapsed = Date.now() - start;
    if (elapsed < 900) {
      await new Promise((r) => setTimeout(r, 900 - elapsed));
    }

    return {
      provider: "mock",
      modeLabel: "Demo Composite (Set FASHN / Replicate / Gemini key for photorealistic VTON)",
      imageBuffer: composited,
      elapsedMs: Date.now() - start,
    };
  },
};

/**
 * FASHN AI Virtual Try-On API adapter
 * Docs: https://docs.fashn.ai/
 */
const fashnTryOnProvider: TryOnProvider = {
  id: "fashn",
  label: "FASHN AI Virtual Try-On",
  isConfigured: () => Boolean(process.env.FASHN_API_KEY),
  async run(input: TryOnInferenceInput): Promise<TryOnInferenceOutput> {
    const apiKey = process.env.FASHN_API_KEY;
    if (!apiKey) {
      throw new Error("FASHN_API_KEY is not configured.");
    }

    const start = Date.now();
    const personB64 = `data:image/png;base64,${input.personImageBuffer.toString("base64")}`;
    const garmentB64 = `data:image/png;base64,${input.garmentImageBuffer.toString("base64")}`;

    const categoryMap = {
      upper_body: "tops",
      lower_body: "bottoms",
      dresses: "one-pieces",
    } as const;

    const runRes = await fetch("https://api.fashn.ai/v1/run", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model_image: personB64,
        garment_image: garmentB64,
        category: categoryMap[input.garment.tryOnCategory],
      }),
    });

    if (!runRes.ok) {
      const text = await runRes.text();
      throw new Error(`FASHN API error (${runRes.status}): ${text}`);
    }

    const { id: predictionId } = (await runRes.json()) as { id: string };
    const deadline = Date.now() + 60_000;

    while (Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 1500));
      const statusRes = await fetch(`https://api.fashn.ai/v1/status/${predictionId}`, {
        headers: { Authorization: `Bearer ${apiKey}` },
      });
      if (!statusRes.ok) continue;

      const statusData = (await statusRes.json()) as {
        status: string;
        output?: string[];
        error?: { message?: string };
      };

      if (statusData.status === "completed" && statusData.output?.[0]) {
        const imgRes = await fetch(statusData.output[0]);
        const arrayBuf = await imgRes.arrayBuffer();
        return {
          provider: "fashn",
          modeLabel: "FASHN AI VTON",
          imageBuffer: Buffer.from(arrayBuf),
          elapsedMs: Date.now() - start,
        };
      }
      if (statusData.status === "failed") {
        throw new Error(statusData.error?.message ?? "FASHN try-on failed");
      }
    }

    throw new Error("FASHN try-on timed out after 60s");
  },
};

/**
 * Replicate IDM-VTON Adapter
 */
const replicateTryOnProvider: TryOnProvider = {
  id: "replicate",
  label: "Replicate IDM-VTON",
  isConfigured: () => Boolean(process.env.REPLICATE_API_TOKEN),
  async run(input: TryOnInferenceInput): Promise<TryOnInferenceOutput> {
    const token = process.env.REPLICATE_API_TOKEN;
    if (!token) {
      throw new Error("REPLICATE_API_TOKEN is not configured.");
    }

    const start = Date.now();
    const version =
      process.env.REPLICATE_VTON_VERSION ??
      "c871bb9b046607b680449ecbae55fd8c6d945e0a1948644bf2361b3d021d3ff4";

    const humanImg = `data:image/png;base64,${input.personImageBuffer.toString("base64")}`;
    const garmImg = `data:image/png;base64,${input.garmentImageBuffer.toString("base64")}`;

    const createRes = await fetch("https://api.replicate.com/v1/predictions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        version,
        input: {
          human_img: humanImg,
          garm_img: garmImg,
          garment_des: input.garment.description,
          category: input.garment.tryOnCategory,
        },
      }),
    });

    if (!createRes.ok) {
      const text = await createRes.text();
      throw new Error(`Replicate error (${createRes.status}): ${text}`);
    }

    const prediction = (await createRes.json()) as {
      id: string;
      urls?: { get?: string };
    };
    const pollUrl =
      prediction.urls?.get ?? `https://api.replicate.com/v1/predictions/${prediction.id}`;

    const deadline = Date.now() + 90_000;
    while (Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 1800));
      const pollRes = await fetch(pollUrl, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!pollRes.ok) continue;

      const data = (await pollRes.json()) as {
        status: string;
        output?: string | string[];
        error?: string;
      };

      if (data.status === "succeeded" && data.output) {
        const outUrl = Array.isArray(data.output) ? data.output[0] : data.output;
        const imgRes = await fetch(outUrl);
        const arrayBuf = await imgRes.arrayBuffer();
        return {
          provider: "replicate",
          modeLabel: "Replicate IDM-VTON",
          imageBuffer: Buffer.from(arrayBuf),
          elapsedMs: Date.now() - start,
        };
      }

      if (data.status === "failed" || data.status === "canceled") {
        throw new Error(data.error ?? `Replicate prediction ${data.status}`);
      }
    }

    throw new Error("Replicate try-on timed out after 90s");
  },
};

/**
 * Google Gemini Multimodal Image Generation Adapter
 */
const geminiTryOnProvider: TryOnProvider = {
  id: "gemini",
  label: "Google Gemini Image Try-On",
  isConfigured: () => Boolean(process.env.GEMINI_API_KEY),
  async run(input: TryOnInferenceInput): Promise<TryOnInferenceOutput> {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not configured.");
    }

    const start = Date.now();
    const model = process.env.GEMINI_TRYON_MODEL ?? "gemini-2.5-flash-image";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const prompt = [
      "You are a virtual fashion fitting-room renderer.",
      "Dress the person in the first image with the exact garment shown in the second image.",
      `Garment details: ${input.garment.name} (${input.garment.color}, ${input.garment.description}).`,
      "Preserve the person's face, hair, skin tone, body proportions, pose, hands, and studio background faithfully.",
      "Ensure realistic fabric drape, shadows, folds, and natural lighting.",
    ].join(" ");

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: "image/png",
                  data: input.personImageBuffer.toString("base64"),
                },
              },
              {
                inlineData: {
                  mimeType: "image/png",
                  data: input.garmentImageBuffer.toString("base64"),
                },
              },
            ],
          },
        ],
        generationConfig: {
          responseModalities: ["IMAGE"],
        },
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Gemini API error (${res.status}): ${text}`);
    }

    const payload = (await res.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{
            inlineData?: { data?: string; mimeType?: string };
          }>;
        };
      }>;
    };

    const imagePart = payload.candidates?.[0]?.content?.parts?.find(
      (part) => part.inlineData?.data
    );

    if (!imagePart?.inlineData?.data) {
      throw new Error("Gemini API did not return an image output.");
    }

    const rawBuf = Buffer.from(imagePart.inlineData.data, "base64");
    const normalized = await sharp(rawBuf)
      .resize(TARGET_WIDTH, TARGET_HEIGHT, { fit: "cover" })
      .png()
      .toBuffer();

    return {
      provider: "gemini",
      modeLabel: `Gemini (${model})`,
      imageBuffer: normalized,
      elapsedMs: Date.now() - start,
    };
  },
};

/**
 * TryOnCloud Virtual Try-On API adapter
 * Endpoint: POST https://www.tryoncloud.com/api/v1/generate
 */
const tryonCloudProvider: TryOnProvider = {
  id: "tryoncloud",
  label: "TryOnCloud AI",
  isConfigured: () => Boolean(process.env.TRYONCLOUD_API_KEY),
  async run(input: TryOnInferenceInput): Promise<TryOnInferenceOutput> {
    const apiKey = process.env.TRYONCLOUD_API_KEY?.trim();
    if (!apiKey) {
      throw new Error("TRYONCLOUD_API_KEY is not configured.");
    }

    const start = Date.now();
    const baseUrl =
      process.env.TRYONCLOUD_API_URL?.trim() ||
      "https://www.tryoncloud.com/api/v1/generate";
    const useMockQuery = process.env.TRYONCLOUD_MOCK === "true";
    const endpoint = useMockQuery ? `${baseUrl}?mock=true` : baseUrl;

    const form = new FormData();
    form.append(
      "person_image",
      new Blob([new Uint8Array(input.personImageBuffer)], { type: "image/png" }),
      "person.png"
    );
    form.append(
      "garment_image",
      new Blob([new Uint8Array(input.garmentImageBuffer)], { type: "image/png" }),
      "garment.png"
    );

    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "X-API-KEY": apiKey,
        "Idempotency-Key": crypto.randomUUID(),
      },
      body: form,
    });

    const contentType = res.headers.get("content-type") ?? "";

    if (!res.ok) {
      let detail = `TryOnCloud API error (${res.status})`;
      if (contentType.includes("application/json")) {
        const errJson = (await res.json().catch(() => null)) as {
          error?: string;
          code?: string;
        } | null;
        if (errJson?.error) {
          detail = errJson.code
            ? `TryOnCloud (${errJson.code}): ${errJson.error}`
            : `TryOnCloud: ${errJson.error}`;
        }
      } else {
        const text = await res.text().catch(() => "");
        if (text) detail = `${detail}: ${text.slice(0, 240)}`;
      }
      throw new Error(detail);
    }

    const rawBuf = Buffer.from(await res.arrayBuffer());
    const normalized = await sharp(rawBuf)
      .resize(TARGET_WIDTH, TARGET_HEIGHT, { fit: "cover" })
      .png()
      .toBuffer();

    return {
      provider: "tryoncloud",
      modeLabel: useMockQuery ? "TryOnCloud AI (Test Mode)" : "TryOnCloud AI",
      imageBuffer: normalized,
      elapsedMs: Date.now() - start,
    };
  },
};

const PROVIDERS: Record<TryOnProviderId, TryOnProvider> = {
  mock: mockTryOnProvider,
  tryoncloud: tryonCloudProvider,
  fashn: fashnTryOnProvider,
  replicate: replicateTryOnProvider,
  gemini: geminiTryOnProvider,
};

export function resolveActiveProvider(requested?: string | null): TryOnProvider {
  const candidate = (requested || process.env.TRYON_PROVIDER || "mock")
    .trim()
    .toLowerCase() as TryOnProviderId;

  const provider = PROVIDERS[candidate] ?? PROVIDERS.mock;
  if (!provider.isConfigured()) {
    return PROVIDERS.mock;
  }
  return provider;
}

export function getProviderStatuses() {
  return Object.values(PROVIDERS).map((provider) => ({
    id: provider.id,
    label: provider.label,
    configured: provider.isConfigured(),
  }));
}
