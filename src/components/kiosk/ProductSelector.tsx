"use client";

import Image from "next/image";
import { Camera, Sparkles } from "lucide-react";
import { formatPrice } from "@/lib/catalog";
import type { Garment } from "@/lib/types";

interface ProductSelectorProps {
  catalog: Garment[];
  hasCapturedPhoto: boolean;
  onTryProduct: (garment: Garment) => void;
}

export function ProductSelector({
  catalog,
  hasCapturedPhoto,
  onTryProduct,
}: ProductSelectorProps) {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-5 px-4 pt-18 pb-6 sm:px-8 sm:pt-20">
      {/* Warm Guiding Header */}
      <div className="text-center">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/25 bg-amber-400/10 px-3.5 py-1 text-xs font-semibold text-amber-200">
          <Sparkles className="h-3.5 w-3.5" />
          <span>
            {hasCapturedPhoto
              ? "Pick another outfit to try on your photo"
              : "Step 1 • Pick an outfit you'd love to try"}
          </span>
        </div>
        <h2 className="mt-2.5 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
          Choose Your Look
        </h2>
        <p className="mt-1 text-xs text-zinc-400 sm:text-sm">
          Tap <span className="font-semibold text-white">Try</span> on any piece
          below to open the mirror
        </p>
      </div>

      {/* Visual Product Grid with Prominent 'Try' Button */}
      <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
        {catalog.map((garment) => (
          <div
            key={garment.id}
            className="flex flex-col overflow-hidden rounded-3xl border border-white/15 bg-zinc-900/85 shadow-xl transition hover:border-amber-300/50"
          >
            <div className="relative aspect-[3/4] w-full bg-stone-100">
              <Image
                src={garment.imageUrl}
                alt={garment.name}
                fill
                unoptimized={garment.imageUrl.startsWith("/api/")}
                sizes="(max-width: 640px) 46vw, 240px"
                className="object-contain p-3"
              />
              {garment.badge && (
                <span className="absolute top-2.5 left-2.5 rounded-full bg-zinc-950/80 px-2.5 py-1 text-[10px] font-semibold text-amber-200 backdrop-blur-sm">
                  {garment.badge}
                </span>
              )}
            </div>

            <div className="flex flex-1 flex-col justify-between gap-3 p-3.5">
              <div>
                <h3 className="line-clamp-1 text-sm font-semibold text-white">
                  {garment.name}
                </h3>
                <div className="mt-0.5 text-sm font-semibold text-amber-200">
                  {formatPrice(garment.price, garment.currency)}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onTryProduct(garment)}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-sm font-semibold text-zinc-950 shadow transition hover:bg-amber-100 active:scale-[0.98]"
              >
                <Camera className="h-4 w-4" />
                <span>Try</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
