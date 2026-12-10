"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Clock, RotateCcw, Settings, Sparkles } from "lucide-react";
import { DEFAULT_KIOSK_SETTINGS, GARMENT_CATALOG } from "@/lib/catalog";
import type { Garment, KioskStep, TryOnResultItem } from "@/lib/types";
import { AttractScreen } from "./AttractScreen";
import { FittingStudio } from "./FittingStudio";

function makeSessionId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().replace(/-/g, "").slice(0, 20);
  }
  return `kiosk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function KioskApp() {
  const [step, setStep] = useState<KioskStep>("idle");
  const [initialPendingGarment, setInitialPendingGarment] =
    useState<Garment | null>(null);
  const [sessionId, setSessionId] = useState<string>("");
  const [mirrorCamera, setMirrorCamera] = useState<boolean>(
    DEFAULT_KIOSK_SETTINGS.mirrorCamera
  );

  const [capturedPhotoSrc, setCapturedPhotoSrc] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generatingGarment, setGeneratingGarment] = useState<Garment | null>(
    null
  );

  const [history, setHistory] = useState<TryOnResultItem[]>([]);
  const [activeResult, setActiveResult] = useState<TryOnResultItem | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>("");

  const [catalog, setCatalog] = useState<Garment[]>(GARMENT_CATALOG);
  const [providerLabel, setProviderLabel] = useState<string>("AI Try-On");
  const [idleRemainingSec, setIdleRemainingSec] = useState<number>(
    DEFAULT_KIOSK_SETTINGS.idleTimeoutSeconds
  );
  const lastActivityRef = useRef<number>(0);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((data: { activeProviderLabel?: string }) => {
        if (data.activeProviderLabel) {
          setProviderLabel(data.activeProviderLabel);
        }
      })
      .catch(() => undefined);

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
    setStep("idle");
    setInitialPendingGarment(null);
    setCapturedPhotoSrc("");
    setIsGenerating(false);
    setGeneratingGarment(null);
    setHistory([]);
    setActiveResult(null);
    setErrorMessage("");
    setSessionId(makeSessionId());
    setIdleRemainingSec(DEFAULT_KIOSK_SETTINGS.idleTimeoutSeconds);

    if (closingId) {
      fetch(`/api/session/${closingId}`, { method: "DELETE" }).catch(
        () => undefined
      );
    }
  }, [sessionId]);

  const touchActivity = useCallback(() => {
    lastActivityRef.current = Date.now();
    setIdleRemainingSec(DEFAULT_KIOSK_SETTINGS.idleTimeoutSeconds);
  }, []);

  useEffect(() => {
    if (step === "idle" || isGenerating) return;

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
      const remaining = DEFAULT_KIOSK_SETTINGS.idleTimeoutSeconds - elapsedSec;
      if (remaining <= 0) {
        resetSession();
      } else {
        setIdleRemainingSec(remaining);
      }
    }, 1000);

    return () => {
      events.forEach((evt) => window.removeEventListener(evt, onInteract));
      window.clearInterval(timer);
    };
  }, [isGenerating, resetSession, step, touchActivity]);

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

        setHistory((prev) => [data, ...prev]);
        setActiveResult(data);
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : "Could not generate try-on preview"
        );
      } finally {
        setIsGenerating(false);
        setGeneratingGarment(null);
      }
    },
    [sessionId]
  );

  const handleStart = (preselectedGarment?: Garment) => {
    if (!sessionId) setSessionId(makeSessionId());
    setInitialPendingGarment(preselectedGarment ?? null);
    setCapturedPhotoSrc("");
    setActiveResult(null);
    setHistory([]);
    setErrorMessage("");
    setStep("studio");
  };

  const handlePhotoReady = (
    photoSrc: string,
    pendingGarment?: Garment | null
  ) => {
    setCapturedPhotoSrc(photoSrc);
    setActiveResult(null);
    setHistory([]);
    setErrorMessage("");
    if (pendingGarment) {
      runTryOn(photoSrc, pendingGarment);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-zinc-950 text-zinc-100">
      {/* Compact Top Kiosk Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-zinc-950/90 px-4 py-2.5 backdrop-blur-xl sm:px-6">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-zinc-950">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="text-sm font-bold tracking-widest text-white">
              {DEFAULT_KIOSK_SETTINGS.brandName}
            </span>
            <span className="hidden rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] font-medium text-zinc-300 sm:inline-block">
              {providerLabel}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {step === "studio" && idleRemainingSec <= 25 && (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-200">
                <Clock className="h-3.5 w-3.5" />
                <span>{idleRemainingSec}s</span>
              </div>
            )}

            {step === "studio" && (
              <button
                type="button"
                onClick={resetSession}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-semibold text-zinc-200 transition hover:bg-white/15"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            )}

            <Link
              href="/admin"
              title="Admin Catalog"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:bg-white/15 hover:text-white"
            >
              <Settings className="h-3.5 w-3.5" />
              <span>Admin</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Error Toast */}
      {errorMessage && (
        <div className="mx-auto mt-2 flex w-full max-w-7xl items-center justify-between gap-3 rounded-2xl border border-rose-400/30 bg-rose-500/15 px-4 py-2.5 text-xs text-rose-100">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-300" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage("")}
            className="font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Stage */}
      <main className="flex flex-1 flex-col">
        {step === "idle" && <AttractScreen catalog={catalog} onStart={handleStart} />}

        {step === "studio" && (
          <FittingStudio
            catalog={catalog}
            initialPendingGarment={initialPendingGarment}
            mirrorCamera={mirrorCamera}
            autoCaptureHoldMs={DEFAULT_KIOSK_SETTINGS.autoCaptureHoldMs}
            autoCaptureCountdownSec={
              DEFAULT_KIOSK_SETTINGS.autoCaptureCountdownSec
            }
            capturedPhotoSrc={capturedPhotoSrc}
            activeResult={activeResult}
            history={history}
            isGenerating={isGenerating}
            generatingGarment={generatingGarment}
            onToggleMirror={() => setMirrorCamera((v) => !v)}
            onPhotoReady={handlePhotoReady}
            onTryGarment={(garment) => runTryOn(capturedPhotoSrc, garment)}
            onSelectHistory={(item) => setActiveResult(item)}
          />
        )}
      </main>
    </div>
  );
}
