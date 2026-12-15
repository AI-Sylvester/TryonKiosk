"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Lock, RotateCcw } from "lucide-react";
import { DEFAULT_KIOSK_SETTINGS, GARMENT_CATALOG } from "@/lib/catalog";
import type { Garment, TryOnResultItem } from "@/lib/types";
import { FullscreenMirror } from "./FullscreenMirror";

function makeSessionId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().replace(/-/g, "").slice(0, 20);
  }
  return `kiosk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function KioskApp() {
  const [sessionId, setSessionId] = useState<string>("");
  const [sessionResetKey, setSessionResetKey] = useState<number>(0);
  const [capturedPhotoSrc, setCapturedPhotoSrc] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generatingGarment, setGeneratingGarment] = useState<Garment | null>(
    null
  );

  const [activeResult, setActiveResult] = useState<TryOnResultItem | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [catalog, setCatalog] = useState<Garment[]>(GARMENT_CATALOG);
  const lastActivityRef = useRef<number>(0);

  useEffect(() => {
    fetch("/api/catalog?active=true", { cache: "no-store" })
      .then((r) => r.json())
      .then((data: { items?: Garment[] }) => {
        if (Array.isArray(data.items)) {
          setCatalog(data.items);
        }
      })
      .catch(() => undefined);
  }, []);

  const resetSession = useCallback(async () => {
    const closingId = sessionId;
    setCapturedPhotoSrc("");
    setIsGenerating(false);
    setGeneratingGarment(null);
    setActiveResult(null);
    setErrorMessage("");
    setSessionId(makeSessionId());
    setSessionResetKey((k) => k + 1);

    if (closingId) {
      fetch(`/api/session/${closingId}`, { method: "DELETE" }).catch(
        () => undefined
      );
    }
  }, [sessionId]);

  const touchActivity = useCallback(() => {
    lastActivityRef.current = Date.now();
  }, []);

  // Auto-wipe back to live full-screen mirror after 60s inactivity when a photo is active
  useEffect(() => {
    if (!capturedPhotoSrc || isGenerating) return;

    lastActivityRef.current = Date.now();
    const events = ["pointerdown", "keydown", "touchstart", "mousemove"];
    const onInteract = () => touchActivity();
    events.forEach((evt) =>
      window.addEventListener(evt, onInteract, { passive: true })
    );

    const timer = window.setInterval(() => {
      const elapsedSec = Math.floor(
        (Date.now() - lastActivityRef.current) / 1000
      );
      if (elapsedSec >= DEFAULT_KIOSK_SETTINGS.idleTimeoutSeconds) {
        resetSession();
      }
    }, 1000);

    return () => {
      events.forEach((evt) => window.removeEventListener(evt, onInteract));
      window.clearInterval(timer);
    };
  }, [capturedPhotoSrc, isGenerating, resetSession, touchActivity]);

  const runTryOn = useCallback(
    async (photoSrc: string, garment: Garment) => {
      if (!photoSrc) return;
      const activeSessionId = sessionId || makeSessionId();
      if (!sessionId) setSessionId(activeSessionId);

      setGeneratingGarment(garment);
      setIsGenerating(true);
      setErrorMessage("");

      try {
        const bodyPayload: Record<string, string> = {
          sessionId: activeSessionId,
          garmentId: garment.id,
        };

        if (photoSrc.startsWith("data:")) {
          bodyPayload.personDataUrl = photoSrc;
        } else {
          bodyPayload.personSampleUrl = photoSrc;
        }

        const res = await fetch("/api/tryon", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(bodyPayload),
        });

        const data = (await res.json()) as TryOnResultItem & { error?: string };
        if (!res.ok) {
          throw new Error(data.error || "Virtual try-on failed");
        }

        setActiveResult(data);
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : "Could not generate try-on"
        );
      } finally {
        setIsGenerating(false);
        setGeneratingGarment(null);
      }
    },
    [sessionId]
  );

  const handlePhotoReady = (
    photoSrc: string,
    pendingGarment?: Garment | null
  ) => {
    if (!sessionId) setSessionId(makeSessionId());
    setCapturedPhotoSrc(photoSrc);
    setActiveResult(null);
    setErrorMessage("");
    if (pendingGarment) {
      runTryOn(photoSrc, pendingGarment);
    }
  };

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-zinc-950 text-zinc-100">
      {/* Minimal Floating Top Bar */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-center justify-between px-4 py-3 sm:px-6">
        <span className="rounded-full bg-zinc-950/55 px-3.5 py-1.5 text-xs font-bold tracking-widest text-white backdrop-blur-md">
          {DEFAULT_KIOSK_SETTINGS.brandName}
        </span>

        <div className="pointer-events-auto flex items-center gap-2">
          {capturedPhotoSrc && (
            <button
              type="button"
              onClick={resetSession}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-zinc-950/65 px-3.5 py-1.5 text-xs font-semibold text-white ring-1 ring-white/20 backdrop-blur-md transition hover:bg-zinc-900"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          )}

          <Link
            href="/admin"
            aria-label="Admin"
            title="Admin"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-950/45 text-white/45 backdrop-blur-md transition hover:bg-zinc-900 hover:text-white"
          >
            <Lock className="h-3.5 w-3.5" />
          </Link>
        </div>
      </header>

      {/* Compact Error Pill */}
      {errorMessage && (
        <div className="absolute top-16 left-1/2 z-40 flex w-[92%] max-w-md -translate-x-1/2 items-center justify-between gap-2 rounded-full border border-rose-400/40 bg-zinc-950/90 px-4 py-2 text-xs text-rose-100 backdrop-blur-md">
          <div className="flex items-center gap-2 truncate">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-300" />
            <span className="truncate">{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage("")}
            className="shrink-0 font-semibold underline"
          >
            OK
          </button>
        </div>
      )}

      {/* Full-Screen Portrait Mirror Stage */}
      <FullscreenMirror
        key={sessionResetKey}
        catalog={catalog}
        mirrorCamera={DEFAULT_KIOSK_SETTINGS.mirrorCamera}
        autoCaptureHoldMs={DEFAULT_KIOSK_SETTINGS.autoCaptureHoldMs}
        autoCaptureCountdownSec={DEFAULT_KIOSK_SETTINGS.autoCaptureCountdownSec}
        capturedPhotoSrc={capturedPhotoSrc}
        activeResult={activeResult}
        isGenerating={isGenerating}
        generatingGarment={generatingGarment}
        onPhotoReady={handlePhotoReady}
        onTryGarment={(garment) => runTryOn(capturedPhotoSrc, garment)}
        onRetake={resetSession}
      />
    </div>
  );
}
