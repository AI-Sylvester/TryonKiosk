"use client";

import { ArrowRight, ShieldCheck } from "lucide-react";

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
    <div className="relative flex min-h-dvh w-full items-center justify-center overflow-hidden bg-zinc-950 px-4 py-8">
      {/* Subtle studio glow */}
      <div className="pointer-events-none absolute -top-24 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-amber-400/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 right-1/4 h-80 w-80 rounded-full bg-emerald-400/10 blur-3xl" />

      {/* Terms & App Intro Popup */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Welcome and Terms"
        className="relative z-10 w-full max-w-md rounded-3xl border border-amber-300/25 bg-zinc-900/95 p-6 shadow-2xl backdrop-blur-xl sm:p-7"
      >
        {/* Concise 2-Line App Heading */}
        <h1 className="text-2xl font-semibold tracking-tight text-white">
          Welcome to VirtuMa
        </h1>
        <p className="mt-1 text-sm text-zinc-300">
          AI virtual try-on mirror for Indian outfits — snap, preview, and save
          via QR.
        </p>

        {/* Terms Below */}
        <div className="mt-5 rounded-2xl border border-white/10 bg-zinc-950/75 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-emerald-300 uppercase">
            <ShieldCheck className="h-4 w-4" />
            <span>Terms &amp; Conditions</span>
          </div>
          <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-zinc-300">
            <li>• Your photo is used only to generate your virtual try-on look.</li>
            <li>• Photos and QR share links auto-delete after 15 minutes.</li>
            <li>• Tap Reset anytime to clear your session immediately.</li>
          </ul>
        </div>

        <label className="mt-4 flex cursor-pointer items-center gap-3 rounded-2xl border border-white/15 bg-zinc-950/60 px-4 py-3.5 transition hover:border-amber-300/40">
          <input
            type="checkbox"
            checked={accepted}
            onChange={(e) => onToggleAccepted(e.target.checked)}
            className="h-5 w-5 shrink-0 cursor-pointer rounded accent-amber-300"
          />
          <span className="text-sm font-medium text-white">
            I accept the Terms &amp; Conditions
          </span>
        </label>

        <button
          type="button"
          disabled={!accepted}
          onClick={onProceed}
          className="mt-4 inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl bg-white px-6 py-3.5 text-base font-semibold text-zinc-950 shadow-lg transition hover:bg-amber-100 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span>Proceed</span>
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
