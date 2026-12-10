import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { getStore } from "@netlify/blobs";
import type { TryOnProviderId } from "./types";

const SESSION_ROOT = path.join(process.cwd(), ".kiosk-sessions");
const DEFAULT_TTL_MS = 15 * 60 * 1000; // 15 minutes privacy TTL
const BLOB_STORE_NAME = "tryon-sessions";

export interface StoredTryOnRecord {
  id: string;
  sessionId: string;
  garmentId: string;
  garmentName: string;
  garmentBrand: string;
  garmentPrice: number;
  garmentCurrency: string;
  garmentImageUrl: string;
  provider: TryOnProviderId;
  modeLabel: string;
  elapsedMs: number;
  createdAt: string;
  expiresAt: string;
  imageFileName: string;
}

function assertSafeToken(value: string): string {
  const cleaned = value.replace(/[^a-zA-Z0-9_-]/g, "");
  if (!cleaned || cleaned !== value) {
    throw new Error("Invalid session or result identifier");
  }
  return cleaned;
}

function getNetlifyBlobStore() {
  if (!process.env.NETLIFY_BLOBS_CONTEXT) {
    return null;
  }
  try {
    return getStore({ name: BLOB_STORE_NAME, consistency: "strong" });
  } catch {
    return null;
  }
}

async function ensureSessionRoot() {
  await fs.mkdir(SESSION_ROOT, { recursive: true });
}

export async function purgeExpiredSessions(now = Date.now()): Promise<number> {
  const blobStore = getNetlifyBlobStore();
  if (blobStore) {
    // Netlify Blobs checks expiration per record on read; list & purge stale keys opportunistically
    try {
      const { blobs } = await blobStore.list({ prefix: "sessions/" });
      let removed = 0;
      for (const item of blobs) {
        const meta = await blobStore.getMetadata(item.key);
        if (meta === null) continue;
        const exp = Number(meta.metadata?.expiration ?? 0);
        if (exp > 0 && exp <= now) {
          await blobStore.delete(item.key);
          removed += 1;
        }
      }
      return removed;
    } catch {
      return 0;
    }
  }

  await ensureSessionRoot();
  let removed = 0;
  const entries = await fs.readdir(SESSION_ROOT, { withFileTypes: true });

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const sessionDir = path.join(SESSION_ROOT, entry.name);
    const metaPath = path.join(sessionDir, "session.json");

    try {
      const raw = await fs.readFile(metaPath, "utf8");
      const meta = JSON.parse(raw) as { expiresAt?: string };
      const exp = meta.expiresAt ? Date.parse(meta.expiresAt) : 0;
      if (!exp || exp <= now) {
        await fs.rm(sessionDir, { recursive: true, force: true });
        removed += 1;
      }
    } catch {
      const stat = await fs.stat(sessionDir).catch(() => null);
      if (stat && now - stat.mtimeMs > DEFAULT_TTL_MS) {
        await fs.rm(sessionDir, { recursive: true, force: true });
        removed += 1;
      }
    }
  }
  return removed;
}

