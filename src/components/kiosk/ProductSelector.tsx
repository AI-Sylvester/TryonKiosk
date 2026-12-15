"use client";

import { useState } from "react";
import Image from "next/image";
import { Sparkles, Wand2 } from "lucide-react";
import { formatPrice } from "@/lib/catalog";
import type { Garment, GarmentVariant } from "@/lib/types";
import { BottomMagicLamp, FloatingGenieSprite } from "./GenieCompanions";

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
    <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-between gap-6 px-4 pt-18 pb-7 sm:px-8 sm:pt-20">
      {/* Modern Frosted Magic Hero Banner with Holographic Wardrobe Genie */}
      <div className="relative overflow-hidden rounded-[2rem] border border-white/15 bg-gradient-to-br from-white/[0.08] via-[#10184B]/80 to-violet-950/50 px-5 py-4 shadow-[0_20px_70px_rgba(3,7,28,0.65)] backdrop-blur-2xl sm:px-8 sm:py-5">
        <div className="pointer-events-none absolute -top-20 -right-12 h-60 w-60 rounded-full bg-cyan-400/18 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-12 h-56 w-56 rounded-full bg-amber-300/10 blur-3xl" />

        <div className="relative flex flex-col items-center justify-between gap-4 md:flex-row md:gap-8">
          <div className="flex-1 text-center md:text-left">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-cyan-300/30 bg-cyan-400/10 px-3.5 py-1 text-[11px] font-semibold tracking-wide text-cyan-100 uppercase backdrop-blur-md">
              <Wand2 className="h-3.5 w-3.5 text-amber-200" />
              <span>
                {hasCapturedPhoto
                  ? "Instant Outfit & Color Wish"
                  : "Genie Magic Wardrobe"}
              </span>
            </div>

            <h2 className="fairy-shimmer-text mt-2.5 text-2xl font-bold tracking-tight sm:text-4xl">
              {hasCapturedPhoto ? "Switch Your Look" : "Make Your Fashion Wish"}
            </h2>

            <p className="mt-1.5 max-w-lg text-xs leading-relaxed text-indigo-100/80 sm:text-sm">
              Choose an outfit and shade below, then tap{" "}
              <span className="font-semibold text-white">Try</span> to step into
              your magic mirror.
            </p>
          </div>

          <div className="shrink-0">
            <FloatingGenieSprite pose="catalog" size="md" />
          </div>
        </div>
      </div>

      {/* Aligned Boutique Glass Product Grid */}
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
              className="group flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-white/15 bg-white/[0.05] p-2.5 shadow-[0_14px_40px_rgba(3,7,28,0.55)] backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-cyan-300/50 hover:bg-white/[0.08] hover:shadow-[0_18px_45px_rgba(34,211,238,0.2)]"
            >
              {/* Soft Studio Showcase Inset */}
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

              {/* Strictly Aligned Card Content */}
              <div className="flex flex-1 flex-col justify-between px-1.5 pt-3 pb-1">
                <div>
                  <h3 className="truncate text-sm font-semibold tracking-tight text-white sm:text-[15px]">
                    {garment.name}
                  </h3>

                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-amber-200 tabular-nums">
                      {formatPrice(garment.price, garment.currency)}
                    </span>
                    <span className="rounded-md bg-white/[0.08] px-2 py-0.5 text-[10px] font-medium text-cyan-100/85">
                      {garment.sizes.join(" · ")}
                    </span>
                  </div>

                  {/* Color Swatches with Dedicated Caption Row */}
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
                                    ? "scale-110 border-white ring-2 ring-cyan-300 ring-offset-2 ring-offset-[#0D133D]"
                                    : "border-white/35 opacity-80 hover:opacity-100"
                                }`}
                                style={{ backgroundColor: v.colorHex }}
                              />
                            );
                          })}
                        </div>
                        <div className="mt-1.5 truncate text-[11px] font-medium text-cyan-200/85">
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
                  className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-300 via-sky-200 to-amber-200 px-4 py-2.5 text-sm font-bold text-[#070B24] shadow-[0_6px_22px_rgba(34,211,238,0.28)] transition hover:brightness-105 active:scale-[0.98]"
                >
                  <Wand2 className="h-4 w-4" />
                  <span>Try</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Magic Lamp Anchor */}
      <div className="flex justify-center pt-1">
        <BottomMagicLamp size="md" label="Rub the lamp • tap Try on any outfit" />
      </div>
    </div>
  );
}
