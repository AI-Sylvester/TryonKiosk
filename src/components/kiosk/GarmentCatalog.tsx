"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { Camera, Sparkles, Tag } from "lucide-react";
import { GARMENT_CATALOG } from "@/lib/catalog";
import type { Garment, GarmentCategory } from "@/lib/types";

interface GarmentCatalogProps {
  capturedPhotoSrc: string;
  activeProviderLabel: string;
  onSelectGarment: (garment: Garment) => void;
  onRetakePhoto: () => void;
}

const CATEGORIES: Array<{ id: GarmentCategory; label: string }> = [
  { id: "all", label: "All Pieces" },
  { id: "outerwear", label: "Outerwear" },
  { id: "tops", label: "Knitwear & Tops" },
  { id: "dresses", label: "Dresses" },
];

export function GarmentCatalog({
  capturedPhotoSrc,
  activeProviderLabel,
  onSelectGarment,
  onRetakePhoto,
}: GarmentCatalogProps) {
  const [category, setCategory] = useState<GarmentCategory>("all");

  const filtered = useMemo(() => {
    if (category === "all") return GARMENT_CATALOG;
    return GARMENT_CATALOG.filter((item) => item.category === category);
  }, [category]);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-5 py-5 sm:px-8 sm:py-6">
      {/* Top Bar: Active User Portrait + Category Filters */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-white/10 bg-zinc-900/75 p-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3.5">
          <div className="relative h-16 w-12 overflow-hidden rounded-xl border border-white/15 bg-zinc-800">
            <img
              src={capturedPhotoSrc}
              alt="Your portrait"
              className="h-full w-full object-cover"
            />
          </div>
          <div>
            <div className="text-sm font-semibold text-white">
              Select a piece to try on
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
              <span>Engine: {activeProviderLabel}</span>
              <span>•</span>
              <button
                type="button"
                onClick={onRetakePhoto}
                className="inline-flex items-center gap-1 text-amber-300 hover:underline"
              >
                <Camera className="h-3 w-3" />
                <span>Retake Portrait</span>
              </button>
            </div>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`min-h-10 rounded-full px-4 py-2 text-xs font-semibold transition ${
                category === cat.id
                  ? "bg-white text-zinc-950"
                  : "border border-white/10 bg-zinc-950/60 text-zinc-300 hover:bg-white/10"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Garment Grid */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {filtered.map((garment) => (
          <div
            key={garment.id}
            className="group flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-zinc-900/80 transition hover:border-amber-200/40"
          >
            <div className="relative aspect-[3/4] bg-stone-100 p-4">
              <Image
                src={garment.imageUrl}
                alt={garment.name}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 280px"
                className="object-contain p-3 transition duration-300 group-hover:scale-[1.03]"
              />
              {garment.badge && (
                <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-zinc-950/85 px-3 py-1 text-[11px] font-semibold text-amber-200">
                  <Tag className="h-3 w-3" />
                  <span>{garment.badge}</span>
                </span>
              )}
            </div>

            <div className="flex flex-1 flex-col justify-between gap-4 p-4">
              <div>
                <div className="flex items-center justify-between text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                  <span>{garment.brand}</span>
                  <span>${garment.price}</span>
                </div>
                <h3 className="mt-1 text-base font-semibold text-white">
                  {garment.name}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs text-zinc-400">
                  {garment.color} • Sizes {garment.sizes.join(", ")}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onSelectGarment(garment)}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-amber-100 active:scale-[0.99]"
              >
                <Sparkles className="h-4 w-4" />
                <span>Try This On</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
