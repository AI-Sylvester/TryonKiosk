"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Monitor,
  Moon,
  Palette,
  Plus,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  Wand2,
  X,
} from "lucide-react";
import { DEFAULT_UI_SETTINGS, formatPrice } from "@/lib/catalog";
import type { AppUiSettings, Garment } from "@/lib/types";
import { FairytaleBackdrop } from "./FairytaleBackdrop";

interface ColorDraft {
  colorName: string;
  colorHex: string;
  file: File | null;
  preview: string;
}

const SIZE_OPTIONS = ["XS", "S", "M", "L", "XL", "XXL"];

const PRESET_COLORS: Array<{ name: string; hex: string }> = [
  { name: "Royal Ivory", hex: "#EFEAE1" },
  { name: "Emerald Green", hex: "#0F5E45" },
  { name: "Sindoor Crimson", hex: "#9E1B24" },
  { name: "Saffron Mustard", hex: "#C78B1E" },
  { name: "Royal Navy", hex: "#1E3A5F" },
  { name: "Midnight Black", hex: "#18181B" },
];

export function AdminPanel() {
  const [pin, setPin] = useState<string>("");
  const [pinInput, setPinInput] = useState<string>("");
  const [unlocked, setUnlocked] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string>("");
  const [authLoading, setAuthLoading] = useState<boolean>(false);

  const [items, setItems] = useState<Garment[]>([]);
  const [loadingList, setLoadingList] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [uiSettings, setUiSettings] = useState<AppUiSettings>(DEFAULT_UI_SETTINGS);
  const [savingSetting, setSavingSetting] = useState<boolean>(false);
  const [settingMsg, setSettingMsg] = useState<string>("");

  // Add Product Form State
  const [name, setName] = useState<string>("");
  const [brand, setBrand] = useState<string>("SS Geeenie");
  const [price, setPrice] = useState<string>("3499");
  const [category, setCategory] = useState<Garment["category"]>("tops");
  const [selectedSizes, setSelectedSizes] = useState<string[]>([
    "S",
    "M",
    "L",
    "XL",
  ]);
  const [variants, setVariants] = useState<ColorDraft[]>([
    { colorName: "Royal Ivory", colorHex: "#EFEAE1", file: null, preview: "" },
  ]);
  const [active, setActive] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const loadSettings = useCallback(async () => {
    try {
      const res = await fetch("/api/settings", { cache: "no-store" });
      const data = (await res.json()) as { settings?: AppUiSettings };
      if (data.settings) {
        setUiSettings(data.settings);
      }
    } catch {
      // Keep default settings
    }
  }, []);

  useEffect(() => {
    let activeFetch = true;
    fetch("/api/settings", { cache: "no-store" })
      .then((res) => res.json())
      .then((data: { settings?: AppUiSettings }) => {
        if (activeFetch && data.settings) {
          setUiSettings(data.settings);
        }
      })
      .catch(() => undefined);
    return () => {
      activeFetch = false;
    };
  }, []);

  const loadProducts = useCallback(async () => {
    setLoadingList(true);
    try {
      const res = await fetch("/api/catalog", { cache: "no-store" });
      const data = (await res.json()) as { items?: Garment[] };
      if (data.items) {
        setItems(data.items);
      }
    } catch {
      setErrorMsg("Failed to load products");
    } finally {
      setLoadingList(false);
    }
  }, []);

  const handleUpdateSetting = async (patch: Partial<AppUiSettings>) => {
    const optimistic = { ...uiSettings, ...patch };
    setUiSettings(optimistic);
    setSavingSetting(true);
    setSettingMsg("");
    setErrorMsg("");

    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-pin": pin,
        },
        body: JSON.stringify(patch),
      });
      const data = (await res.json()) as {
        settings?: AppUiSettings;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || "Failed to update setting");
      }
      if (data.settings) {
        setUiSettings(data.settings);
      }
      setSettingMsg("Saved and applied live to Kiosk & Mobile.");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not save theme/mode setting"
      );
      await loadSettings();
    } finally {
      setSavingSetting(false);
    }
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: pinInput }),
      });
      if (!res.ok) {
        setAuthError("Incorrect PIN (default is 1234 unless ADMIN_PIN is set)");
        return;
      }
      setPin(pinInput);
      setUnlocked(true);
      await Promise.all([loadProducts(), loadSettings()]);
    } catch {
      setAuthError("Could not verify PIN");
    } finally {
      setAuthLoading(false);
    }
  };

  const toggleSize = (size: string) => {
    setSelectedSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size]
    );
  };

  const handleVariantFile = (
    idx: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setVariants((prev) =>
          prev.map((v, i) =>
            i === idx ? { ...v, file, preview: reader.result as string } : v
          )
        );
      }
    };
    reader.readAsDataURL(file);
  };

  const addVariantRow = () => {
    const nextPreset =
      PRESET_COLORS[variants.length % PRESET_COLORS.length] ?? {
        name: `Color ${variants.length + 1}`,
        hex: "#0F5E45",
      };
    setVariants((prev) => [
      ...prev,
      {
        colorName: nextPreset.name,
        colorHex: nextPreset.hex,
        file: null,
        preview: "",
      },
    ]);
  };

  const removeVariantRow = (idx: number) => {
    if (variants.length <= 1) return;
    setVariants((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateVariantField = (
    idx: number,
    patch: Partial<Pick<ColorDraft, "colorName" | "colorHex">>
  ) => {
    setVariants((prev) =>
      prev.map((v, i) => (i === idx ? { ...v, ...patch } : v))
    );
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setStatusMsg("");

    const primaryFile = variants[0]?.file ?? variants.find((v) => v.file)?.file;
    if (!name.trim() || !primaryFile) {
      setErrorMsg(
        "Please enter a product name and upload an image for the primary color."
      );
      return;
    }

    if (selectedSizes.length === 0) {
      setErrorMsg("Please select at least one available size.");
      return;
    }

    setSubmitting(true);
    try {
      const form = new FormData();
      form.append("name", name.trim());
      form.append("brand", brand.trim() || "SS Geeenie");
      form.append("price", price || "0");
      form.append("category", category);
      form.append("color", variants[0]?.colorName || "Studio Edit");
      form.append("sizes", selectedSizes.join(","));
      form.append("active", String(active));
      form.append("image", primaryFile);
      form.append(
        "variantsMeta",
        JSON.stringify(
          variants.map((v) => ({
            colorName: v.colorName,
            colorHex: v.colorHex,
          }))
        )
      );

      variants.forEach((v, idx) => {
        if (v.file) {
          form.append(`variantImage_${idx}`, v.file);
        }
      });

      const res = await fetch("/api/catalog", {
        method: "POST",
        headers: { "x-admin-pin": pin },
        body: form,
      });

      const data = (await res.json()) as { item?: Garment; error?: string };
      if (!res.ok || !data.item) {
        throw new Error(data.error || "Could not add product");
      }

      setItems((prev) => [data.item!, ...prev]);
      setName("");
      setVariants([
        { colorName: "Royal Ivory", colorHex: "#EFEAE1", file: null, preview: "" },
      ]);
      setStatusMsg(
        `Added "${data.item.name}" (${data.item.variants?.length ?? 1} colors).`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to add product");
    } finally {
      setSubmitting(false);
    }
  };

  const toggleProductActive = async (item: Garment) => {
    setErrorMsg("");
    setStatusMsg("");
    const nextActive = !item.active;

    setItems((prev) =>
      prev.map((p) => (p.id === item.id ? { ...p, active: nextActive } : p))
    );

    try {
      const res = await fetch(`/api/catalog/${item.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-admin-pin": pin,
        },
        body: JSON.stringify({ active: nextActive }),
      });

      if (!res.ok) {
        throw new Error("Failed to update product status");
      }
      setStatusMsg(
        `"${item.name}" is now ${nextActive ? "Active on Kiosk" : "Hidden"}.`
      );
    } catch (err) {
      setItems((prev) =>
        prev.map((p) => (p.id === item.id ? { ...p, active: item.active } : p))
      );
      setErrorMsg(err instanceof Error ? err.message : "Update failed");
    }
  };

  const handleDelete = async (item: Garment) => {
    if (!item.isCustom) return;
    setErrorMsg("");
    setStatusMsg("");

    try {
      const res = await fetch(`/api/catalog/${item.id}`, {
        method: "DELETE",
        headers: { "x-admin-pin": pin },
      });
      if (!res.ok) {
        throw new Error("Failed to delete product");
      }
      setItems((prev) => prev.filter((p) => p.id !== item.id));
      setStatusMsg(`Deleted "${item.name}".`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Delete failed");
    }
  };

  const activeCount = items.filter((i) => i.active).length;
  const isLight = uiSettings.colorMode === "light";
  const isGenie = uiSettings.themeStyle === "genie";

  if (!unlocked) {
    return (
      <div
        className={`relative flex min-h-dvh flex-col items-center justify-center px-4 ${
          isLight ? "bg-slate-50 text-slate-900" : "bg-[#05081A] text-slate-100"
        }`}
      >
        <FairytaleBackdrop
          showCastle={false}
          themeStyle={uiSettings.themeStyle}
          colorMode={uiSettings.colorMode}
        />
        <div
          className={`relative z-10 w-full max-w-sm rounded-[2rem] border p-6 shadow-2xl backdrop-blur-2xl sm:p-7 ${
            isLight
              ? "border-slate-200 bg-white/90"
              : "fairy-mirror-glow border-white/15 bg-white/[0.06]"
          }`}
        >
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold tracking-widest">
              <Sparkles
                className={`h-4 w-4 ${isLight ? "text-cyan-600" : "text-amber-200"}`}
              />
              <span className={isGenie ? "fairy-shimmer-text" : ""}>
                SS GEEENIE ADMIN
              </span>
            </div>
            <Link
              href="/"
              className={`rounded-full border px-3 py-1 text-xs font-medium ${
                isLight
                  ? "border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200"
                  : "border-white/15 bg-white/[0.06] text-cyan-100 hover:bg-white/[0.14]"
              }`}
            >
              ← Kiosk
            </Link>
          </div>

          <form onSubmit={handleUnlock} className="flex flex-col gap-4">
            <div
              className={`flex items-center gap-2 text-sm ${
                isLight ? "text-slate-600" : "text-indigo-100/85"
              }`}
            >
              <Lock
                className={`h-4 w-4 ${isLight ? "text-cyan-600" : "text-amber-200"}`}
              />
              <span>Enter Store Admin PIN</span>
            </div>

            <input
              type="password"
              inputMode="numeric"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="PIN (default: 1234)"
              autoFocus
              className={`min-h-12 rounded-2xl border px-4 text-base outline-none ${
                isLight
                  ? "border-slate-300 bg-white text-slate-900 focus:border-cyan-600"
                  : "border-white/15 bg-[#070B26]/80 text-white focus:border-cyan-300"
              }`}
            />

            {authError && (
              <div className="text-xs text-rose-500">{authError}</div>
            )}

            <button
              type="submit"
              disabled={authLoading || !pinInput}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 via-sky-300 to-amber-300 px-5 py-3 text-sm font-bold text-[#070B24] shadow-lg transition hover:brightness-105 disabled:opacity-40"
            >
              {authLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <span>Unlock Admin Panel</span>
              )}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative min-h-dvh ${
        isLight ? "bg-slate-50 text-slate-900" : "bg-[#05081A] text-slate-100"
      }`}
    >
      <FairytaleBackdrop
        showCastle={false}
        themeStyle={uiSettings.themeStyle}
        colorMode={uiSettings.colorMode}
      />
      <header
        className={`sticky top-0 z-20 border-b px-4 py-3 backdrop-blur-2xl sm:px-8 ${
          isLight
            ? "border-slate-200/80 bg-white/85"
            : "border-white/10 bg-[#070B26]/85"
        }`}
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                isLight
                  ? "border-slate-200 bg-slate-100 text-slate-800 hover:bg-slate-200"
                  : "border-white/15 bg-white/[0.06] text-cyan-100 hover:bg-white/[0.14]"
              }`}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Kiosk</span>
            </Link>
            <h1
              className={`text-sm font-bold tracking-wider uppercase sm:text-base ${
                isGenie ? "fairy-shimmer-text" : ""
              }`}
            >
              SS Geeenie Admin
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href="#product-catalog"
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                isLight
                  ? "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                  : "border-white/15 bg-white/[0.06] text-slate-200 hover:bg-white/[0.14]"
              }`}
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>Product Catalog</span>
            </a>
            <a
              href="#theme-modes"
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                isLight
                  ? "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                  : "border-white/15 bg-white/[0.06] text-slate-200 hover:bg-white/[0.14]"
              }`}
            >
              <Wand2 className="h-3.5 w-3.5" />
              <span>Theme &amp; Modes</span>
            </a>
            <div className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-500">
              {activeCount} / {items.length} Active
            </div>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-8">
        {/* SECTION 1: PRODUCT CATALOG (Add Products + Inventory) */}
        <section id="product-catalog" className="grid gap-6 lg:grid-cols-12">
          <div
            className={`rounded-3xl border p-5 shadow-2xl backdrop-blur-2xl lg:col-span-5 ${
              isLight
                ? "border-slate-200 bg-white/90"
                : "border-white/15 bg-white/[0.05]"
            }`}
          >
            <h2
              className={`flex items-center gap-2 text-base font-semibold ${
                isLight ? "text-slate-900" : "text-white"
              }`}
            >
              <Plus className="h-4 w-4 text-amber-400" />
              <span>Add Product</span>
            </h2>

          <form onSubmit={handleAddProduct} className="mt-4 flex flex-col gap-3.5">
            <div>
              <label
                className={`mb-1 block text-xs font-medium ${
                  isLight ? "text-slate-600" : "text-zinc-400"
                }`}
              >
                Product Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Chanderi Silk Kurta Set"
                className={`min-h-11 w-full rounded-xl border px-3 text-sm outline-none focus:border-cyan-400 ${
                  isLight
                    ? "border-slate-300 bg-white text-slate-900"
                    : "border-white/15 bg-zinc-950 text-white"
                }`}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  className={`mb-1 block text-xs font-medium ${
                    isLight ? "text-slate-600" : "text-zinc-400"
                  }`}
                >
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as Garment["category"])
                  }
                  className={`min-h-11 w-full rounded-xl border px-3 text-sm ${
                    isLight
                      ? "border-slate-300 bg-white text-slate-900"
                      : "border-white/15 bg-zinc-950 text-white"
                  }`}
                >
                  <option value="tops">Tops / Kurtas</option>
                  <option value="outerwear">Outerwear / Nehru &amp; Bandhgala</option>
                  <option value="dresses">Dresses / Anarkali &amp; Gown</option>
                  <option value="bottoms">Bottoms / Churidar &amp; Palazzo</option>
                </select>
              </div>
              <div>
                <label
                  className={`mb-1 block text-xs font-medium ${
                    isLight ? "text-slate-600" : "text-zinc-400"
                  }`}
                >
                  Price (INR ₹)
                </label>
                <input
                  type="number"
                  min={0}
                  step="1"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className={`min-h-11 w-full rounded-xl border px-3 text-sm ${
                    isLight
                      ? "border-slate-300 bg-white text-slate-900"
                      : "border-white/15 bg-zinc-950 text-white"
                  }`}
                />
              </div>
            </div>

            <div>
              <label
                className={`mb-1 block text-xs font-medium ${
                  isLight ? "text-slate-600" : "text-zinc-400"
                }`}
              >
                Brand
              </label>
              <input
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className={`min-h-11 w-full rounded-xl border px-3 text-sm ${
                  isLight
                    ? "border-slate-300 bg-white text-slate-900"
                    : "border-white/15 bg-zinc-950 text-white"
                }`}
              />
            </div>

            {/* Available Sizes Multi-Select */}
            <div>
              <label
                className={`mb-1.5 block text-xs font-medium ${
                  isLight ? "text-slate-600" : "text-zinc-400"
                }`}
              >
                Available Sizes
              </label>
              <div className="flex flex-wrap gap-2">
                {SIZE_OPTIONS.map((sz) => {
                  const chosen = selectedSizes.includes(sz);
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => toggleSize(sz)}
                      className={`min-h-9 min-w-11 rounded-xl px-3 text-xs font-semibold transition ${
                        chosen
                          ? isLight
                            ? "bg-slate-900 text-white"
                            : "bg-white text-zinc-950"
                          : isLight
                          ? "border border-slate-300 bg-white text-slate-600 hover:text-slate-900"
                          : "border border-white/15 bg-zinc-950 text-zinc-400 hover:text-white"
                      }`}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Multiple Color Variants */}
            <div
              className={`space-y-2.5 rounded-2xl border p-3.5 ${
                isLight
                  ? "border-slate-200 bg-slate-50"
                  : "border-white/10 bg-zinc-950/60"
              }`}
            >
              <div className="flex items-center justify-between">
                <div
                  className={`flex items-center gap-1.5 text-xs font-semibold ${
                    isLight ? "text-slate-800" : "text-white"
                  }`}
                >
                  <Palette className="h-3.5 w-3.5 text-amber-400" />
                  <span>Available Colors ({variants.length})</span>
                </div>
                <button
                  type="button"
                  onClick={addVariantRow}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold ${
                    isLight
                      ? "bg-slate-200 text-slate-800 hover:bg-slate-300"
                      : "bg-white/10 text-amber-200 hover:bg-white/20"
                  }`}
                >
                  <Plus className="h-3 w-3" />
                  <span>Add Color</span>
                </button>
              </div>

              {variants.map((variant, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col gap-2 rounded-xl border p-2.5 ${
                    isLight
                      ? "border-slate-200 bg-white"
                      : "border-white/10 bg-zinc-900/90"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      aria-label={`Color ${idx + 1} swatch`}
                      value={variant.colorHex}
                      onChange={(e) =>
                        updateVariantField(idx, { colorHex: e.target.value })
                      }
                      className="h-9 w-9 shrink-0 cursor-pointer rounded-lg border border-white/20 bg-transparent p-0.5"
                    />
                    <input
                      type="text"
                      value={variant.colorName}
                      onChange={(e) =>
                        updateVariantField(idx, { colorName: e.target.value })
                      }
                      placeholder={`Color ${idx + 1} name`}
                      className={`min-h-9 min-w-0 flex-1 rounded-lg border px-2.5 text-xs outline-none focus:border-cyan-400 ${
                        isLight
                          ? "border-slate-300 bg-slate-50 text-slate-900"
                          : "border-white/15 bg-zinc-950 text-white"
                      }`}
                    />
                    {variants.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Remove color ${idx + 1}`}
                        onClick={() => removeVariantRow(idx)}
                        className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-rose-400"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <label
                    className={`flex cursor-pointer items-center gap-2.5 rounded-lg border border-dashed px-2.5 py-2 text-xs hover:border-cyan-400/60 ${
                      isLight
                        ? "border-slate-300 bg-slate-50"
                        : "border-white/20 bg-zinc-950/70"
                    }`}
                  >
                    {variant.preview ? (
                      <img
                        src={variant.preview}
                        alt={variant.colorName}
                        className="h-10 w-8 rounded bg-stone-100 object-contain"
                      />
                    ) : (
                      <Upload className="h-4 w-4 shrink-0 text-amber-400" />
                    )}
                    <span
                      className={`truncate text-[11px] ${
                        isLight ? "text-slate-600" : "text-zinc-300"
                      }`}
                    >
                      {variant.file
                        ? variant.file.name
                        : idx === 0
                        ? "Upload primary garment photo *"
                        : "Optional color photo (or auto-tint from primary)"}
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => handleVariantFile(idx, e)}
                      className="hidden"
                    />
                  </label>
                </div>
              ))}
            </div>

            <label
              className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm ${
                isLight
                  ? "border-slate-200 bg-slate-50"
                  : "border-white/10 bg-zinc-950/60"
              }`}
            >
              <span className={isLight ? "text-slate-700" : "text-zinc-200"}>
                Active on Kiosk immediately
              </span>
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="h-4 w-4 accent-emerald-400"
              />
            </label>

            {errorMsg && (
              <div className="rounded-xl border border-rose-400/30 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
                {errorMsg}
              </div>
            )}
            {statusMsg && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3 py-2 text-xs text-emerald-200">
                <Check className="h-3.5 w-3.5 shrink-0" />
                <span>{statusMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-300 via-sky-200 to-amber-200 px-5 py-3 text-sm font-bold text-[#070B24] shadow-[0_8px_24px_rgba(34,211,238,0.28)] transition hover:brightness-105 disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Uploading…</span>
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  <span>Add Product</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right: Active / Inactive Product Inventory */}
        <div
          className={`rounded-3xl border p-5 shadow-2xl backdrop-blur-2xl lg:col-span-7 ${
            isLight
              ? "border-slate-200 bg-white/90"
              : "border-white/15 bg-white/[0.05]"
          }`}
        >
          <div className="mb-4 flex items-center justify-between">
            <h2
              className={`text-base font-semibold ${
                isLight ? "text-slate-900" : "text-white"
              }`}
            >
              Product Catalog ({items.length})
            </h2>
            {loadingList && (
              <Loader2 className="h-4 w-4 animate-spin text-zinc-400" />
            )}
          </div>

          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className={`flex items-center gap-3.5 rounded-2xl border p-3 transition ${
                  item.active
                    ? isLight
                      ? "border-slate-200 bg-slate-50"
                      : "border-white/15 bg-zinc-950/75"
                    : isLight
                    ? "border-slate-200/60 bg-slate-100/60 opacity-60"
                    : "border-white/5 bg-zinc-950/35 opacity-60"
                }`}
              >
                <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-stone-100 p-1">
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="h-full w-full object-contain"
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`truncate text-sm font-semibold ${
                        isLight ? "text-slate-900" : "text-white"
                      }`}
                    >
                      {item.name}
                    </span>
                    {item.isCustom && (
                      <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-semibold text-amber-500">
                        Custom
                      </span>
                    )}
                  </div>
                  <div
                    className={`mt-0.5 text-xs ${
                      isLight ? "text-slate-500" : "text-zinc-400"
                    }`}
                  >
                    {item.brand} • {item.category} •{" "}
                    {formatPrice(item.price, item.currency)} • Sizes:{" "}
                    {item.sizes.join(", ")}
                  </div>
                  {item.variants && item.variants.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      {item.variants.map((v) => (
                        <span
                          key={v.id}
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] ${
                            isLight
                              ? "border-slate-200 bg-white text-slate-700"
                              : "border-white/10 bg-zinc-900 text-zinc-300"
                          }`}
                        >
                          <span
                            className="h-2.5 w-2.5 rounded-full border border-white/30"
                            style={{ backgroundColor: v.colorHex }}
                          />
                          <span>{v.colorName}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleProductActive(item)}
                    className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      item.active
                        ? "bg-emerald-500/20 text-emerald-500 ring-1 ring-emerald-400/40 hover:bg-emerald-500/30"
                        : isLight
                        ? "bg-slate-200 text-slate-600 hover:bg-slate-300"
                        : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-zinc-200"
                    }`}
                  >
                    {item.active ? (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        <span>Active</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        <span>Hidden</span>
                      </>
                    )}
                  </button>

                  {item.isCustom && (
                    <button
                      type="button"
                      aria-label={`Delete ${item.name}`}
                      onClick={() => handleDelete(item)}
                      className="rounded-full border border-rose-400/25 bg-rose-500/10 p-2 text-rose-400 hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
        </section>

        {/* SECTION 2: THEME, DARK/LIGHT & KIOSK/MOBILE MODE */}
        <section
          id="theme-modes"
          className={`rounded-3xl border p-5 shadow-2xl backdrop-blur-2xl sm:p-6 ${
            isLight
              ? "border-slate-200 bg-white/90"
              : "border-white/15 bg-white/[0.05]"
          }`}
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2
                className={`text-base font-semibold sm:text-lg ${
                  isLight ? "text-slate-900" : "text-white"
                }`}
              >
                Theme, Color Mode &amp; Camera Device Mode
              </h2>
              <p
                className={`text-xs ${
                  isLight ? "text-slate-500" : "text-zinc-400"
                }`}
              >
                Changes apply immediately to all live shopper screens.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {savingSetting && (
                <span className="inline-flex items-center gap-1.5 text-xs text-cyan-400">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Saving…</span>
                </span>
              )}
              {settingMsg && !savingSetting && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-500">
                  <Check className="h-3.5 w-3.5" />
                  <span>{settingMsg}</span>
                </span>
              )}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {/* 1. Theme: Normal vs Genie */}
            <div
              className={`rounded-2xl border p-4 ${
                isLight
                  ? "border-slate-200 bg-slate-50"
                  : "border-white/10 bg-[#070B26]/70"
              }`}
            >
              <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-500">
                <Wand2 className="h-4 w-4" />
                <span>Theme Style</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleUpdateSetting({ themeStyle: "genie" })}
                  className={`flex flex-col items-center gap-1.5 rounded-xl border p-3 text-xs font-semibold transition ${
                    uiSettings.themeStyle === "genie"
                      ? "border-cyan-400 bg-cyan-400/20 text-cyan-400 ring-1 ring-cyan-400/50"
                      : isLight
                      ? "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                      : "border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.08]"
                  }`}
                >
                  <Wand2 className="h-5 w-5" />
                  <span>Genie Theme</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleUpdateSetting({ themeStyle: "normal" })}
                  className={`flex flex-col items-center gap-1.5 rounded-xl border p-3 text-xs font-semibold transition ${
                    uiSettings.themeStyle === "normal"
                      ? "border-cyan-400 bg-cyan-400/20 text-cyan-400 ring-1 ring-cyan-400/50"
                      : isLight
                      ? "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                      : "border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.08]"
                  }`}
                >
                  <Sparkles className="h-5 w-5" />
                  <span>Normal Theme</span>
                </button>
              </div>
            </div>

            {/* 2. Color Mode: Dark vs Light */}
            <div
              className={`rounded-2xl border p-4 ${
                isLight
                  ? "border-slate-200 bg-slate-50"
                  : "border-white/10 bg-[#070B26]/70"
              }`}
            >
              <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-500">
                <Sun className="h-4 w-4" />
                <span>Appearance</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleUpdateSetting({ colorMode: "dark" })}
                  className={`flex flex-col items-center gap-1.5 rounded-xl border p-3 text-xs font-semibold transition ${
                    uiSettings.colorMode === "dark"
                      ? "border-cyan-400 bg-cyan-400/20 text-cyan-400 ring-1 ring-cyan-400/50"
                      : isLight
                      ? "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                      : "border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.08]"
                  }`}
                >
                  <Moon className="h-5 w-5" />
                  <span>Dark Mode</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleUpdateSetting({ colorMode: "light" })}
                  className={`flex flex-col items-center gap-1.5 rounded-xl border p-3 text-xs font-semibold transition ${
                    uiSettings.colorMode === "light"
                      ? "border-cyan-500 bg-cyan-500/15 text-cyan-600 ring-1 ring-cyan-500/40"
                      : isLight
                      ? "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                      : "border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.08]"
                  }`}
                >
                  <Sun className="h-5 w-5" />
                  <span>Light Mode</span>
                </button>
              </div>
            </div>

            {/* 3. Device Mode: Kiosk vs Mobile Mode (Use Mobile Camera) */}
            <div
              className={`rounded-2xl border p-4 ${
                isLight
                  ? "border-slate-200 bg-slate-50"
                  : "border-white/10 bg-[#070B26]/70"
              }`}
            >
              <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-500">
                <Smartphone className="h-4 w-4" />
                <span>Device &amp; Camera Mode</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleUpdateSetting({ deviceMode: "kiosk" })}
                  className={`flex flex-col items-center gap-1.5 rounded-xl border p-3 text-xs font-semibold transition ${
                    uiSettings.deviceMode === "kiosk"
                      ? "border-emerald-400 bg-emerald-400/20 text-emerald-400 ring-1 ring-emerald-400/50"
                      : isLight
                      ? "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                      : "border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.08]"
                  }`}
                >
                  <Monitor className="h-5 w-5" />
                  <span>Kiosk Mode</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleUpdateSetting({ deviceMode: "mobile" })}
                  className={`flex flex-col items-center gap-1.5 rounded-xl border p-3 text-xs font-semibold transition ${
                    uiSettings.deviceMode === "mobile"
                      ? "border-emerald-500 bg-emerald-500/20 text-emerald-500 ring-1 ring-emerald-500/40"
                      : isLight
                      ? "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                      : "border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.08]"
                  }`}
                >
                  <Smartphone className="h-5 w-5" />
                  <span>Mobile Mode</span>
                </button>
              </div>
              <p
                className={`mt-2 text-[11px] ${
                  isLight ? "text-slate-500" : "text-zinc-400"
                }`}
              >
                {uiSettings.deviceMode === "mobile"
                  ? "Mobile Camera active: supports front/rear camera switch and native mobile capture."
                  : "Kiosk Mirror active: portrait mirror with hands-free pose auto-capture."}
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
