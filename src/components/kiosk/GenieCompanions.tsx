"use client";

import { SparkleStar } from "./FairytaleBackdrop";

export function GenieCartoonPortrait({
  className = "h-full w-full",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 160 160"
      className={className}
      role="img"
      aria-label="Cartoon Magic Genie companion"
    >
      <defs>
        <radialGradient id="genieBg" cx="50%" cy="45%" r="60%">
          <stop offset="0%" stopColor="#1E1B5E" />
          <stop offset="65%" stopColor="#0E123B" />
          <stop offset="100%" stopColor="#070A20" />
        </radialGradient>
        <linearGradient id="genieSkin" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#67E8F9" />
          <stop offset="55%" stopColor="#06B6D4" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
        <linearGradient id="genieSmoke" x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#A855F7" stopOpacity="0.85" />
          <stop offset="50%" stopColor="#22D3EE" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#67E8F9" />
        </linearGradient>
        <linearGradient id="goldTrim" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id="turbanGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="55%" stopColor="#7C3AED" />
          <stop offset="100%" stopColor="#4C1D95" />
        </linearGradient>
      </defs>

      {/* Midnight Cosmic Background */}
      <rect width="160" height="160" fill="url(#genieBg)" />
      <circle cx="24" cy="34" r="1.7" fill="#FDE68A" opacity="0.9" />
      <circle cx="134" cy="28" r="1.9" fill="#67E8F9" opacity="0.9" />
      <circle cx="22" cy="96" r="1.5" fill="#D8B4FE" opacity="0.85" />
      <circle cx="138" cy="84" r="1.6" fill="#FDE68A" opacity="0.85" />

      {/* Swirling Magic Mist & Genie Waist */}
      <path
        d="M52 160 C55 135, 38 122, 46 106 C54 90, 106 90, 114 106 C122 122, 105 135, 108 160 Z"
        fill="url(#genieSmoke)"
      />

      {/* Muscular Cartoon Genie Torso & Open Arms */}
      <path
        d="M38 112 C42 94, 58 88, 80 88 C102 88, 118 94, 122 112 L110 132 L50 132 Z"
        fill="url(#genieSkin)"
      />
      {/* Royal Velvet & Gold Vest */}
      <path
        d="M52 92 L68 92 L65 128 L48 124 Z"
        fill="#5B21B6"
        stroke="#FDE68A"
        strokeWidth="1.8"
      />
      <path
        d="M108 92 L92 92 L95 128 L112 124 Z"
        fill="#5B21B6"
        stroke="#FDE68A"
        strokeWidth="1.8"
      />
      {/* Gold Sash */}
      <path
        d="M49 124 Q80 134 111 124 L108 136 Q80 144 52 136 Z"
        fill="url(#goldTrim)"
      />

      {/* Expressive Left & Right Cartoon Hands Granting a Wish */}
      <path
        d="M42 108 Q24 104 22 90 Q28 84 36 92 L46 102 Z"
        fill="url(#genieSkin)"
      />
      <rect
        x="30"
        y="94"
        width="10"
        height="5"
        rx="2"
        transform="rotate(-30 35 96)"
        fill="url(#goldTrim)"
      />
      <path
        d="M118 108 Q136 104 138 90 Q132 84 124 92 L114 102 Z"
        fill="url(#genieSkin)"
      />
      <rect
        x="120"
        y="94"
        width="10"
        height="5"
        rx="2"
        transform="rotate(30 125 96)"
        fill="url(#goldTrim)"
      />

      {/* Neck */}
      <rect x="70" y="76" width="20" height="16" rx="7" fill="url(#genieSkin)" />

      {/* Pointed Genie Ears & Gold Hoop Earring */}
      <path d="M53 60 L43 52 L52 69 Z" fill="#06B6D4" />
      <path d="M107 60 L117 52 L108 69 Z" fill="#06B6D4" />
      <circle
        cx="49"
        cy="71"
        r="4"
        fill="none"
        stroke="#FDE68A"
        strokeWidth="2.2"
      />

      {/* Cheerful Cartoon Face */}
      <ellipse cx="80" cy="61" rx="26" ry="25" fill="url(#genieSkin)" />
      <ellipse cx="64" cy="67" rx="5" ry="3" fill="#22D3EE" opacity="0.65" />
      <ellipse cx="96" cy="67" rx="5" ry="3" fill="#22D3EE" opacity="0.65" />

      {/* Big Friendly Cartoon Eyes */}
      <ellipse cx="69" cy="58" rx="5" ry="5.8" fill="#FFFFFF" />
      <ellipse cx="91" cy="58" rx="5" ry="5.8" fill="#FFFFFF" />
      <circle cx="70" cy="58.5" r="3" fill="#0F172A" />
      <circle cx="92" cy="58.5" r="3" fill="#0F172A" />
      <circle cx="71.2" cy="57" r="1.2" fill="#FFFFFF" />
      <circle cx="93.2" cy="57" r="1.2" fill="#FFFFFF" />

      {/* Playful Arched Eyebrows */}
      <path
        d="M62 49 Q69 44 76 49"
        fill="none"
        stroke="#082F49"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M84 49 Q91 44 98 49"
        fill="none"
        stroke="#082F49"
        strokeWidth="2.8"
        strokeLinecap="round"
      />

      {/* Nose & Big Joyful Grin + Swirly Goatee */}
      <ellipse cx="80" cy="65" rx="3.4" ry="2.4" fill="#0891B2" />
      <path
        d="M68 71 Q80 82 92 71 Z"
        fill="#FFFFFF"
        stroke="#082F49"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M76 82 Q80 91 84 82 Q81 86 76 82 Z"
        fill="#082F49"
      />

      {/* Royal Genie Turban + Feather + Ruby/Sapphire Gem */}
      <path
        d="M52 46 C50 24, 110 24, 108 46 C96 42, 64 42, 52 46 Z"
        fill="url(#turbanGrad)"
        stroke="#FDE68A"
        strokeWidth="1.5"
      />
      <path
        d="M80 28 C82 14, 93 10, 96 18 C92 22, 86 25, 82 30 Z"
        fill="#E0F2FE"
      />
      <polygon
        points="80,29 85,37 80,44 75,37"
        fill="#22D3EE"
        stroke="#FDE68A"
        strokeWidth="1.4"
      />

      {/* Floating Wish Sparkles near Hands */}
      <polygon
        points="20,68 22,73 27,75 22,77 20,82 18,77 13,75 18,73"
        fill="#FDE68A"
      />
      <polygon
        points="140,68 142,73 147,75 142,77 140,82 138,77 133,75 138,73"
        fill="#67E8F9"
      />
    </svg>
  );
}

