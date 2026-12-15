import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { getStore } from "@netlify/blobs";
import sharp from "sharp";
import { GARMENT_CATALOG } from "./catalog";
import type { Garment, GarmentVariant, TryOnCategory } from "./types";

const DATA_ROOT = path.join(process.cwd(), ".kiosk-data");
const CATALOG_FILE = path.join(DATA_ROOT, "catalog.json");
const IMAGES_DIR = path.join(DATA_ROOT, "images");
const BLOB_STORE_NAME = "tryon-catalog";
const CATALOG_BLOB_KEY = "catalog.json";

function getCatalogBlobStore() {
  if (!process.env.NETLIFY_BLOBS_CONTEXT) {
    return null;
  }
  try {
    return getStore({
      name: BLOB_STORE_NAME,
      consistency: "strong",
      fetch: (input, init) =>
        fetch(input, {
          ...init,
          signal: init?.signal ?? AbortSignal.timeout(4000),
        }),
    });
  } catch {
    return null;
  }
}

function assertSafeId(value: string): string {
  const cleaned = value.replace(/[^a-zA-Z0-9_-]/g, "");
  if (!cleaned || cleaned !== value) {
    throw new Error("Invalid product identifier");
  }
  return cleaned;
}

export function getAdminPin(): string {
  return process.env.ADMIN_PIN?.trim() || "1234";
}

export function isAdminAuthorized(pin: string | null | undefined): boolean {
  return (pin ?? "").trim() === getAdminPin();
}

export function categoryToTryOnCategory(
  category: Garment["category"]
): TryOnCategory {
  if (category === "dresses") return "dresses";
  if (category === "bottoms") return "lower_body";
  return "upper_body";
}

