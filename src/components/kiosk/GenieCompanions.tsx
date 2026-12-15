"use client";

import Image from "next/image";
import { SparkleStar } from "./FairytaleBackdrop";

export function FloatingGenieHero({
  speech,
  size = "md",
}: {
  speech?: string;
  size?: "sm" | "md" | "lg";
}) {
  const dims =
    size === "lg"
      ? "h-56 w-36 sm:h-68 sm:w-44"
      : size === "sm"
      ? "h-32 w-20 sm:h-36 sm:w-24"
      : "h-44 w-28 sm:h-56 sm:w-36";

  return (
    <div className="fairy-float relative inline-flex flex-col items-center select-none">
      <div className="magic-aura pointer-events-none absolute inset-4 rounded-full bg-cyan-400/20 blur-2xl" />
      <div
        className={`relative ${dims} drop-shadow-[0_16px_32px_rgba(34,211,238,0.42)]`}
      >
        <Image
          src="/theme/genie-floating.png"
          alt="Floating Magic Genie rising from golden lamp"
          fill
          unoptimized
          sizes="220px"
          className="object-contain"
        />
      </div>
      {speech && (
        <span className="mt-1.5 rounded-full border border-cyan-300/35 bg-[#0D1342]/85 px-3 py-1 text-[11px] font-semibold text-cyan-100 shadow-lg backdrop-blur-md">
          {speech}
        </span>
      )}
    </div>
  );
}

export function FloatingGenieSprite({
  speech,
  size = "md",
  pose = "welcome",
}: {
  speech?: string;
  size?: "sm" | "md" | "lg";
  pose?: "welcome" | "point" | "catalog" | "result";
}) {
  const dims =
    pose === "catalog"
      ? size === "lg"
        ? "h-44 w-44 sm:h-52 sm:w-52"
        : size === "sm"
        ? "h-28 w-28 sm:h-32 sm:w-32"
        : "h-36 w-36 sm:h-44 sm:w-44"
      : size === "lg"
      ? "h-40 w-32 sm:h-48 sm:w-36"
      : size === "sm"
      ? "h-20 w-16 sm:h-24 sm:w-20"
      : "h-32 w-24 sm:h-36 sm:w-28";

  const src =
    pose === "catalog"
      ? "/theme/genie-catalog.png"
      : pose === "point"
      ? "/theme/genie-point.png"
      : pose === "result"
      ? "/theme/genie-result.png"
      : "/theme/genie-hover.png";

  return (
    <div className="fairy-float relative inline-flex flex-col items-center select-none">
      <div className="magic-aura pointer-events-none absolute inset-2 rounded-full bg-cyan-400/20 blur-2xl" />
      <SparkleStar
        size={11}
        className="fairy-twinkle pointer-events-none absolute top-2 right-2 text-amber-200"
      />
      <div
        className={`relative ${dims} drop-shadow-[0_14px_30px_rgba(34,211,238,0.42)]`}
      >
        <Image
          src={src}
          alt="Floating Magic Genie mascot"
          fill
          unoptimized
          sizes="240px"
          className="object-contain"
        />
      </div>
      {speech && (
        <span className="-mt-1 rounded-full border border-cyan-300/35 bg-[#0D1342]/85 px-3 py-0.5 text-[10px] font-semibold text-cyan-100 shadow-lg backdrop-blur-md">
          {speech}
        </span>
      )}
    </div>
  );
}

export function BottomMagicLamp({
  size = "md",
  label,
}: {
  size?: "sm" | "md" | "lg";
  label?: string;
}) {
  const dims =
    size === "lg"
      ? "h-20 w-36 sm:h-24 sm:w-44"
      : size === "sm"
      ? "h-11 w-20 sm:h-12 sm:w-24"
      : "h-16 w-28 sm:h-20 sm:w-36";

  return (
    <div className="fairy-float-alt relative inline-flex flex-col items-center select-none">
      <div className="pointer-events-none absolute -bottom-1 h-4 w-3/4 rounded-full bg-amber-400/25 blur-md" />
      <div
        className={`relative ${dims} drop-shadow-[0_10px_24px_rgba(251,191,36,0.45)]`}
      >
        <Image
          src="/theme/magic-lamp.png"
          alt="Golden Magic Lamp"
          fill
          unoptimized
          sizes="200px"
          className="object-contain"
        />
      </div>
      {label && (
        <span className="mt-1 rounded-full border border-amber-300/20 bg-amber-300/10 px-3 py-0.5 text-[10px] font-semibold tracking-wide text-amber-200/95 backdrop-blur-sm">
          {label}
        </span>
      )}
    </div>
  );
}
