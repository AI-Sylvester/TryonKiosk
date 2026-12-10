import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type { TryOnProviderId } from "./types";

const SESSION_ROOT = path.join(process.cwd(), ".kiosk-sessions");
const DEFAULT_TTL_MS = 15 * 60 * 1000; // 15 minutes privacy TTL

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

async function ensureSessionRoot() {
  await fs.mkdir(SESSION_ROOT, { recursive: true });
}

export async function purgeExpiredSessions(now = Date.now()): Promise<number> {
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
  await purgeExpiredSessions();

  const sessionId = assertSafeToken(params.sessionId);
  const id = crypto.randomUUID().replace(/-/g, "").slice(0, 16);
  const now = Date.now();
  const ttlMs = params.ttlMs ?? DEFAULT_TTL_MS;
  const createdAt = new Date(now).toISOString();
  const expiresAt = new Date(now + ttlMs).toISOString();

  const sessionDir = path.join(SESSION_ROOT, sessionId);
  await fs.mkdir(sessionDir, { recursive: true });

  const imageFileName = `${id}.png`;
  await fs.writeFile(path.join(sessionDir, imageFileName), params.imageBuffer);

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
  await purgeExpiredSessions();
  try {
    const safeSession = assertSafeToken(sessionId);
    const safeResult = assertSafeToken(resultId);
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
    const imagePath = path.join(SESSION_ROOT, safeSession, record.imageFileName);
    return await fs.readFile(imagePath);
  } catch {
    return null;
  }
}

export async function deleteSession(sessionId: string): Promise<boolean> {
  try {
    const safeSession = assertSafeToken(sessionId);
    const sessionDir = path.join(SESSION_ROOT, safeSession);
    await fs.rm(sessionDir, { recursive: true, force: true });
    return true;
  } catch {
    return false;
  }
}
