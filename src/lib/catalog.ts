import type { AppUiSettings, Garment, KioskSettings, SampleModel } from "./types";

export const DEFAULT_UI_SETTINGS: AppUiSettings = {
  themeStyle: "genie",
  colorMode: "dark",
  deviceMode: "kiosk",
};

export function formatPrice(price: number, currency = "INR"): string {
  if (currency.toUpperCase() === "INR") {
    return `₹${price.toLocaleString("en-IN")}`;
  }
  return `$${price}`;
}

export const DEFAULT_KIOSK_SETTINGS: KioskSettings = {
  brandName: "SS Geeenie",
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
    brand: "SS Geeenie",
    price: 4499,
    currency: "INR",
    category: "outerwear",
    tryOnCategory: "upper_body",
    color: "Royal Ivory",
    sizes: ["S", "M", "L", "XL"],
    variants: [
      {
        id: "ivory",
        colorName: "Royal Ivory",
        colorHex: "#EFEAE1",
        imageUrl: "/garments/nehru-jacket.png",
        hasCustomImage: true,
      },
      {
        id: "charcoal",
        colorName: "Midnight Charcoal",
        colorHex: "#27272A",
        imageUrl: "/garments/nehru-jacket.png",
      },
      {
        id: "sage",
        colorName: "Sage Olive",
        colorHex: "#4D6A54",
        imageUrl: "/garments/nehru-jacket.png",
      },
    ],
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
    brand: "SS Geeenie",
    price: 3299,
    currency: "INR",
    category: "tops",
    tryOnCategory: "upper_body",
    color: "Emerald Green",
    sizes: ["S", "M", "L", "XL", "XXL"],
    variants: [
      {
        id: "emerald",
        colorName: "Emerald Green",
        colorHex: "#0F5E45",
        imageUrl: "/garments/kurta-emerald.png",
        hasCustomImage: true,
      },
      {
        id: "navy",
        colorName: "Royal Navy",
        colorHex: "#1E3A5F",
        imageUrl: "/garments/kurta-emerald.png",
      },
      {
        id: "maroon",
        colorName: "Royal Maroon",
        colorHex: "#6E1D2A",
        imageUrl: "/garments/kurta-emerald.png",
      },
    ],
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
    brand: "SS Geeenie",
    price: 8999,
    currency: "INR",
    category: "dresses",
    tryOnCategory: "dresses",
    color: "Sindoor Crimson",
    sizes: ["XS", "S", "M", "L"],
    variants: [
      {
        id: "crimson",
        colorName: "Sindoor Crimson",
        colorHex: "#9E1B24",
        imageUrl: "/garments/anarkali-crimson.png",
        hasCustomImage: true,
      },
      {
        id: "teal",
        colorName: "Peacock Teal",
        colorHex: "#0F5E66",
        imageUrl: "/garments/anarkali-crimson.png",
      },
      {
        id: "rani",
        colorName: "Rani Pink",
        colorHex: "#B8256A",
        imageUrl: "/garments/anarkali-crimson.png",
      },
    ],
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
    brand: "SS Geeenie",
    price: 6499,
    currency: "INR",
    category: "outerwear",
    tryOnCategory: "upper_body",
    color: "Saffron Mustard",
    sizes: ["S", "M", "L", "XL"],
    variants: [
      {
        id: "mustard",
        colorName: "Saffron Mustard",
        colorHex: "#C78B1E",
        imageUrl: "/garments/bandhgala-mustard.png",
        hasCustomImage: true,
      },
      {
        id: "indigo",
        colorName: "Jodhpuri Indigo",
        colorHex: "#243763",
        imageUrl: "/garments/bandhgala-mustard.png",
      },
      {
        id: "wine",
        colorName: "Deep Wine",
        colorHex: "#5C1B33",
        imageUrl: "/garments/bandhgala-mustard.png",
      },
    ],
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
