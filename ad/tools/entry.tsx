// Offline renderer entry: draws one frame of the composition on demand (window.__setFrame).
import React from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { __ConfigProvider, __FrameProvider } from "remotion";
import { MedkAd } from "../src/compositions/ad/MedkAd";
import { SellersAd } from "../src/compositions/ad/SellersAd";
import mainSpec from "../src/compositions/ad/spec.json";
import sellersSpec from "../src/compositions/ad/sellers-spec.json";

import { Promo, promoCues, promoDuration } from "../src/compositions/ad/Promo";
import promos from "../src/compositions/ad/promos.json";

const q = new URLSearchParams(location.search);
const sellers = q.get("comp") === "sellers";
const promoIdx = q.get("comp") === "promo" ? Number(q.get("i") || 0) : -1;
const spec = promoIdx >= 0 ? { ...mainSpec, durationInFrames: promoDuration(promoIdx) } : sellers ? sellersSpec : mainSpec;
const Comp: React.FC = promoIdx >= 0 ? () => <Promo index={promoIdx} /> : sellers ? SellersAd : MedkAd;
// metadata for tools/render.mjs (promo cues are derived from the beats; seconds → frames)
(window as any).__meta = promoIdx >= 0 ? {
  id: promos.promos[promoIdx].id, durationInFrames: spec.durationInFrames, fps: spec.fps,
  cues: promoCues(promoIdx).map((c) => ({ ...c, at: Math.round(c.at * spec.fps) })),
} : null;

const root = createRoot(document.getElementById("root")!);
const draw = (f: number) => flushSync(() => root.render(
  <__ConfigProvider value={spec}><__FrameProvider value={f}><Comp /></__FrameProvider></__ConfigProvider>));
(window as any).__setFrame = (f: number) => { draw(f); return document.fonts.ready.then(() => Promise.all(
  Array.from(document.images).map((i) => (i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; }))))); };
draw(0);
