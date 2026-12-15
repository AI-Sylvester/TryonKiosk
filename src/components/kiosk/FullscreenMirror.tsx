"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  Camera,
  Check,
  Download,
  ExternalLink,
  Loader2,
  QrCode,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Upload,
  X,
} from "lucide-react";
import { formatPrice } from "@/lib/catalog";
import { evaluatePoseLandmarks } from "@/lib/pose-evaluator";
import type {
  Garment,
  PoseLandmark,
  PoseStatus,
  TryOnResultItem,
} from "@/lib/types";

interface FullscreenMirrorProps {
  catalog: Garment[];
  mirrorCamera: boolean;
  autoCaptureHoldMs: number;
  autoCaptureCountdownSec: number;
  capturedPhotoSrc: string;
  activeResult: TryOnResultItem | null;
  isGenerating: boolean;
  generatingGarment: Garment | null;
  onPhotoReady: (photoSrc: string, pendingGarment?: Garment | null) => void;
  onTryGarment: (garment: Garment) => void;
  onRetake: () => void;
}

const INITIAL_POSE: PoseStatus = {
  personDetected: false,
  ready: false,
  severity: "idle",
  feedback: "Stand in frame",
  confidence: 0,
  centeredScore: 0,
  framingScore: 0,
};

export function FullscreenMirror({
  catalog,
  mirrorCamera,
  autoCaptureHoldMs,
  autoCaptureCountdownSec,
  capturedPhotoSrc,
  activeResult,
  isGenerating,
  generatingGarment,
  onPhotoReady,
  onTryGarment,
  onRetake,
}: FullscreenMirrorProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stageMode = capturedPhotoSrc ? "portrait" : "camera";

  const [cameraState, setCameraState] = useState<
    "starting" | "ready" | "denied" | "unavailable"
  >("starting");
  const [cameraRetryTick, setCameraRetryTick] = useState<number>(0);

  const [poseStatus, setPoseStatus] = useState<PoseStatus>(INITIAL_POSE);
  const [countdown, setCountdown] = useState<number | null>(null);

  const [pendingGarment, setPendingGarment] = useState<Garment | null>(null);
  const [termsAccepted, setTermsAccepted] = useState<boolean>(false);
  const [termsModalOpen, setTermsModalOpen] = useState<boolean>(false);
  const [compareSlider, setCompareSlider] = useState<boolean>(false);
  const [sliderPercent, setSliderPercent] = useState<number>(75);
  const [qrModalOpen, setQrModalOpen] = useState<boolean>(false);

  const readySinceRef = useRef<number | null>(null);
  const countdownTimerRef = useRef<number | null>(null);
  const countdownActiveRef = useRef<boolean>(false);
  const pendingGarmentRef = useRef<Garment | null>(null);
  const termsAcceptedRef = useRef<boolean>(false);

  useEffect(() => {
    pendingGarmentRef.current = pendingGarment;
  }, [pendingGarment]);

  useEffect(() => {
    termsAcceptedRef.current = termsAccepted;
  }, [termsAccepted]);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

  const clearCountdown = useCallback(() => {
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    countdownActiveRef.current = false;
    setCountdown(null);
  }, []);

  const commitPhoto = useCallback(
    (src: string) => {
      stopStream();
      clearCountdown();
      const queued = pendingGarmentRef.current;
      setPendingGarment(null);
      onPhotoReady(src, queued);
    },
    [clearCountdown, onPhotoReady, stopStream]
  );

  const captureFrame = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.videoWidth === 0 || video.videoHeight === 0) {
      return;
    }

    const targetW = 768;
    const targetH = 1024;
    canvas.width = targetW;
    canvas.height = targetH;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const vw = video.videoWidth;
    const vh = video.videoHeight;
    const targetAspect = targetW / targetH;
    const videoAspect = vw / vh;

    let sx = 0;
    let sy = 0;
    let sw = vw;
    let sh = vh;

    if (videoAspect > targetAspect) {
      sw = vh * targetAspect;
      sx = (vw - sw) / 2;
    } else {
      sh = vw / targetAspect;
      sy = (vh - sh) / 2;
    }

    ctx.save();
    if (mirrorCamera) {
      ctx.translate(targetW, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, targetW, targetH);
    ctx.restore();

    commitPhoto(canvas.toDataURL("image/png", 0.94));
  }, [commitPhoto, mirrorCamera]);

  const startCountdown = useCallback(
    (seconds = autoCaptureCountdownSec) => {
      if (countdownActiveRef.current) return;
      countdownActiveRef.current = true;
      let remaining = seconds;
      setCountdown(remaining);

      countdownTimerRef.current = window.setInterval(() => {
        remaining -= 1;
        if (remaining <= 0) {
          clearCountdown();
          captureFrame();
        } else {
          setCountdown(remaining);
        }
      }, 1000);
    },
    [autoCaptureCountdownSec, captureFrame, clearCountdown]
  );

  // Live Mirror Camera Lifecycle
  useEffect(() => {
    if (stageMode !== "camera") {
      stopStream();
      return;
    }

    let cancelled = false;

    async function initCamera() {
      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        setCameraState("unavailable");
        return;
      }

      setCameraState("starting");
      stopStream();

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: "user",
            width: { ideal: 1080 },
            height: { ideal: 1920 },
          },
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }

        if (!cancelled) {
          setCameraState("ready");
          setPoseStatus({ ...INITIAL_POSE, feedback: "Stand in frame" });
        }
      } catch (err) {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message.toLowerCase() : "";
        setCameraState(
          msg.includes("denied") || msg.includes("permission")
            ? "denied"
            : "unavailable"
        );
      }
    }

    initCamera();

    return () => {
      cancelled = true;
      clearCountdown();
      stopStream();
    };
  }, [cameraRetryTick, clearCountdown, stageMode, stopStream]);

  // Hands-free Pose Landmarker auto-shutter
  useEffect(() => {
    if (stageMode !== "camera" || cameraState !== "ready") return;

    let cancelled = false;
    let rafId = 0;
    let lastCheckMs = 0;
    let landmarker: {
      detectForVideo: (
        video: HTMLVideoElement,
        timestampMs: number
      ) => { landmarks?: PoseLandmark[][] };
      close?: () => void;
    } | null = null;

    async function loadPose() {
      try {
        const vision = await import("@mediapipe/tasks-vision");
        const fileset = await vision.FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/wasm"
        );
        const created = await vision.PoseLandmarker.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath:
              "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
            delegate: "GPU",
          },
          runningMode: "VIDEO",
          numPoses: 1,
        });

        if (cancelled) {
          created.close();
          return;
        }
        landmarker = created;

        const tick = (now: number) => {
          if (cancelled) return;
          const video = videoRef.current;
          if (
            video &&
            landmarker &&
            video.readyState >= 2 &&
            now - lastCheckMs >= 150
          ) {
            lastCheckMs = now;
            try {
              const res = landmarker.detectForVideo(video, now);
              const status = evaluatePoseLandmarks(res.landmarks?.[0] ?? null);
              setPoseStatus(status);

              if (
                status.ready &&
                termsAcceptedRef.current &&
                !countdownActiveRef.current
              ) {
                if (readySinceRef.current === null) {
                  readySinceRef.current = now;
                } else if (now - readySinceRef.current >= autoCaptureHoldMs) {
                  startCountdown();
                }
              } else if (!status.ready || !termsAcceptedRef.current) {
                readySinceRef.current = null;
              }
            } catch {
              // Ignore frame glitch
            }
          }
          rafId = window.requestAnimationFrame(tick);
        };

        rafId = window.requestAnimationFrame(tick);
      } catch {
        if (!cancelled) {
          setPoseStatus({
            personDetected: true,
            ready: true,
            severity: "idle",
            feedback: "Tap Snap",
            confidence: 1,
            centeredScore: 1,
            framingScore: 1,
          });
        }
      }
    }

    loadPose();

    return () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (landmarker?.close) landmarker.close();
    };
  }, [autoCaptureHoldMs, cameraState, stageMode, startCountdown]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        commitPhoto(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleGarmentTap = (garment: Garment) => {
    if (isGenerating) return;
    if (stageMode === "camera") {
      setPendingGarment(garment);
      return;
    }
    setCompareSlider(false);
    onTryGarment(garment);
  };

  const handleRetakeClick = () => {
    setCompareSlider(false);
    setQrModalOpen(false);
    setPendingGarment(null);
    setTermsAccepted(false);
    onRetake();
  };

  const activeGarmentId =
    generatingGarment?.id ??
    activeResult?.garment.id ??
    pendingGarment?.id ??
    null;

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-zinc-950 select-none">
      <canvas ref={canvasRef} className="hidden" />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* FULL-SCREEN MIRROR / TRY-ON CANVAS */}
      <div className="absolute inset-0">
        {stageMode === "camera" && (
          <div className="relative flex h-full w-full items-center justify-center bg-zinc-950">
            {cameraState === "ready" || cameraState === "starting" ? (
              <video
                ref={videoRef}
                playsInline
                muted
                className={`h-full w-full object-cover ${
                  mirrorCamera ? "-scale-x-100" : ""
                }`}
              />
            ) : (
              <div className="flex flex-col items-center gap-4 px-6 pb-64 text-center sm:pb-72">
                <div className="flex h-16 w-16 items-center justify-center rounded-full border border-white/15 bg-white/5">
                  <Camera className="h-7 w-7 text-amber-300" />
                </div>
                <div className="text-base font-medium text-zinc-200">
                  {cameraState === "denied"
                    ? "Allow camera for mirror"
                    : "Connect camera or upload photo"}
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={!termsAccepted}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-zinc-950 shadow-lg transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Upload className="h-4 w-4" />
                    <span>Upload Photo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCameraRetryTick((n) => n + 1)}
                    aria-label="Retry camera"
                    className="inline-flex min-h-12 items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-3 text-sm text-white hover:bg-white/20"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>
                </div>
                {!termsAccepted && (
                  <p className="text-xs text-amber-200/90">
                    Accept Terms &amp; Conditions below to take or upload a photo
                  </p>
                )}
              </div>
            )}

            {/* Minimal Silhouette Framing Overlay */}
            {(cameraState === "ready" || cameraState === "starting") && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pb-36">
                <svg
                  viewBox="0 0 300 400"
                  className={`h-[64%] w-[74%] max-w-[440px] transition-colors duration-300 ${
                    poseStatus.severity === "good"
                      ? "text-emerald-400/75"
                      : "text-white/30"
                  }`}
                  fill="none"
                >
                  <circle
                    cx="150"
                    cy="72"
                    r="28"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeDasharray="6 6"
                  />
                  <path
                    d="M92 146C92 122 116 110 150 110C184 110 208 122 208 146L222 268C223 276 216 282 208 282H194L188 378H112L106 282H92C84 282 77 276 78 268L92 146Z"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeDasharray="6 6"
                  />
                </svg>
              </div>
            )}

            {/* Single Minimal Pose Pill */}
            {(cameraState === "ready" || cameraState === "starting") && (
              <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2">
                <span
                  className={`inline-flex items-center rounded-full px-4 py-1.5 text-xs font-semibold backdrop-blur-md ${
                    poseStatus.severity === "good"
                      ? "bg-emerald-500/30 text-emerald-100 ring-1 ring-emerald-400/50"
                      : "bg-zinc-950/65 text-zinc-100 ring-1 ring-white/15"
                  }`}
                >
                  {pendingGarment
                    ? `${pendingGarment.name} • ${poseStatus.feedback}`
                    : poseStatus.feedback}
                </span>
              </div>
            )}

            {/* 3-2-1 Countdown */}
            {countdown !== null && (
              <div className="absolute inset-0 flex items-center justify-center bg-zinc-950/35 pb-28 backdrop-blur-[1px]">
                <div className="flex h-28 w-28 items-center justify-center rounded-full border-4 border-white bg-zinc-950/80 text-5xl font-bold text-white shadow-2xl">
                  {countdown}
                </div>
              </div>
            )}
          </div>
        )}

        {/* PORTRAIT / RESULT FULL-SCREEN DISPLAY */}
        {stageMode === "portrait" && (
          <div className="relative h-full w-full bg-zinc-950">
            <img
              src={capturedPhotoSrc}
              alt="Your portrait"
              className="h-full w-full object-cover sm:object-contain"
            />

            {activeResult && !isGenerating && (
              <div
                className="absolute inset-0 overflow-hidden"
                style={{
                  clipPath: compareSlider
                    ? `inset(0 ${100 - sliderPercent}% 0 0)`
                    : "inset(0 0 0 0)",
                }}
              >
                <img
                  src={activeResult.resultImageUrl}
                  alt={activeResult.garment.name}
                  className="h-full w-full object-cover sm:object-contain"
                />
              </div>
            )}

            {activeResult && compareSlider && !isGenerating && (
              <>
                <div
                  className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-[0_0_12px_rgba(255,255,255,0.85)]"
                  style={{ left: `${sliderPercent}%` }}
                >
                  <div className="absolute top-1/2 left-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/50 bg-zinc-950/90 text-white shadow-lg">
                    <SlidersHorizontal className="h-4 w-4" />
                  </div>
                </div>
                <input
                  type="range"
                  aria-label="Compare look"
                  min={0}
                  max={100}
                  value={sliderPercent}
                  onChange={(e) => setSliderPercent(Number(e.target.value))}
                  className="absolute inset-0 z-10 h-full w-full cursor-ew-resize opacity-0"
                />
              </>
            )}

            {/* Minimal Prompt if portrait taken with no product tapped yet */}
            {!activeResult && !isGenerating && (
              <div className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 rounded-full bg-zinc-950/75 px-4 py-1.5 text-xs font-semibold text-white ring-1 ring-white/15 backdrop-blur-md">
                Tap any outfit below
              </div>
            )}

            {/* Live AI Scan Overlay */}
            {isGenerating && (
              <div className="absolute inset-0 bg-zinc-950/45 backdrop-blur-[1px]">
                <div className="kiosk-scan-line absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-emerald-300 to-transparent shadow-[0_0_24px_rgba(52,211,153,0.9)]" />
                <div className="absolute top-16 left-1/2 inline-flex -translate-x-1/2 items-center gap-2 rounded-full bg-zinc-950/85 px-4 py-2 text-xs font-semibold text-emerald-200 ring-1 ring-emerald-400/40">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Trying {generatingGarment?.name}…</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* BOTTOM FLOATING GLASS DOCK: PRODUCT STRIP + MINIMAL BUTTONS */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-zinc-950 via-zinc-950/85 to-transparent px-3 pt-10 pb-4 sm:px-6 sm:pb-6">
        <div className="pointer-events-auto mx-auto flex w-full max-w-2xl flex-col gap-3">
          {/* Horizontal Touch Product Strip */}
          <div className="flex gap-2.5 overflow-x-auto pb-1">
            {catalog.map((garment) => {
              const isSelected = activeGarmentId === garment.id;
              return (
                <button
                  key={garment.id}
                  type="button"
                  disabled={isGenerating}
                  onClick={() => handleGarmentTap(garment)}
                  className={`group relative flex w-24 shrink-0 flex-col overflow-hidden rounded-2xl border transition active:scale-[0.97] disabled:opacity-60 sm:w-28 ${
                    isSelected
                      ? "border-white bg-zinc-800 ring-2 ring-amber-300/75"
                      : "border-white/20 bg-zinc-900/90 hover:border-white/50"
                  }`}
                >
                  <div className="relative aspect-[3/4] w-full bg-stone-100">
                    <Image
                      src={garment.imageUrl}
                      alt={garment.name}
                      fill
                      unoptimized={garment.imageUrl.startsWith("/api/")}
                      sizes="112px"
                      className="object-contain p-1.5"
                    />
                    {isSelected && (
                      <span className="absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-400 text-zinc-950 shadow">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </div>
                  <div className="px-2 py-1.5 text-left">
                    <div className="truncate text-[11px] font-semibold text-white">
                      {garment.name}
                    </div>
                    <div className="text-[11px] font-medium text-amber-200">
                      {formatPrice(garment.price, garment.currency)}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Terms & Conditions Consent Gate (Mirror Mode only) */}
          {stageMode === "camera" && (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-amber-300/25 bg-zinc-900/90 px-3.5 py-2.5 backdrop-blur-md">
              <label className="flex cursor-pointer items-center gap-2.5 text-xs text-zinc-100">
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  className="h-5 w-5 shrink-0 cursor-pointer rounded accent-amber-300"
                />
                <span>
                  I accept{" "}
                  <span className="font-semibold text-amber-200">
                    Terms &amp; Conditions
                  </span>{" "}
                  to capture photo
                </span>
              </label>
              <button
                type="button"
                onClick={() => setTermsModalOpen(true)}
                className="shrink-0 text-xs font-semibold text-amber-200 underline underline-offset-2 hover:text-amber-100"
              >
                Terms
              </button>
            </div>
          )}

          {/* Minimal Action Row (2 buttons in Mirror mode, max 3 in Result mode) */}
          <div className="flex items-center justify-center gap-2.5">
            {stageMode === "camera" ? (
              <>
                <button
                  type="button"
                  disabled={!termsAccepted || cameraState !== "ready"}
                  onClick={() => startCountdown(3)}
                  className="inline-flex min-h-13 flex-1 max-w-xs items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-zinc-950 shadow-xl transition hover:bg-amber-100 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Camera className="h-4 w-4" />
                  <span>Snap Photo</span>
                </button>
                <button
                  type="button"
                  disabled={!termsAccepted}
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Upload photo"
                  className="inline-flex min-h-13 items-center justify-center gap-1.5 rounded-full border border-white/25 bg-zinc-900/90 px-5 py-3 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Upload className="h-4 w-4" />
                  <span>Upload</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleRetakeClick}
                  className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-full border border-white/25 bg-zinc-900/90 px-5 py-2.5 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-zinc-800"
                >
                  <Camera className="h-4 w-4" />
                  <span>New Photo</span>
                </button>

                {activeResult && !isGenerating && (
                  <>
                    <button
                      type="button"
                      onClick={() => setCompareSlider((v) => !v)}
                      className={`inline-flex min-h-12 items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold backdrop-blur-md transition ${
                        compareSlider
                          ? "bg-amber-200 text-zinc-950"
                          : "border border-white/25 bg-zinc-900/90 text-white hover:bg-zinc-800"
                      }`}
                    >
                      <SlidersHorizontal className="h-4 w-4" />
                      <span>Compare</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setQrModalOpen(true)}
                      className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-full bg-white px-6 py-2.5 text-xs font-semibold text-zinc-950 shadow-lg transition hover:bg-amber-100"
                    >
                      <QrCode className="h-4 w-4" />
                      <span>Save QR</span>
                    </button>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* TERMS & CONDITIONS MODAL */}
      {termsModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Terms and Conditions"
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/80 p-4 backdrop-blur-md"
        >
          <div className="w-full max-w-sm rounded-3xl border border-amber-300/20 bg-zinc-900 p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                <span>Terms &amp; Privacy</span>
              </div>
              <button
                type="button"
                aria-label="Close terms"
                onClick={() => setTermsModalOpen(false)}
                className="rounded-full p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-zinc-300">
              <li>• Your photo is used only to render your virtual try-on look.</li>
              <li>• Captured photos and QR links auto-delete within 15 minutes.</li>
              <li>• Tap Reset anytime to wipe your session immediately.</li>
            </ul>

            <button
              type="button"
              onClick={() => {
                setTermsAccepted(true);
                setTermsModalOpen(false);
              }}
              className="mt-5 inline-flex min-h-11 w-full items-center justify-center rounded-2xl bg-white px-4 py-2.5 text-xs font-semibold text-zinc-950 transition hover:bg-amber-100"
            >
              Accept &amp; Continue
            </button>
          </div>
        </div>
      )}

      {/* COMPACT QR SHARE MODAL */}
      {qrModalOpen && activeResult && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Save look to phone"
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/80 p-4 backdrop-blur-md"
        >
          <div className="w-full max-w-xs rounded-3xl border border-white/15 bg-zinc-900 p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-white">
                Scan to Save
              </span>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setQrModalOpen(false)}
                className="rounded-full p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 flex flex-col items-center gap-3.5">
              <div className="overflow-hidden rounded-2xl bg-white p-2.5">
                <img
                  src={activeResult.qrDataUrl}
                  alt="Scan QR to save photo"
                  className="h-44 w-44"
                />
              </div>

              <div className="text-center text-xs font-medium text-zinc-300">
                {activeResult.garment.name}
              </div>

              <div className="flex w-full gap-2">
                <a
                  href={`${activeResult.resultImageUrl}?download=1`}
                  download={`tryon-${activeResult.id}.png`}
                  className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-100"
                >
                  <Download className="h-4 w-4" />
                  <span>Download</span>
                </a>
                <a
                  href={activeResult.sharePageUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-white hover:bg-white/10"
                >
                  <ExternalLink className="h-4 w-4" />
                  <span>Open</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