async function readStoredCatalog(): Promise<Garment[] | null> {
  const blobStore = getCatalogBlobStore();
  if (blobStore) {
    try {
      const data = (await Promise.race([
        blobStore.get(CATALOG_BLOB_KEY, {
          type: "json",
          consistency: "strong",
        }),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 4500)),
      ])) as Garment[] | null;
      return Array.isArray(data) ? data : null;
    } catch {
      return null;
    }
  }

  try {
    const raw = await fs.readFile(CATALOG_FILE, "utf8");
    const parsed = JSON.parse(raw) as Garment[];
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

async function writeStoredCatalog(items: Garment[]): Promise<void> {
  const blobStore = getCatalogBlobStore();
  if (blobStore) {
    await blobStore.setJSON(CATALOG_BLOB_KEY, items);
    return;
  }

  await fs.mkdir(DATA_ROOT, { recursive: true });
  await fs.writeFile(CATALOG_FILE, JSON.stringify(items, null, 2), "utf8");
}

function mergeWithDefaults(stored: Garment[] | null): Garment[] {
  if (!stored || stored.length === 0) {
    return GARMENT_CATALOG.map((g) => ({ ...g }));
  }

  const storedMap = new Map(stored.map((item) => [item.id, item]));
  const merged: Garment[] = [];

  // Keep custom products first (newest at top)
  for (const item of stored) {
    if (item.isCustom) {
      merged.push({ ...item, active: item.active !== false });
    }
  }

  // Keep built-in defaults with persisted active/edit overrides
  for (const def of GARMENT_CATALOG) {
    const override = storedMap.get(def.id);
    merged.push(
      override
        ? { ...def, ...override, active: override.active !== false }
        : { ...def }
    );
  }

  return merged;
}

export async function listCatalog(options?: {
  activeOnly?: boolean;
}): Promise<Garment[]> {
  const stored = await readStoredCatalog();
  const items = mergeWithDefaults(stored);
  if (options?.activeOnly) {
    return items.filter((item) => item.active);
  }
  return items;
}

export async function getCatalogGarmentById(
  id: string
): Promise<Garment | undefined> {
  const items = await listCatalog();
  return items.find((item) => item.id === id);
}

export interface NewVariantInput {
  colorName: string;
  colorHex: string;
  imageBuffer?: Buffer | null;
}

async function normalizeAndSaveImage(
  imageKey: string,
  localFileName: string,
  imageBuffer: Buffer
): Promise<void> {
  const normalizedPng = await sharp(imageBuffer)
    .rotate()
    .resize(768, 1024, {
      fit: "contain",
      background: { r: 245, g: 245, b: 244, alpha: 1 },
    })
    .png({ quality: 92 })
    .toBuffer();

  const blobStore = getCatalogBlobStore();
  if (blobStore) {
    await blobStore.set(
      imageKey,
      new Blob([new Uint8Array(normalizedPng)], { type: "image/png" })
    );
  } else {
    await fs.mkdir(IMAGES_DIR, { recursive: true });
    await fs.writeFile(path.join(IMAGES_DIR, localFileName), normalizedPng);
  }
}

export async function addCatalogProduct(input: {
  name: string;
  brand?: string;
  price: number;
  category: Garment["category"];
  color?: string;
  sizes?: string[];
  variants?: NewVariantInput[];
  description?: string;
  badge?: string;
  active?: boolean;
  imageBuffer: Buffer;
}): Promise<Garment> {
  const id = `prod_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
  await normalizeAndSaveImage(`images/${id}.png`, `${id}.png`, input.imageBuffer);

  const builtVariants: GarmentVariant[] = [];
  if (input.variants && input.variants.length > 0) {
    for (let i = 0; i < input.variants.length; i += 1) {
      const v = input.variants[i];
      const vId = `v${i + 1}`;
      const colorName = v.colorName.trim() || `Color ${i + 1}`;
      const colorHex = /^#[0-9a-fA-F]{6}$/.test(v.colorHex)
        ? v.colorHex
        : "#D4AF37";

      if (v.imageBuffer && v.imageBuffer.byteLength > 0) {
        await normalizeAndSaveImage(
          `images/${id}_${vId}.png`,
          `${id}_${vId}.png`,
          v.imageBuffer
        );
        builtVariants.push({
          id: vId,
          colorName,
          colorHex,
          imageUrl: `/api/catalog/${id}/image?variant=${vId}`,
          hasCustomImage: true,
        });
      } else {
        builtVariants.push({
          id: vId,
          colorName,
          colorHex,
          imageUrl: `/api/catalog/${id}/image`,
          hasCustomImage: i === 0,
        });
      }
    }
  } else {
    const primaryColor = (input.color || "Studio Edit").trim();
    builtVariants.push({
      id: "v1",
      colorName: primaryColor,
      colorHex: "#D4AF37",
      imageUrl: `/api/catalog/${id}/image`,
      hasCustomImage: true,
    });
  }

  const product: Garment = {
    id,
    sku: `VM-CST-${id.slice(-4).toUpperCase()}`,
    name: input.name.trim(),
    brand: (input.brand || "SS Geeenie").trim(),
    price: Number.isFinite(input.price) && input.price >= 0 ? input.price : 0,
    currency: "INR",
    category: input.category,
    tryOnCategory: categoryToTryOnCategory(input.category),
    color: builtVariants[0].colorName,
    sizes:
      input.sizes && input.sizes.length > 0
        ? input.sizes
        : ["S", "M", "L", "XL"],
    variants: builtVariants,
    imageUrl: builtVariants[0].imageUrl,
    description:
      input.description?.trim() || `${input.name.trim()} — Studio Kiosk Edit`,
    badge: input.badge?.trim() || undefined,
    active: input.active !== false,
    isCustom: true,
  };

  const current = await listCatalog();
  await writeStoredCatalog([product, ...current]);
  return product;
}

export async function updateCatalogProduct(
  id: string,
  patch: Partial<
    Pick<
      Garment,
      "active" | "name" | "brand" | "price" | "category" | "color" | "sizes" | "description" | "badge"
    >
  >
): Promise<Garment | null> {
  const safeId = assertSafeId(id);
  const current = await listCatalog();
  const idx = current.findIndex((item) => item.id === safeId);
  if (idx === -1) return null;

  const existing = current[idx];
  const nextCategory = patch.category ?? existing.category;
  const updated: Garment = {
    ...existing,
    ...patch,
    category: nextCategory,
    tryOnCategory: categoryToTryOnCategory(nextCategory),
  };

  const nextList = [...current];
  nextList[idx] = updated;
  await writeStoredCatalog(nextList);
  return updated;
}

export async function deleteCatalogProduct(id: string): Promise<boolean> {
  const safeId = assertSafeId(id);
  const current = await listCatalog();
  const target = current.find((item) => item.id === safeId);
  if (!target || !target.isCustom) {
    return false;
  }

  const nextList = current.filter((item) => item.id !== safeId);
  await writeStoredCatalog(nextList);

  const blobStore = getCatalogBlobStore();
  if (blobStore) {
    const { blobs } = await blobStore.list({ prefix: `images/${safeId}` });
    await Promise.all(blobs.map((b) => blobStore.delete(b.key).catch(() => undefined)));
  } else {
    const files = await fs.readdir(IMAGES_DIR).catch(() => [] as string[]);
    await Promise.all(
      files
        .filter((f) => f === `${safeId}.png` || f.startsWith(`${safeId}_`))
        .map((f) => fs.rm(path.join(IMAGES_DIR, f), { force: true }).catch(() => undefined))
    );
  }
  return true;
}

export async function getCatalogImageBuffer(
  id: string,
  variantId?: string | null
): Promise<Buffer | null> {
  try {
    const safeId = assertSafeId(id);
    const safeVariant = variantId ? assertSafeId(variantId) : null;
    const fileName = safeVariant ? `${safeId}_${safeVariant}.png` : `${safeId}.png`;

    const blobStore = getCatalogBlobStore();
    if (blobStore) {
      const arr = await blobStore.get(`images/${fileName}`, {
        type: "arrayBuffer",
        consistency: "strong",
      });
      if (arr) return Buffer.from(arr);
      if (safeVariant) {
        const fallback = await blobStore.get(`images/${safeId}.png`, {
          type: "arrayBuffer",
          consistency: "strong",
        });
        return fallback ? Buffer.from(fallback) : null;
      }
      return null;
    }

    try {
      return await fs.readFile(path.join(IMAGES_DIR, fileName));
    } catch {
      if (safeVariant) {
        return await fs.readFile(path.join(IMAGES_DIR, `${safeId}.png`));
      }
      return null;
    }
  } catch {
    return null;
  }
}
