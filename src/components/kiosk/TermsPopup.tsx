"use client";

import { ArrowRight, Check, ShieldCheck, Sparkles, X } from "lucide-react";
import type { ColorMode, ThemeStyle } from "@/lib/types";
import { FloatingGenieHero } from "./GenieCompanions";

interface TermsPopupProps {
  accepted: boolean;
  themeStyle: ThemeStyle;
  colorMode: ColorMode;
  selectedOutfitName?: string;
  onToggleAccepted: (next: boolean) => void;
  onProceed: () => void;
  onClose?: () => void;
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
  selectedOutfitName,
  onToggleAccepted,
  onProceed,
  onClose,
}: TermsPopupProps) {
  const isGenie = themeStyle === "genie";
  const isLight = colorMode === "light";

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center overflow-y-auto px-4 py-6 backdrop-blur-xl ${
        isLight ? "bg-slate-900/45" : "bg-[#040717]/80"
      }`}
    >
      <div
        className={`relative flex w-full flex-col items-center justify-center gap-5 ${
          isGenie ? "max-w-4xl md:flex-row md:gap-8" : "max-w-md"
        }`}
      >
        {/* Genie Companion beside Modal */}
        {isGenie && (
          <div className="hidden shrink-0 flex-col items-center md:flex">
            <FloatingGenieHero size="lg" speech="Almost ready!" />
          </div>
        )}

        {/* Terms Confirmation Card */}
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Terms and Conditions"
          className={`relative w-full max-w-md rounded-[2rem] border p-6 shadow-2xl backdrop-blur-2xl sm:p-7 ${
            isLight
              ? "border-slate-200 bg-white text-slate-900"
              : isGenie
              ? "fairy-mirror-glow border-white/20 bg-[#0D133E]/95 text-white"
              : "border-white/15 bg-zinc-900/95 text-white"
          }`}
        >
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close terms"
              className={`absolute top-5 right-5 flex h-9 w-9 items-center justify-center rounded-full border transition ${
                isLight
                  ? "border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200"
                  : "border-white/15 bg-white/[0.06] text-slate-300 hover:bg-white/[0.15] hover:text-white"
              }`}
            >
              <X className="h-4 w-4" />
            </button>
          )}

          <div
            className={`h-0.5 w-16 rounded-full ${
              isGenie
                ? "bg-gradient-to-r from-cyan-400 to-amber-300"
                : "bg-gradient-to-r from-amber-400 to-emerald-400"
            }`}
          />

          <div className="mt-3 flex items-center gap-2 pr-8">
            {!isGenie && <Sparkles className="h-5 w-5 text-amber-400" />}
            <h2
              className={`text-xl font-bold tracking-tight sm:text-2xl ${
                isGenie && !isLight ? "fairy-shimmer-text" : ""
              }`}
            >
              Before We Open Your Mirror
            </h2>
          </div>

          <p
            className={`mt-1 text-xs leading-relaxed sm:text-sm ${
              isLight ? "text-slate-600" : "text-indigo-100/80"
            }`}
          >
            {selectedOutfitName
              ? `Ready to try ${selectedOutfitName} on SS Geeenie — accept below to continue.`
              : "Accept the privacy terms below to open the mirror."}
          </p>

          {/* Terms Below */}
          <div
            className={`mt-4 rounded-2xl border p-4 ${
              isLight
                ? "border-slate-200 bg-slate-50"
                : "border-white/10 bg-[#070B26]/80"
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
            <ul className="mt-2.5 space-y-2">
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
                : "border-white/15 bg-[#070B26]/70 hover:border-cyan-300/50"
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
            <span>Proceed to Mirror</span>
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
