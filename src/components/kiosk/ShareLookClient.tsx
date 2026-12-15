"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Download, Loader2, ShieldAlert, ShieldCheck, Sparkles } from "lucide-react";
import { formatPrice } from "@/lib/catalog";
import { FairytaleBackdrop } from "./FairytaleBackdrop";
import { FloatingGenieSprite } from "./GenieCompanions";

interface SharedRecord {
  id: string;
  sessionId: string;
  garmentName: string;
  garmentBrand: string;
  garmentPrice: number;
  garmentCurrency: string;
  modeLabel: string;
  expiresAt: string;
}

export function ShareLookClient({
  sessionId,
  resultId,
}: {
  sessionId: string;
  resultId: string;
}) {
  const [record, setRecord] = useState<SharedRecord | null>(null);
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    fetch(`/api/session/${sessionId}/${resultId}`)
      .then(async (res) => {
        const data = (await res.json()) as SharedRecord & { error?: string };
        if (!res.ok) {
          throw new Error(data.error || "This look is no longer available.");
        }
        setRecord(data);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Look expired.");
      })
      .finally(() => setLoading(false));
  }, [resultId, sessionId]);

  const imageUrl = `/api/session/${sessionId}/${resultId}/image`;
  const downloadUrl = `${imageUrl}?download=1`;

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-[#05081A] px-4 py-8 text-slate-100">
      <FairytaleBackdrop showCastle />
      <div className="fairy-mirror-glow relative z-10 w-full max-w-md rounded-[2rem] border border-white/15 bg-white/[0.06] p-5 shadow-[0_24px_80px_rgba(3,7,28,0.8)] backdrop-blur-2xl sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <div className="inline-flex items-center gap-2 text-xs font-bold tracking-widest text-white uppercase">
            <Sparkles className="h-4 w-4 text-amber-200" />
            <span className="fairy-shimmer-text">SS Geeenie</span>
          </div>
          <span className="rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-[11px] font-medium text-cyan-200">
            Genie Wish Pass
          </span>
        </div>

        {loading && (
          <div className="flex aspect-[3/4] flex-col items-center justify-center gap-3 rounded-2xl bg-[#070B26]/80">
            <Loader2 className="h-7 w-7 animate-spin text-cyan-300" />
            <span className="text-sm text-indigo-200">Granting your look…</span>
          </div>
        )}

        {!loading && error && (
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-white/10 bg-[#070B26]/80 p-8 text-center">
            <ShieldAlert className="h-10 w-10 text-amber-200" />
            <div>
              <h1 className="text-lg font-semibold text-white">Look Expired</h1>
              <p className="mt-1 text-sm text-indigo-200/80">{error}</p>
            </div>
            <Link
              href="/"
              className="rounded-xl bg-gradient-to-r from-cyan-300 via-sky-200 to-amber-200 px-5 py-2.5 text-sm font-bold text-[#070B24]"
            >
              Return to Kiosk
            </Link>
          </div>
        )}

        {!loading && record && (
          <div className="flex flex-col gap-4">
            <div className="relative aspect-[3/4] overflow-hidden rounded-2xl border border-white/15 bg-[#070B26]/80">
              <img
                src={imageUrl}
                alt={record.garmentName}
                className="h-full w-full object-cover"
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-semibold tracking-wider text-amber-200 uppercase">
                  {record.garmentBrand}
                </div>
                <h1 className="mt-0.5 truncate text-xl font-semibold text-white">
                  {record.garmentName}
                </h1>
                <div className="mt-1 text-sm font-semibold text-cyan-100/90 tabular-nums">
                  {formatPrice(record.garmentPrice, record.garmentCurrency)}
                </div>
              </div>

              <div className="shrink-0">
                <FloatingGenieSprite pose="result" size="sm" />
              </div>
            </div>

            <a
              href={downloadUrl}
              download={`tryon-${record.id}.png`}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-300 via-sky-200 to-amber-200 px-5 py-3 text-sm font-bold text-[#070B24] shadow-[0_8px_28px_rgba(34,211,238,0.3)] transition hover:brightness-105"
            >
              <Download className="h-4 w-4" />
              <span>Save Photo to Device</span>
            </a>

            <div className="flex items-center gap-2 text-[11px] text-indigo-200/80">
              <ShieldCheck className="h-4 w-4 shrink-0 text-cyan-300" />
              <span>
                For your privacy, this try-on link expires automatically after 15
                minutes.
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
