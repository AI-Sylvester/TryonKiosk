"use client";

import { useState } from "react";
import Image from "next/image";
import {
  Check,
  Download,
  ExternalLink,
  QrCode,
  ShieldCheck,
  Shirt,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import type { TryOnResultItem } from "@/lib/types";

interface ResultCompareProps {
  originalPhotoSrc: string;
  activeResult: TryOnResultItem;
  history: TryOnResultItem[];
  onSelectHistory: (item: TryOnResultItem) => void;
  onTryAnother: () => void;
  onEndSession: () => void;
}

export function ResultCompare({
  originalPhotoSrc,
  activeResult,
  history,
  onSelectHistory,
  onTryAnother,
  onEndSession,
}: ResultCompareProps) {
  const [sliderPercent, setSliderPercent] = useState<number>(82);
  const [compareMode, setCompareMode] = useState<"slider" | "result">("slider");

  const downloadHref = `${activeResult.resultImageUrl}?download=1`;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-5 py-5 sm:px-8 sm:py-6">
      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Left: Interactive Before / After Comparison Stage */}
        <div className="flex flex-col gap-3 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-full border border-white/10 bg-zinc-900 p-1">
              <button
                type="button"
                onClick={() => setCompareMode("slider")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  compareMode === "slider"
                    ? "bg-white text-zinc-950"
                    : "text-zinc-300 hover:text-white"
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Before / After Slider</span>
              </button>
              <button
                type="button"
                onClick={() => setCompareMode("result")}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  compareMode === "result"
                    ? "bg-white text-zinc-950"
                    : "text-zinc-300 hover:text-white"
                }`}
              >
                Full Try-On View
              </button>
            </div>

            <span className="text-xs text-zinc-400">
              Rendered in {(activeResult.elapsedMs / 1000).toFixed(1)}s
            </span>
          </div>

          <div className="relative mx-auto aspect-[3/4] w-full max-w-[480px] overflow-hidden rounded-3xl border border-white/15 bg-zinc-900 shadow-2xl select-none">
            {/* Base: Original Capture */}
            <img
              src={originalPhotoSrc}
              alt="Original capture"
              className="h-full w-full object-cover"
            />

            {/* Overlay: AI Try-On Output clipped by slider */}
            <div
              className="absolute inset-0 overflow-hidden"
              style={{
                clipPath:
                  compareMode === "slider"
                    ? `inset(0 ${100 - sliderPercent}% 0 0)`
                    : "inset(0 0 0 0)",
              }}
            >
              <img
                src={activeResult.resultImageUrl}
                alt={`Virtual try-on: ${activeResult.garment.name}`}
                className="h-full w-full object-cover"
              />
            </div>

            {/* Divider Handle in Slider Mode */}
            {compareMode === "slider" && (
              <>
                <div
                  className="pointer-events-none absolute inset-y-0 w-0.5 bg-white/90 shadow-[0_0_12px_rgba(255,255,255,0.7)]"
                  style={{ left: `${sliderPercent}%` }}
                >
                  <div className="absolute top-1/2 left-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/40 bg-zinc-950/90 text-white shadow-lg">
                    <SlidersHorizontal className="h-4 w-4" />
                  </div>
                </div>

                <input
                  type="range"
                  aria-label="Compare before and after try-on"
                  min={0}
                  max={100}
                  value={sliderPercent}
                  onChange={(e) => setSliderPercent(Number(e.target.value))}
                  className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
                />

                <div className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-zinc-950/75 px-2.5 py-1 text-[11px] font-semibold text-white">
                  Try-On
                </div>
                <div className="pointer-events-none absolute right-3 bottom-3 rounded-full bg-zinc-950/75 px-2.5 py-1 text-[11px] font-semibold text-zinc-300">
                  Original
                </div>
              </>
            )}
          </div>

          {/* Session Look History Strip */}
          {history.length > 1 && (
            <div className="mx-auto w-full max-w-[480px]">
              <div className="mb-2 text-xs font-semibold tracking-wider text-zinc-400 uppercase">
                Session Looks ({history.length})
              </div>
              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {history.map((item) => {
                  const selected = item.id === activeResult.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectHistory(item)}
                      className={`relative h-20 w-16 shrink-0 overflow-hidden rounded-xl border transition ${
                        selected
                          ? "border-white ring-2 ring-amber-300/60"
                          : "border-white/15 opacity-70 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={item.resultImageUrl}
                        alt={item.garment.name}
                        className="h-full w-full object-cover"
                      />
                      {selected && (
                        <span className="absolute right-1 bottom-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-400 text-zinc-950">
                          <Check className="h-3 w-3" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right: Garment Info, QR Mobile Handoff & Kiosk Actions */}
        <div className="flex flex-col gap-4 lg:col-span-5">
          {/* Garment Card */}
          <div className="rounded-3xl border border-white/10 bg-zinc-900/80 p-5">
            <div className="flex items-start gap-4">
              <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-2xl bg-stone-100 p-1.5">
                <Image
                  src={activeResult.garment.imageUrl}
                  alt={activeResult.garment.name}
                  fill
                  sizes="80px"
                  className="object-contain"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold tracking-wider text-amber-200 uppercase">
                  {activeResult.garment.brand}
                </div>
                <h2 className="mt-1 text-xl font-semibold text-white">
                  {activeResult.garment.name}
                </h2>
                <div className="mt-1 text-sm text-zinc-300">
                  {activeResult.garment.color} • ${activeResult.garment.price}{" "}
                  {activeResult.garment.currency}
                </div>
                <div className="mt-2 inline-flex rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] text-zinc-300">
                  {activeResult.modeLabel}
                </div>
              </div>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-zinc-400">
              {activeResult.garment.description}
            </p>
          </div>

          {/* QR Code Mobile Handoff */}
          <div className="rounded-3xl border border-white/10 bg-zinc-900/80 p-5">
            <div className="flex items-center gap-4">
              <div className="shrink-0 overflow-hidden rounded-2xl bg-white p-2">
                <img
                  src={activeResult.qrDataUrl}
                  alt="Scan QR code to save look on phone"
                  className="h-28 w-28"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-white">
                  <QrCode className="h-4 w-4 text-sky-300" />
                  <span>Take This Look With You</span>
                </div>
                <p className="text-xs leading-relaxed text-zinc-400">
                  Scan with your phone camera to view and save your try-on photo.
                </p>
                <div className="mt-1 flex flex-wrap gap-2">
                  <a
                    href={downloadHref}
                    download={`tryon-${activeResult.id}.png`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download PNG</span>
                  </a>
                  <a
                    href={activeResult.sharePageUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/10"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Mobile Link</span>
                  </a>
                </div>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2 border-t border-white/10 pt-3 text-[11px] text-zinc-400">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              <span>
                Link expires automatically in 15 minutes or immediately when you tap
                Finish &amp; Wipe.
              </span>
            </div>
          </div>

          {/* Primary Next Actions */}
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={onTryAnother}
              className="inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-white px-6 py-4 text-base font-semibold text-zinc-950 transition hover:bg-amber-100"
            >
              <Shirt className="h-5 w-5" />
              <span>Try Another Piece</span>
            </button>

            <button
              type="button"
              onClick={onEndSession}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-rose-400/25 bg-rose-500/10 px-5 py-3 text-sm font-medium text-rose-200 transition hover:bg-rose-500/20"
            >
              <Trash2 className="h-4 w-4" />
              <span>Finish &amp; Wipe Session Data</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
