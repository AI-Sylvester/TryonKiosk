"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Download,
  ExternalLink,
  Heart,
  Loader2,
  RefreshCw,
  Shirt,
  SlidersHorizontal,
  Upload,
} from "lucide-react";
import { formatPrice } from "@/lib/catalog";
import { evaluatePoseLandmarks } from "@/lib/pose-evaluator";
import type {
  Garment,
  GarmentVariant,
  PoseLandmark,
  PoseStatus,
  TryOnResultItem,
} from "@/lib/types";

interface FullscreenMirrorProps {
  selectedGarment: Garment;
  selectedVariant: GarmentVariant | null;
  selectedSize: string;
  mirrorCamera: boolean;
  autoCaptureHoldMs: number;
  autoCaptureCountdownSec: number;
  capturedPhotoSrc: string;
  activeResult: TryOnResultItem | null;
  isGenerating: boolean;
  onPhotoCaptured: (photoSrc: string) => void;
  onSelectColor: (variant: GarmentVariant) => void;
  onSelectSize: (size: string) => void;
  onChangeProduct: () => void;
  onRetakePhoto: () => void;
  onFinishSession: () => void;
}

const INITIAL_POSE: PoseStatus = {
  personDetected: false,
  ready: false,
  severity: "idle",
  feedback: "Stand comfortably inside the outline",
  confidence: 0,
  centeredScore: 0,
  framingScore: 0,
};

