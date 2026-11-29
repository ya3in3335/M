// Offline renderer entry: draws one frame of the composition on demand (window.__setFrame).
import React from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { __ConfigProvider, __FrameProvider } from "remotion";
import { MedkAd } from "../src/compositions/ad/MedkAd";
import spec from "../src/compositions/ad/spec.json";

const root = createRoot(document.getElementById("root")!);
const draw = (f: number) => flushSync(() => root.render(
  <__ConfigProvider value={spec}><__FrameProvider value={f}><MedkAd /></__FrameProvider></__ConfigProvider>));
(window as any).__setFrame = (f: number) => { draw(f); return document.fonts.ready.then(() => Promise.all(
  Array.from(document.images).map((i) => (i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; }))))); };
draw(0);
