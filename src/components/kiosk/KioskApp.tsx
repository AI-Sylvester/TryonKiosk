"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Lock, RotateCcw, Sparkles } from "lucide-react";
import {
  DEFAULT_KIOSK_SETTINGS,
  DEFAULT_UI_SETTINGS,
  GARMENT_CATALOG,
} from "@/lib/catalog";
import type {
  AppUiSettings,
  Garment,
  GarmentVariant,
  TryOnResultItem,
} from "@/lib/types";
import { FairytaleBackdrop } from "./FairytaleBackdrop";
import { FullscreenMirror } from "./FullscreenMirror";
import { FloatingGenieHero } from "./GenieCompanions";
import { HomeHero } from "./HomeHero";
import { ProductSelector } from "./ProductSelector";
import { TermsPopup } from "./TermsPopup";

type KioskView = "home" | "products" | "mirror" | "thankyou";

function makeSessionId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().replace(/-/g, "").slice(0, 20);
  }
  return `kiosk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function KioskApp() {
  const [view, setView] = useState<KioskView>("home");
  const [termsAccepted, setTermsAccepted] = useState<boolean>(false);
  const [showTermsModal, setShowTermsModal] = useState<boolean>(false);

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
  const [uiSettings, setUiSettings] = useState<AppUiSettings>(
    DEFAULT_UI_SETTINGS
  );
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

    fetch("/api/settings", { cache: "no-store" })
      .then((r) => r.json())
      .then((data: { settings?: AppUiSettings }) => {
        if (data.settings) {
          setUiSettings(data.settings);
        }
      })
      .catch(() => undefined);
  }, []);

  const resetSession = useCallback(async () => {
    const closingId = sessionId;
    setView("home");
    setTermsAccepted(false);
    setShowTermsModal(false);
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
    setShowTermsModal(false);
    setView("thankyou");
    window.setTimeout(() => {
      resetSession();
    }, 2400);
  }, [resetSession]);

  const touchActivity = useCallback(() => {
    lastActivityRef.current = Date.now();
  }, []);

  useEffect(() => {
    const hasActiveActivity =
      view !== "home" || showTermsModal || termsAccepted || Boolean(capturedPhotoSrc);
    if (!hasActiveActivity || view === "thankyou" || isGenerating) return;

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
  }, [
    capturedPhotoSrc,
    isGenerating,
    resetSession,
    showTermsModal,
    termsAccepted,
    touchActivity,
    view,
  ]);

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
    setShowTermsModal(false);
    setView("mirror");
    if (capturedPhotoSrc && selectedGarment) {
      runTryOn(capturedPhotoSrc, selectedGarment, selectedVariant, selectedSize);
    }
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

    if (!termsAccepted) {
      setShowTermsModal(true);
      return;
    }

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

  const isLight = uiSettings.colorMode === "light";
  const isGenie = uiSettings.themeStyle === "genie";

  return (
    <div
      className={`relative flex min-h-dvh w-full flex-col overflow-x-hidden ${
        isLight ? "bg-slate-50 text-slate-900" : "bg-[#070A20] text-slate-100"
      }`}
    >
      {view === "products" || view === "thankyou" ? (
        <FairytaleBackdrop
          showCastle
          themeStyle={uiSettings.themeStyle}
          colorMode={uiSettings.colorMode}
        />
      ) : null}

      {/* Minimal Floating Top Bar aligned with container */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3.5 sm:px-8">
          <span
            className={`inline-flex h-10 items-center gap-2 rounded-full border px-4 text-xs font-bold tracking-widest shadow-lg backdrop-blur-xl ${
              isLight
                ? "border-slate-200/90 bg-white/85 text-slate-900"
                : "border-white/15 bg-[#090F2E]/75 text-white"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            <span className={isGenie && !isLight ? "fairy-shimmer-text" : ""}>
              {DEFAULT_KIOSK_SETTINGS.brandName}
            </span>
          </span>

          <div className="pointer-events-auto flex items-center gap-2">
            {view !== "home" && view !== "thankyou" && (
              <button
                type="button"
                onClick={resetSession}
                className={`inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-xs font-semibold shadow-lg backdrop-blur-xl transition ${
                  isLight
                    ? "border-slate-200/90 bg-white/85 text-slate-800 hover:bg-slate-100"
                    : "border-white/15 bg-[#090F2E]/75 text-cyan-100 hover:border-cyan-300/40 hover:bg-[#131C52]"
                }`}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            )}

            <Link
              href="/admin"
              aria-label="Admin"
              title="Admin"
              className={`flex h-10 w-10 items-center justify-center rounded-full border shadow-lg backdrop-blur-xl transition ${
                isLight
                  ? "border-slate-200/90 bg-white/85 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  : "border-white/15 bg-[#090F2E]/75 text-cyan-100/70 hover:border-cyan-300/40 hover:bg-[#131C52] hover:text-white"
              }`}
            >
              <Lock className="h-3.5 w-3.5" />
            </Link>
          </div>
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

      {/* Stage 1: Home Landing Showcase with Continue button */}
      {view === "home" && (
        <HomeHero
          themeStyle={uiSettings.themeStyle}
          colorMode={uiSettings.colorMode}
          deviceMode={uiSettings.deviceMode}
          onContinue={() => setView("products")}
        />
      )}

      {/* Stage 2: Product Selection with 'Try' button */}
      {view === "products" && (
        <ProductSelector
          catalog={catalog}
          hasCapturedPhoto={Boolean(capturedPhotoSrc)}
          themeStyle={uiSettings.themeStyle}
          colorMode={uiSettings.colorMode}
          deviceMode={uiSettings.deviceMode}
          onTryProduct={handleTryProduct}
        />
      )}

      {/* Terms Popup shown when tapping Try before opening Mirror */}
      {showTermsModal && (
        <TermsPopup
          accepted={termsAccepted}
          themeStyle={uiSettings.themeStyle}
          colorMode={uiSettings.colorMode}
          selectedOutfitName={selectedGarment?.name}
          onToggleAccepted={setTermsAccepted}
          onProceed={handleProceedFromTerms}
          onClose={() => setShowTermsModal(false)}
        />
      )}

      {/* Stage 3 & 4: Full-Screen Mirror -> Progress Bar -> QR & Thank You */}
      {view === "mirror" && selectedGarment && (
        <FullscreenMirror
          selectedGarment={selectedGarment}
          selectedVariant={selectedVariant}
          selectedSize={selectedSize}
          uiSettings={uiSettings}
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

      {/* Brief Warm Farewell Screen before returning to Terms */}
      {view === "thankyou" && (
        <div className="relative z-10 flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
          {isGenie ? (
            <FloatingGenieHero size="lg" />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-full border border-amber-400/35 bg-amber-400/15">
              <Sparkles className="h-8 w-8 text-amber-400" />
            </div>
          )}
          <h2
            className={`text-3xl font-bold sm:text-4xl ${
              isGenie && !isLight ? "fairy-shimmer-text" : ""
            }`}
          >
            Dhanyavaad! Thank you for visiting SS Geeenie
          </h2>
          <p
            className={`text-sm ${
              isLight ? "text-slate-600" : "text-cyan-100/80"
            }`}
          >
            May all your style wishes shine — your private session is cleared!
          </p>
        </div>
      )}
    </div>
  );
}
