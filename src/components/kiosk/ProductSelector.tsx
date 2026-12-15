"use client";

import { useState } from "react";
import Image from "next/image";
import { Camera, Palette, QrCode, Sparkles, Wand2 } from "lucide-react";
import { formatPrice } from "@/lib/catalog";
import type {
  ColorMode,
  DeviceMode,
  Garment,
  GarmentVariant,
  ThemeStyle,
} from "@/lib/types";
import { BottomMagicLamp, FloatingGenieSprite } from "./GenieCompanions";

interface ProductSelectorProps {
  catalog: Garment[];
  hasCapturedPhoto: boolean;
  themeStyle: ThemeStyle;
  colorMode: ColorMode;
  deviceMode: DeviceMode;
  onTryProduct: (
    garment: Garment,
    variant?: GarmentVariant | null,
    size?: string
  ) => void;
}

export function ProductSelector({
  catalog,
  hasCapturedPhoto,
  themeStyle,
  colorMode,
  deviceMode,
  onTryProduct,
}: ProductSelectorProps) {
  const [selectedVariantByProduct, setSelectedVariantByProduct] = useState<
    Record<string, string>
  >({});

  const isGenie = themeStyle === "genie";
  const isLight = colorMode === "light";

  const highlights = [
    {
      icon: Camera,
      label:
        deviceMode === "mobile"
          ? "Live Mobile Camera"
          : "Instant AI Magic Mirror",
    },
    {
      icon: Palette,
      label: "Switch Colors Live",
    },
    {
      icon: QrCode,
      label: "Save Look via QR",
    },
  ];

  return (
    <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-between gap-6 px-4 pt-18 pb-7 sm:px-8 sm:pt-20">
      {/* Attractive Welcome & Interactive Try-On Home Hero */}
      <div
        className={`relative overflow-hidden rounded-[2rem] border px-5 py-5 shadow-xl backdrop-blur-2xl sm:px-8 sm:py-6 ${
          isLight
            ? "border-slate-200/90 bg-white/85 text-slate-900"
            : isGenie
            ? "border-white/15 bg-gradient-to-br from-white/[0.08] via-[#10184B]/80 to-violet-950/50 text-white"
            : "border-white/15 bg-zinc-900/85 text-white"
        }`}
      >
        <div
          className={`relative flex flex-col items-center justify-between gap-5 ${
            isGenie ? "md:flex-row md:gap-8" : "text-center"
          }`}
        >
          <div
            className={
              isGenie ? "flex-1 text-center md:text-left" : "w-full text-center"
            }
          >
            <div
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-[11px] font-semibold tracking-wide uppercase backdrop-blur-md ${
                isLight
                  ? "border-cyan-600/25 bg-cyan-500/10 text-cyan-800"
                  : "border-cyan-300/30 bg-cyan-400/10 text-cyan-100"
              }`}
            >
              {isGenie ? (
                <Wand2 className="h-3.5 w-3.5 text-amber-400" />
              ) : (
                <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              )}
              <span>
                {hasCapturedPhoto
                  ? "Your Photo Is Ready • Pick Another Look"
                  : isGenie
                  ? "SS Geeenie • AI Virtual Fitting Mirror"
                  : "SS Geeenie • Virtual Fitting Room"}
              </span>
            </div>

            <h1
              className={`mt-2.5 text-2xl font-bold tracking-tight sm:text-4xl ${
                isGenie && !isLight
                  ? "fairy-shimmer-text"
                  : isLight
                  ? "text-slate-900"
                  : "text-white"
              }`}
            >
              {hasCapturedPhoto
                ? "Try Another Outfit Instantly"
                : isGenie
                ? "Step In. Make Your Style Wish."
                : "See Yourself in Any Outfit"}
            </h1>

            <p
              className={`mt-1.5 text-xs leading-relaxed sm:text-sm ${
                isGenie ? "max-w-xl" : "mx-auto max-w-xl"
              } ${isLight ? "text-slate-600" : "text-indigo-100/85"}`}
            >
              Pick your favorite outfit and shade below, tap{" "}
              <span className="font-semibold">Try</span>, and watch{" "}
              <span className="font-semibold">SS Geeenie</span> drape it on you
              in seconds — no changing room needed.
            </p>

            {/* 3 Scannable Experience Highlights */}
            <div
              className={`mt-4 flex flex-wrap items-center gap-2 ${
                isGenie ? "justify-center md:justify-start" : "justify-center"
              }`}
            >
              {highlights.map((item) => {
                const Icon = item.icon;
                return (
                  <span
                    key={item.label}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium ${
                      isLight
                        ? "border-slate-200 bg-slate-50 text-slate-700"
                        : "border-white/15 bg-white/[0.07] text-cyan-100/90"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 text-amber-400" />
                    <span>{item.label}</span>
                  </span>
                );
              })}
            </div>
          </div>

          {isGenie && (
            <div className="shrink-0">
              <FloatingGenieSprite pose="catalog" size="md" />
            </div>
          )}
        </div>
      </div>

      {/* Aligned Boutique Product Grid */}
      <div className="grid grid-cols-2 items-stretch gap-3.5 sm:gap-5 lg:grid-cols-4">
        {catalog.map((garment) => {
          const variants = garment.variants ?? [];
          const activeVariantId =
            selectedVariantByProduct[garment.id] ?? variants[0]?.id;
          const activeVariant =
            variants.find((v) => v.id === activeVariantId) ??
            variants[0] ??
            null;
          const displayImage = activeVariant?.imageUrl ?? garment.imageUrl;

          return (
            <div
              key={garment.id}
              className={`group flex h-full flex-col overflow-hidden rounded-[1.75rem] border p-2.5 shadow-xl backdrop-blur-xl transition duration-300 hover:-translate-y-1 ${
                isLight
                  ? "border-slate-200/90 bg-white/90 text-slate-900 hover:border-cyan-500/50"
                  : isGenie
                  ? "border-white/15 bg-white/[0.05] text-white hover:border-cyan-300/50 hover:bg-white/[0.08]"
                  : "border-white/15 bg-zinc-900/85 text-white hover:border-amber-300/50"
              }`}
            >
              <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-gradient-to-b from-[#F8FAFC] via-[#EEF3FA] to-[#E2EAF7] shadow-inner">
                <Image
                  src={displayImage}
                  alt={garment.name}
                  fill
                  unoptimized={displayImage.startsWith("/api/")}
                  sizes="(max-width: 640px) 46vw, 240px"
                  className="object-contain p-3 transition duration-300 group-hover:scale-[1.04]"
                />
                {garment.badge && (
                  <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-[#090F2E]/85 px-2.5 py-1 text-[10px] font-semibold text-amber-200 ring-1 ring-amber-200/30 backdrop-blur-md">
                    <Sparkles className="h-2.5 w-2.5 text-cyan-200" />
                    <span>{garment.badge}</span>
                  </span>
                )}
              </div>

              <div className="flex flex-1 flex-col justify-between px-1.5 pt-3 pb-1">
                <div>
                  <h3 className="truncate text-sm font-semibold tracking-tight sm:text-[15px]">
                    {garment.name}
                  </h3>

                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span
                      className={`text-sm font-bold tabular-nums ${
                        isLight ? "text-amber-700" : "text-amber-200"
                      }`}
                    >
                      {formatPrice(garment.price, garment.currency)}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-medium ${
                        isLight
                          ? "bg-slate-100 text-slate-600"
                          : "bg-white/[0.08] text-cyan-100/85"
                      }`}
                    >
                      {garment.sizes.join(" · ")}
                    </span>
                  </div>

                  {/* Color Swatches */}
                  <div className="mt-3 min-h-[44px]">
                    {variants.length > 0 && (
                      <>
                        <div className="flex flex-wrap items-center gap-2">
                          {variants.map((v) => {
                            const selected = v.id === activeVariant?.id;
                            return (
                              <button
                                key={v.id}
                                type="button"
                                title={v.colorName}
                                aria-label={`Select color ${v.colorName}`}
                                onClick={() =>
                                  setSelectedVariantByProduct((prev) => ({
                                    ...prev,
                                    [garment.id]: v.id,
                                  }))
                                }
                                className={`h-5 w-5 rounded-full border transition ${
                                  selected
                                    ? `scale-110 ring-2 ring-cyan-400 ring-offset-2 ${
                                        isLight
                                          ? "border-slate-900 ring-offset-white"
                                          : "border-white ring-offset-[#0D133D]"
                                      }`
                                    : "border-slate-400/50 opacity-85 hover:opacity-100"
                                }`}
                                style={{ backgroundColor: v.colorHex }}
                              />
                            );
                          })}
                        </div>
                        <div
                          className={`mt-1.5 truncate text-[11px] font-medium ${
                            isLight ? "text-slate-600" : "text-cyan-200/85"
                          }`}
                        >
                          {activeVariant?.colorName}
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onTryProduct(garment, activeVariant, garment.sizes[0])
                  }
                  className={`mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold shadow transition hover:brightness-105 active:scale-[0.98] ${
                    isGenie
                      ? "bg-gradient-to-r from-cyan-300 via-sky-200 to-amber-200 text-[#070B24]"
                      : isLight
                      ? "bg-slate-900 text-white"
                      : "bg-white text-zinc-950"
                  }`}
                >
                  {isGenie ? (
                    <Wand2 className="h-4 w-4" />
                  ) : (
                    <Camera className="h-4 w-4" />
                  )}
                  <span>Try</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Magic Lamp Anchor (Genie Theme only) */}
      {isGenie && (
        <div className="flex justify-center pt-1">
          <BottomMagicLamp
            size="md"
            label="Rub the lamp • tap Try on any outfit"
          />
        </div>
      )}
    </div>
  );
}
