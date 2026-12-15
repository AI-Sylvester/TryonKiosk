"use client";

import Image from "next/image";

export function FloatingGenieHero({
  speech,
  size = "md",
}: {
  speech?: string;
  size?: "sm" | "md" | "lg";
}) {
  const dims =
    size === "lg"
      ? "h-52 w-32 sm:h-64 sm:w-40"
      : size === "sm"
      ? "h-28 w-16 sm:h-32 sm:w-20"
      : "h-40 w-24 sm:h-48 sm:w-28";

  return (
    <div className="fairy-float relative inline-flex flex-col items-center select-none">
      <div
        className={`relative ${dims} drop-shadow-[0_14px_28px_rgba(34,211,238,0.42)]`}
      >
        <Image
          src="/theme/genie-floating.png"
          alt="Floating Magic Genie rising from golden lamp"
          fill
          unoptimized
          sizes="180px"
          className="object-contain"
        />
      </div>
      {speech && (
        <span className="mt-1 rounded-full border border-cyan-300/40 bg-[#0D1342]/90 px-3 py-0.5 text-[10px] font-semibold text-cyan-100 shadow-lg backdrop-blur-md">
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
  pose?: "welcome" | "point";
}) {
  const dims =
    size === "lg"
      ? "h-40 w-32 sm:h-48 sm:w-36"
      : size === "sm"
      ? "h-24 w-20 sm:h-28 sm:w-22"
      : "h-32 w-24 sm:h-36 sm:w-28";

  const src =
    pose === "point" ? "/theme/genie-point.png" : "/theme/genie-hover.png";

  return (
    <div className="fairy-float relative inline-flex flex-col items-center select-none">
      <div
        className={`relative ${dims} drop-shadow-[0_12px_26px_rgba(34,211,238,0.45)]`}
      >
        <Image
          src={src}
          alt="Floating Magic Genie mascot"
          fill
          unoptimized
          sizes="160px"
          className="object-contain"
        />
      </div>
      {speech && (
        <span className="-mt-1 rounded-full border border-cyan-300/40 bg-[#0D1342]/90 px-2.5 py-0.5 text-[10px] font-semibold text-cyan-100 shadow-lg backdrop-blur-md">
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
      ? "h-10 w-20 sm:h-12 sm:w-24"
      : "h-14 w-28 sm:h-16 sm:w-32";

  return (
    <div className="fairy-float-alt relative inline-flex flex-col items-center select-none">
      <div
        className={`relative ${dims} drop-shadow-[0_10px_22px_rgba(251,191,36,0.45)]`}
      >
        <Image
          src="/theme/magic-lamp.png"
          alt="Golden Magic Lamp"
          fill
          unoptimized
          sizes="180px"
          className="object-contain"
        />
      </div>
      {label && (
        <span className="-mt-1 text-[10px] font-semibold tracking-wide text-amber-200/90">
          {label}
        </span>
      )}
    </div>
  );
}
