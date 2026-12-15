import type { Garment, KioskSettings, SampleModel } from "./types";

export function formatPrice(price: number, currency = "INR"): string {
  if (currency.toUpperCase() === "INR") {
    return `₹${price.toLocaleString("en-IN")}`;
  }
  return `$${price}`;
}

export const DEFAULT_KIOSK_SETTINGS: KioskSettings = {
  brandName: "VirtuMa",
  tagline: "Indian Heritage • AI Smart Mirror",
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
    id: "nehru-jacket",
    sku: "VM-IND-101",
    name: "Ivory Silk Nehru Jacket",
    brand: "VirtuMa",
    price: 4499,
    currency: "INR",
    category: "outerwear",
    tryOnCategory: "upper_body",
    color: "Royal Ivory",
    sizes: ["S", "M", "L", "XL"],
    imageUrl: "/garments/nehru-jacket.png",
    description:
      "Handloom raw silk bandi jacket with mandarin collar and antique brass buttons.",
    badge: "Festive Edit",
    active: true,
  },
  {
    id: "kurta-emerald",
    sku: "VM-IND-204",
    name: "Emerald Zari Silk Kurta",
    brand: "VirtuMa",
    price: 3299,
    currency: "INR",
    category: "tops",
    tryOnCategory: "upper_body",
    color: "Emerald Green",
    sizes: ["S", "M", "L", "XL", "XXL"],
    imageUrl: "/garments/kurta-emerald.png",
    description:
      "Breathable cotton-silk kurta accented with delicate antique gold zari placket embroidery.",
    badge: "Bestseller",
    active: true,
  },
  {
    id: "anarkali-crimson",
    sku: "VM-IND-309",
    name: "Crimson Banarasi Anarkali",
    brand: "VirtuMa",
    price: 8999,
    currency: "INR",
    category: "dresses",
    tryOnCategory: "dresses",
    color: "Sindoor Crimson",
    sizes: ["XS", "S", "M", "L"],
    imageUrl: "/garments/anarkali-crimson.png",
    description:
      "Flared Banarasi woven silk-blend anarkali featuring rich gold zari hem detailing.",
    badge: "Bridal & Festive",
    active: true,
  },
  {
    id: "bandhgala-mustard",
    sku: "VM-IND-412",
    name: "Mustard Jodhpuri Bandhgala",
    brand: "VirtuMa",
    price: 6499,
    currency: "INR",
    category: "outerwear",
    tryOnCategory: "upper_body",
    color: "Saffron Mustard",
    sizes: ["S", "M", "L", "XL"],
    imageUrl: "/garments/bandhgala-mustard.png",
    description:
      "Tailored Jodhpuri bandhgala jacket crafted in textured jacquard with structured shoulders.",
    badge: "Royal Collection",
    active: true,
  },
];

export function getGarmentById(id: string): Garment | undefined {
  return GARMENT_CATALOG.find((item) => item.id === id);
}
