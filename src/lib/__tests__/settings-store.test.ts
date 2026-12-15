import { promises as fs } from "node:fs";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import {
  getUiSettings,
  normalizeUiSettings,
  updateUiSettings,
} from "../settings-store";

describe("UI theme and camera mode settings store", () => {
  afterAll(async () => {
    await fs
      .rm(path.join(process.cwd(), ".kiosk-data"), {
        recursive: true,
        force: true,
      })
      .catch(() => undefined);
  });

  it("normalizes unknown values to safe defaults", () => {
    expect(
      normalizeUiSettings({
        themeStyle: "invalid" as "genie",
        colorMode: "light",
        deviceMode: "mobile",
      })
    ).toEqual({
      themeStyle: "genie",
      colorMode: "light",
      deviceMode: "mobile",
    });
  });

  it("persists Normal/Genie theme, Dark/Light mode, and Kiosk/Mobile mode", async () => {
    const updated = await updateUiSettings({
      themeStyle: "normal",
      colorMode: "light",
      deviceMode: "mobile",
    });
    expect(updated).toEqual({
      themeStyle: "normal",
      colorMode: "light",
      deviceMode: "mobile",
    });

    const loaded = await getUiSettings();
    expect(loaded).toEqual(updated);

    const restored = await updateUiSettings({
      themeStyle: "genie",
      colorMode: "dark",
      deviceMode: "kiosk",
    });
    expect(restored).toEqual({
      themeStyle: "genie",
      colorMode: "dark",
      deviceMode: "kiosk",
    });
  });
});
