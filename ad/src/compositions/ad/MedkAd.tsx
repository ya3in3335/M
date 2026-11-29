import React from "react";
import { AbsoluteFill, Easing, Img, Sequence, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import spec from "./spec.json";
import { C, F } from "./theme";

const S = spec.scenes as Record<string, [number, number]>;
const BEAT = spec.framesPerBeat;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const outExpo = Easing.bezier(0.16, 1, 0.3, 1);
const inOutCubic = Easing.bezier(0.65, 0, 0.35, 1);

// ---------------------------------------------------------------------------------------------- helpers
const Latin: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <span dir="ltr" style={{ unicodeBidi: "isolate", fontFamily: F.latin, ...style }}>{children}</span>
);

/** Scene wrapper: mounts 20 frames early (cross-fade in) and fades itself out over its last 20 frames. */
const LEAD = 20;
/** Frame local to the current scene (0 = the scene's start; negative during the 20-frame lead-in). */
const useLocalFrame = () => useCurrentFrame() - LEAD;
const Scene: React.FC<{ at: [number, number]; children: React.ReactNode; fadeOut?: boolean }> = ({ at, children, fadeOut = true }) => {
  const f = useCurrentFrame();
  const [a, b] = at;
  const op = Math.min(interpolate(f, [a - LEAD, a], [0, 1], clamp), fadeOut ? interpolate(f, [b - 20, b], [1, 0], clamp) : 1);
  if (f < a - LEAD || f > b) return null;
  return (
    <Sequence from={a - LEAD}>
      <AbsoluteFill style={{ opacity: op }}>{children}</AbsoluteFill>
    </Sequence>
  );
};

const Glow: React.FC<{ x: number; y: number; r: number; color: string; o?: number }> = ({ x, y, r, color, o = 1 }) => (
  <div style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: "50%",
    background: `radial-gradient(circle, ${color} 0%, transparent 65%)`, opacity: o, filter: "blur(10px)" }} />
);

// Deterministic particle field (seeded once at module scope).
const PARTICLES = Array.from({ length: 70 }, (_, i) => ({
  x: random(`px${i}`) * 1080, y: random(`py${i}`) * 1920, s: 2 + random(`ps${i}`) * 5,
  sp: 0.15 + random(`pv${i}`) * 0.6, a: 0.15 + random(`pa${i}`) * 0.55, sq: random(`pq${i}`) > 0.6,
}));

const Particles: React.FC<{ strength?: number }> = ({ strength = 1 }) => {
  const f = useCurrentFrame();
  return (
    <>
      {PARTICLES.map((p, i) => {
        const y = (p.y - f * p.sp * 2 + 1920 * 4) % 1920;
        return <div key={i} style={{ position: "absolute", left: p.x, top: y, width: p.s, height: p.s,
          borderRadius: p.sq ? 1 : "50%", background: p.sq ? C.violet : C.lilac, opacity: p.a * strength,
          boxShadow: `0 0 ${p.s * 3}px ${C.violet}` }} />;
      })}
    </>
  );
};