export function FullscreenMirror({
  selectedGarment,
  selectedVariant,
  selectedSize,
  mirrorCamera,
  autoCaptureHoldMs,
  autoCaptureCountdownSec,
  capturedPhotoSrc,
  activeResult,
  isGenerating,
  onPhotoCaptured,
  onSelectColor,
  onSelectSize,
  onChangeProduct,
  onRetakePhoto,
  onFinishSession,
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

  const [compareSlider, setCompareSlider] = useState<boolean>(false);
  const [sliderPercent, setSliderPercent] = useState<number>(75);

  // Live processing elapsed timer & smooth progress bar
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const generatingStartRef = useRef<number>(0);

  const readySinceRef = useRef<number | null>(null);
  const countdownTimerRef = useRef<number | null>(null);
  const countdownActiveRef = useRef<boolean>(false);

  useEffect(() => {
    if (!isGenerating) {
      return;
    }
    generatingStartRef.current = Date.now();
    const tick = window.setInterval(() => {
      setElapsedMs(Date.now() - generatingStartRef.current);
    }, 100);
    return () => {
      window.clearInterval(tick);
      setElapsedMs(0);
    };
  }, [isGenerating]);

  const progressPercent = isGenerating
    ? Math.min(94, Math.round(12 + 82 * (1 - Math.exp(-elapsedMs / 4200))))
    : 100;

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
      setCompareSlider(false);
      onPhotoCaptured(src);
    },
    [clearCountdown, onPhotoCaptured, stopStream]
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
          setPoseStatus({
            ...INITIAL_POSE,
            feedback: "Stand comfortably inside the outline",
          });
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

              if (status.ready && !countdownActiveRef.current) {
                if (readySinceRef.current === null) {
                  readySinceRef.current = now;
                } else if (now - readySinceRef.current >= autoCaptureHoldMs) {
                  startCountdown();
                }
              } else if (!status.ready) {
                readySinceRef.current = null;
              }
            } catch {
              // Ignore single-frame detection glitch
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
            feedback: "Smile and tap Snap Photo when ready",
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

      {/* FULL-SCREEN MIRROR / TRY-ON STAGE */}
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
              <div className="flex flex-col items-center gap-4 px-6 pb-56 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full border border-amber-300/30 bg-amber-400/10">
                  <Camera className="h-7 w-7 text-amber-300" />
                </div>
                <div>
                  <div className="text-base font-semibold text-white">
                    {cameraState === "denied"
                      ? "Please allow camera access for your mirror"
                      : "Ready when you are — upload your photo"}
                  </div>
                  <p className="mt-1 text-xs text-zinc-400">
                    Trying on:{" "}
                    <span className="font-semibold text-amber-200">
                      {selectedGarment.name} (
                      {selectedVariant?.colorName ?? selectedGarment.color})
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-zinc-950 shadow-lg transition hover:bg-amber-100"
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
              </div>
            )}

            {/* Silhouette Outline Guide */}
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

            {/* Warm Guiding Pose Pill */}
            {(cameraState === "ready" || cameraState === "starting") && (
              <div className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2">
                <span
                  className={`inline-flex items-center rounded-full px-4 py-1.5 text-xs font-semibold backdrop-blur-md ${
                    poseStatus.severity === "good"
                      ? "bg-emerald-500/30 text-emerald-100 ring-1 ring-emerald-400/50"
                      : "bg-zinc-950/70 text-zinc-100 ring-1 ring-white/15"
                  }`}
                >
                  {poseStatus.feedback}
                </span>
              </div>
            )}

            {/* 3-2-1 Countdown */}
            {countdown !== null && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-zinc-950/35 pb-28 backdrop-blur-[1px]">
                <div className="flex h-28 w-28 items-center justify-center rounded-full border-4 border-white bg-zinc-950/85 text-5xl font-bold text-white shadow-2xl">
                  {countdown}
                </div>
                <span className="rounded-full bg-zinc-950/75 px-4 py-1 text-xs font-semibold text-amber-200">
                  Looking great — hold steady!
                </span>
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

            {/* Scan Animation while Generating */}
            {isGenerating && (
              <div className="absolute inset-0 bg-zinc-950/45 backdrop-blur-[1px]">
                <div className="kiosk-scan-line absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-amber-300 to-transparent shadow-[0_0_24px_rgba(251,191,36,0.9)]" />
              </div>
            )}
          </div>
        )}
      </div>

      {/* BOTTOM FLOATING GLASS DOCK */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-zinc-950 via-zinc-950/92 to-transparent px-3 pt-12 pb-4 sm:px-6 sm:pb-6">
        <div className="pointer-events-auto mx-auto flex w-full max-w-xl flex-col gap-3">
          {/* 1. CAMERA CAPTURE BAR */}
          {stageMode === "camera" && (
            <>
              <div className="flex flex-col gap-2.5 rounded-2xl border border-white/15 bg-zinc-900/90 px-3.5 py-2.5 backdrop-blur-md">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative h-12 w-9 shrink-0 overflow-hidden rounded-lg bg-stone-100">
                      <Image
                        src={selectedVariant?.imageUrl ?? selectedGarment.imageUrl}
                        alt={selectedGarment.name}
                        fill
                        unoptimized={(
                          selectedVariant?.imageUrl ?? selectedGarment.imageUrl
                        ).startsWith("/api/")}
                        sizes="36px"
                        className="object-contain p-0.5"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-white">
                        {selectedGarment.name}
                      </div>
                      <div className="text-[11px] font-medium text-amber-200">
                        {formatPrice(selectedGarment.price, selectedGarment.currency)}{" "}
                        • {selectedVariant?.colorName ?? selectedGarment.color} •{" "}
                        {selectedSize}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onChangeProduct}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/15"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Change</span>
                  </button>
                </div>

                {/* Color & Size Selector in Mirror */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2">
                  {selectedGarment.variants && selectedGarment.variants.length > 0 && (
                    <div className="flex items-center gap-1.5">
                      {selectedGarment.variants.map((v) => {
                        const isSel = v.id === selectedVariant?.id;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            title={v.colorName}
                            aria-label={`Color ${v.colorName}`}
                            onClick={() => onSelectColor(v)}
                            className={`h-6 w-6 rounded-full border transition ${
                              isSel
                                ? "scale-110 border-white ring-2 ring-amber-300/80"
                                : "border-white/30 opacity-80 hover:opacity-100"
                            }`}
                            style={{ backgroundColor: v.colorHex }}
                          />
                        );
                      })}
                    </div>
                  )}

                  <div className="flex items-center gap-1">
                    {selectedGarment.sizes.map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => onSelectSize(sz)}
                        className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                          selectedSize === sz
                            ? "bg-white text-zinc-950"
                            : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-center gap-2.5">
                <button
                  type="button"
                  disabled={cameraState !== "ready"}
                  onClick={() => startCountdown(3)}
                  className="inline-flex min-h-13 flex-1 items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-zinc-950 shadow-xl transition hover:bg-amber-100 active:scale-[0.98] disabled:opacity-40"
                >
                  <Camera className="h-4 w-4" />
                  <span>Snap Photo</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Upload photo"
                  className="inline-flex min-h-13 items-center justify-center gap-1.5 rounded-full border border-white/25 bg-zinc-900/90 px-5 py-3 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-zinc-800"
                >
                  <Upload className="h-4 w-4" />
                  <span>Upload</span>
                </button>
              </div>
            </>
          )}

          {/* 2. PROCESSING PROGRESS BAR WITH ELAPSED TIME BELOW */}
          {stageMode === "portrait" && isGenerating && (
            <div className="rounded-3xl border border-amber-300/25 bg-zinc-900/95 p-4 shadow-2xl backdrop-blur-xl">
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 font-semibold text-white">
                  <Loader2 className="h-4 w-4 animate-spin text-amber-300" />
                  <span>Crafting your look with {selectedGarment.name}…</span>
                </div>
                <span className="shrink-0 font-mono font-semibold text-amber-200">
                  {(elapsedMs / 1000).toFixed(1)}s
                </span>
              </div>

              <div
                role="progressbar"
                aria-label="Try-on processing progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progressPercent}
                className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-zinc-800"
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-300 via-amber-200 to-emerald-300 transition-all duration-150"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              <div className="mt-2 flex items-center justify-between text-[11px] text-zinc-400">
                <span>Tailoring fabric, drape &amp; lighting just for you</span>
                <span>{progressPercent}%</span>
              </div>
            </div>
          )}

          {/* 3. FINAL RESULT + QR CODE + WARM THANK YOU AT THE END */}
          {stageMode === "portrait" && !isGenerating && activeResult && (
            <div className="rounded-3xl border border-white/15 bg-zinc-900/95 p-4 shadow-2xl backdrop-blur-xl">
              {/* Thank You Greeting + Processing Time */}
              <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <Heart className="h-4 w-4 shrink-0 text-amber-300" />
                  <span className="text-xs font-semibold text-white sm:text-sm">
                    Thank you for trying VirtuMa! You look wonderful.
                  </span>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
                  <CheckCircle2 className="h-3 w-3" />
                  <span>{(activeResult.elapsedMs / 1000).toFixed(1)}s</span>
                </span>
              </div>

              {/* QR Code Shown Immediately at the End */}
              <div className="mt-3 flex items-center gap-3.5">
                <div className="shrink-0 overflow-hidden rounded-2xl bg-white p-1.5 shadow">
                  <img
                    src={activeResult.qrDataUrl}
                    alt="Scan QR code to save your look"
                    className="h-24 w-24 sm:h-28 sm:w-28"
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-white sm:text-sm">
                    Scan QR to Save to Your Phone
                  </div>
                  <p className="mt-0.5 text-[11px] text-zinc-400">
                    {activeResult.garment.name} •{" "}
                    {activeResult.selectedColor ?? activeResult.garment.color} •{" "}
                    Size {activeResult.selectedSize ?? selectedSize} •{" "}
                    {formatPrice(
                      activeResult.garment.price,
                      activeResult.garment.currency
                    )}
                  </p>
                  <p className="mt-0.5 text-[11px] text-emerald-300/90">
                    Private link auto-deletes in 15 min
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <a
                      href={`${activeResult.resultImageUrl}?download=1`}
                      download={`virtuma-${activeResult.id}.png`}
                      className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-white hover:bg-white/20"
                    >
                      <Download className="h-3 w-3" />
                      <span>Download</span>
                    </a>
                    <a
                      href={activeResult.sharePageUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-full border border-white/15 px-3 py-1 text-[11px] font-medium text-zinc-200 hover:bg-white/10"
                    >
                      <ExternalLink className="h-3 w-3" />
                      <span>Open Link</span>
                    </a>
                  </div>
                </div>
              </div>

              {/* Switch Color & Size While Trying On */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5">
                {selectedGarment.variants && selectedGarment.variants.length > 0 && (
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-medium text-zinc-400">
                      Color:
                    </span>
                    <div className="flex items-center gap-1.5">
                      {selectedGarment.variants.map((v) => {
                        const isSel = v.id === selectedVariant?.id;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            title={v.colorName}
                            aria-label={`Try color ${v.colorName}`}
                            onClick={() => {
                              setCompareSlider(false);
                              onSelectColor(v);
                            }}
                            className={`h-6 w-6 rounded-full border transition ${
                              isSel
                                ? "scale-110 border-white ring-2 ring-amber-300/80"
                                : "border-white/30 opacity-80 hover:opacity-100"
                            }`}
                            style={{ backgroundColor: v.colorHex }}
                          />
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-1">
                  <span className="mr-1 text-[11px] font-medium text-zinc-400">
                    Size:
                  </span>
                  {selectedGarment.sizes.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => onSelectSize(sz)}
                      className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                        selectedSize === sz
                          ? "bg-white text-zinc-950"
                          : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>

              {/* Minimal Bottom Actions */}
              <div className="mt-3.5 grid grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={onChangeProduct}
                  className="inline-flex min-h-11 items-center justify-center gap-1 rounded-2xl bg-white px-3 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-amber-100"
                >
                  <Shirt className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Try More</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCompareSlider((v) => !v)}
                  className={`inline-flex min-h-11 items-center justify-center gap-1 rounded-2xl px-3 py-2 text-xs font-semibold transition ${
                    compareSlider
                      ? "bg-amber-200 text-zinc-950"
                      : "border border-white/20 bg-white/5 text-white hover:bg-white/15"
                  }`}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
                  <span>Compare</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCompareSlider(false);
                    onRetakePhoto();
                  }}
                  className="inline-flex min-h-11 items-center justify-center gap-1 rounded-2xl border border-white/20 bg-white/5 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/15"
                >
                  <Camera className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Retake</span>
                </button>
                <button
                  type="button"
                  onClick={onFinishSession}
                  className="inline-flex min-h-11 items-center justify-center rounded-2xl border border-emerald-400/35 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-100 transition hover:bg-emerald-500/25"
                >
                  <span>Done</span>
                </button>
              </div>
            </div>
          )}

          {/* Fallback bar if portrait captured & generation failed */}
          {stageMode === "portrait" && !isGenerating && !activeResult && (
            <div className="flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={onChangeProduct}
                className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-zinc-950"
              >
                <Shirt className="h-4 w-4" />
                <span>Pick Outfit</span>
              </button>
              <button
                type="button"
                onClick={onRetakePhoto}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/25 bg-zinc-900 px-5 py-2.5 text-xs font-semibold text-white"
              >
                <Camera className="h-4 w-4" />
                <span>Retake</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
