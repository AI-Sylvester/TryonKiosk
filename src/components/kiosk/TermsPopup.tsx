"use client";

import { ArrowRight, Check, ShieldCheck, Sparkles } from "lucide-react";
import type { ColorMode, ThemeStyle } from "@/lib/types";
import { FairytaleBackdrop } from "./FairytaleBackdrop";
import { FloatingGenieHero } from "./GenieCompanions";

interface TermsPopupProps {
  accepted: boolean;
  themeStyle: ThemeStyle;
  colorMode: ColorMode;
  onToggleAccepted: (next: boolean) => void;
  onProceed: () => void;
}

const TERMS_POINTS = [
  "Your photo is used only to generate your virtual try-on look.",
  "Photos and QR share links auto-delete after 15 minutes.",
  "Tap Reset anytime to clear your session immediately.",
];

export function TermsPopup({
  accepted,
  themeStyle,
  colorMode,
  onToggleAccepted,
  onProceed,
}: TermsPopupProps) {
  const isGenie = themeStyle === "genie";
  const isLight = colorMode === "light";

  return (
    <div className="relative flex min-h-dvh w-full items-center justify-center overflow-hidden px-4 pt-16 pb-8 sm:px-8">
      <FairytaleBackdrop
        showCastle
        themeStyle={themeStyle}
        colorMode={colorMode}
      />

      <div
        className={`relative z-10 flex w-full flex-col items-center justify-center gap-6 ${
          isGenie ? "max-w-4xl md:flex-row md:gap-10" : "max-w-md"
        }`}
      >
        {/* Left (Genie Mode): Welcoming Genie Rising from the Golden Magic Lamp */}
        {isGenie && (
          <div className="flex shrink-0 flex-col items-center">
            <FloatingGenieHero size="lg" speech="Your style wish awaits" />
          </div>
        )}

        {/* Right / Centered: Modern Frosted Glass Welcome & Terms Card */}
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Welcome and Terms"
          className={`w-full max-w-md rounded-[2rem] border p-6 shadow-2xl backdrop-blur-2xl sm:p-7 ${
            isLight
              ? "border-slate-200/90 bg-white/90 text-slate-900"
              : isGenie
              ? "fairy-mirror-glow border-white/15 bg-white/[0.06] text-white"
              : "border-white/15 bg-zinc-900/90 text-white"
          }`}
        >
          <div
            className={`h-0.5 w-16 rounded-full ${
              isGenie
                ? "bg-gradient-to-r from-cyan-400 to-amber-300"
                : "bg-gradient-to-r from-amber-400 to-emerald-400"
            }`}
          />

          {/* Concise 2-Line App Heading */}
          <div className="mt-3 flex items-center gap-2">
            {!isGenie && <Sparkles className="h-5 w-5 text-amber-400" />}
            <h1
              className={`text-2xl font-bold tracking-tight sm:text-3xl ${
                isGenie && !isLight
                  ? "fairy-shimmer-text"
                  : isLight
                  ? "text-slate-900"
                  : "text-white"
              }`}
            >
              Welcome to SS Geeenie
            </h1>
          </div>
          <p
            className={`mt-1 text-sm leading-relaxed ${
              isLight ? "text-slate-600" : "text-indigo-100/80"
            }`}
          >
            {isGenie
              ? "Genie AI style mirror — pick your wish, swap colors, and save via QR."
              : "AI virtual try-on mirror for Indian outfits — snap, preview, and save via QR."}
          </p>

          {/* Terms Below */}
          <div
            className={`mt-5 rounded-2xl border p-4 ${
              isLight
                ? "border-slate-200 bg-slate-50/90"
                : "border-white/10 bg-[#070B26]/70"
            }`}
          >
            <div
              className={`flex items-center gap-2 text-[11px] font-semibold tracking-wider uppercase ${
                isLight ? "text-cyan-700" : "text-cyan-300"
              }`}
            >
              <ShieldCheck className="h-4 w-4 text-amber-400" />
              <span>Terms &amp; Conditions</span>
            </div>
            <ul className="mt-3 space-y-2">
              {TERMS_POINTS.map((line) => (
                <li
                  key={line}
                  className={`flex items-start gap-2.5 text-xs leading-relaxed ${
                    isLight ? "text-slate-700" : "text-indigo-100/85"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                      isLight
                        ? "bg-cyan-500/15 text-cyan-700"
                        : "bg-cyan-400/15 text-cyan-300"
                    }`}
                  >
                    <Check className="h-2.5 w-2.5" />
                  </span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <label
            className={`mt-4 flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3.5 transition ${
              isLight
                ? "border-slate-200 bg-slate-50 hover:border-cyan-500/50"
                : "border-white/15 bg-[#070B26]/65 hover:border-cyan-300/50"
            }`}
          >
            <input
              type="checkbox"
              checked={accepted}
              onChange={(e) => onToggleAccepted(e.target.checked)}
              className="h-5 w-5 shrink-0 cursor-pointer rounded accent-cyan-400"
            />
            <span className="text-sm font-medium">
              I accept the Terms &amp; Conditions
            </span>
          </label>

          <button
            type="button"
            disabled={!accepted}
            onClick={onProceed}
            className={`mt-4 inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-base font-bold shadow-lg transition hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 ${
              isGenie
                ? "bg-gradient-to-r from-cyan-300 via-sky-200 to-amber-200 text-[#070B24]"
                : isLight
                ? "bg-slate-900 text-white"
                : "bg-white text-zinc-950"
            }`}
          >
            <span>Proceed</span>
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
