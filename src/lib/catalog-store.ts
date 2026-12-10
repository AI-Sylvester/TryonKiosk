import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { getStore } from "@netlify/blobs";
import sharp from "sharp";
import { GARMENT_CATALOG } from "./catalog";
import type { Garment, TryOnCategory } from "./types";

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

export async function addCatalogProduct(input: {
  name: string;
  brand?: string;
  price: number;
  category: Garment["category"];
  color?: string;
  sizes?: string[];
  description?: string;
  badge?: string;
  active?: boolean;
  imageBuffer: Buffer;
}): Promise<Garment> {
  const id = `prod_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
  const normalizedPng = await sharp(input.imageBuffer)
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
      `images/${id}.png`,
      new Blob([new Uint8Array(normalizedPng)], { type: "image/png" })
    );
  } else {
    await fs.mkdir(IMAGES_DIR, { recursive: true });
    await fs.writeFile(path.join(IMAGES_DIR, `${id}.png`), normalizedPng);
  }

  const product: Garment = {
    id,
    sku: `AV-CST-${id.slice(-4).toUpperCase()}`,
    name: input.name.trim(),
    brand: (input.brand || "ATELIER VUE").trim(),
    price: Number.isFinite(input.price) && input.price >= 0 ? input.price : 0,
    currency: "USD",
    category: input.category,
    tryOnCategory: categoryToTryOnCategory(input.category),
    color: (input.color || "Studio Edit").trim(),
    sizes:
      input.sizes && input.sizes.length > 0
        ? input.sizes
        : ["S", "M", "L", "XL"],
    imageUrl: `/api/catalog/${id}/image`,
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
    await blobStore.delete(`images/${safeId}.png`).catch(() => undefined);
  } else {
    await fs
      .rm(path.join(IMAGES_DIR, `${safeId}.png`), { force: true })
      .catch(() => undefined);
  }
  return true;
}

export async function getCatalogImageBuffer(id: string): Promise<Buffer | null> {
  try {
    const safeId = assertSafeId(id);
    const blobStore = getCatalogBlobStore();
    if (blobStore) {
      const arr = await blobStore.get(`images/${safeId}.png`, {
        type: "arrayBuffer",
        consistency: "strong",
      });
      return arr ? Buffer.from(arr) : null;
    }

    return await fs.readFile(path.join(IMAGES_DIR, `${safeId}.png`));
  } catch {
    return null;
  }
}
