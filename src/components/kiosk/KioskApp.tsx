"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Heart, Lock, RotateCcw, Sparkles } from "lucide-react";
import { DEFAULT_KIOSK_SETTINGS, GARMENT_CATALOG } from "@/lib/catalog";
import type { Garment, GarmentVariant, TryOnResultItem } from "@/lib/types";
import { FairytaleBackdrop } from "./FairytaleBackdrop";
import { FullscreenMirror } from "./FullscreenMirror";
import { GenieCompanion, MagicLampCompanion } from "./GenieCompanions";
import { ProductSelector } from "./ProductSelector";
import { TermsPopup } from "./TermsPopup";

type KioskView = "terms" | "products" | "mirror" | "thankyou";

function makeSessionId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().replace(/-/g, "").slice(0, 20);
  }
  return `kiosk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function KioskApp() {
  const [view, setView] = useState<KioskView>("terms");
  const [termsAccepted, setTermsAccepted] = useState<boolean>(false);

  const [sessionId, setSessionId] = useState<string>("");
  const [selectedGarment, setSelectedGarment] = useState<Garment | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<GarmentVariant | null>(
    null
  );
  const [selectedSize, setSelectedSize] = useState<string>("M");
  const [capturedPhotoSrc, setCapturedPhotoSrc] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState<boolean>(false);

  const [activeResult, setActiveResult] = useState<TryOnResultItem | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [catalog, setCatalog] = useState<Garment[]>(GARMENT_CATALOG);
  const lastActivityRef = useRef<number>(0);

  useEffect(() => {
    fetch("/api/catalog?active=true", { cache: "no-store" })
      .then((r) => r.json())
      .then((data: { items?: Garment[] }) => {
        if (Array.isArray(data.items) && data.items.length > 0) {
          setCatalog(data.items);
        }
      })
      .catch(() => undefined);
  }, []);

  const resetSession = useCallback(async () => {
    const closingId = sessionId;
    setView("terms");
    setTermsAccepted(false);
    setSelectedGarment(null);
    setSelectedVariant(null);
    setSelectedSize("M");
    setCapturedPhotoSrc("");
    setIsGenerating(false);
    setActiveResult(null);
    setErrorMessage("");
    setSessionId(makeSessionId());

    if (closingId) {
      fetch(`/api/session/${closingId}`, { method: "DELETE" }).catch(
        () => undefined
      );
    }
  }, [sessionId]);

  const finishWithThankYou = useCallback(() => {
    setView("thankyou");
    window.setTimeout(() => {
      resetSession();
    }, 2400);
  }, [resetSession]);

  const touchActivity = useCallback(() => {
    lastActivityRef.current = Date.now();
  }, []);

  useEffect(() => {
    if (view === "terms" || view === "thankyou" || isGenerating) return;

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
  }, [isGenerating, resetSession, touchActivity, view]);

  const runTryOn = useCallback(
    async (
      photoSrc: string,
      garment: Garment,
      variant?: GarmentVariant | null,
      size?: string
    ) => {
      if (!photoSrc) return;
      const activeSessionId = sessionId || makeSessionId();
      if (!sessionId) setSessionId(activeSessionId);

      setIsGenerating(true);
      setErrorMessage("");

      try {
        const bodyPayload: Record<string, string> = {
          sessionId: activeSessionId,
          garmentId: garment.id,
          variantId: variant?.id ?? garment.variants?.[0]?.id ?? "",
          selectedSize: size ?? garment.sizes[0] ?? "M",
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
      }
    },
    [sessionId]
  );

  const handleProceedFromTerms = () => {
    if (!termsAccepted) return;
    if (!sessionId) setSessionId(makeSessionId());
    setView("products");
  };

  const handleTryProduct = (
    garment: Garment,
    variant?: GarmentVariant | null,
    size?: string
  ) => {
    const resolvedVariant = variant ?? garment.variants?.[0] ?? null;
    const resolvedSize = size ?? garment.sizes[0] ?? "M";
    setSelectedGarment(garment);
    setSelectedVariant(resolvedVariant);
    setSelectedSize(resolvedSize);
    setActiveResult(null);
    setErrorMessage("");
    setView("mirror");
    if (capturedPhotoSrc) {
      runTryOn(capturedPhotoSrc, garment, resolvedVariant, resolvedSize);
    }
  };

  const handlePhotoCaptured = (photoSrc: string) => {
    if (!sessionId) setSessionId(makeSessionId());
    setCapturedPhotoSrc(photoSrc);
    setActiveResult(null);
    setErrorMessage("");
    if (selectedGarment) {
      runTryOn(photoSrc, selectedGarment, selectedVariant, selectedSize);
    }
  };

  const handleSelectColor = (variant: GarmentVariant) => {
    setSelectedVariant(variant);
    if (capturedPhotoSrc && selectedGarment && !isGenerating) {
      runTryOn(capturedPhotoSrc, selectedGarment, variant, selectedSize);
    }
  };

  return (
    <div className="relative flex min-h-dvh w-full flex-col overflow-x-hidden bg-[#070A20] text-slate-100">
      {view === "products" || view === "thankyou" ? (
        <FairytaleBackdrop showCastle />
      ) : null}

      {/* Minimal Floating Top Bar */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between px-4 py-3 sm:px-6">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-300/25 bg-[#0C123B]/80 px-3.5 py-1.5 text-xs font-bold tracking-widest text-white shadow backdrop-blur-md">
          <Sparkles className="h-3.5 w-3.5 text-amber-200" />
          <span className="fairy-shimmer-text">
            {DEFAULT_KIOSK_SETTINGS.brandName}
          </span>
        </span>

        <div className="pointer-events-auto flex items-center gap-2">
          {view !== "terms" && view !== "thankyou" && (
            <button
              type="button"
              onClick={resetSession}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-cyan-300/25 bg-[#0C123B]/80 px-3.5 py-1.5 text-xs font-semibold text-cyan-100 backdrop-blur-md transition hover:bg-[#16205E]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          )}

          <Link
            href="/admin"
            aria-label="Admin"
            title="Admin"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-cyan-300/15 bg-[#0C123B]/70 text-cyan-100/60 backdrop-blur-md transition hover:bg-[#16205E] hover:text-white"
          >
            <Lock className="h-3.5 w-3.5" />
          </Link>
        </div>
      </header>

      {/* Compact Error Pill */}
      {errorMessage && (
        <div className="fixed top-16 left-1/2 z-40 flex w-[92%] max-w-md -translate-x-1/2 items-center justify-between gap-2 rounded-full border border-rose-400/40 bg-zinc-950/90 px-4 py-2 text-xs text-rose-100 backdrop-blur-md">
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

      {/* Stage 1: Welcome + Terms Popup */}
      {view === "terms" && (
        <TermsPopup
          accepted={termsAccepted}
          onToggleAccepted={setTermsAccepted}
          onProceed={handleProceedFromTerms}
        />
      )}

      {/* Stage 2: Product Selection with 'Try' button */}
      {view === "products" && (
        <ProductSelector
          catalog={catalog}
          hasCapturedPhoto={Boolean(capturedPhotoSrc)}
          onTryProduct={handleTryProduct}
        />
      )}

      {/* Stage 3 & 4: Full-Screen Mirror -> Progress Bar -> QR & Thank You */}
      {view === "mirror" && selectedGarment && (
        <FullscreenMirror
          selectedGarment={selectedGarment}
          selectedVariant={selectedVariant}
          selectedSize={selectedSize}
          mirrorCamera={DEFAULT_KIOSK_SETTINGS.mirrorCamera}
          autoCaptureHoldMs={DEFAULT_KIOSK_SETTINGS.autoCaptureHoldMs}
          autoCaptureCountdownSec={
            DEFAULT_KIOSK_SETTINGS.autoCaptureCountdownSec
          }
          capturedPhotoSrc={capturedPhotoSrc}
          activeResult={activeResult}
          isGenerating={isGenerating}
          onPhotoCaptured={handlePhotoCaptured}
          onSelectColor={handleSelectColor}
          onSelectSize={setSelectedSize}
          onChangeProduct={() => setView("products")}
          onRetakePhoto={() => {
            setCapturedPhotoSrc("");
            setActiveResult(null);
            setErrorMessage("");
          }}
          onFinishSession={finishWithThankYou}
        />
      )}

      {/* Brief Warm Genie Farewell Screen before returning to Terms */}
      {view === "thankyou" && (
        <div className="relative z-10 flex flex-1 flex-col items-center justify-center gap-5 px-6 text-center">
          <div className="flex items-center gap-5">
            <GenieCompanion size="lg" />
            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-amber-300/50 bg-[#141A5C]/90 shadow-[0_0_25px_rgba(34,211,238,0.45)]">
              <Heart className="h-7 w-7 text-cyan-200" />
            </div>
            <MagicLampCompanion size="lg" />
          </div>
          <h2 className="fairy-shimmer-text text-3xl font-bold sm:text-4xl">
            Dhanyavaad! Thank you for visiting VirtuMa
          </h2>
          <p className="text-sm text-cyan-100/80">
            May all your style wishes shine — your private session is cleared!
          </p>
        </div>
      )}
    </div>
  );
}
