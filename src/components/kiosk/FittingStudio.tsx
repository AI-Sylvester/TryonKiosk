"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  Camera,
  Check,
  Download,
  ExternalLink,
  FlipHorizontal2,
  Loader2,
  QrCode,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Timer,
  Upload,
  UserCheck,
  X,
} from "lucide-react";
import { GARMENT_CATALOG, SAMPLE_MODELS } from "@/lib/catalog";
import { evaluatePoseLandmarks } from "@/lib/pose-evaluator";
import type {
  Garment,
  GarmentCategory,
  PoseLandmark,
  PoseStatus,
  TryOnResultItem,
} from "@/lib/types";

interface FittingStudioProps {
  initialMode: "camera" | "demo";
  mirrorCamera: boolean;
  autoCaptureHoldMs: number;
  autoCaptureCountdownSec: number;
  capturedPhotoSrc: string;
  activeResult: TryOnResultItem | null;
  history: TryOnResultItem[];
  isGenerating: boolean;
  generatingGarment: Garment | null;
  onToggleMirror: () => void;
  onPhotoReady: (photoSrc: string, pendingGarment?: Garment | null) => void;
  onTryGarment: (garment: Garment) => void;
  onSelectHistory: (item: TryOnResultItem) => void;
}

const CATEGORIES: Array<{ id: GarmentCategory; label: string }> = [
  { id: "all", label: "All" },
  { id: "outerwear", label: "Outerwear" },
  { id: "tops", label: "Tops" },
  { id: "dresses", label: "Dresses" },
];

const INITIAL_POSE: PoseStatus = {
  personDetected: false,
  ready: false,
  severity: "idle",
  feedback: "Step into frame",
  confidence: 0,
  centeredScore: 0,
  framingScore: 0,
};

