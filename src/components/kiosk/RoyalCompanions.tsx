"use client";

import Image from "next/image";
import { SparkleStar } from "./FairytaleBackdrop";

export function PrincessCartoonPortrait({
  className = "h-full w-full",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 160 160"
      className={className}
      role="img"
      aria-label="Cartoon Princess companion"
    >
      <defs>
        <radialGradient id="princessBg" cx="50%" cy="42%" r="60%">
          <stop offset="0%" stopColor="#1E3A8A" />
          <stop offset="65%" stopColor="#0F1B4C" />
          <stop offset="100%" stopColor="#080D2B" />
        </radialGradient>
        <linearGradient id="gownGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#BAE6FD" />
          <stop offset="50%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
        <linearGradient id="hairGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="60%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id="tiaraGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#E0F2FE" />
          <stop offset="50%" stopColor="#FDE68A" />
          <stop offset="100%" stopColor="#BAE6FD" />
        </linearGradient>
      </defs>

      {/* Midnight Sapphire Starry Backdrop */}
      <rect width="160" height="160" fill="url(#princessBg)" />
      <circle cx="28" cy="34" r="1.6" fill="#FDE68A" opacity="0.85" />
      <circle cx="132" cy="30" r="1.8" fill="#BAE6FD" opacity="0.9" />
      <circle cx="22" cy="86" r="1.4" fill="#FBCFE8" opacity="0.8" />
      <circle cx="138" cy="78" r="1.5" fill="#FDE68A" opacity="0.85" />

      {/* Blonde Bun Updo & Curls Behind Head */}
      <circle cx="80" cy="28" r="17" fill="url(#hairGrad)" />
      <path
        d="M55 34 Q80 24 105 34 Q102 42 80 41 Q58 42 55 34 Z"
        fill="#38BDF8"
      />
      <ellipse cx="80" cy="66" rx="28" ry="29" fill="url(#hairGrad)" />

      {/* Sparkling Ice-Blue Ballgown Shoulders & Sweetheart Bodice */}
      <path
        d="M24 160 C27 122, 48 108, 80 108 C112 108, 133 122, 136 160 Z"
        fill="url(#gownGrad)"
      />
      {/* Puffed Cinderella Sleeves */}
      <ellipse cx="44" cy="123" rx="15" ry="12" fill="#BAE6FD" opacity="0.92" />
      <ellipse cx="116" cy="123" rx="15" ry="12" fill="#BAE6FD" opacity="0.92" />
      {/* Gold Bodice Trim & Gem */}
      <path
        d="M54 115 Q80 129 106 115"
        fill="none"
        stroke="#FDE68A"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <polygon points="80,119 84,125 80,131 76,125" fill="#E0F2FE" />

      {/* Neck & Warm Choker */}
      <rect x="72" y="92" width="16" height="20" rx="7" fill="#FCD5B5" />
      <path
        d="M71 102 Q80 106 89 102"
        fill="none"
        stroke="#0F172A"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="80" cy="105" r="2.2" fill="#BAE6FD" />

      {/* Ears & Pearl Earrings */}
      <circle cx="53" cy="70" r="5" fill="#FCD5B5" />
      <circle cx="107" cy="70" r="5" fill="#FCD5B5" />
      <circle cx="52" cy="76" r="2.4" fill="#F0F9FF" />
      <circle cx="108" cy="76" r="2.4" fill="#F0F9FF" />

      {/* Face */}
      <ellipse cx="80" cy="69" rx="25" ry="26" fill="#FDE0C6" />
      {/* Rosy Cheeks */}
      <ellipse cx="64" cy="76" rx="5.5" ry="3.2" fill="#FDA4AF" opacity="0.55" />
      <ellipse cx="96" cy="76" rx="5.5" ry="3.2" fill="#FDA4AF" opacity="0.55" />

      {/* Swept Bangs */}
      <path
        d="M54 63 C55 41, 105 41, 106 63 C98 52, 86 49, 80 55 C74 49, 62 52, 54 63 Z"
        fill="url(#hairGrad)"
      />

      {/* Expressive Cartoon Eyes */}
      <ellipse cx="69" cy="68" rx="4.4" ry="5.3" fill="#FFFFFF" />
      <ellipse cx="91" cy="68" rx="4.4" ry="5.3" fill="#FFFFFF" />
      <circle cx="70" cy="68.5" r="3" fill="#1D4ED8" />
      <circle cx="92" cy="68.5" r="3" fill="#1D4ED8" />
      <circle cx="71" cy="67" r="1.1" fill="#FFFFFF" />
      <circle cx="93" cy="67" r="1.1" fill="#FFFFFF" />
      {/* Lashes & Brows */}
      <path
        d="M64 60 Q69 57 74 60"
        fill="none"
        stroke="#92400E"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M86 60 Q91 57 96 60"
        fill="none"
        stroke="#92400E"
        strokeWidth="1.6"
        strokeLinecap="round"
      />

      {/* Nose & Cheerful Smile */}
      <path
        d="M79 74 Q81 76 79 77.5"
        fill="none"
        stroke="#E5A98A"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M71 81 Q80 89 89 81"
        fill="#FFFFFF"
        stroke="#BE185D"
        strokeWidth="1.6"
        strokeLinecap="round"
      />

      {/* Royal Tiara */}
      <path
        d="M62 45 L67 34 L74 40 L80 28 L86 40 L93 34 L98 45 Z"
        fill="url(#tiaraGrad)"
        stroke="#FDE68A"
        strokeWidth="1.3"
      />
      <circle cx="80" cy="36" r="2.6" fill="#38BDF8" />
      <circle cx="69" cy="40" r="1.6" fill="#FDE68A" />
      <circle cx="91" cy="40" r="1.6" fill="#FDE68A" />

      {/* Fairy Wand Sparkle Accent */}
      <line
        x1="126"
        y1="148"
        x2="138"
        y2="112"
        stroke="#FDE68A"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <polygon
        points="139,102 142,109 149,111 142,114 139,121 136,114 129,111 136,109"
        fill="#BAE6FD"
        stroke="#FDE68A"
        strokeWidth="1"
      />
    </svg>
  );
}

