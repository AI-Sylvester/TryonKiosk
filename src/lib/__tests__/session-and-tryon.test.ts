import { promises as fs } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GARMENT_CATALOG } from "../catalog";
import {
  deleteSession,
  getTryOnImageBuffer,
  getTryOnRecord,
  purgeExpiredSessions,
  saveTryOnResult,
} from "../session-store";
import {
  normalizeGarmentImage,
  normalizePersonImage,
  resolveActiveProvider,
} from "../tryon/providers";

afterEach(() => {
  vi.unstubAllGlobals();
  delete process.env.TRYONCLOUD_API_KEY;
  delete process.env.TRYON_PROVIDER;
});

describe("try-on pipeline and privacy session store", () => {
  it("normalizes assets, runs mock provider, stores, and wipes session", async () => {
    const samplePath = path.join(process.cwd(), "public/samples/model-1.png");
    const garment = GARMENT_CATALOG[0];
    const garmentPath = path.join(process.cwd(), "public", garment.imageUrl);

    const [rawPerson, rawGarment] = await Promise.all([
      fs.readFile(samplePath),
      fs.readFile(garmentPath),
    ]);

    const [personImageBuffer, garmentImageBuffer] = await Promise.all([
      normalizePersonImage(rawPerson),
      normalizeGarmentImage(rawGarment),
    ]);

    const provider = resolveActiveProvider("mock");
    const output = await provider.run({
      personImageBuffer,
      garment,
      garmentImageBuffer,
    });

    expect(output.provider).toBe("mock");
    expect(output.imageBuffer.byteLength).toBeGreaterThan(10_000);

    const sessionId = `test_session_${Date.now()}`;
    const record = await saveTryOnResult({
      sessionId,
      garmentId: garment.id,
      garmentName: garment.name,
      garmentBrand: garment.brand,
      garmentPrice: garment.price,
      garmentCurrency: garment.currency,
      garmentImageUrl: garment.imageUrl,
      provider: output.provider,
      modeLabel: output.modeLabel,
      elapsedMs: output.elapsedMs,
      imageBuffer: output.imageBuffer,
    });

    const fetchedRecord = await getTryOnRecord(sessionId, record.id);
    expect(fetchedRecord?.id).toBe(record.id);

    const fetchedImage = await getTryOnImageBuffer(sessionId, record.id);
    expect(fetchedImage?.byteLength).toBe(output.imageBuffer.byteLength);

    await deleteSession(sessionId);
    const afterWipe = await getTryOnRecord(sessionId, record.id);
    expect(afterWipe).toBeNull();
  });

  it("purges expired sessions automatically", async () => {
    const samplePath = path.join(process.cwd(), "public/samples/model-1.png");
    const imageBuffer = await fs.readFile(samplePath);
    const garment = GARMENT_CATALOG[1];
    const sessionId = `expired_session_${Date.now()}`;

    const record = await saveTryOnResult({
      sessionId,
      garmentId: garment.id,
      garmentName: garment.name,
      garmentBrand: garment.brand,
      garmentPrice: garment.price,
      garmentCurrency: garment.currency,
      garmentImageUrl: garment.imageUrl,
      provider: "mock",
      modeLabel: "Test",
      elapsedMs: 100,
      imageBuffer,
      ttlMs: -1000,
    });

    await purgeExpiredSessions(Date.now());
    const found = await getTryOnRecord(sessionId, record.id);
    expect(found).toBeNull();
  });

  it("resolves and invokes TryOnCloud provider when TRYONCLOUD_API_KEY is set", async () => {
    const samplePath = path.join(process.cwd(), "public/samples/model-1.png");
    const sampleBuffer = await fs.readFile(samplePath);
    const garment = GARMENT_CATALOG[0];

    process.env.TRYON_PROVIDER = "tryoncloud";
    process.env.TRYONCLOUD_API_KEY = "tk_dev_test_key";

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(new Uint8Array(sampleBuffer), {
        status: 200,
        headers: { "Content-Type": "image/png" },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const provider = resolveActiveProvider();
    expect(provider.id).toBe("tryoncloud");

    const result = await provider.run({
      personImageBuffer: sampleBuffer,
      garment,
      garmentImageBuffer: sampleBuffer,
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://www.tryoncloud.com/api/v1/generate");
    expect((init.headers as Record<string, string>)["X-API-KEY"]).toBe(
      "tk_dev_test_key"
    );
    expect(init.body).toBeInstanceOf(FormData);
    expect(result.provider).toBe("tryoncloud");
    expect(result.imageBuffer.byteLength).toBeGreaterThan(10_000);
  });
});
