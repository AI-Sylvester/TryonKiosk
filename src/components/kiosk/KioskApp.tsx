"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, Clock, RotateCcw, Sparkles } from "lucide-react";
import { DEFAULT_KIOSK_SETTINGS, SAMPLE_MODELS } from "@/lib/catalog";
import type { Garment, KioskStep, TryOnResultItem } from "@/lib/types";
import { AttractScreen } from "./AttractScreen";
import { SmartCapture } from "./SmartCapture";
import { ReviewPhoto } from "./ReviewPhoto";
import { GarmentCatalog } from "./GarmentCatalog";
import { GeneratingOverlay } from "./GeneratingOverlay";
import { ResultCompare } from "./ResultCompare";

function makeSessionId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().replace(/-/g, "").slice(0, 20);
  }
  return `kiosk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function KioskApp() {
  const [step, setStep] = useState<KioskStep>("idle");
  const [sessionId, setSessionId] = useState<string>("");
  const [mirrorCamera, setMirrorCamera] = useState<boolean>(
    DEFAULT_KIOSK_SETTINGS.mirrorCamera
  );

  const [capturedPhotoSrc, setCapturedPhotoSrc] = useState<string>("");
  const [captureSourceLabel, setCaptureSourceLabel] = useState<string>("");
  const [selectedGarment, setSelectedGarment] = useState<Garment | null>(null);

  const [history, setHistory] = useState<TryOnResultItem[]>([]);
  const [activeResult, setActiveResult] = useState<TryOnResultItem | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>("");

  const [providerLabel, setProviderLabel] = useState<string>("Demo Preview Engine");
  const [idleRemainingSec, setIdleRemainingSec] = useState<number>(
    DEFAULT_KIOSK_SETTINGS.idleTimeoutSeconds
  );
  const lastActivityRef = useRef<number>(0);

  // Fetch active AI provider info on mount
  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((data: { activeProviderLabel?: string }) => {
        if (data.activeProviderLabel) {
          setProviderLabel(data.activeProviderLabel);
        }
      })
      .catch(() => undefined);
  }, []);

  const resetSession = useCallback(async () => {
    const closingId = sessionId;
    setStep("idle");
    setCapturedPhotoSrc("");
    setCaptureSourceLabel("");
    setSelectedGarment(null);
    setHistory([]);
    setActiveResult(null);
    setErrorMessage("");
    setSessionId(makeSessionId());
    setIdleRemainingSec(DEFAULT_KIOSK_SETTINGS.idleTimeoutSeconds);

    if (closingId) {
      fetch(`/api/session/${closingId}`, { method: "DELETE" }).catch(() => undefined);
    }
  }, [sessionId]);

  const touchActivity = useCallback(() => {
    lastActivityRef.current = Date.now();
    setIdleRemainingSec(DEFAULT_KIOSK_SETTINGS.idleTimeoutSeconds);
  }, []);

  // Track user touch/pointer/keyboard activity and auto-reset after idle timeout
  useEffect(() => {
    if (step === "idle" || step === "generating") return;

    lastActivityRef.current = Date.now();
    const events = ["pointerdown", "keydown", "touchstart", "mousemove"];
    const onInteract = () => touchActivity();
    events.forEach((evt) => window.addEventListener(evt, onInteract, { passive: true }));

    const timer = window.setInterval(() => {
      const elapsedSec = Math.floor((Date.now() - lastActivityRef.current) / 1000);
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
  }, [resetSession, step, touchActivity]);

  const handleStartFitting = () => {
    if (!sessionId) setSessionId(makeSessionId());
    setStep("capture");
  };

  const handleQuickDemo = () => {
    if (!sessionId) setSessionId(makeSessionId());
    const model = SAMPLE_MODELS[0];
    setCapturedPhotoSrc(model.imageUrl);
    setCaptureSourceLabel(model.label);
    setErrorMessage("");
    setStep("catalog");
  };

  const handleCaptured = (src: string, sourceLabel: string) => {
    setCapturedPhotoSrc(src);
    setCaptureSourceLabel(sourceLabel);
    setErrorMessage("");
    setStep("review");
  };

  const handleSelectGarment = async (garment: Garment) => {
    if (!capturedPhotoSrc) return;
    const activeSessionId = sessionId || makeSessionId();
    if (!sessionId) setSessionId(activeSessionId);
    setSelectedGarment(garment);
    setErrorMessage("");
    setStep("generating");

    try {
      const bodyPayload: Record<string, string> = {
        sessionId: activeSessionId,
        garmentId: garment.id,
      };

      if (capturedPhotoSrc.startsWith("data:")) {
        bodyPayload.personDataUrl = capturedPhotoSrc;
      } else {
        bodyPayload.personSampleUrl = capturedPhotoSrc;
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
      setStep("result");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Could not generate try-on preview";
      setErrorMessage(msg);
      setStep("catalog");
    }
  };

  const stepIndex =
    step === "capture" || step === "review"
      ? 1
      : step === "catalog"
      ? 2
      : step === "generating" || step === "result"
      ? 3
      : 0;

  return (
    <div className="flex min-h-screen flex-col bg-zinc-950 text-zinc-100">
      {/* Persistent Kiosk Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-zinc-950/85 px-4 py-3 backdrop-blur-xl sm:px-8">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-zinc-950">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-widest text-white">
                {DEFAULT_KIOSK_SETTINGS.brandName}
              </div>
              <div className="text-[11px] text-zinc-400">{providerLabel}</div>
            </div>
          </div>

          {/* Step Breadcrumbs */}
          {step !== "idle" && (
            <nav
              aria-label="Fitting steps"
              className="hidden items-center gap-2 text-xs font-medium md:flex"
            >
              {[
                { num: 1, label: "Capture" },
                { num: 2, label: "Catalog" },
                { num: 3, label: "Try On" },
              ].map((item) => {
                const active = stepIndex === item.num;
                const done = stepIndex > item.num;
                return (
                  <div
                    key={item.num}
                    className={`flex items-center gap-2 rounded-full px-3 py-1 ${
                      active
                        ? "bg-white text-zinc-950"
                        : done
                        ? "bg-emerald-500/15 text-emerald-200"
                        : "bg-zinc-900 text-zinc-500"
                    }`}
                  >
                    <span>
                      {item.num}. {item.label}
                    </span>
                  </div>
                );
              })}
            </nav>
          )}

          {/* Idle countdown + Reset button */}
          <div className="flex items-center gap-2.5">
            {step !== "idle" && idleRemainingSec <= 25 && (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200">
                <Clock className="h-3.5 w-3.5" />
                <span>Resetting in {idleRemainingSec}s</span>
              </div>
            )}

            {step !== "idle" && (
              <button
                type="button"
                onClick={resetSession}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-white/15"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Error Banner */}
      {errorMessage && (
        <div className="mx-auto mt-4 flex w-full max-w-6xl items-center justify-between gap-3 rounded-2xl border border-rose-400/30 bg-rose-500/15 px-4 py-3 text-sm text-rose-100">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-300" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage("")}
            className="text-xs font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Stage */}
      <main className="flex flex-1 flex-col">
        {step === "idle" && (
          <AttractScreen
            brandName={DEFAULT_KIOSK_SETTINGS.brandName}
            tagline={DEFAULT_KIOSK_SETTINGS.tagline}
            onStart={handleStartFitting}
            onQuickDemo={handleQuickDemo}
          />
        )}

        {step === "capture" && (
          <SmartCapture
            mirrorCamera={mirrorCamera}
            autoCaptureHoldMs={DEFAULT_KIOSK_SETTINGS.autoCaptureHoldMs}
            autoCaptureCountdownSec={DEFAULT_KIOSK_SETTINGS.autoCaptureCountdownSec}
            onToggleMirror={() => setMirrorCamera((v) => !v)}
            onCaptured={handleCaptured}
            onBack={() => setStep("idle")}
          />
        )}

        {step === "review" && capturedPhotoSrc && (
          <ReviewPhoto
            photoSrc={capturedPhotoSrc}
            sourceLabel={captureSourceLabel}
            onRetake={() => setStep("capture")}
            onConfirm={() => setStep("catalog")}
          />
        )}

        {step === "catalog" && capturedPhotoSrc && (
          <GarmentCatalog
            capturedPhotoSrc={capturedPhotoSrc}
            activeProviderLabel={providerLabel}
            onSelectGarment={handleSelectGarment}
            onRetakePhoto={() => setStep("capture")}
          />
        )}

        {step === "generating" && capturedPhotoSrc && selectedGarment && (
          <GeneratingOverlay
            photoSrc={capturedPhotoSrc}
            garment={selectedGarment}
          />
        )}

        {step === "result" && capturedPhotoSrc && activeResult && (
          <ResultCompare
            originalPhotoSrc={capturedPhotoSrc}
            activeResult={activeResult}
            history={history}
            onSelectHistory={(item) => setActiveResult(item)}
            onTryAnother={() => setStep("catalog")}
            onEndSession={resetSession}
          />
        )}
      </main>
    </div>
  );
}
