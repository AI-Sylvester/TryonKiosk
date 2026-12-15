import { promises as fs } from "node:fs";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import {
  addCatalogProduct,
  deleteCatalogProduct,
  getCatalogGarmentById,
  getCatalogImageBuffer,
  isAdminAuthorized,
  listCatalog,
  updateCatalogProduct,
} from "../catalog-store";

describe("catalog store and admin product controls", () => {
  const createdIds: string[] = [];

  afterAll(async () => {
    for (const id of createdIds) {
      await deleteCatalogProduct(id);
    }
    await fs
      .rm(path.join(process.cwd(), ".kiosk-data"), {
        recursive: true,
        force: true,
      })
      .catch(() => undefined);
  });

  it("verifies admin PIN authorization", () => {
    expect(isAdminAuthorized("1234")).toBe(true);
    expect(isAdminAuthorized("0000")).toBe(false);
  });

  it("adds a custom product, toggles active status, and deletes cleanly", async () => {
    const sampleImg = await fs.readFile(
      path.join(process.cwd(), "public/garments/nehru-jacket.png")
    );

    const added = await addCatalogProduct({
      name: "Linen Safari Jacket",
      brand: "VirtuMa",
      price: 3999,
      category: "outerwear",
      color: "Oatmeal",
      imageBuffer: sampleImg,
      active: true,
    });
    createdIds.push(added.id);

    expect(added.currency).toBe("INR");

    expect(added.isCustom).toBe(true);
    expect(added.active).toBe(true);
    expect(added.imageUrl).toBe(`/api/catalog/${added.id}/image`);

    const imgBuf = await getCatalogImageBuffer(added.id);
    expect(imgBuf?.byteLength).toBeGreaterThan(5_000);

    // Hide product (active = false)
    const updated = await updateCatalogProduct(added.id, { active: false });
    expect(updated?.active).toBe(false);

    const activeList = await listCatalog({ activeOnly: true });
    expect(activeList.some((p) => p.id === added.id)).toBe(false);

    const allList = await listCatalog();
    expect(allList.some((p) => p.id === added.id)).toBe(true);

    // Re-activate product
    await updateCatalogProduct(added.id, { active: true });
    const fetched = await getCatalogGarmentById(added.id);
    expect(fetched?.active).toBe(true);

    // Delete custom product
    const deleted = await deleteCatalogProduct(added.id);
    expect(deleted).toBe(true);
    expect(await getCatalogGarmentById(added.id)).toBeUndefined();
    expect(await getCatalogImageBuffer(added.id)).toBeNull();
  });
});