export function MagicLampPortrait({
  className = "h-full w-full",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 160 160"
      className={className}
      role="img"
      aria-label="Enchanted Magic Lamp"
    >
      <defs>
        <radialGradient id="lampBg" cx="50%" cy="50%" r="60%">
          <stop offset="0%" stopColor="#311068" />
          <stop offset="65%" stopColor="#121442" />
          <stop offset="100%" stopColor="#070A20" />
        </radialGradient>
        <linearGradient id="lampGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="45%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
        <linearGradient id="wishSwirl" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#22D3EE" />
          <stop offset="50%" stopColor="#A855F7" />
          <stop offset="100%" stopColor="#FDE68A" />
        </linearGradient>
      </defs>

      <rect width="160" height="160" fill="url(#lampBg)" />

      {/* Swirling Magic Wish Smoke Rising from Spout */}
      <path
        d="M32 82 C18 62, 42 42, 68 38 C94 34, 114 20, 128 24 C118 40, 96 46, 74 52 C52 58, 40 70, 32 82 Z"
        fill="url(#wishSwirl)"
        opacity="0.9"
      />
      <circle cx="96" cy="24" r="3" fill="#FDE68A" />
      <circle cx="52" cy="40" r="2.2" fill="#67E8F9" />
      <polygon
        points="118,46 121,52 127,54 121,57 118,63 115,57 109,54 115,52"
        fill="#FDE68A"
      />

      {/* Golden Magic Lamp */}
      {/* Handle */}
      <path
        d="M108 88 C132 76, 134 108, 108 106"
        fill="none"
        stroke="url(#lampGold)"
        strokeWidth="6.5"
        strokeLinecap="round"
      />
      {/* Spout & Body */}
      <path
        d="M28 82 C44 86, 56 84, 68 82 C88 80, 112 88, 112 104 C112 118, 96 126, 78 126 C56 126, 42 108, 28 82 Z"
        fill="url(#lampGold)"
      />
      {/* Lamp Lid & Gem */}
      <ellipse cx="82" cy="83" rx="14" ry="5" fill="#FDE68A" />
      <circle cx="82" cy="76" r="4.5" fill="#22D3EE" stroke="#FEF08A" strokeWidth="1.5" />
      {/* Pedestal Base */}
      <path
        d="M64 126 L94 126 L102 138 L56 138 Z"
        fill="url(#lampGold)"
      />
    </svg>
  );
}

export function GenieCompanion({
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
        className={`relative overflow-hidden rounded-full border-2 border-cyan-300/80 bg-[#080D2B] shadow-[0_0_24px_rgba(34,211,238,0.45)] ring-2 ring-amber-300/45 ${dims}`}
      >
        <GenieCartoonPortrait />
      </div>
      <SparkleStar
        size={13}
        className="fairy-twinkle absolute -top-1 -right-1 text-amber-200"
      />
      {speech && (
        <span className="mt-1.5 rounded-full border border-cyan-300/35 bg-[#0D1342]/90 px-2.5 py-0.5 text-[10px] font-semibold text-cyan-100 shadow backdrop-blur-md">
          {speech}
        </span>
      )}
    </div>
  );
}

export function MagicLampCompanion({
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
        className={`relative overflow-hidden rounded-full border-2 border-amber-300/80 bg-[#080D2B] shadow-[0_0_24px_rgba(251,191,36,0.4)] ring-2 ring-purple-300/45 ${dims}`}
      >
        <MagicLampPortrait />
      </div>
      <SparkleStar
        size={13}
        className="fairy-twinkle absolute -top-1 -left-1 text-cyan-200"
      />
      {speech && (
        <span className="mt-1.5 rounded-full border border-amber-300/35 bg-[#0D1342]/90 px-2.5 py-0.5 text-[10px] font-semibold text-amber-100 shadow backdrop-blur-md">
          {speech}
        </span>
      )}
    </div>
  );
}
