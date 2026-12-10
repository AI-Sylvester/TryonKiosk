import type { Garment, KioskSettings, SampleModel } from "./types";

export const DEFAULT_KIOSK_SETTINGS: KioskSettings = {
  brandName: "ATELIER VUE",
  tagline: "AI Smart Mirror & Virtual Fitting Room",
  idleTimeoutSeconds: 60,
  autoCaptureHoldMs: 1200,
  autoCaptureCountdownSec: 3,
  mirrorCamera: true,
};

export const SAMPLE_MODELS: SampleModel[] = [
  {
    id: "model-1",
    label: "Studio Model",
    subtitle: "Neutral Crew Tee • 3:4 Portrait",
    imageUrl: "/samples/model-1.png",
  },
];

export const GARMENT_CATALOG: Garment[] = [
  {
    id: "jacket-denim",
    sku: "AV-OUT-104",
    name: "Selvedge Indigo Trucker Jacket",
    brand: "ATELIER VUE",
    price: 185,
    currency: "USD",
    category: "outerwear",
    tryOnCategory: "upper_body",
    color: "Deep Indigo",
    sizes: ["XS", "S", "M", "L", "XL"],
    imageUrl: "/garments/jacket-denim.png",
    description:
      "Structured 13oz Japanese selvedge denim with brushed gunmetal hardware and cropped boxy drape.",
    badge: "Bestseller",
    active: true,
  },
  {
    id: "blazer-camel",
    sku: "AV-OUT-208",
    name: "Tailored Camel Wool Blazer",
    brand: "ATELIER VUE",
    price: 290,
    currency: "USD",
    category: "outerwear",
    tryOnCategory: "upper_body",
    color: "Warm Camel",
    sizes: ["XS", "S", "M", "L"],
    imageUrl: "/garments/blazer-camel.png",
    description:
      "Single-breasted Italian virgin wool blazer with soft shoulder construction and horn buttons.",
    badge: "New Arrival",
    active: true,
  },
  {
    id: "knit-emerald",
    sku: "AV-TOP-312",
    name: "Merino Ribbed Crewneck",
    brand: "NORDIC LOOM",
    price: 135,
    currency: "USD",
    category: "tops",
    tryOnCategory: "upper_body",
    color: "Emerald Pine",
    sizes: ["S", "M", "L", "XL"],
    imageUrl: "/garments/knit-emerald.png",
    description:
      "Extra-fine 100% merino wool knit featuring wide architectural rib and relaxed collar.",
    badge: "Staff Pick",
    active: true,
  },
  {
    id: "dress-silk",
    sku: "AV-DRS-401",
    name: "Midnight Satin Wrap Midi Dress",
    brand: "MAISON LUNE",
    price: 245,
    currency: "USD",
    category: "dresses",
    tryOnCategory: "dresses",
    color: "Midnight Navy",
    sizes: ["XS", "S", "M", "L"],
    imageUrl: "/garments/dress-silk.png",
    description:
      "Bias-cut fluid silk-satin wrap silhouette with adjustable waist tie and flared midi hem.",
    badge: "Evening Edit",
    active: true,
  },
];

export function getGarmentById(id: string): Garment | undefined {
  return GARMENT_CATALOG.find((item) => item.id === id);
}
