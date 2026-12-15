"use client";

import { ArrowRight, Check, ShieldCheck } from "lucide-react";
import { FairytaleBackdrop } from "./FairytaleBackdrop";
import { FloatingGenieHero } from "./GenieCompanions";

interface TermsPopupProps {
  accepted: boolean;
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
  onToggleAccepted,
  onProceed,
}: TermsPopupProps) {
  return (
    <div className="relative flex min-h-dvh w-full items-center justify-center overflow-hidden px-4 pt-16 pb-8 sm:px-8">
      <FairytaleBackdrop showCastle />

      <div className="relative z-10 flex w-full max-w-4xl flex-col items-center justify-center gap-6 md:flex-row md:gap-10">
        {/* Left: Welcoming Genie Rising from the Golden Magic Lamp */}
        <div className="flex shrink-0 flex-col items-center">
          <FloatingGenieHero size="lg" speech="Your style wish awaits" />
        </div>

        {/* Right: Modern Frosted Glass Welcome & Terms Card */}
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Welcome and Terms"
          className="fairy-mirror-glow w-full max-w-md rounded-[2rem] border border-white/15 bg-white/[0.06] p-6 shadow-[0_24px_80px_rgba(3,7,28,0.8)] backdrop-blur-2xl sm:p-7"
        >
          <div className="h-0.5 w-16 rounded-full bg-gradient-to-r from-cyan-300 to-amber-200" />

          {/* Concise 2-Line App Heading */}
          <h1 className="fairy-shimmer-text mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
            Welcome to SS Geeenie
          </h1>
          <p className="mt-1 text-sm leading-relaxed text-indigo-100/80">
            Genie AI style mirror — pick your wish, swap colors, and save via
            QR.
          </p>

          {/* Terms Below */}
          <div className="mt-5 rounded-2xl border border-white/10 bg-[#070B26]/70 p-4">
            <div className="flex items-center gap-2 text-[11px] font-semibold tracking-wider text-cyan-300 uppercase">
              <ShieldCheck className="h-4 w-4 text-amber-200" />
              <span>Terms &amp; Conditions</span>
            </div>
            <ul className="mt-3 space-y-2">
              {TERMS_POINTS.map((line) => (
                <li
                  key={line}
                  className="flex items-start gap-2.5 text-xs leading-relaxed text-indigo-100/85"
                >
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-cyan-400/15 text-cyan-300">
                    <Check className="h-2.5 w-2.5" />
                  </span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <label className="mt-4 flex cursor-pointer items-center gap-3 rounded-2xl border border-white/15 bg-[#070B26]/65 px-4 py-3.5 transition hover:border-cyan-300/50">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(e) => onToggleAccepted(e.target.checked)}
              className="h-5 w-5 shrink-0 cursor-pointer rounded accent-cyan-300"
            />
            <span className="text-sm font-medium text-white">
              I accept the Terms &amp; Conditions
            </span>
          </label>

          <button
            type="button"
            disabled={!accepted}
            onClick={onProceed}
            className="mt-4 inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-300 via-sky-200 to-amber-200 px-6 py-3.5 text-base font-bold text-[#070B24] shadow-[0_8px_28px_rgba(34,211,238,0.3)] transition hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span>Proceed</span>
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
