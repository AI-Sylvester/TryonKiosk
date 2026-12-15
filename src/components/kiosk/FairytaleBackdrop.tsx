"use client";

import Image from "next/image";

const SPARKLES = [
  { top: "8%", left: "10%", size: 12, delay: "0s", color: "text-sky-200" },
  { top: "14%", left: "82%", size: 14, delay: "0.8s", color: "text-amber-200" },
  { top: "24%", left: "18%", size: 10, delay: "1.4s", color: "text-pink-200" },
  { top: "22%", left: "90%", size: 11, delay: "0.4s", color: "text-sky-300" },
  { top: "42%", left: "6%", size: 13, delay: "1.9s", color: "text-amber-200" },
  { top: "48%", left: "93%", size: 10, delay: "1.1s", color: "text-sky-200" },
  { top: "68%", left: "12%", size: 11, delay: "2.3s", color: "text-pink-200" },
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
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-gradient-to-b from-[#070B22] via-[#0E163D] to-[#131136]">
      {/* Enchanted Cinderella Aurora Orbs */}
      <div className="absolute -top-28 left-1/2 h-[26rem] w-[26rem] -translate-x-1/2 rounded-full bg-sky-400/20 blur-3xl" />
      <div className="absolute top-1/4 -left-24 h-80 w-80 rounded-full bg-indigo-400/18 blur-3xl" />
      <div className="absolute right-0 bottom-1/4 h-80 w-80 rounded-full bg-amber-300/12 blur-3xl" />
      <div className="absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-pink-400/12 blur-3xl" />

      {/* Subtle Enchanted Palace Silhouette at Horizon */}
      {showCastle && (
        <div className="absolute inset-x-0 bottom-0 h-56 opacity-35 sm:h-72">
          <Image
            src="/theme/fairytale-castle.jpg"
            alt=""
            fill
            priority={false}
            sizes="100vw"
            className="object-cover object-bottom mix-blend-screen"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#070B22] via-[#070B22]/35 to-[#070B22]" />
        </div>
      )}

      {/* Twinkling Fairy Dust Stars */}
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
