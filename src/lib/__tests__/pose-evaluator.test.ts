import { describe, expect, it } from "vitest";
import { evaluatePoseLandmarks } from "../pose-evaluator";
import type { PoseLandmark } from "../types";

function makeIdealLandmarks(): PoseLandmark[] {
  const arr: PoseLandmark[] = Array.from({ length: 33 }, () => ({
    x: 0.5,
    y: 0.5,
    visibility: 0.9,
  }));
  arr[0] = { x: 0.5, y: 0.2, visibility: 0.95 }; // nose
  arr[11] = { x: 0.62, y: 0.36, visibility: 0.95 }; // left shoulder
  arr[12] = { x: 0.38, y: 0.36, visibility: 0.95 }; // right shoulder
  arr[23] = { x: 0.58, y: 0.68, visibility: 0.9 }; // left hip
  arr[24] = { x: 0.42, y: 0.68, visibility: 0.9 }; // right hip
  return arr;
}

describe("evaluatePoseLandmarks", () => {
  it("reports idle when no person landmarks exist", () => {
    const res = evaluatePoseLandmarks(null);
    expect(res.personDetected).toBe(false);
    expect(res.ready).toBe(false);
    expect(res.severity).toBe("idle");
  });

  it("reports ready for centered upright posture", () => {
    const res = evaluatePoseLandmarks(makeIdealLandmarks());
    expect(res.personDetected).toBe(true);
    expect(res.ready).toBe(true);
    expect(res.severity).toBe("good");
    expect(res.framingScore).toBe(1);
  });

  it("warns when person stands too close", () => {
    const lm = makeIdealLandmarks();
    lm[11] = { x: 0.85, y: 0.36, visibility: 0.95 };
    lm[12] = { x: 0.15, y: 0.36, visibility: 0.95 };
    const res = evaluatePoseLandmarks(lm);
    expect(res.ready).toBe(false);
    expect(res.severity).toBe("warn");
    expect(res.feedback.toLowerCase()).toContain("step back");
  });

  it("warns when person is off-center", () => {
    const lm = makeIdealLandmarks();
    lm[11] = { x: 0.35, y: 0.36, visibility: 0.95 };
    lm[12] = { x: 0.12, y: 0.36, visibility: 0.95 };
    const res = evaluatePoseLandmarks(lm);
    expect(res.ready).toBe(false);
    expect(res.feedback.toLowerCase()).toContain("center");
  });

  it("warns when shoulders are tilted", () => {
    const lm = makeIdealLandmarks();
    lm[11] = { x: 0.62, y: 0.3, visibility: 0.95 };
    lm[12] = { x: 0.38, y: 0.44, visibility: 0.95 };
    const res = evaluatePoseLandmarks(lm);
    expect(res.ready).toBe(false);
    expect(res.feedback.toLowerCase()).toContain("square");
  });
});
