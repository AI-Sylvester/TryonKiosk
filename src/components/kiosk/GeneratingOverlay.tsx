"use client";

import Image from "next/image";
import { Loader2, Sparkles } from "lucide-react";
import type { Garment } from "@/lib/types";

interface GeneratingOverlayProps {
  photoSrc: string;
  garment: Garment;
}

export function GeneratingOverlay({ photoSrc, garment }: GeneratingOverlayProps) {
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 items-center justify-center px-5 py-8">
      <div className="grid w-full items-center gap-8 rounded-3xl border border-white/15 bg-zinc-900/80 p-6 shadow-2xl sm:p-8 lg:grid-cols-12">
        {/* Animated Portrait Scan */}
        <div className="lg:col-span-6">
          <div className="relative mx-auto aspect-[3/4] w-full max-w-[340px] overflow-hidden rounded-2xl border border-white/15 bg-zinc-950">
            <img
              src={photoSrc}
              alt="Fitting preview"
              className="h-full w-full object-cover opacity-75"
            />
            <div className="kiosk-scan-line absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-emerald-300 to-transparent shadow-[0_0_24px_rgba(52,211,153,0.9)]" />
            <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/75 via-transparent to-zinc-950/35" />
          </div>
        </div>

        {/* Status Details */}
        <div className="flex flex-col gap-5 lg:col-span-6">
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3.5 py-1.5 text-xs font-semibold text-emerald-200">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>AI Virtual Fitting In Progress</span>
          </div>

          <h2 className="text-2xl font-semibold text-white sm:text-3xl">
            Draping {garment.name}
          </h2>
          <p className="text-sm leading-relaxed text-zinc-400">
            Aligning torso geometry, matching studio lighting, and rendering fabric
            contours onto your portrait.
          </p>

          <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-zinc-950/70 p-3.5">
            <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-stone-100 p-1">
              <Image
                src={garment.imageUrl}
                alt={garment.name}
                fill
                sizes="64px"
                className="object-contain"
              />
            </div>
            <div>
              <div className="text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                {garment.brand}
              </div>
              <div className="text-sm font-semibold text-white">{garment.name}</div>
              <div className="mt-0.5 text-xs text-zinc-400">
                {garment.color} • ${garment.price} {garment.currency}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <Sparkles className="h-4 w-4 text-amber-300" />
            <span>Hold tight — your comparison view is almost ready.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
