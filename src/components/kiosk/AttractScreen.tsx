"use client";

import Image from "next/image";
import { Camera, Sparkles } from "lucide-react";
import { SAMPLE_MODELS } from "@/lib/catalog";
import type { Garment } from "@/lib/types";

interface AttractScreenProps {
  catalog: Garment[];
  onStart: (preselectedGarment?: Garment) => void;
}

export function AttractScreen({ catalog, onStart }: AttractScreenProps) {
  const model = SAMPLE_MODELS[0];
  const featured = catalog.slice(0, 4);

  return (
    <div className="relative flex flex-1 items-center justify-center overflow-hidden px-4 py-5 sm:px-8">
      {/* Subtle studio ambient glow */}
      <div className="pointer-events-none absolute -top-24 left-1/3 h-80 w-80 rounded-full bg-amber-300/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 right-1/4 h-80 w-80 rounded-full bg-emerald-400/10 blur-3xl" />

      <div className="mx-auto grid w-full max-w-6xl items-center gap-6 lg:grid-cols-12">
        {/* Visual Hero Poster */}
        <div className="flex flex-col items-center gap-6 text-center lg:col-span-6 lg:items-start lg:text-left">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1 text-xs font-semibold tracking-widest text-amber-200 uppercase">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Virtual Fitting Mirror</span>
          </div>

          <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-6xl lg:leading-[1.04]">
            Try any look in seconds.
          </h1>

          {/* Single Primary Touch CTA */}
          <button
            type="button"
            onClick={() => onStart()}
            className="inline-flex min-h-16 w-full max-w-sm items-center justify-center gap-3 rounded-2xl bg-white px-8 py-4 text-lg font-semibold text-zinc-950 shadow-xl shadow-white/10 transition hover:bg-amber-100 active:scale-[0.98]"
          >
            <Camera className="h-5 w-5" />
            <span>Tap to Try On</span>
          </button>

          {/* 1-Tap Garment Visual Strip (opens mirror with item selected) */}
          <div className="grid w-full max-w-md grid-cols-4 gap-2.5 pt-2">
            {featured.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onStart(item)}
                title={`Try ${item.name}`}
                className="group relative aspect-[3/4] overflow-hidden rounded-2xl border border-white/15 bg-stone-100 transition hover:border-amber-300"
              >
                <Image
                  src={item.imageUrl}
                  alt={item.name}
                  fill
                  unoptimized={item.imageUrl.startsWith("/api/")}
                  sizes="110px"
                  className="object-contain p-1.5 transition group-hover:scale-105"
                />
              </button>
            ))}
          </div>
        </div>

        {/* Large Visual Showcase */}
        <div className="lg:col-span-6">
          <div className="relative mx-auto aspect-[3/4] w-full max-w-[380px] overflow-hidden rounded-3xl border border-white/15 bg-zinc-900 shadow-2xl sm:max-w-[420px]">
            <Image
              src={model.imageUrl}
              alt={model.label}
              fill
              sizes="(max-width: 1024px) 90vw, 420px"
              className="object-cover"
              priority
            />
            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-zinc-950/90 via-zinc-950/40 to-transparent p-5">
              <span className="text-sm font-semibold text-white">
                {catalog.length} Styles Ready
              </span>
              <span className="rounded-full bg-emerald-400/20 px-3 py-1 text-xs font-semibold text-emerald-200 ring-1 ring-emerald-400/40">
                Live Mirror
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
