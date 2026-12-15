import { promises as fs } from "node:fs";
import path from "node:path";
import { getStore } from "@netlify/blobs";
import { DEFAULT_UI_SETTINGS } from "./catalog";
import type {
  AppUiSettings,
  ColorMode,
  DeviceMode,
  ThemeStyle,
} from "./types";

const DATA_ROOT = path.join(process.cwd(), ".kiosk-data");
const SETTINGS_FILE = path.join(DATA_ROOT, "settings.json");
const BLOB_STORE_NAME = "tryon-catalog";
const SETTINGS_BLOB_KEY = "settings.json";

function getSettingsBlobStore() {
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

export function normalizeUiSettings(
  raw: Partial<AppUiSettings> | null | undefined
): AppUiSettings {
  const themeStyle: ThemeStyle =
    raw?.themeStyle === "normal" || raw?.themeStyle === "genie"
      ? raw.themeStyle
      : DEFAULT_UI_SETTINGS.themeStyle;
  const colorMode: ColorMode =
    raw?.colorMode === "light" || raw?.colorMode === "dark"
      ? raw.colorMode
      : DEFAULT_UI_SETTINGS.colorMode;
  const deviceMode: DeviceMode =
    raw?.deviceMode === "mobile" || raw?.deviceMode === "kiosk"
      ? raw.deviceMode
      : DEFAULT_UI_SETTINGS.deviceMode;

  return { themeStyle, colorMode, deviceMode };
}

export async function getUiSettings(): Promise<AppUiSettings> {
  const blobStore = getSettingsBlobStore();
  if (blobStore) {
    try {
      const data = (await Promise.race([
        blobStore.get(SETTINGS_BLOB_KEY, {
          type: "json",
          consistency: "strong",
        }),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 4500)),
      ])) as Partial<AppUiSettings> | null;
      return normalizeUiSettings(data);
    } catch {
      return { ...DEFAULT_UI_SETTINGS };
    }
  }

  try {
    const raw = await fs.readFile(SETTINGS_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<AppUiSettings>;
    return normalizeUiSettings(parsed);
  } catch {
    return { ...DEFAULT_UI_SETTINGS };
  }
}

export async function updateUiSettings(
  patch: Partial<AppUiSettings>
): Promise<AppUiSettings> {
  const current = await getUiSettings();
  const next = normalizeUiSettings({
    themeStyle: patch.themeStyle ?? current.themeStyle,
    colorMode: patch.colorMode ?? current.colorMode,
    deviceMode: patch.deviceMode ?? current.deviceMode,
  });

  const blobStore = getSettingsBlobStore();
  if (blobStore) {
    await blobStore.setJSON(SETTINGS_BLOB_KEY, next);
    return next;
  }

  await fs.mkdir(DATA_ROOT, { recursive: true });
  await fs.writeFile(SETTINGS_FILE, JSON.stringify(next, null, 2), "utf8");
  return next;
}
