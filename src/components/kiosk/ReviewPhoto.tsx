"use client";

import { ArrowRight, CheckCircle2, RotateCcw } from "lucide-react";

interface ReviewPhotoProps {
  photoSrc: string;
  sourceLabel: string;
  onRetake: () => void;
  onConfirm: () => void;
}

export function ReviewPhoto({
  photoSrc,
  sourceLabel,
  onRetake,
  onConfirm,
}: ReviewPhotoProps) {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 items-center px-5 py-6 sm:px-8">
      <div className="grid w-full items-center gap-8 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <div className="relative mx-auto aspect-[3/4] w-full max-w-[420px] overflow-hidden rounded-3xl border border-white/15 bg-zinc-900 shadow-2xl">
            <img
              src={photoSrc}
              alt="Captured fitting portrait"
              className="h-full w-full object-cover"
            />
            <div className="absolute top-4 left-4 inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-zinc-950/75 px-3.5 py-1.5 text-xs font-medium text-emerald-200 backdrop-blur-md">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              <span>{sourceLabel} • Ready for Try-On</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-5 lg:col-span-6">
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1 text-xs font-medium tracking-wider text-zinc-300 uppercase">
            Portrait Check
          </div>
          <h2 className="text-3xl font-semibold text-white sm:text-4xl">
            Looking sharp. Ready to dress?
          </h2>
          <p className="text-base leading-relaxed text-zinc-300">
            We&apos;ll use this portrait across all garments you try on during
            this session so you can swap styles instantly without re-capturing.
          </p>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            <button
              type="button"
              onClick={onConfirm}
              className="inline-flex min-h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-white px-6 py-4 text-base font-semibold text-zinc-950 transition hover:bg-amber-100"
            >
              <span>Browse Garments</span>
              <ArrowRight className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={onRetake}
              className="inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-6 py-4 text-sm font-medium text-zinc-200 transition hover:bg-white/10"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Retake Photo</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
