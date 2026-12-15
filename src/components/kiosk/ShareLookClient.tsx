"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Download, Loader2, ShieldAlert, ShieldCheck, Sparkles } from "lucide-react";
import { formatPrice } from "@/lib/catalog";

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
    <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-950 px-4 py-8 text-zinc-100">
      <div className="w-full max-w-md rounded-3xl border border-white/15 bg-zinc-900/80 p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="inline-flex items-center gap-2 text-xs font-bold tracking-widest text-white uppercase">
            <Sparkles className="h-4 w-4 text-amber-300" />
            <span>VirtuMa</span>
          </div>
          <span className="text-[11px] text-zinc-400">Mobile Fitting Pass</span>
        </div>

        {loading && (
          <div className="flex aspect-[3/4] flex-col items-center justify-center gap-3 rounded-2xl bg-zinc-950">
            <Loader2 className="h-7 w-7 animate-spin text-amber-300" />
            <span className="text-sm text-zinc-400">Loading your look…</span>
          </div>
        )}

        {!loading && error && (
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-white/10 bg-zinc-950 p-8 text-center">
            <ShieldAlert className="h-10 w-10 text-amber-300" />
            <div>
              <h1 className="text-lg font-semibold text-white">Look Expired</h1>
              <p className="mt-1 text-sm text-zinc-400">{error}</p>
            </div>
            <Link
              href="/"
              className="rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-zinc-950"
            >
              Return to Kiosk
            </Link>
          </div>
        )}

        {!loading && record && (
          <div className="flex flex-col gap-4">
            <div className="relative aspect-[3/4] overflow-hidden rounded-2xl border border-white/15 bg-zinc-950">
              <img
                src={imageUrl}
                alt={record.garmentName}
                className="h-full w-full object-cover"
              />
            </div>

            <div>
              <div className="text-xs font-semibold tracking-wider text-amber-200 uppercase">
                {record.garmentBrand}
              </div>
              <h1 className="mt-0.5 text-xl font-semibold text-white">
                {record.garmentName}
              </h1>
              <div className="mt-1 text-sm text-zinc-300">
                {formatPrice(record.garmentPrice, record.garmentCurrency)}
              </div>
            </div>

            <a
              href={downloadUrl}
              download={`tryon-${record.id}.png`}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-amber-100"
            >
              <Download className="h-4 w-4" />
              <span>Save Photo to Device</span>
            </a>

            <div className="flex items-center gap-2 text-[11px] text-zinc-400">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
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
