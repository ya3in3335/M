import * as esbuild from "esbuild";
import { writeFileSync, mkdirSync, cpSync } from "fs";
import path from "path";
mkdirSync("build", { recursive: true });
await esbuild.build({
  entryPoints: ["tools/entry.tsx"], bundle: true, outfile: "build/bundle.js", format: "iife", jsx: "automatic",
  alias: { remotion: path.resolve("tools/remotion-shim.tsx") }, loader: { ".json": "json" }, logLevel: "warning",
});
cpSync("public", "build", { recursive: true });
const ff = (n, f, w) => `@font-face{font-family:'${n}';src:url(fonts/${f});font-weight:${w};font-display:block}`;
writeFileSync("build/index.html", `<!doctype html><html><head><meta charset="utf-8"><style>
${ff("Reem Kufi", "ReemKufi.ttf", "100 900")}${ff("Cairo", "cairo_400.ttf", 400)}${ff("Cairo", "cairo_700.ttf", 700)}${ff("Cairo", "cairo_800.ttf", 800)}
${ff("Inter", "Inter-Bold.otf", 700)}${ff("Inter", "Inter-Black.otf", 900)}
html,body{margin:0;background:#000}#root{position:relative;width:1080px;height:1920px;overflow:hidden}
</style></head><body><div id="root"></div>
<div style="position:absolute;opacity:0;font-family:'Reem Kufi'">ا</div><div style="position:absolute;opacity:0;font-family:Cairo;font-weight:800">ا</div>
<div style="position:absolute;opacity:0;font-family:Cairo;font-weight:400">ا</div><div style="position:absolute;opacity:0;font-family:Inter;font-weight:900">a</div>
<script src="bundle.js"></script></body></html>`);
console.log("built");
