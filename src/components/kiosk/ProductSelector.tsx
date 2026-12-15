"use client";

import { useState } from "react";
import Image from "next/image";
import { Camera, Crown, Sparkles } from "lucide-react";
import { formatPrice } from "@/lib/catalog";
import type { Garment, GarmentVariant } from "@/lib/types";
import { PrinceCompanion, PrincessCompanion } from "./RoyalCompanions";

interface ProductSelectorProps {
  catalog: Garment[];
  hasCapturedPhoto: boolean;
  onTryProduct: (
    garment: Garment,
    variant?: GarmentVariant | null,
    size?: string
  ) => void;
}

export function ProductSelector({
  catalog,
  hasCapturedPhoto,
  onTryProduct,
}: ProductSelectorProps) {
  const [selectedVariantByProduct, setSelectedVariantByProduct] = useState<
    Record<string, string>
  >({});

  return (
    <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col gap-5 px-4 pt-18 pb-8 sm:px-8 sm:pt-20">
      {/* Enchanted Princess & Prince Royal Wardrobe Header */}
      <div className="flex items-center justify-center gap-3 sm:gap-6">
        <div className="hidden sm:block">
          <PrincessCompanion size="sm" speech="Pick a gown or kurta!" />
        </div>

        <div className="text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-sky-200/30 bg-[#121D52]/80 px-3.5 py-1 text-xs font-semibold text-sky-100 shadow backdrop-blur-md">
            <Crown className="h-3.5 w-3.5 text-amber-200" />
            <span>
              {hasCapturedPhoto
                ? "Pick another royal outfit to try on your photo"
                : "Royal Wardrobe • Pick a color & tap Try"}
            </span>
          </div>
          <h2 className="fairy-shimmer-text mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
            Choose Your Royal Look
          </h2>
          <p className="mt-1 text-xs text-indigo-200/80 sm:text-sm">
            Princess &amp; Prince curated outfits — tap{" "}
            <span className="font-semibold text-sky-100">Try</span> for the
            magic mirror
          </p>
        </div>

        <div className="hidden sm:block">
          <PrinceCompanion size="sm" speech="Tap Try to dazzle!" />
        </div>
      </div>

      {/* Compact Mobile Cartoon Companions */}
      <div className="flex items-center justify-center gap-6 sm:hidden">
        <PrincessCompanion size="sm" />
        <Sparkles className="h-4 w-4 text-amber-200" />
        <PrinceCompanion size="sm" />
      </div>

      {/* Visual Product Grid with Color Swatches + 'Try' Button */}
      <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
        {catalog.map((garment) => {
          const variants = garment.variants ?? [];
          const activeVariantId =
            selectedVariantByProduct[garment.id] ?? variants[0]?.id;
          const activeVariant =
            variants.find((v) => v.id === activeVariantId) ?? variants[0] ?? null;
          const displayImage = activeVariant?.imageUrl ?? garment.imageUrl;

          return (
            <div
              key={garment.id}
              className="group flex flex-col overflow-hidden rounded-3xl border border-sky-200/20 bg-[#0F1744]/85 shadow-xl backdrop-blur-md transition hover:border-sky-300/60 hover:shadow-[0_0_26px_rgba(125,211,252,0.22)]"
            >
              <div className="relative aspect-[3/4] w-full bg-gradient-to-b from-sky-50 via-stone-100 to-indigo-50">
                <Image
                  src={displayImage}
                  alt={garment.name}
                  fill
                  unoptimized={displayImage.startsWith("/api/")}
                  sizes="(max-width: 640px) 46vw, 240px"
                  className="object-contain p-3 transition duration-300 group-hover:scale-[1.03]"
                />
                {garment.badge && (
                  <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full border border-amber-200/35 bg-[#0A1136]/85 px-2.5 py-1 text-[10px] font-semibold text-amber-200 backdrop-blur-sm">
                    <Sparkles className="h-2.5 w-2.5 text-sky-200" />
                    <span>{garment.badge}</span>
                  </span>
                )}
              </div>

              <div className="flex flex-1 flex-col justify-between gap-2.5 p-3.5">
                <div>
                  <h3 className="line-clamp-1 text-sm font-semibold text-white">
                    {garment.name}
                  </h3>
                  <div className="mt-0.5 flex items-center justify-between text-xs">
                    <span className="font-semibold text-amber-200">
                      {formatPrice(garment.price, garment.currency)}
                    </span>
                    <span className="text-sky-200/75">
                      {garment.sizes.join(" ")}
                    </span>
                  </div>

                  {/* Color Swatches */}
                  {variants.length > 0 && (
                    <div className="mt-2 flex items-center gap-1.5">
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
                                ? "scale-110 border-white ring-2 ring-sky-300"
                                : "border-white/30 opacity-80 hover:opacity-100"
                            }`}
                            style={{ backgroundColor: v.colorHex }}
                          />
                        );
                      })}
                      <span className="ml-1 truncate text-[10px] text-indigo-200/80">
                        {activeVariant?.colorName}
                      </span>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onTryProduct(garment, activeVariant, garment.sizes[0])
                  }
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-200 via-indigo-100 to-amber-200 px-4 py-2.5 text-sm font-bold text-[#090F2E] shadow transition hover:brightness-105 active:scale-[0.98]"
                >
                  <Camera className="h-4 w-4" />
                  <span>Try</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
