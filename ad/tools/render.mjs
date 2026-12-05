// Usage: node tools/render.mjs [--stills 10,300,...] [--workers 4]
import { createRequire } from "module";
import { mkdirSync, readFileSync, existsSync } from "fs";
import { execFileSync } from "child_process";
import path from "path";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const comp = arg("--comp") || "main";                       // main | sellers | promo (with --i N)
const promoI = comp === "promo" ? Number(arg("--i") || 0) : -1;
const pre = comp === "sellers" ? "sellers-" : "";
let spec = JSON.parse(readFileSync(`src/compositions/ad/${pre}spec.json`, "utf8"));
let cues = promoI >= 0 ? [] : JSON.parse(readFileSync(`src/compositions/ad/${pre}audio-cues.json`, "utf8"));
const stills = arg("--stills")?.split(",").map(Number);
const workers = Number(arg("--workers") || 4);
const url = "file://" + path.resolve("build/index.html") + (comp === "sellers" ? "?comp=sellers" : promoI >= 0 ? `?comp=promo&i=${promoI}` : "");
const tag = comp === "sellers" ? "-sellers" : promoI >= 0 ? `-promo${promoI + 1}` : "";
const outDir = (stills ? "out/stills" : "out/frames") + tag; mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch();
let promoId = "";
if (promoI >= 0) {   // duration + cues come from the page (derived from promos.json beats)
  const pg = await browser.newPage(); await pg.goto(url);
  const meta = await pg.evaluate(() => window.__meta); await pg.close();
  spec = { ...spec, durationInFrames: meta.durationInFrames }; cues = meta.cues; promoId = meta.id;
}
const frames = stills ?? Array.from({ length: spec.durationInFrames }, (_, i) => i);
const chunks = Array.from({ length: workers }, (_, w) => frames.filter((_, i) => i % workers === w));
let done = 0;
await Promise.all(chunks.map(async (list) => {
  const page = await browser.newPage({ viewport: { width: spec.width, height: spec.height }, deviceScaleFactor: 1 });
  await page.goto(url); await page.evaluate(() => document.fonts.ready);
  const el = await page.$("#root");
  for (const f of list) {
    await page.evaluate((n) => window.__setFrame(n), f);
    await el.screenshot({ path: `${outDir}/f${String(f).padStart(5, "0")}.${stills ? "png" : "jpg"}`, ...(stills ? {} : { type: "jpeg", quality: 92 }) });
    if (++done % 120 === 0) console.log(`frames ${done}/${frames.length}`);
  }
}));
await browser.close();
if (stills) process.exit(0);
// encode + mix audio (cues in frames → ms). The music bed is side-chain ducked under the voice-over.
const inputs = ["-framerate", String(spec.fps), "-i", `${outDir}/f%05d.jpg`];
const filters = []; const bed = [], vo = [], fx = []; let k = 1;
for (const c of cues) {
  if (!existsSync("public/" + c.src)) continue;
  inputs.push("-i", "public/" + c.src);
  const ms = Math.round((c.at / spec.fps) * 1000);
  filters.push(`[${k}:a]adelay=${ms}|${ms},volume=${c.gain}[a${k}]`);
  (c.role === "bed" ? bed : c.role === "vo" ? vo : fx).push(`[a${k}]`); k++;
}
let mixIn = [...fx];
if (vo.length && bed.length) {
  filters.push(`${vo.join("")}amix=inputs=${vo.length}:normalize=0,asplit=2[vo][vokey]`);
  filters.push(`${bed.join("")}amix=inputs=${bed.length}:normalize=0[bedmix]`);
  filters.push(`[bedmix][vokey]sidechaincompress=threshold=0.02:ratio=10:attack=15:release=450:makeup=1[bedduck]`);
  mixIn.push("[bedduck]", "[vo]");
} else mixIn.push(...bed, ...vo);
const mix = `${filters.join(";")};${mixIn.join("")}amix=inputs=${mixIn.length}:normalize=0,loudnorm=I=-14:TP=-1.2:LRA=11,atrim=0:${spec.durationInFrames / spec.fps}[aout]`;
execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...inputs, "-filter_complex", mix, "-map", "0:v", "-map", "[aout]",
  "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart",
  outFile()], { stdio: "inherit" });
console.log("encoded", outFile());
function outFile() { return comp === "sellers" ? "out/sellers_advertisement.mp4" : promoI >= 0 ? `out/promo${promoI + 1}_${promoId}.mp4` : "out/final_advertisement.mp4"; }
