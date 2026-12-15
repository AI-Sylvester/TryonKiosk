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
import { recolorStudioGarment } from "../tryon/providers";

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
      brand: "SS Geeenie",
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

  it("supports multiple color variants, sizes, auto-tint fallback, and cleans up variant images", async () => {
    const primaryImg = await fs.readFile(
      path.join(process.cwd(), "public/garments/kurta-emerald.png")
    );
    const altImg = await fs.readFile(
      path.join(process.cwd(), "public/garments/anarkali-crimson.png")
    );

    const added = await addCatalogProduct({
      name: "Festive Silk Kurta",
      brand: "SS Geeenie",
      price: 4999,
      category: "tops",
      sizes: ["S", "M", "L", "XL"],
      variants: [
        { colorName: "Emerald Green", colorHex: "#047857", imageBuffer: primaryImg },
        { colorName: "Royal Crimson", colorHex: "#991B1B", imageBuffer: altImg },
        { colorName: "Saffron Gold", colorHex: "#D97706" },
      ],
      imageBuffer: primaryImg,
      active: true,
    });
    createdIds.push(added.id);

    expect(added.sizes).toEqual(["S", "M", "L", "XL"]);
    expect(added.color).toBe("Emerald Green");
    expect(added.variants).toHaveLength(3);
    expect(added.variants?.[0]).toMatchObject({
      id: "v1",
      colorName: "Emerald Green",
      colorHex: "#047857",
      hasCustomImage: true,
      imageUrl: `/api/catalog/${added.id}/image?variant=v1`,
    });
    expect(added.variants?.[1]?.hasCustomImage).toBe(true);
    expect(added.variants?.[2]).toMatchObject({
      id: "v3",
      colorName: "Saffron Gold",
      colorHex: "#D97706",
      hasCustomImage: false,
      imageUrl: `/api/catalog/${added.id}/image`,
    });

    const v1Buf = await getCatalogImageBuffer(added.id, "v1");
    const v2Buf = await getCatalogImageBuffer(added.id, "v2");
    const v3FallbackBuf = await getCatalogImageBuffer(added.id, "v3");
    expect(v1Buf?.byteLength).toBeGreaterThan(5_000);
    expect(v2Buf?.byteLength).toBeGreaterThan(5_000);
    expect(v3FallbackBuf?.byteLength).toBe(v1Buf?.byteLength);

    // Auto-tint generates a distinct valid PNG buffer for color switching
    const tintedBuf = await recolorStudioGarment(v1Buf!, "#D97706");
    expect(tintedBuf.byteLength).toBeGreaterThan(5_000);
    expect(tintedBuf.equals(v1Buf!)).toBe(false);

    const deleted = await deleteCatalogProduct(added.id);
    expect(deleted).toBe(true);
    expect(await getCatalogImageBuffer(added.id, "v1")).toBeNull();
    expect(await getCatalogImageBuffer(added.id, "v2")).toBeNull();
  });
});
