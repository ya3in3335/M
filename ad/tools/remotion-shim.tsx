// Minimal stand-in for the parts of the Remotion API used by src/ — only for the offline Playwright renderer.
// src/ never imports this file; tools/build.mjs aliases "remotion" to it.
import React, { createContext, useContext } from "react";

const FrameCtx = createContext(0);
const ConfigCtx = createContext({ width: 1080, height: 1920, fps: 60, durationInFrames: 1440 });
export const __FrameProvider = FrameCtx.Provider;
export const __ConfigProvider = ConfigCtx.Provider;
export const useCurrentFrame = () => useContext(FrameCtx);
export const useVideoConfig = () => useContext(ConfigCtx);

type Opts = { extrapolateLeft?: "clamp" | "extend"; extrapolateRight?: "clamp" | "extend"; easing?: (t: number) => number };
export function interpolate(x: number, input: number[], output: number[], o: Opts = {}): number {
  const l = o.extrapolateLeft ?? "extend", r = o.extrapolateRight ?? "extend";
  let i = 1; while (i < input.length - 1 && x > input[i]) i++;
  const a = input[i - 1], b = input[i];
  let t = (x - a) / (b - a || 1);
  if (x < input[0] && l === "clamp") t = 0;
  if (x > input[input.length - 1] && r === "clamp") t = 1;
  if (i - 1 === 0 && x < a && l === "clamp") t = 0;
  if (i === input.length - 1 && x > b && r === "clamp") t = 1;
  const e = o.easing ? o.easing(Math.min(1, Math.max(0, t))) + (t < 0 || t > 1 ? t - Math.min(1, Math.max(0, t)) : 0) : t;
  return output[i - 1] + (output[i] - output[i - 1]) * e;
}

function bezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t: number) => ((ax * t + bx) * t + cx) * t, sy = (t: number) => ((ay * t + by) * t + cy) * t;
  const dx = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  return (x: number) => {
    let t = x; for (let k = 0; k < 8; k++) { const d = dx(t); if (Math.abs(d) < 1e-6) break; t -= (sx(t) - x) / d; }
    return sy(Math.min(1, Math.max(0, t)));
  };
}
export const Easing = {
  bezier, linear: (t: number) => t,
  in: (f: (t: number) => number) => f, out: (f: (t: number) => number) => (t: number) => 1 - f(1 - t),
  inOut: (f: (t: number) => number) => (t: number) => (t < .5 ? f(2 * t) / 2 : 1 - f(2 * (1 - t)) / 2),
  cubic: (t: number) => t * t * t, quad: (t: number) => t * t, exp: (t: number) => (t === 0 ? 0 : Math.pow(2, 10 * (t - 1))),
};

/** Analytic damped harmonic oscillator, same model as Remotion's spring(). */
export function spring({ frame, fps, config = {}, from = 0, to = 1 }: { frame: number; fps: number; config?: { damping?: number; mass?: number; stiffness?: number }; from?: number; to?: number }) {
  if (frame <= 0) return from;
  const m = config.mass ?? 1, k = config.stiffness ?? 100, c = config.damping ?? 10;
  const t = frame / fps, w0 = Math.sqrt(k / m), z = c / (2 * Math.sqrt(k * m)), x0 = from - to;
  let x: number;
  if (z < 1) { const w1 = w0 * Math.sqrt(1 - z * z); x = Math.exp(-z * w0 * t) * (x0 * Math.cos(w1 * t) + ((z * w0 * x0) / w1) * Math.sin(w1 * t)); }
  else x = Math.exp(-w0 * t) * (x0 + w0 * x0 * t);
  return to + x;
}

export const AbsoluteFill: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ style, ...p }) =>
  <div {...p} style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", ...style }} />;

export const Sequence: React.FC<{ from?: number; durationInFrames?: number; children: React.ReactNode }> = ({ from = 0, durationInFrames = Infinity, children }) => {
  const f = useCurrentFrame();
  if (f < from || f >= from + durationInFrames) return null;
  return <FrameCtx.Provider value={f - from}>{children}</FrameCtx.Provider>;
};
export const Audio: React.FC<any> = () => null;
export const Img: React.FC<React.ImgHTMLAttributes<HTMLImageElement>> = (p) => <img {...p} />;
export const staticFile = (p: string) => p.replace(/^\//, "");
export function random(seed: string | number) {
  let h = 2166136261; const s = String(seed);
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h += h << 13; h ^= h >>> 7; h += h << 3; h ^= h >>> 17; h += h << 5;
  return ((h >>> 0) % 100000) / 100000;
}
