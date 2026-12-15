"use client";

import Image from "next/image";

const SPARKLES = [
  { top: "7%", left: "9%", size: 12, delay: "0s", color: "text-cyan-200" },
  { top: "13%", left: "84%", size: 14, delay: "0.7s", color: "text-amber-200" },
  { top: "24%", left: "16%", size: 10, delay: "1.3s", color: "text-purple-200" },
  { top: "21%", left: "91%", size: 11, delay: "0.4s", color: "text-cyan-300" },
  { top: "41%", left: "5%", size: 13, delay: "1.8s", color: "text-amber-200" },
  { top: "49%", left: "94%", size: 10, delay: "1.1s", color: "text-cyan-200" },
  { top: "67%", left: "11%", size: 11, delay: "2.2s", color: "text-purple-200" },
  { top: "74%", left: "87%", size: 14, delay: "0.5s", color: "text-amber-200" },
];

const RISING_MOTES = [
  { bottom: "10%", left: "22%", delay: "0s", color: "bg-cyan-300" },
  { bottom: "14%", left: "48%", delay: "1.1s", color: "bg-amber-200" },
  { bottom: "8%", left: "66%", delay: "2.1s", color: "bg-cyan-200" },
  { bottom: "18%", left: "78%", delay: "0.6s", color: "bg-purple-300" },
  { bottom: "12%", left: "34%", delay: "1.7s", color: "bg-amber-300" },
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
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-gradient-to-b from-[#05081A] via-[#0B1033] to-[#150E36]">
      {/* Animated Cosmic Genie Auroras */}
      <div className="magic-aura absolute -top-28 left-1/2 h-[28rem] w-[28rem] -translate-x-1/2 rounded-full bg-cyan-400/18 blur-3xl" />
      <div className="absolute top-1/4 -left-24 h-80 w-80 rounded-full bg-violet-500/18 blur-3xl" />
      <div className="absolute right-0 bottom-1/4 h-80 w-80 rounded-full bg-amber-400/12 blur-3xl" />
      <div className="absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-cyan-400/12 blur-3xl" />

      {/* Subtle Palace Silhouette Horizon */}
      {showCastle && (
        <div className="absolute inset-x-0 bottom-0 h-56 opacity-25 sm:h-72">
          <Image
            src="/theme/fairytale-castle.jpg"
            alt=""
            fill
            priority={false}
            sizes="100vw"
            className="object-cover object-bottom mix-blend-screen"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#05081A] via-[#05081A]/40 to-[#05081A]" />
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

      {/* Rising Magic Stardust Motes */}
      {RISING_MOTES.map((m, idx) => (
        <span
          key={idx}
          className={`magic-rise absolute h-1.5 w-1.5 rounded-full blur-[0.5px] ${m.color}`}
          style={{
            bottom: m.bottom,
            left: m.left,
            animationDelay: m.delay,
          }}
        />
      ))}
    </div>
  );
}