export function PrincessCompanion({
  speech,
  size = "md",
}: {
  speech?: string;
  size?: "sm" | "md" | "lg";
}) {
  const dims =
    size === "lg"
      ? "h-24 w-24 sm:h-28 sm:w-28"
      : size === "sm"
      ? "h-12 w-12 sm:h-14 sm:w-14"
      : "h-16 w-16 sm:h-20 sm:w-20";

  return (
    <div className="fairy-float relative inline-flex flex-col items-center">
      <div
        className={`relative overflow-hidden rounded-full border-2 border-sky-200/80 bg-[#0B102E] shadow-[0_0_24px_rgba(125,211,252,0.45)] ring-2 ring-amber-200/40 ${dims}`}
      >
        <PrincessCartoonPortrait />
      </div>
      <SparkleStar
        size={13}
        className="fairy-twinkle absolute -top-1 -right-1 text-amber-200"
      />
      {speech && (
        <span className="mt-1.5 rounded-full border border-sky-200/35 bg-[#0F1742]/90 px-2.5 py-0.5 text-[10px] font-semibold text-sky-100 shadow backdrop-blur-md">
          {speech}
        </span>
      )}
    </div>
  );
}

export function PrinceCompanion({
  speech,
  size = "md",
}: {
  speech?: string;
  size?: "sm" | "md" | "lg";
}) {
  const dims =
    size === "lg"
      ? "h-24 w-24 sm:h-28 sm:w-28"
      : size === "sm"
      ? "h-12 w-12 sm:h-14 sm:w-14"
      : "h-16 w-16 sm:h-20 sm:w-20";

  return (
    <div className="fairy-float-alt relative inline-flex flex-col items-center">
      <div
        className={`relative overflow-hidden rounded-full border-2 border-amber-200/80 bg-[#0B102E] shadow-[0_0_24px_rgba(253,230,138,0.35)] ring-2 ring-sky-200/40 ${dims}`}
      >
        <Image
          src="/theme/prince-cartoon.jpg"
          alt="Cartoon Prince companion"
          fill
          sizes="112px"
          className="object-cover object-top scale-110"
        />
      </div>
      <SparkleStar
        size={13}
        className="fairy-twinkle absolute -top-1 -left-1 text-sky-200"
      />
      {speech && (
        <span className="mt-1.5 rounded-full border border-amber-200/35 bg-[#0F1742]/90 px-2.5 py-0.5 text-[10px] font-semibold text-amber-100 shadow backdrop-blur-md">
          {speech}
        </span>
      )}
    </div>
  );
}
