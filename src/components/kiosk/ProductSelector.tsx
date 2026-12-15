"use client";

import { useState } from "react";
import Image from "next/image";
import { Camera, Sparkles } from "lucide-react";
import { formatPrice } from "@/lib/catalog";
import type { Garment, GarmentVariant } from "@/lib/types";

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
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-5 px-4 pt-18 pb-6 sm:px-8 sm:pt-20">
      {/* Warm Guiding Header */}
      <div className="text-center">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/25 bg-amber-400/10 px-3.5 py-1 text-xs font-semibold text-amber-200">
          <Sparkles className="h-3.5 w-3.5" />
          <span>
            {hasCapturedPhoto
              ? "Pick another outfit to try on your photo"
              : "Step 1 • Pick an outfit & color you'd love to try"}
          </span>
        </div>
        <h2 className="mt-2.5 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
          Choose Your Look
        </h2>
        <p className="mt-1 text-xs text-zinc-400 sm:text-sm">
          Pick a color and tap <span className="font-semibold text-white">Try</span>{" "}
          to open the mirror
        </p>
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
              className="flex flex-col overflow-hidden rounded-3xl border border-white/15 bg-zinc-900/85 shadow-xl transition hover:border-amber-300/50"
            >
              <div className="relative aspect-[3/4] w-full bg-stone-100">
                <Image
                  src={displayImage}
                  alt={garment.name}
                  fill
                  unoptimized={displayImage.startsWith("/api/")}
                  sizes="(max-width: 640px) 46vw, 240px"
                  className="object-contain p-3"
                />
                {garment.badge && (
                  <span className="absolute top-2.5 left-2.5 rounded-full bg-zinc-950/80 px-2.5 py-1 text-[10px] font-semibold text-amber-200 backdrop-blur-sm">
                    {garment.badge}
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
                    <span className="text-zinc-400">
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
                                ? "scale-110 border-white ring-2 ring-amber-300/80"
                                : "border-white/30 opacity-80 hover:opacity-100"
                            }`}
                            style={{ backgroundColor: v.colorHex }}
                          />
                        );
                      })}
                      <span className="ml-1 truncate text-[10px] text-zinc-400">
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
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-sm font-semibold text-zinc-950 shadow transition hover:bg-amber-100 active:scale-[0.98]"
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