export async function saveTryOnResult(params: {
  sessionId: string;
  garmentId: string;
  garmentName: string;
  garmentBrand: string;
  garmentPrice: number;
  garmentCurrency: string;
  garmentImageUrl: string;
  provider: TryOnProviderId;
  modeLabel: string;
  elapsedMs: number;
  imageBuffer: Buffer;
  ttlMs?: number;
}): Promise<StoredTryOnRecord> {
  const sessionId = assertSafeToken(params.sessionId);
  const id = crypto.randomUUID().replace(/-/g, "").slice(0, 16);
  const now = Date.now();
  const ttlMs = params.ttlMs ?? DEFAULT_TTL_MS;
  const expiresMs = now + ttlMs;
  const createdAt = new Date(now).toISOString();
  const expiresAt = new Date(expiresMs).toISOString();
  const imageFileName = `${id}.png`;

  const record: StoredTryOnRecord = {
    id,
    sessionId,
    garmentId: params.garmentId,
    garmentName: params.garmentName,
    garmentBrand: params.garmentBrand,
    garmentPrice: params.garmentPrice,
    garmentCurrency: params.garmentCurrency,
    garmentImageUrl: params.garmentImageUrl,
    provider: params.provider,
    modeLabel: params.modeLabel,
    elapsedMs: params.elapsedMs,
    createdAt,
    expiresAt,
    imageFileName,
  };

  const blobStore = getNetlifyBlobStore();
  if (blobStore) {
    const metadata = { expiration: expiresMs };
    await Promise.all([
      blobStore.set(
        `sessions/${sessionId}/${imageFileName}`,
        new Blob([new Uint8Array(params.imageBuffer)], { type: "image/png" }),
        { metadata }
      ),
      blobStore.setJSON(`sessions/${sessionId}/${id}.json`, record, { metadata }),
    ]);
    return record;
  }

  await purgeExpiredSessions();
  const sessionDir = path.join(SESSION_ROOT, sessionId);
  await fs.mkdir(sessionDir, { recursive: true });

  await fs.writeFile(path.join(sessionDir, imageFileName), params.imageBuffer);
  await fs.writeFile(
    path.join(sessionDir, `${id}.json`),
    JSON.stringify(record, null, 2),
    "utf8"
  );
  await fs.writeFile(
    path.join(sessionDir, "session.json"),
    JSON.stringify({ sessionId, expiresAt, updatedAt: createdAt }, null, 2),
    "utf8"
  );

  return record;
}

export async function getTryOnRecord(
  sessionId: string,
  resultId: string
): Promise<StoredTryOnRecord | null> {
  try {
    const safeSession = assertSafeToken(sessionId);
    const safeResult = assertSafeToken(resultId);

    const blobStore = getNetlifyBlobStore();
    if (blobStore) {
      const record = (await blobStore.get(
        `sessions/${safeSession}/${safeResult}.json`,
        { type: "json", consistency: "strong" }
      )) as StoredTryOnRecord | null;
      if (!record) return null;
      if (Date.parse(record.expiresAt) <= Date.now()) {
        await blobStore.delete(`sessions/${safeSession}/${safeResult}.json`);
        await blobStore.delete(`sessions/${safeSession}/${record.imageFileName}`);
        return null;
      }
      return record;
    }

    await purgeExpiredSessions();
    const metaPath = path.join(SESSION_ROOT, safeSession, `${safeResult}.json`);
    const raw = await fs.readFile(metaPath, "utf8");
    const record = JSON.parse(raw) as StoredTryOnRecord;
    if (Date.parse(record.expiresAt) <= Date.now()) {
      return null;
    }
    return record;
  } catch {
    return null;
  }
}

export async function getTryOnImageBuffer(
  sessionId: string,
  resultId: string
): Promise<Buffer | null> {
  const record = await getTryOnRecord(sessionId, resultId);
  if (!record) return null;

  try {
    const safeSession = assertSafeToken(sessionId);
    const blobStore = getNetlifyBlobStore();
    if (blobStore) {
      const arr = await blobStore.get(
        `sessions/${safeSession}/${record.imageFileName}`,
        { type: "arrayBuffer", consistency: "strong" }
      );
      return arr ? Buffer.from(arr) : null;
    }

    const imagePath = path.join(SESSION_ROOT, safeSession, record.imageFileName);
    return await fs.readFile(imagePath);
  } catch {
    return null;
  }
}

export async function deleteSession(sessionId: string): Promise<boolean> {
  try {
    const safeSession = assertSafeToken(sessionId);
    const blobStore = getNetlifyBlobStore();
    if (blobStore) {
      const { blobs } = await blobStore.list({ prefix: `sessions/${safeSession}/` });
      await Promise.all(blobs.map((b) => blobStore.delete(b.key)));
      return true;
    }

    const sessionDir = path.join(SESSION_ROOT, safeSession);
    await fs.rm(sessionDir, { recursive: true, force: true });
    return true;
  } catch {
    return false;
  }
}
