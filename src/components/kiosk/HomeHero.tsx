"use client";

import { ArrowRight, Camera, Palette, QrCode, Sparkles, Wand2 } from "lucide-react";
import type { ColorMode, DeviceMode, ThemeStyle } from "@/lib/types";
import { FairytaleBackdrop } from "./FairytaleBackdrop";
import { FloatingGenieHero } from "./GenieCompanions";

interface HomeHeroProps {
  themeStyle: ThemeStyle;
  colorMode: ColorMode;
  deviceMode: DeviceMode;
  onContinue: () => void;
}

export function HomeHero({
  themeStyle,
  colorMode,
  deviceMode,
  onContinue,
}: HomeHeroProps) {
  const isGenie = themeStyle === "genie";
  const isLight = colorMode === "light";

  const highlights = [
    {
      icon: Camera,
      label:
        deviceMode === "mobile"
          ? "Live Mobile Camera"
          : "Instant AI Magic Mirror",
    },
    {
      icon: Palette,
      label: "Switch Colors Live",
    },
    {
      icon: QrCode,
      label: "Save Look via QR",
    },
  ];

  return (
    <div className="relative flex min-h-dvh w-full items-center justify-center overflow-hidden px-4 pt-16 pb-8 sm:px-8">
      <FairytaleBackdrop
        showCastle
        themeStyle={themeStyle}
        colorMode={colorMode}
      />

      <div className="relative z-10 mx-auto w-full max-w-5xl">
        <div
          className={`relative overflow-hidden rounded-[2.25rem] border p-6 shadow-2xl backdrop-blur-2xl sm:p-10 ${
            isLight
              ? "border-slate-200/90 bg-white/85 text-slate-900"
              : isGenie
              ? "fairy-mirror-glow border-white/15 bg-gradient-to-br from-white/[0.08] via-[#10184B]/80 to-violet-950/55 text-white"
              : "border-white/15 bg-zinc-900/90 text-white"
          }`}
        >
          {isGenie && !isLight && (
            <>
              <div className="pointer-events-none absolute -top-24 -right-16 h-72 w-72 rounded-full bg-cyan-400/20 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-amber-300/12 blur-3xl" />
            </>
          )}

          <div
            className={`relative flex flex-col items-center justify-between gap-8 ${
              isGenie ? "md:flex-row md:gap-10" : "text-center"
            }`}
          >
            {/* Left / Center Copy + Highlights + Continue CTA */}
            <div
              className={
                isGenie
                  ? "flex-1 text-center md:text-left"
                  : "mx-auto max-w-2xl text-center"
              }
            >
              <div
                className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold tracking-wide uppercase backdrop-blur-md ${
                  isLight
                    ? "border-cyan-600/25 bg-cyan-500/10 text-cyan-800"
                    : "border-cyan-300/30 bg-cyan-400/10 text-cyan-100"
                }`}
              >
                {isGenie ? (
                  <Wand2 className="h-3.5 w-3.5 text-amber-400" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                )}
                <span>
                  {isGenie
                    ? "SS Geeenie • AI Virtual Fitting Mirror"
                    : "SS Geeenie • Virtual Fitting Studio"}
                </span>
              </div>

              <h1
                className={`mt-4 text-3xl font-bold tracking-tight sm:text-5xl ${
                  isGenie && !isLight
                    ? "fairy-shimmer-text"
                    : isLight
                    ? "text-slate-900"
                    : "text-white"
                }`}
              >
                {isGenie
                  ? "Step In. Make Your Style Wish."
                  : "See Yourself in Any Outfit."}
              </h1>

              <p
                className={`mt-3 text-sm leading-relaxed sm:text-base ${
                  isGenie ? "max-w-xl" : "mx-auto max-w-xl"
                } ${isLight ? "text-slate-600" : "text-indigo-100/85"}`}
              >
                Pick your favorite outfit and shade, tap{" "}
                <span className="font-semibold">Try</span>, and watch{" "}
                <span className="font-semibold">SS Geeenie</span> drape it on you
                in seconds — no changing room needed.
              </p>

              {/* 3 Experience Highlights */}
              <div
                className={`mt-5 flex flex-wrap items-center gap-2.5 ${
                  isGenie
                    ? "justify-center md:justify-start"
                    : "justify-center"
                }`}
              >
                {highlights.map((item) => {
                  const Icon = item.icon;
                  return (
                    <span
                      key={item.label}
                      className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium ${
                        isLight
                          ? "border-slate-200 bg-slate-50 text-slate-700"
                          : "border-white/15 bg-white/[0.07] text-cyan-100/95"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 text-amber-400" />
                      <span>{item.label}</span>
                    </span>
                  );
                })}
              </div>

              {/* Continue Button to Product Catalog */}
              <div
                className={`mt-7 flex ${
                  isGenie
                    ? "justify-center md:justify-start"
                    : "justify-center"
                }`}
              >
                <button
                  type="button"
                  onClick={onContinue}
                  className={`inline-flex min-h-14 items-center justify-center gap-2.5 rounded-2xl px-8 py-3.5 text-base font-bold shadow-xl transition hover:brightness-105 active:scale-[0.98] ${
                    isGenie
                      ? "bg-gradient-to-r from-cyan-300 via-sky-200 to-amber-200 text-[#070B24] shadow-[0_10px_30px_rgba(34,211,238,0.32)]"
                      : isLight
                      ? "bg-slate-900 text-white"
                      : "bg-white text-zinc-950"
                  }`}
                >
                  <span>Continue</span>
                  <ArrowRight className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Right: Floating Genie Rising from Golden Lamp */}
            {isGenie && (
              <div className="shrink-0">
                <FloatingGenieHero size="lg" speech="Tap Continue to browse!" />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
