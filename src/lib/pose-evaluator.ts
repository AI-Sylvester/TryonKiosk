import type { PoseLandmark, PoseStatus } from "./types";

/**
 * Key MediaPipe Pose landmark indices:
 * 0: nose, 11: left_shoulder, 12: right_shoulder, 23: left_hip, 24: right_hip
 */
const LANDMARK = {
  NOSE: 0,
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
} as const;

const MIN_VISIBILITY = 0.45;

function isVisible(lm: PoseLandmark | undefined): lm is PoseLandmark {
  if (!lm) return false;
  if (typeof lm.visibility === "number" && lm.visibility < MIN_VISIBILITY) {
    return false;
  }
  return lm.x >= -0.05 && lm.x <= 1.05 && lm.y >= -0.05 && lm.y <= 1.05;
}

/**
 * Evaluates normalized [0..1] pose landmarks for kiosk try-on capture readiness.
 */
export function evaluatePoseLandmarks(landmarks?: PoseLandmark[] | null): PoseStatus {
  if (!landmarks || landmarks.length < 25) {
    return {
      personDetected: false,
      ready: false,
      severity: "idle",
      feedback: "Step into the frame to begin auto-capture",
      confidence: 0,
      centeredScore: 0,
      framingScore: 0,
    };
  }

  const nose = landmarks[LANDMARK.NOSE];
  const leftShoulder = landmarks[LANDMARK.LEFT_SHOULDER];
  const rightShoulder = landmarks[LANDMARK.RIGHT_SHOULDER];
  const leftHip = landmarks[LANDMARK.LEFT_HIP];
  const rightHip = landmarks[LANDMARK.RIGHT_HIP];

  if (!isVisible(leftShoulder) || !isVisible(rightShoulder)) {
    return {
      personDetected: false,
      ready: false,
      severity: "warn",
      feedback: "Face the camera with both shoulders clearly visible",
      confidence: 0.2,
      centeredScore: 0,
      framingScore: 0,
    };
  }

  const shoulderMidX = (leftShoulder.x + rightShoulder.x) / 2;
  const shoulderMidY = (leftShoulder.y + rightShoulder.y) / 2;
  const shoulderWidth = Math.abs(leftShoulder.x - rightShoulder.x);

  const horizontalOffset = Math.abs(shoulderMidX - 0.5);
  const centeredScore = Math.max(0, 1 - horizontalOffset / 0.25);

  const visValues = [nose, leftShoulder, rightShoulder, leftHip, rightHip]
    .filter((lm): lm is PoseLandmark => Boolean(lm))
    .map((lm) => lm.visibility ?? 0.8);
  const confidence =
    visValues.reduce((sum, val) => sum + val, 0) / Math.max(visValues.length, 1);

  if (horizontalOffset > 0.16) {
    const direction = shoulderMidX < 0.5 ? "right" : "left";
    return {
      personDetected: true,
      ready: false,
      severity: "warn",
      feedback: `Center yourself inside the guide (move slightly ${direction})`,
      confidence,
      centeredScore,
      framingScore: 0.4,
    };
  }

  if (shoulderWidth > 0.52) {
    return {
      personDetected: true,
      ready: false,
      severity: "warn",
      feedback: "Step back slightly so your torso fits the silhouette",
      confidence,
      centeredScore,
      framingScore: 0.3,
    };
  }

  if (shoulderWidth < 0.14) {
    return {
      personDetected: true,
      ready: false,
      severity: "warn",
      feedback: "Step a little closer to the kiosk camera",
      confidence,
      centeredScore,
      framingScore: 0.3,
    };
  }

  if (isVisible(nose) && nose.y < 0.08) {
    return {
      personDetected: true,
      ready: false,
      severity: "warn",
      feedback: "Leave a little headroom above your head",
      confidence,
      centeredScore,
      framingScore: 0.45,
    };
  }

  if (shoulderMidY > 0.58) {
    return {
      personDetected: true,
      ready: false,
      severity: "warn",
      feedback: "Stand tall and raise into the upper guide frame",
      confidence,
      centeredScore,
      framingScore: 0.45,
    };
  }

  if (!isVisible(leftHip) && !isVisible(rightHip)) {
    return {
      personDetected: true,
      ready: false,
      severity: "warn",
      feedback: "Step back slightly so your waist is visible",
      confidence,
      centeredScore,
      framingScore: 0.55,
    };
  }

  const shoulderTilt = Math.abs(leftShoulder.y - rightShoulder.y);
  if (shoulderTilt > 0.08) {
    return {
      personDetected: true,
      ready: false,
      severity: "warn",
      feedback: "Square your shoulders facing the camera",
      confidence,
      centeredScore,
      framingScore: 0.7,
    };
  }

  return {
    personDetected: true,
    ready: true,
    severity: "good",
    feedback: "Perfect posture — hold still for auto-capture",
    confidence,
    centeredScore,
    framingScore: 1,
  };
}