// ---------------------------------------------------------------------------------------------- 1. Hook
// "at" = local frame where the voice says the words (vo1 starts at frame 12)
const HOOK_WORDS = [
  { t: "جواهر فري فاير؟", c: C.gaming, at: 60, len: 93 },
  { t: "شدات ببجي؟", c: C.gaming, at: 153, len: 111 },
  { t: "أبونمو نتفليكس؟", c: C.subs, at: 264, len: 96 },
];
const Hook: React.FC = () => {
  const f = useLocalFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ position: "absolute", top: 560, fontFamily: F.body, fontWeight: 700, fontSize: 54, color: C.mute,
        opacity: interpolate(f, [0, 14], [0, 1], clamp) }}>تحب تشارجي…</div>
      {HOOK_WORDS.map((w, i) => {
        const at = w.at;
        const local = f - at;
        if (local < -2 || local > w.len + 6) return null;
        const s = spring({ frame: local, fps, config: { damping: 11, stiffness: 190, mass: 0.7 } });
        const out = i === HOOK_WORDS.length - 1 ? 0 : interpolate(local, [w.len - 6, w.len + 4], [0, 1], clamp);
        const flash = local < 0 ? 0 : interpolate(local, [0, 6], [0.55, 0], clamp);
        return (
          <React.Fragment key={i}>
            <div style={{ position: "absolute", inset: 0, background: w.c[0], opacity: flash * 0.35 }} />
            <div style={{
              position: "absolute", top: 760, width: 1000, textAlign: "center", fontFamily: F.display, fontSize: 132,
              lineHeight: 1.5, color: C.white, padding: "0.2em 0",
              transform: `translateY(${(1 - s) * 140 - out * 220}px) scale(${0.6 + 0.4 * s + out * 0.25}) skewX(${(1 - s) * -8}deg)`,
              opacity: Math.min(1, s * 1.4) * (1 - out), filter: `blur(${out * 14}px)`,
              textShadow: `0 0 40px ${w.c[0]}AA, 0 10px 0 ${w.c[1]}`,
            }}>{w.t}</div>
          </React.Fragment>
        );
      })}
      {/* beat ticks */}
      <div style={{ position: "absolute", bottom: 520, display: "flex", gap: 18 }}>
        {HOOK_WORDS.map((w, i) => {
          const on = f >= w.at;
          return <div key={i} style={{ width: on ? 64 : 22, height: 10, borderRadius: 6, background: on ? C.violet : "rgba(255,255,255,.15)" }} />;
        })}
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------------------------- 2. Premise (logo slam)
const Premise: React.FC = () => {
  const f = useLocalFrame();
  const { fps } = useVideoConfig();
  const SLAM = 201;                      // = global 561: the voice says "ميد كي"
  const pre = interpolate(f, [70, 92, SLAM - 4, SLAM], [0, 1, 1, 0], clamp);
  const s = f < SLAM ? 0 : spring({ frame: f - SLAM, fps, config: { damping: 9, stiffness: 160, mass: 0.8 } });
  const ring = f < SLAM ? 0 : interpolate(f - SLAM, [0, 50], [0, 1], { ...clamp, easing: outExpo });
  const flash = f < SLAM ? 0 : interpolate(f - SLAM, [0, 8], [0.85, 0], clamp);
  const sub = interpolate(f, [252, 276], [0, 1], { ...clamp, easing: outExpo });
  const shake = f >= SLAM && f < SLAM + 14 ? Math.sin((f - SLAM) * 2.6) * (14 - (f - SLAM)) : 0;
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", transform: `translate(${shake}px, ${shake * 0.6}px)` }}>
      <div style={{ position: "absolute", top: 760, width: 980, textAlign: "center", fontFamily: F.display, fontSize: 104, lineHeight: 1.5,
        color: C.white, opacity: pre, transform: `scale(${interpolate(f, [0, SLAM], [1.08, 0.9], clamp)})`, padding: "0.2em 0" }}>
        كلش في بلاصة وحدة
      </div>
      <div style={{ position: "absolute", inset: 0, background: C.white, opacity: flash * 0.7 }} />
      {[0, 1, 2].map((k) => (
        <div key={k} style={{ position: "absolute", left: 540, top: 880, width: 10, height: 10, borderRadius: "50%",
          border: `${6 - k * 1.5}px solid ${C.violet}`, opacity: (1 - ring) * (0.9 - k * 0.25),
          transform: `translate(-50%,-50%) scale(${ring * (90 + k * 40)})` }} />
      ))}
      <div style={{ position: "absolute", left: 540, top: 880, transform: `translate(-50%,-50%) scale(${0.3 + 0.7 * s}) rotate(${(1 - s) * -12}deg)`,
        opacity: Math.min(1, s * 2) }}>
        <div style={{ width: 640, height: 640, borderRadius: 150, background: `radial-gradient(circle at 50% 40%, #241042, ${C.void})`,
          border: `3px solid ${C.violet}`, boxShadow: `0 0 80px ${C.purple}99, inset 0 2px 0 rgba(255,255,255,.15), 0 28px 70px rgba(0,0,0,.6)`,
          display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Img src={staticFile("img/logo.png")} style={{ width: 520 }} />
        </div>
      </div>
      <div style={{ position: "absolute", top: 1300, width: 1000, textAlign: "center", opacity: sub, transform: `translateY(${(1 - sub) * 30}px)` }}>
        <div style={{ fontFamily: F.display, fontSize: 64, color: C.white, lineHeight: 1.6 }}>سوق الخدمات الرقمية</div>
        <div style={{ fontFamily: F.display, fontSize: 64, color: C.violet, lineHeight: 1.6 }}>في الجزائر</div>
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------------------------- 3. Proof (the real app)
const Phone: React.FC<{ src: string; style?: React.CSSProperties; scroll?: number }> = ({ src, style, scroll = 0 }) => (
  <div style={{ width: 520, height: 1060, borderRadius: 72, padding: 16, background: "linear-gradient(160deg,#2a2438,#0c0a12)",
    boxShadow: `0 2px 10px rgba(0,0,0,.5), 0 40px 90px rgba(0,0,0,.65), 0 0 0 2px ${C.line}, inset 0 2px 0 rgba(255,255,255,.12)`, ...style }}>
    <div style={{ width: "100%", height: "100%", borderRadius: 58, overflow: "hidden", position: "relative", background: C.void }}>
      <Img src={staticFile(src)} style={{ width: "100%", transform: `translateY(${-scroll}px)` }} />
      <div style={{ position: "absolute", top: 14, left: "50%", width: 120, height: 30, borderRadius: 20, background: "#000", transform: "translateX(-50%)" }} />
    </div>
  </div>
);

const Callout: React.FC<{ text: React.ReactNode; at: number; until?: number; x: number; y: number; color: string }> = ({ text, at, until = 1e9, x, y, color }) => {
  const f = useLocalFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f - at, fps, config: { damping: 13, stiffness: 170 } }) * interpolate(f, [until, until + 14], [1, 0], clamp);
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translateX(-50%) scale(${s})`, opacity: Math.min(1, s * 1.5),
      padding: "18px 34px", borderRadius: 26, background: "rgba(22,18,31,.86)", border: `2px solid ${color}`,
      boxShadow: `0 0 30px ${color}66, 0 20px 50px rgba(0,0,0,.5)`, fontFamily: F.body, fontWeight: 800, fontSize: 44, color: C.white, whiteSpace: "nowrap" }}>
      {text}
    </div>
  );
};

const Proof: React.FC = () => {
  const f = useLocalFrame();
  const swap = interpolate(f, [150, 180], [0, 1], { ...clamp, easing: inOutCubic });
  const enter = interpolate(f, [0, 50], [0, 1], { ...clamp, easing: outExpo });
  const ry = interpolate(f, [0, 480], [-16, 10]);
  const scroll2 = interpolate(f, [200, 380], [0, 300], { ...clamp, easing: inOutCubic });
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      <div style={{ position: "absolute", top: 230, width: 1000, textAlign: "center", fontFamily: F.display, fontSize: 70, color: C.white, lineHeight: 1.5,
        opacity: enter }}>
        {f < 165 ? <>اختار <span style={{ color: C.violet }}>الخدمة</span></> : <>اختار <span style={{ color: C.violet }}>الباقة</span></>}
      </div>
      <div style={{ position: "absolute", top: 420, perspective: 1600 }}>
        <div style={{ transform: `translateY(${(1 - enter) * 500}px) rotateY(${ry}deg) rotateX(4deg)`, transformStyle: "preserve-3d", position: "relative" }}>
          <Phone src="img/home.png" style={{ opacity: 1 - swap }} scroll={interpolate(f, [40, 160], [0, 260], { ...clamp, easing: inOutCubic })} />
          <div style={{ position: "absolute", top: 0, opacity: swap }}><Phone src="img/packages.png" scroll={scroll2} /></div>
        </div>
      </div>
      <Callout text="شحن الألعاب" at={50} until={140} x={230} y={760} color={C.gaming[0]} />
      <Callout text="اشتراكات التطبيقات" at={80} until={140} x={830} y={1000} color={C.subs[0]} />
      <Callout text={<>باقات <Latin>100 · 310 · 520</Latin> جوهرة</>} at={185} x={380} y={1180} color={C.violet} />
      <Callout text="خلّص كيما يساعدك" at={330} x={300} y={1520} color={C.gaming[0]} />
      <Callout text={<>اكتب <Latin>ID</Latin> اللاعب</>} at={250} x={820} y={1360} color={C.p2p[0]} />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------------------------- 4. Inventory (bright panel)
const CATS = [
  { t: "شحن الألعاب", d: "جواهر · شدات · كوينز", c: C.gaming, i: "🎮" },
  { t: "اشتراكات التطبيقات", d: "Netflix · YouTube · Spotify", c: C.subs, i: "▶" },
  { t: "شراء الحسابات", d: "ألعاب وتطبيقات", c: C.accounts, i: "👤" },
  { t: "العملات الرقمية P2P", d: "USDT وغيرها", c: C.p2p, i: "₿" },
  { t: "خدمات أخرى", d: "بطاقات هدايا · تراخيص · VPN", c: C.other, i: "✦" },
];
const Inventory: React.FC = () => {
  const f = useLocalFrame();
  const open = interpolate(f, [0, 34], [0, 1], { ...clamp, easing: outExpo });
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ width: 960, height: 1380, borderRadius: 60, background: C.paper, transform: `scale(${0.85 + 0.15 * open})`, opacity: open,
        boxShadow: "0 2px 10px rgba(0,0,0,.3), 0 40px 100px rgba(0,0,0,.55)", padding: "70px 60px", boxSizing: "border-box", direction: "rtl" }}>
        <div style={{ fontFamily: F.display, fontSize: 76, color: C.paperInk, lineHeight: 1.4 }}>خدماتنا</div>
        <div style={{ fontFamily: F.body, fontWeight: 700, fontSize: 38, color: "#6B5E86", marginBottom: 40 }}>كلش رقمي، كلش مضمون</div>
        {CATS.map((k, i) => {
          const t0 = [20, 66, 118, 166, 230][i];   // vo4: الألعاب، الاشتراكات، الحسابات، والعملات الرقمية
          const a = interpolate(f, [t0, t0 + 30], [0, 1], { ...clamp, easing: outExpo });
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 30, padding: "24px 28px", marginBottom: 22, borderRadius: 34,
              background: "#FFFFFF", boxShadow: "0 1px 3px rgba(26,16,48,.08), 0 14px 30px rgba(26,16,48,.08)",
              transform: `translateX(${(1 - a) * -160}px)`, opacity: a }}>
              <div style={{ width: 118, height: 118, borderRadius: 40, flexShrink: 0, background: `linear-gradient(135deg, ${k.c[0]}, ${k.c[1]})`,
                display: "flex", alignItems: "center", justifyContent: "center", fontSize: 56, color: "#fff", boxShadow: `0 10px 24px ${k.c[0]}66` }}>{k.i}</div>
              <div>
                <div style={{ fontFamily: F.body, fontWeight: 800, fontSize: 50, color: C.paperInk, lineHeight: 1.35 }}>{k.t}</div>
                <div style={{ fontFamily: F.body, fontWeight: 400, fontSize: 34, color: "#6B5E86" }}>{k.d}</div>
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------------------------- 5. Trust
const TRUST = [
  { t: "بائعين معتمدين", d: "كل بائع مدعو ومؤكَّد", i: "✔", c: C.p2p },
  { t: "إشعارات فورية", d: "طلبك ورسائلك لحظة بلحظة", i: "🔔", c: C.accounts },
  { t: "تهدر ديراكت مع البائع", d: "محادثة مباشرة داخل التطبيق", i: "💬", c: C.gaming },
];
const Trust: React.FC = () => {
  const f = useLocalFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      <div style={{ position: "absolute", top: 300, fontFamily: F.display, fontSize: 84, color: C.white, lineHeight: 1.5, textAlign: "center",
        opacity: interpolate(f, [0, 20], [0, 1], clamp) }}>
        آمن <span style={{ color: C.violet }}>وسريع</span>
      </div>
      {TRUST.map((k, i) => {
        const s = spring({ frame: f - [14, 96, 170][i], fps, config: { damping: 12, stiffness: 150 } });
        return (
          <div key={i} style={{ position: "absolute", top: 560 + i * 300, width: 900, height: 250, borderRadius: 48, direction: "rtl",
            background: "linear-gradient(180deg, rgba(36,28,52,.95), rgba(18,14,27,.95))", border: `2px solid ${k.c[0]}55`,
            boxShadow: `inset 0 2px 0 rgba(255,255,255,.08), 0 28px 70px rgba(0,0,0,.5), 0 0 40px ${k.c[0]}22`,
            display: "flex", alignItems: "center", gap: 36, padding: "0 46px", boxSizing: "border-box",
            transform: `translateX(${(1 - s) * (i % 2 ? -700 : 700)}px) rotate(${(1 - s) * (i % 2 ? -6 : 6)}deg)`, opacity: Math.min(1, s * 1.6) }}>
            <div style={{ width: 140, height: 140, borderRadius: 44, background: `linear-gradient(135deg, ${k.c[0]}, ${k.c[1]})`, flexShrink: 0,
              display: "flex", alignItems: "center", justifyContent: "center", fontSize: 66, color: "#fff" }}>{k.i}</div>
            <div>
              <div style={{ fontFamily: F.body, fontWeight: 800, fontSize: 56, color: C.white, lineHeight: 1.35 }}>{k.t}</div>
              <div style={{ fontFamily: F.body, fontWeight: 400, fontSize: 36, color: C.mute }}>{k.d}</div>
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------------------------- 6. Lockup
const Lockup: React.FC = () => {
  const f = useLocalFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f, fps, config: { damping: 12, stiffness: 120 } });
  const sweep = interpolate(f, [40, 90], [-0.3, 1.3], clamp);
  const cta = spring({ frame: f - 143, fps, config: { damping: 10, stiffness: 170 } });
  const pulse = 1 + 0.03 * Math.sin(Math.max(0, f - 180) / 6);
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      <div style={{ position: "absolute", top: 360, transform: `scale(${0.7 + 0.3 * s})`, opacity: Math.min(1, s * 1.5) }}>
        <div style={{ width: 520, height: 520, borderRadius: 124, position: "relative", overflow: "hidden",
          background: `radial-gradient(circle at 50% 40%, #241042, ${C.void})`, border: `3px solid ${C.violet}`,
          boxShadow: `0 0 90px ${C.purple}AA, 0 28px 70px rgba(0,0,0,.6)`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Img src={staticFile("img/logo.png")} style={{ width: 430 }} />
          <div style={{ position: "absolute", top: -200, left: `${sweep * 100}%`, width: 120, height: 900, transform: "rotate(25deg)",
            background: "linear-gradient(90deg, transparent, rgba(255,255,255,.35), transparent)" }} />
        </div>
      </div>
      <div style={{ position: "absolute", top: 960, display: "flex", alignItems: "center", gap: 26, direction: "ltr",
        opacity: interpolate(f, [24, 44], [0, 1], clamp), transform: `translateY(${interpolate(f, [24, 44], [24, 0], clamp)}px)` }}>
        <Latin style={{ fontWeight: 900, fontStyle: "italic", fontSize: 92, letterSpacing: -2,
          background: `linear-gradient(90deg, ${C.violet}, ${C.lilac})`, WebkitBackgroundClip: "text", color: "transparent" }}>MED-K</Latin>
        <Latin style={{ fontWeight: 700, fontSize: 56, color: C.mute }}>×</Latin>
        <div style={{ width: 76, height: 76, borderRadius: 22, background: `linear-gradient(135deg, ${C.nova[0]}, ${C.nova[1]})`,
          display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Latin style={{ fontWeight: 900, fontSize: 54, color: "#fff" }}>a</Latin>
        </div>
        <Latin style={{ fontWeight: 800, fontSize: 80, color: C.white, letterSpacing: -1 }}>app<span style={{
          background: `linear-gradient(90deg, ${C.nova[0]}, ${C.nova[1]})`, WebkitBackgroundClip: "text", color: "transparent" }}>nova</span></Latin>
      </div>
      <div style={{ position: "absolute", top: 1100, fontFamily: F.body, fontWeight: 700, fontSize: 42, color: C.mute,
        opacity: interpolate(f, [62, 84], [0, 1], clamp) }}>
        بالتعاون مع فريق <Latin>appnova dz</Latin>
      </div>
      <div style={{ position: "absolute", top: 1260, transform: `scale(${(0.6 + 0.4 * cta) * pulse})`, opacity: Math.min(1, cta * 1.6),
        padding: "34px 90px", borderRadius: 999, background: `linear-gradient(90deg, ${C.purple}, ${C.violet})`,
        boxShadow: `0 0 50px ${C.violet}AA, 0 24px 60px rgba(0,0,0,.5), inset 0 2px 0 rgba(255,255,255,.25)`,
        fontFamily: F.display, fontSize: 70, color: "#fff", lineHeight: 1.4 }}>
        حمّل التطبيق درك
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------------------------- HUD + finish
const CHAPTERS = Object.entries(S);
const Hud: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames, fps } = useVideoConfig();
  const sec = f / fps;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", top: 120, left: 70, right: 70, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Latin style={{ fontWeight: 800, fontSize: 30, color: C.white, letterSpacing: 4, opacity: .85 }}>MED-K</Latin>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 14, height: 14, borderRadius: 7, background: "#EF4444", opacity: Math.floor(f / 30) % 2 ? .35 : 1 }} />
          <Latin style={{ fontWeight: 700, fontSize: 26, color: C.mute, letterSpacing: 2 }}>{`00:${sec.toFixed(2).padStart(5, "0")}`}</Latin>
        </div>
      </div>
      <div style={{ position: "absolute", bottom: 150, left: 70, right: 70, height: 6, display: "flex", gap: 8 }}>
        {CHAPTERS.map(([k, [a, b]]) => (
          <div key={k} style={{ flex: b - a, height: 6, borderRadius: 3, background: "rgba(255,255,255,.12)", overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${interpolate(f, [a, b], [0, 100], clamp)}%`, background: C.violet }} />
          </div>
        ))}
      </div>
      <div style={{ position: "absolute", bottom: 96, width: "100%", textAlign: "center", opacity: interpolate(f, [0, 30, durationInFrames - 40, durationInFrames], [0, .6, .6, 0], clamp) }}>
        <Latin style={{ fontWeight: 700, fontSize: 24, color: C.mute, letterSpacing: 6 }}>DIGITAL SERVICES MARKETPLACE · DZ</Latin>
      </div>
    </AbsoluteFill>
  );
};

/** Camera: one continuous move over the whole piece (scale + slow roll), blur from its own velocity. */
const POSE = [[0, 1.0, 0], [360, 1.04, -0.6], [720, 1.0, 0.4], [1200, 1.02, -0.3], [1560, 1.0, 0.3], [1920, 1.03, 0], [2280, 1.0, 0]];
function pose(f: number) {
  const fs = POSE.map((p) => p[0]);
  return { s: interpolate(f, fs, POSE.map((p) => p[1]), { ...clamp, easing: inOutCubic }), r: interpolate(f, fs, POSE.map((p) => p[2]), clamp) };
}

export const MedkAd: React.FC = () => {
  const f = useCurrentFrame();
  const a = pose(f), b = pose(f + 1);
  const blur = Math.min(6, Math.abs(b.s - a.s) * 760 + Math.abs(b.r - a.r) * 1.5);
  const bright = f >= S.inventory[0] - 10 && f < S.inventory[1] ? 0.35 : 1;   // vignette/grain lighter on the bright panel
  return (
    <AbsoluteFill dir="rtl" style={{ direction: "rtl", background: `radial-gradient(120% 80% at 50% 30%, #1A0B33 0%, ${C.void} 60%)`, overflow: "hidden" }}>
      <Glow x={180} y={300} r={420} color={C.purple} o={0.45} />
      <Glow x={940} y={1600} r={480} color={C.violet} o={0.3} />
      <Particles />
      <AbsoluteFill style={{ transform: `scale(${a.s}) rotate(${a.r}deg)`, filter: blur > 0.3 ? `blur(${blur}px)` : undefined }}>
        <Scene at={S.hook}><Hook /></Scene>
        <Scene at={S.premise}><Premise /></Scene>
        <Scene at={S.proof}><Proof /></Scene>
        <Scene at={S.inventory}><Inventory /></Scene>
        <Scene at={S.trust}><Trust /></Scene>
        <Scene at={S.lockup} fadeOut={false}><Lockup /></Scene>
      </AbsoluteFill>
      <Hud />
      <AbsoluteFill style={{ backgroundImage: `url(${staticFile("img/grain.png")})`, backgroundPosition: `${(f * 37) % 512}px ${(f * 53) % 512}px`,
        opacity: 0.07 * bright, mixBlendMode: "overlay" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,.65) 100%)", opacity: bright }} />
    </AbsoluteFill>
  );
};
