"use client";

import Image from "next/image";

const SPARKLES = [
  { top: "8%", left: "10%", size: 12, delay: "0s", color: "text-cyan-200" },
  { top: "14%", left: "82%", size: 14, delay: "0.8s", color: "text-amber-200" },
  { top: "24%", left: "18%", size: 10, delay: "1.4s", color: "text-purple-200" },
  { top: "22%", left: "90%", size: 11, delay: "0.4s", color: "text-cyan-300" },
  { top: "42%", left: "6%", size: 13, delay: "1.9s", color: "text-amber-200" },
  { top: "48%", left: "93%", size: 10, delay: "1.1s", color: "text-cyan-200" },
  { top: "68%", left: "12%", size: 11, delay: "2.3s", color: "text-purple-200" },
  { top: "74%", left: "86%", size: 14, delay: "0.6s", color: "text-amber-200" },
];

export function SparkleStar({
  className = "",
  size = 14,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 1L14.6 9.4L23 12L14.6 14.6L12 23L9.4 14.6L1 12L9.4 9.4L12 1Z" />
    </svg>
  );
}

export function FairytaleBackdrop({
  showCastle = true,
}: {
  showCastle?: boolean;
}) {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-gradient-to-b from-[#070A20] via-[#0F123B] to-[#190F3B]">
      {/* Enchanted Genie Turquoise, Violet & Lamp-Gold Aurora Orbs */}
      <div className="absolute -top-28 left-1/2 h-[26rem] w-[26rem] -translate-x-1/2 rounded-full bg-cyan-400/20 blur-3xl" />
      <div className="absolute top-1/4 -left-24 h-80 w-80 rounded-full bg-purple-500/20 blur-3xl" />
      <div className="absolute right-0 bottom-1/4 h-80 w-80 rounded-full bg-amber-400/15 blur-3xl" />
      <div className="absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-cyan-400/12 blur-3xl" />

      {/* Subtle Palace Silhouette Horizon */}
      {showCastle && (
        <div className="absolute inset-x-0 bottom-0 h-56 opacity-30 sm:h-72">
          <Image
            src="/theme/fairytale-castle.jpg"
            alt=""
            fill
            priority={false}
            sizes="100vw"
            className="object-cover object-bottom mix-blend-screen"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#070A20] via-[#070A20]/35 to-[#070A20]" />
        </div>
      )}

      {/* Twinkling Genie Wish Stars */}
      {SPARKLES.map((s, idx) => (
        <div
          key={idx}
          className={`fairy-twinkle absolute ${s.color}`}
          style={{
            top: s.top,
            left: s.left,
            animationDelay: s.delay,
          }}
        >
          <SparkleStar size={s.size} />
        </div>
      ))}
    </div>
  );
}
