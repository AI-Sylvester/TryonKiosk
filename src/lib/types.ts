export type KioskStep = "idle" | "studio";

export type GarmentCategory =
  | "all"
  | "tops"
  | "outerwear"
  | "dresses"
  | "bottoms";

export type TryOnCategory = "upper_body" | "lower_body" | "dresses";

export type TryOnProviderId =
  | "mock"
  | "tryoncloud"
  | "fashn"
  | "replicate"
  | "gemini";

export interface GarmentVariant {
  id: string;
  colorName: string;
  colorHex: string;
  imageUrl: string;
  hasCustomImage?: boolean;
}

export interface Garment {
  id: string;
  sku: string;
  name: string;
  brand: string;
  price: number;
  currency: string;
  category: Exclude<GarmentCategory, "all">;
  tryOnCategory: TryOnCategory;
  color: string;
  sizes: string[];
  variants?: GarmentVariant[];
  imageUrl: string;
  description: string;
  badge?: string;
  active: boolean;
  isCustom?: boolean;
}

export interface SampleModel {
  id: string;
  label: string;
  subtitle: string;
  imageUrl: string;
}

export interface PoseLandmark {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
}

export interface PoseStatus {
  personDetected: boolean;
  ready: boolean;
  severity: "idle" | "warn" | "good";
  feedback: string;
  confidence: number;
  centeredScore: number;
  framingScore: number;
}

export interface TryOnResultItem {
  id: string;
  sessionId: string;
  garment: Garment;
  selectedColor?: string;
  selectedColorHex?: string;
  selectedSize?: string;
  variantId?: string;
  provider: TryOnProviderId;
  modeLabel: string;
  resultImageUrl: string;
  sharePageUrl: string;
  qrDataUrl: string;
  elapsedMs: number;
  createdAt: string;
  expiresAt: string;
}

export interface KioskSettings {
  brandName: string;
  tagline: string;
  idleTimeoutSeconds: number;
  autoCaptureHoldMs: number;
  autoCaptureCountdownSec: number;
  mirrorCamera: boolean;
}

export type ThemeStyle = "genie" | "normal";
export type ColorMode = "dark" | "light";
export type DeviceMode = "kiosk" | "mobile";

export interface AppUiSettings {
  themeStyle: ThemeStyle;
  colorMode: ColorMode;
  deviceMode: DeviceMode;
}
