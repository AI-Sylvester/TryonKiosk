"use client";

import { ArrowRight, ShieldCheck, Sparkles } from "lucide-react";
import { FairytaleBackdrop } from "./FairytaleBackdrop";
import { GenieCompanion, MagicLampCompanion } from "./GenieCompanions";

interface TermsPopupProps {
  accepted: boolean;
  onToggleAccepted: (next: boolean) => void;
  onProceed: () => void;
}

export function TermsPopup({
  accepted,
  onToggleAccepted,
  onProceed,
}: TermsPopupProps) {
  return (
    <div className="relative flex min-h-dvh w-full items-center justify-center overflow-hidden px-4 py-8">
      <FairytaleBackdrop showCastle />

      {/* Genie Wish Welcome & Terms Modal */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Welcome and Terms"
        className="fairy-mirror-glow relative z-10 mt-6 w-full max-w-md rounded-3xl border border-cyan-300/30 bg-[#0D1340]/90 p-6 shadow-2xl backdrop-blur-xl sm:p-7"
      >
        {/* Animated Cartoon Genie & Magic Lamp Greeting */}
        <div className="-mt-14 mb-3 flex items-end justify-center gap-5">
          <GenieCompanion size="md" speech="Make a wish!" />
          <div className="mb-7 flex h-10 w-10 items-center justify-center rounded-full border border-amber-300/50 bg-[#1B1654] text-amber-200 shadow-lg">
            <Sparkles className="h-5 w-5" />
          </div>
          <MagicLampCompanion size="md" speech="Your command!" />
        </div>

        {/* Concise 2-Line App Heading */}
        <div className="text-center">
          <h1 className="fairy-shimmer-text text-2xl font-bold tracking-tight sm:text-3xl">
            Welcome to VirtuMa
          </h1>
          <p className="mt-1 text-sm text-cyan-100/85">
            Genie AI style mirror — pick your wish, swap colors, and save via
            QR.
          </p>
        </div>

        {/* Terms Below */}
        <div className="mt-5 rounded-2xl border border-cyan-300/15 bg-[#080C28]/80 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-cyan-300 uppercase">
            <ShieldCheck className="h-4 w-4 text-amber-200" />
            <span>Terms &amp; Conditions</span>
          </div>
          <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-indigo-100/85">
            <li>• Your photo is used only to generate your virtual try-on look.</li>
            <li>• Photos and QR share links auto-delete after 15 minutes.</li>
            <li>• Tap Reset anytime to clear your session immediately.</li>
          </ul>
        </div>

        <label className="mt-4 flex cursor-pointer items-center gap-3 rounded-2xl border border-cyan-300/20 bg-[#080C28]/70 px-4 py-3.5 transition hover:border-cyan-300/60">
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
          className="mt-4 inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-200 via-amber-100 to-purple-200 px-6 py-3.5 text-base font-bold text-[#090D2E] shadow-lg transition hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span>Proceed</span>
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
