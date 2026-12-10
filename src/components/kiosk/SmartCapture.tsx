"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  FlipHorizontal2,
  RefreshCw,
  Sparkles,
  Timer,
  Upload,
  UserCheck,
} from "lucide-react";
import { SAMPLE_MODELS } from "@/lib/catalog";
import { evaluatePoseLandmarks } from "@/lib/pose-evaluator";
import type { PoseLandmark, PoseStatus } from "@/lib/types";

interface SmartCaptureProps {
  mirrorCamera: boolean;
  autoCaptureHoldMs: number;
  autoCaptureCountdownSec: number;
  onToggleMirror: () => void;
  onCaptured: (dataUrl: string, sourceLabel: string) => void;
  onBack: () => void;
}

const INITIAL_POSE_STATUS: PoseStatus = {
  personDetected: false,
  ready: false,
  severity: "idle",
  feedback: "Initializing smart camera & posture guide…",
  confidence: 0,
  centeredScore: 0,
  framingScore: 0,
};

export function SmartCapture({
  mirrorCamera,
  autoCaptureHoldMs,
  autoCaptureCountdownSec,
  onToggleMirror,
  onCaptured,
  onBack,
}: SmartCaptureProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("");
  const [cameraState, setCameraState] = useState<
    "starting" | "ready" | "denied" | "unavailable"
  >("starting");
  const [cameraError, setCameraError] = useState<string>("");

  const [autoCaptureEnabled, setAutoCaptureEnabled] = useState<boolean>(true);
  const [poseEngineStatus, setPoseEngineStatus] = useState<
    "loading" | "active" | "fallback"
  >("loading");
  const [poseStatus, setPoseStatus] = useState<PoseStatus>(INITIAL_POSE_STATUS);
  const [countdown, setCountdown] = useState<number | null>(null);

  const readySinceRef = useRef<number | null>(null);
  const countdownTimerRef = useRef<number | null>(null);
  const countdownActiveRef = useRef<boolean>(false);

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

  const captureFrameFromVideo = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.videoWidth === 0 || video.videoHeight === 0) {
      return;
    }

    // Export normalized 3:4 portrait frame centered from the camera stream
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

    const dataUrl = canvas.toDataURL("image/png", 0.94);
    stopStream();
    onCaptured(dataUrl, "Kiosk Camera");
  }, [mirrorCamera, onCaptured, stopStream]);

  const startCountdownCapture = useCallback(
    (seconds = autoCaptureCountdownSec) => {
      if (countdownActiveRef.current) return;
      countdownActiveRef.current = true;
      let remaining = seconds;
      setCountdown(remaining);

      countdownTimerRef.current = window.setInterval(() => {
        remaining -= 1;
        if (remaining <= 0) {
          clearCountdown();
          captureFrameFromVideo();
        } else {
          setCountdown(remaining);
        }
      }, 1000);
    },
    [autoCaptureCountdownSec, captureFrameFromVideo, clearCountdown]
  );

  // Start / switch camera
  useEffect(() => {
    let cancelled = false;

    async function initCamera() {
      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        setCameraState("unavailable");
        setCameraError("Browser camera API is unavailable on this device.");
        return;
      }

      setCameraState("starting");
      setCameraError("");
      stopStream();

      try {
        const constraints: MediaStreamConstraints = {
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
        };

        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }

        const allDevices = await navigator.mediaDevices.enumerateDevices();
        if (!cancelled) {
          setDevices(allDevices.filter((d) => d.kind === "videoinput"));
          setCameraState("ready");
          setPoseStatus((prev) => ({
            ...prev,
            feedback: "Step inside the frame — checking posture…",
          }));
        }
      } catch (err) {
        if (cancelled) return;
        const message =
          err instanceof Error ? err.message : "Could not access kiosk camera";
        const isPermission =
          message.toLowerCase().includes("denied") ||
          message.toLowerCase().includes("permission");
        setCameraState(isPermission ? "denied" : "unavailable");
        setCameraError(message);
      }
    }

    initCamera();

    return () => {
      cancelled = true;
      clearCountdown();
      stopStream();
    };
  }, [clearCountdown, selectedDeviceId, stopStream]);

  // Run MediaPipe Pose Landmarker loop when camera is live
  useEffect(() => {
    if (cameraState !== "ready") return;

    let cancelled = false;
    let rafId = 0;
    let landmarker: {
      detectForVideo: (
        video: HTMLVideoElement,
        timestampMs: number
      ) => { landmarks?: PoseLandmark[][] };
      close?: () => void;
    } | null = null;
    let lastCheckMs = 0;

    async function loadPoseEngine() {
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
        setPoseEngineStatus("active");

        const loop = (now: number) => {
          if (cancelled) return;
          const video = videoRef.current;

          if (
            video &&
            landmarker &&
            video.readyState >= 2 &&
            now - lastCheckMs >= 140
          ) {
            lastCheckMs = now;
            try {
              const res = landmarker.detectForVideo(video, now);
              const primary = res.landmarks?.[0] ?? null;
              const status = evaluatePoseLandmarks(primary);
              setPoseStatus(status);

              if (status.ready && autoCaptureEnabled && !countdownActiveRef.current) {
                if (readySinceRef.current === null) {
                  readySinceRef.current = now;
                } else if (now - readySinceRef.current >= autoCaptureHoldMs) {
                  startCountdownCapture();
                }
              } else if (!status.ready) {
                readySinceRef.current = null;
              }
            } catch {
              // Ignore single-frame detection glitches
            }
          }

          rafId = window.requestAnimationFrame(loop);
        };

        rafId = window.requestAnimationFrame(loop);
      } catch {
        if (!cancelled) {
          setPoseEngineStatus("fallback");
          setPoseStatus({
            personDetected: true,
            ready: true,
            severity: "idle",
            feedback: "Manual capture ready (pose model offline)",
            confidence: 1,
            centeredScore: 1,
            framingScore: 1,
          });
        }
      }
    }

    loadPoseEngine();

    return () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (landmarker?.close) landmarker.close();
    };
  }, [
    autoCaptureEnabled,
    autoCaptureHoldMs,
    cameraState,
    startCountdownCapture,
  ]);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        stopStream();
        onCaptured(reader.result, "Uploaded Photo");
      }
    };
    reader.readAsDataURL(file);
  };

  const selectSampleModel = async (imageUrl: string, label: string) => {
    stopStream();
    onCaptured(imageUrl, label);
  };

  const statusBadgeColor =
    poseStatus.severity === "good"
      ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-100"
      : poseStatus.severity === "warn"
      ? "border-amber-400/50 bg-amber-500/20 text-amber-100"
      : "border-white/20 bg-zinc-900/75 text-zinc-100";

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-4 py-4 sm:px-8 sm:py-6">
      <canvas ref={canvasRef} className="hidden" />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleFileUpload}
        className="hidden"
      />

      <div className="grid flex-1 items-start gap-6 lg:grid-cols-12">
        {/* Camera / Smart Mirror Stage */}
        <div className="lg:col-span-7">
          <div className="relative mx-auto aspect-[3/4] w-full max-w-[490px] overflow-hidden rounded-3xl border border-white/15 bg-zinc-900 shadow-2xl">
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
              <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/15 bg-white/5">
                  <AlertCircle className="h-8 w-8 text-amber-300" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-white">
                    {cameraState === "denied"
                      ? "Camera Permission Needed"
                      : "No Live Kiosk Camera Detected"}
                  </h2>
                  <p className="mt-1 max-w-sm text-sm text-zinc-400">
                    {cameraError ||
                      "Connect a webcam or upload a photo / choose a studio model on the right to continue."}
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-amber-100"
                  >
                    <Upload className="h-4 w-4" />
                    <span>Upload Photo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedDeviceId((prev) => prev)}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-zinc-200 hover:bg-white/10"
                  >
                    <RefreshCw className="h-4 w-4" />
                    <span>Retry Camera</span>
                  </button>
                </div>
              </div>
            )}

            {/* Silhouette Framing Guide Overlay */}
            {(cameraState === "ready" || cameraState === "starting") && (
              <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-4">
                {/* Top Pose Status Pill */}
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium backdrop-blur-md transition ${statusBadgeColor}`}
                  >
                    {poseStatus.severity === "good" ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                    ) : (
                      <UserCheck className="h-4 w-4 text-amber-300" />
                    )}
                    <span>{poseStatus.feedback}</span>
                  </div>

                  <span className="rounded-full border border-white/15 bg-zinc-950/70 px-3 py-1.5 text-[11px] font-medium text-zinc-300 backdrop-blur-md">
                    {poseEngineStatus === "active"
                      ? "Pose AI Active"
                      : poseEngineStatus === "loading"
                      ? "Loading Pose AI"
                      : "Manual Mode"}
                  </span>
                </div>

                {/* Silhouette Guide SVG */}
                <svg
                  viewBox="0 0 300 400"
                  className={`mx-auto h-[72%] w-[78%] transition-colors duration-300 ${
                    poseStatus.severity === "good"
                      ? "text-emerald-400/75"
                      : "text-white/40"
                  }`}
                  fill="none"
                >
                  {/* Corner frame markers */}
                  <path
                    d="M18 42V18H42M258 18H282V42M18 358V382H42M258 382H282V358"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  {/* Standing silhouette */}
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

                <div className="h-4" />
              </div>
            )}

            {/* 3-2-1 Countdown Overlay */}
            {countdown !== null && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-950/50 backdrop-blur-[2px]">
                <div className="flex h-32 w-32 items-center justify-center rounded-full border-4 border-white bg-zinc-950/80 text-6xl font-bold text-white shadow-2xl">
                  {countdown}
                </div>
                <p className="mt-4 text-sm font-semibold tracking-widest text-white uppercase">
                  Hold Steady
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right: Kiosk Capture Controls & Fallbacks */}
        <div className="flex flex-col gap-4 lg:col-span-5">
          <div className="rounded-3xl border border-white/10 bg-zinc-900/75 p-5 sm:p-6">
            <h2 className="text-xl font-semibold text-white">
              Smart Mirror Capture
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              Stand ~1.5m from the kiosk in even lighting with shoulders squared.
              Auto-capture triggers once your posture aligns.
            </p>

            {/* Primary Shutter Controls */}
            <div className="mt-5 flex flex-col gap-3">
              <button
                type="button"
                disabled={cameraState !== "ready"}
                onClick={() => startCountdownCapture(3)}
                className="inline-flex min-h-14 items-center justify-center gap-2.5 rounded-2xl bg-white px-6 py-3.5 text-base font-semibold text-zinc-950 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Timer className="h-5 w-5" />
                <span>3-Second Timer Capture</span>
              </button>

              <button
                type="button"
                disabled={cameraState !== "ready"}
                onClick={captureFrameFromVideo}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-medium text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Camera className="h-4 w-4" />
                <span>Snap Instantly</span>
              </button>
            </div>

            {/* Camera Options */}
            <div className="mt-5 space-y-3 border-t border-white/10 pt-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-zinc-300">Hands-Free Auto Shutter</span>
                <button
                  type="button"
                  onClick={() => setAutoCaptureEnabled((v) => !v)}
                  className={`rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                    autoCaptureEnabled
                      ? "bg-emerald-500/25 text-emerald-200 ring-1 ring-emerald-400/40"
                      : "bg-zinc-800 text-zinc-400"
                  }`}
                >
                  {autoCaptureEnabled ? "ON" : "OFF"}
                </button>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-zinc-300">Mirror Preview</span>
                <button
                  type="button"
                  onClick={onToggleMirror}
                  className="inline-flex items-center gap-1.5 rounded-full bg-zinc-800 px-3.5 py-1 text-xs font-medium text-zinc-200 hover:bg-zinc-700"
                >
                  <FlipHorizontal2 className="h-3.5 w-3.5" />
                  <span>{mirrorCamera ? "Mirrored" : "Standard"}</span>
                </button>
              </div>

              {devices.length > 1 && (
                <div className="flex flex-col gap-1.5 pt-1">
                  <label
                    htmlFor="camera-select"
                    className="text-xs font-medium text-zinc-400"
                  >
                    Camera Source
                  </label>
                  <select
                    id="camera-select"
                    value={selectedDeviceId}
                    onChange={(e) => setSelectedDeviceId(e.target.value)}
                    className="rounded-xl border border-white/15 bg-zinc-950 px-3 py-2 text-sm text-white"
                  >
                    <option value="">Default Kiosk Camera</option>
                    {devices.map((device, idx) => (
                      <option key={device.deviceId} value={device.deviceId}>
                        {device.label || `Camera ${idx + 1}`}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* Upload & Studio Model Fallbacks */}
          <div className="rounded-3xl border border-white/10 bg-zinc-900/60 p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-white">
                Alternative Inputs
              </span>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-zinc-200 hover:bg-white/10"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Upload Photo</span>
              </button>
            </div>

            <div className="mt-3 grid gap-2.5">
              {SAMPLE_MODELS.map((model) => (
                <button
                  key={model.id}
                  type="button"
                  onClick={() => selectSampleModel(model.imageUrl, model.label)}
                  className="flex items-center gap-3 rounded-2xl border border-white/10 bg-zinc-950/60 p-2.5 text-left transition hover:border-amber-300/40 hover:bg-zinc-900"
                >
                  <div className="relative h-14 w-11 shrink-0 overflow-hidden rounded-xl bg-zinc-800">
                    <Image
                      src={model.imageUrl}
                      alt={model.label}
                      fill
                      sizes="44px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-sm font-medium text-white">
                      <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                      <span>Use {model.label}</span>
                    </div>
                    <div className="truncate text-xs text-zinc-400">
                      {model.subtitle}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={onBack}
            className="self-start text-sm font-medium text-zinc-400 hover:text-white"
          >
            ← Back to Welcome Screen
          </button>
        </div>
      </div>
    </div>
  );
}