export function FittingStudio({
  initialMode,
  mirrorCamera,
  autoCaptureHoldMs,
  autoCaptureCountdownSec,
  capturedPhotoSrc,
  activeResult,
  history,
  isGenerating,
  generatingGarment,
  onToggleMirror,
  onPhotoReady,
  onTryGarment,
  onSelectHistory,
}: FittingStudioProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [stageMode, setStageMode] = useState<"camera" | "portrait">(
    initialMode === "camera" && !capturedPhotoSrc ? "camera" : "portrait"
  );
  const [cameraState, setCameraState] = useState<
    "starting" | "ready" | "denied" | "unavailable"
  >("starting");
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("");
  const [cameraRetryTick, setCameraRetryTick] = useState<number>(0);

  const [autoCaptureEnabled, setAutoCaptureEnabled] = useState<boolean>(true);
  const [poseStatus, setPoseStatus] = useState<PoseStatus>(INITIAL_POSE);
  const [countdown, setCountdown] = useState<number | null>(null);

  const [category, setCategory] = useState<GarmentCategory>("all");
  const [pendingGarment, setPendingGarment] = useState<Garment | null>(null);
  const [compareSlider, setCompareSlider] = useState<boolean>(false);
  const [sliderPercent, setSliderPercent] = useState<number>(78);
  const [qrModalOpen, setQrModalOpen] = useState<boolean>(false);

  const readySinceRef = useRef<number | null>(null);
  const countdownTimerRef = useRef<number | null>(null);
  const countdownActiveRef = useRef<boolean>(false);
  const pendingGarmentRef = useRef<Garment | null>(null);

  useEffect(() => {
    pendingGarmentRef.current = pendingGarment;
  }, [pendingGarment]);

  const filteredGarments = useMemo(() => {
    if (category === "all") return GARMENT_CATALOG;
    return GARMENT_CATALOG.filter((g) => g.category === category);
  }, [category]);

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
      setStageMode("portrait");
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

  // Camera initialization only when in camera stageMode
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
          video: selectedDeviceId
            ? {
                deviceId: { exact: selectedDeviceId },
                width: { ideal: 1280 },
                height: { ideal: 1920 },
              }
            : {
                facingMode: "user",
                width: { ideal: 1280 },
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

        const all = await navigator.mediaDevices.enumerateDevices();
        if (!cancelled) {
          setDevices(all.filter((d) => d.kind === "videoinput"));
          setCameraState("ready");
          setPoseStatus({ ...INITIAL_POSE, feedback: "Align with guide" });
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
  }, [cameraRetryTick, clearCountdown, selectedDeviceId, stageMode, stopStream]);

  // Pose Landmarker detection loop while camera is ready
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

              if (status.ready && autoCaptureEnabled && !countdownActiveRef.current) {
                if (readySinceRef.current === null) {
                  readySinceRef.current = now;
                } else if (now - readySinceRef.current >= autoCaptureHoldMs) {
                  startCountdown();
                }
              } else if (!status.ready) {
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
            feedback: "Tap Snap when ready",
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
  }, [
    autoCaptureEnabled,
    autoCaptureHoldMs,
    cameraState,
    stageMode,
    startCountdown,
  ]);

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
    if (stageMode === "camera" || !capturedPhotoSrc) {
      setPendingGarment(garment);
      return;
    }
    onTryGarment(garment);
  };

  const activeGarmentId =
    generatingGarment?.id ??
    activeResult?.garment.id ??
    pendingGarment?.id ??
    null;

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-3 px-3 py-3 sm:px-6 sm:py-4 lg:h-[calc(100dvh-57px)] lg:overflow-hidden">
      <canvas ref={canvasRef} className="hidden" />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="grid flex-1 gap-4 lg:min-h-0 lg:grid-cols-12">
        {/* LEFT / TOP: GIANT TRY-ON STAGE + TOOLBAR */}
        <section className="flex flex-col gap-2.5 lg:col-span-7 lg:min-h-0">
          <div className="relative min-h-[380px] flex-1 overflow-hidden rounded-3xl border border-white/15 bg-zinc-950 shadow-2xl sm:min-h-[460px] lg:min-h-0">
            {/* MODE A: LIVE MIRROR CAMERA */}
            {stageMode === "camera" && (
              <div className="absolute inset-0 flex items-center justify-center bg-zinc-900">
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
                  <div className="flex flex-col items-center gap-4 p-6 text-center">
                    <Camera className="h-10 w-10 text-amber-300" />
                    <div className="text-base font-semibold text-white">
                      {cameraState === "denied"
                        ? "Camera Permission Blocked"
                        : "Camera Unavailable"}
                    </div>
                    <div className="flex flex-wrap justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex min-h-12 items-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-amber-100"
                      >
                        <Upload className="h-4 w-4" />
                        <span>Upload Photo</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => commitPhoto(SAMPLE_MODELS[0].imageUrl)}
                        className="inline-flex min-h-12 items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
                      >
                        <Sparkles className="h-4 w-4 text-amber-300" />
                        <span>Use Demo Model</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setCameraRetryTick((n) => n + 1)}
                        className="inline-flex min-h-12 items-center gap-2 rounded-2xl border border-white/15 px-4 py-3 text-sm text-zinc-200 hover:bg-white/10"
                      >
                        <RefreshCw className="h-4 w-4" />
                        <span>Retry</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Silhouette Guide + Pose Pill */}
                {(cameraState === "ready" || cameraState === "starting") && (
                  <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold backdrop-blur-md ${
                          poseStatus.severity === "good"
                            ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-100"
                            : "border-white/20 bg-zinc-950/75 text-zinc-100"
                        }`}
                      >
                        <UserCheck className="h-3.5 w-3.5 text-amber-300" />
                        <span>{poseStatus.feedback}</span>
                      </span>

                      <div className="pointer-events-auto flex items-center gap-1.5">
                        {devices.length > 1 && (
                          <select
                            aria-label="Camera"
                            value={selectedDeviceId}
                            onChange={(e) => setSelectedDeviceId(e.target.value)}
                            className="rounded-full border border-white/15 bg-zinc-950/80 px-2.5 py-1 text-xs text-white backdrop-blur-md"
                          >
                            <option value="">Default Cam</option>
                            {devices.map((d, i) => (
                              <option key={d.deviceId} value={d.deviceId}>
                                {d.label || `Cam ${i + 1}`}
                              </option>
                            ))}
                          </select>
                        )}
                        <button
                          type="button"
                          onClick={onToggleMirror}
                          title="Mirror preview"
                          aria-label="Toggle mirror preview"
                          className="rounded-full border border-white/15 bg-zinc-950/75 p-2 text-white backdrop-blur-md hover:bg-zinc-800"
                        >
                          <FlipHorizontal2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setAutoCaptureEnabled((v) => !v)}
                          className={`rounded-full px-3 py-1.5 text-[11px] font-semibold backdrop-blur-md ${
                            autoCaptureEnabled
                              ? "bg-emerald-500/25 text-emerald-100 ring-1 ring-emerald-400/40"
                              : "bg-zinc-950/75 text-zinc-300"
                          }`}
                        >
                          Auto {autoCaptureEnabled ? "ON" : "OFF"}
                        </button>
                      </div>
                    </div>

                    <svg
                      viewBox="0 0 300 400"
                      className={`mx-auto h-[72%] w-[72%] transition-colors ${
                        poseStatus.severity === "good"
                          ? "text-emerald-400/75"
                          : "text-white/35"
                      }`}
                      fill="none"
                    >
                      <circle
                        cx="150"
                        cy="72"
                        r="28"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeDasharray="6 5"
                      />
                      <path
                        d="M92 146C92 122 116 110 150 110C184 110 208 122 208 146L222 268C223 276 216 282 208 282H194L188 378H112L106 282H92C84 282 77 276 78 268L92 146Z"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeDasharray="6 5"
                      />
                    </svg>
                    <div className="h-2" />
                  </div>
                )}

                {countdown !== null && (
                  <div className="absolute inset-0 flex items-center justify-center bg-zinc-950/45 backdrop-blur-[2px]">
                    <div className="flex h-28 w-28 items-center justify-center rounded-full border-4 border-white bg-zinc-950/85 text-5xl font-bold text-white shadow-2xl">
                      {countdown}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* MODE B: PORTRAIT / AI TRY-ON RESULT */}
            {stageMode === "portrait" && capturedPhotoSrc && (
              <div className="absolute inset-0 select-none">
                <img
                  src={capturedPhotoSrc}
                  alt="Your portrait"
                  className="h-full w-full object-contain"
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
                      className="h-full w-full object-contain"
                    />
                  </div>
                )}

                {activeResult && compareSlider && !isGenerating && (
                  <>
                    <div
                      className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-[0_0_12px_rgba(255,255,255,0.8)]"
                      style={{ left: `${sliderPercent}%` }}
                    >
                      <div className="absolute top-1/2 left-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/40 bg-zinc-950/90 text-white shadow-lg">
                        <SlidersHorizontal className="h-4 w-4" />
                      </div>
                    </div>
                    <input
                      type="range"
                      aria-label="Compare try-on"
                      min={0}
                      max={100}
                      value={sliderPercent}
                      onChange={(e) => setSliderPercent(Number(e.target.value))}
                      className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
                    />
                  </>
                )}

                {/* Live Generating Scan Overlay */}
                {isGenerating && (
                  <div className="absolute inset-0 bg-zinc-950/45 backdrop-blur-[1px]">
                    <div className="kiosk-scan-line absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-emerald-300 to-transparent shadow-[0_0_24px_rgba(52,211,153,0.9)]" />
                    <div className="absolute top-4 left-1/2 -translate-x-1/2 inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-zinc-950/85 px-4 py-2 text-xs font-semibold text-emerald-200">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Trying on {generatingGarment?.name}…</span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Pending Garment Prompt Pill when in Camera Mode */}
            {stageMode === "camera" && pendingGarment && (
              <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full border border-amber-300/40 bg-zinc-950/85 px-4 py-1.5 text-xs font-semibold text-amber-100 backdrop-blur-md">
                <span>Snap or pick a photo to try {pendingGarment.name}</span>
              </div>
            )}
          </div>

          {/* Dedicated Non-Overlapping Stage Control Bar */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-zinc-900/75 px-3 py-2">
            <div className="flex flex-wrap items-center gap-2">
              {stageMode === "camera" ? (
                <>
                  <button
                    type="button"
                    disabled={cameraState !== "ready"}
                    onClick={() => startCountdown(3)}
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-amber-100 disabled:opacity-40"
                  >
                    <Timer className="h-4 w-4" />
                    <span>3s Snap</span>
                  </button>
                  <button
                    type="button"
                    disabled={cameraState !== "ready"}
                    onClick={captureFrame}
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10 disabled:opacity-40"
                  >
                    <Camera className="h-4 w-4" />
                    <span>Instant</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-white hover:bg-white/10"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>Upload</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => commitPhoto(SAMPLE_MODELS[0].imageUrl)}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-amber-200 hover:bg-white/10"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Demo Model</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setStageMode("camera")}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-white hover:bg-white/10"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    <span>Camera</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-white hover:bg-white/10"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>Upload</span>
                  </button>
                </>
              )}
            </div>

            {stageMode === "portrait" && activeResult && !isGenerating && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCompareSlider((v) => !v)}
                  className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                    compareSlider
                      ? "bg-amber-200 text-zinc-950"
                      : "border border-white/15 bg-white/5 text-white hover:bg-white/10"
                  }`}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>{compareSlider ? "Split ON" : "Compare"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setQrModalOpen(true)}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-100"
                >
                  <QrCode className="h-4 w-4" />
                  <span>Save QR</span>
                </button>
              </div>
            )}
          </div>

          {/* 1-Tap Tried Looks Strip */}
          {history.length > 0 && (
            <div className="flex shrink-0 items-center gap-2 overflow-x-auto pb-0.5">
              {history.map((item) => {
                const selected = item.id === activeResult?.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setStageMode("portrait");
                      onSelectHistory(item);
                    }}
                    className={`relative flex h-12 shrink-0 items-center gap-2 rounded-xl border pr-3 pl-1.5 transition ${
                      selected
                        ? "border-white bg-zinc-800"
                        : "border-white/10 bg-zinc-900/70 opacity-80 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={item.resultImageUrl}
                      alt={item.garment.name}
                      className="h-9 w-7 rounded-lg object-cover"
                    />
                    <span className="max-w-[120px] truncate text-xs font-medium text-white">
                      {item.garment.name}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* RIGHT / BOTTOM: 1-TAP VISUAL PRODUCT PICKER */}
        <aside className="flex flex-col gap-3 rounded-3xl border border-white/10 bg-zinc-900/75 p-3 sm:p-4 lg:col-span-5 lg:min-h-0 lg:overflow-hidden">
          {/* Category Filter Pills */}
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`min-h-10 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  category === cat.id
                    ? "bg-white text-zinc-950"
                    : "border border-white/10 bg-zinc-950/70 text-zinc-300 hover:bg-white/10"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Visual Garment Tiles: 4-across on tablet/portrait kiosk, 2-col on desktop side rail */}
          <div className="grid flex-1 auto-rows-max grid-cols-2 content-start gap-2.5 overflow-y-auto pr-0.5 sm:grid-cols-4 lg:grid-cols-2">
            {filteredGarments.map((garment) => {
              const isSelected = activeGarmentId === garment.id;
              return (
                <button
                  key={garment.id}
                  type="button"
                  disabled={isGenerating}
                  onClick={() => handleGarmentTap(garment)}
                  className={`group flex flex-col overflow-hidden rounded-2xl border text-left transition active:scale-[0.98] disabled:opacity-60 ${
                    isSelected
                      ? "border-white bg-zinc-800 ring-2 ring-amber-300/60"
                      : "border-white/10 bg-zinc-950/70 hover:border-white/35"
                  }`}
                >
                  <div className="relative aspect-[4/5] w-full bg-stone-100 lg:aspect-[5/6]">
                    <Image
                      src={garment.imageUrl}
                      alt={garment.name}
                      fill
                      sizes="(max-width: 1024px) 45vw, 220px"
                      className="object-contain p-2 transition duration-200 group-hover:scale-105"
                    />
                    {isSelected && (
                      <span className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-400 text-zinc-950 shadow">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-1.5 px-2.5 py-2">
                    <span className="truncate text-xs font-semibold text-white">
                      {garment.name}
                    </span>
                    <span className="shrink-0 text-xs font-semibold text-amber-200">
                      ${garment.price}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>
      </div>

      {/* CLEAN QR SHARE MODAL */}
      {qrModalOpen && activeResult && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Save look to phone"
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/80 p-4 backdrop-blur-md"
        >
          <div className="w-full max-w-sm rounded-3xl border border-white/15 bg-zinc-900 p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="text-base font-semibold text-white">
                Save to Phone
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

            <div className="mt-4 flex flex-col items-center gap-4">
              <div className="overflow-hidden rounded-2xl bg-white p-3">
                <img
                  src={activeResult.qrDataUrl}
                  alt="Scan QR to save photo"
                  className="h-44 w-44"
                />
              </div>

              <div className="text-center">
                <div className="text-sm font-semibold text-white">
                  {activeResult.garment.name}
                </div>
                <div className="text-xs text-zinc-400">
                  Auto-expires in 15 min
                </div>
              </div>

              <div className="flex w-full gap-2">
                <a
                  href={`${activeResult.resultImageUrl}?download=1`}
                  download={`tryon-${activeResult.id}.png`}
                  className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-100"
                >
                  <Download className="h-4 w-4" />
                  <span>Download</span>
                </a>
                <a
                  href={activeResult.sharePageUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
                >
                  <ExternalLink className="h-4 w-4" />
                  <span>Open Link</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
