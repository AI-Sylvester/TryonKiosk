"use client";

import Image from "next/image";
import { Camera, QrCode, ShieldCheck, Sparkles, Shirt } from "lucide-react";
import { GARMENT_CATALOG, SAMPLE_MODELS } from "@/lib/catalog";

interface AttractScreenProps {
  brandName: string;
  tagline: string;
  onStart: () => void;
  onQuickDemo: () => void;
}

export function AttractScreen({
  brandName,
  tagline,
  onStart,
  onQuickDemo,
}: AttractScreenProps) {
  const featuredModel = SAMPLE_MODELS[0];
  const featuredGarments = GARMENT_CATALOG.slice(0, 3);

  return (
    <div className="relative flex flex-1 flex-col justify-between overflow-hidden px-5 py-6 sm:px-10 sm:py-10">
      {/* Ambient backdrop glow */}
      <div className="pointer-events-none absolute -top-32 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-amber-400/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 right-0 h-96 w-96 rounded-full bg-emerald-400/10 blur-3xl" />

      <div className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-8 lg:grid-cols-12">
        {/* Left: Editorial Hero & CTA */}
        <div className="flex flex-col gap-6 lg:col-span-7">
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-medium tracking-widest text-amber-200 uppercase">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{tagline}</span>
          </div>

          <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-6xl lg:leading-[1.06]">
            See the fit{" "}
            <span className="bg-gradient-to-r from-amber-200 via-stone-100 to-emerald-200 bg-clip-text text-transparent">
              before you step
            </span>{" "}
            into the fitting room.
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-zinc-300 sm:text-lg">
            {brandName} Smart Mirror guides your posture, captures a studio-ready
            portrait in seconds, and lets you try curated pieces side-by-side—no
            app download required.
          </p>

          {/* 3-step visual flow */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-zinc-900/70 p-4">
              <Camera className="mb-2 h-5 w-5 text-amber-300" />
              <div className="text-sm font-semibold text-white">1. Guided Capture</div>
              <p className="mt-1 text-xs text-zinc-400">
                Pose check + hands-free 3s auto-shutter.
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-zinc-900/70 p-4">
              <Shirt className="mb-2 h-5 w-5 text-emerald-300" />
              <div className="text-sm font-semibold text-white">2. Pick Pieces</div>
              <p className="mt-1 text-xs text-zinc-400">
                Swap jackets, knits, and dresses instantly.
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-zinc-900/70 p-4">
              <QrCode className="mb-2 h-5 w-5 text-sky-300" />
              <div className="text-sm font-semibold text-white">3. Scan &amp; Keep</div>
              <p className="mt-1 text-xs text-zinc-400">
                Compare looks and scan QR to save to phone.
              </p>
            </div>
          </div>

          {/* Primary Kiosk Touch Buttons */}
          <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={onStart}
              className="inline-flex min-h-14 items-center justify-center gap-3 rounded-2xl bg-white px-8 py-4 text-base font-semibold text-zinc-950 shadow-lg shadow-white/10 transition hover:bg-amber-100 active:scale-[0.99]"
            >
              <Camera className="h-5 w-5" />
              <span>Tap to Start Fitting</span>
            </button>

            <button
              type="button"
              onClick={onQuickDemo}
              className="inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-6 py-4 text-sm font-medium text-zinc-200 transition hover:bg-white/10 active:scale-[0.99]"
            >
              <Sparkles className="h-4 w-4 text-amber-300" />
              <span>Try with Studio Model</span>
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <span>
              Privacy-first: Captured photos automatically purge when your session
              ends or times out.
            </span>
          </div>
        </div>

        {/* Right: Visual Showcase Card */}
        <div className="lg:col-span-5">
          <div className="relative mx-auto max-w-sm rounded-3xl border border-white/15 bg-zinc-900/80 p-3 shadow-2xl">
            <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-zinc-800">
              <Image
                src={featuredModel.imageUrl}
                alt={featuredModel.label}
                fill
                sizes="(max-width: 1024px) 100vw, 400px"
                className="object-cover"
                priority
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-zinc-950/90 via-zinc-950/40 to-transparent p-4">
                <div className="text-[11px] font-semibold tracking-widest text-emerald-300 uppercase">
                  Ready for AI Fitting
                </div>
                <div className="mt-1 text-sm font-medium text-white">
                  {GARMENT_CATALOG.length} curated pieces available now
                </div>
              </div>
            </div>

            {/* Floating garment thumbnails */}
            <div className="mt-3 grid grid-cols-3 gap-2">
              {featuredGarments.map((item) => (
                <div
                  key={item.id}
                  className="overflow-hidden rounded-xl border border-white/10 bg-stone-100 p-1"
                >
                  <div className="relative aspect-[3/4]">
                    <Image
                      src={item.imageUrl}
                      alt={item.name}
                      fill
                      sizes="120px"
                      className="object-contain"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
