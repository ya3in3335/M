import React from "react";
import { AbsoluteFill, Easing, Img, Sequence, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import spec from "./sellers-spec.json";
import { C, F } from "./theme";

// Seller-recruitment ad: "stop selling in DMs — become a MED-K seller". Same art direction as MedkAd.
const S = spec.scenes as Record<string, [number, number]>;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const outExpo = Easing.bezier(0.16, 1, 0.3, 1);
const inOutCubic = Easing.bezier(0.65, 0, 0.35, 1);
const LEAD = 20;
const useLocalFrame = () => useCurrentFrame() - LEAD;

const Latin: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <span dir="ltr" style={{ unicodeBidi: "isolate", fontFamily: F.latin, ...style }}>{children}</span>
);

const Scene: React.FC<{ at: [number, number]; children: React.ReactNode; fadeOut?: boolean }> = ({ at, children, fadeOut = true }) => {
  const f = useCurrentFrame();
  const [a, b] = at;
  const op = Math.min(interpolate(f, [a - LEAD, a], [0, 1], clamp), fadeOut ? interpolate(f, [b - 20, b], [1, 0], clamp) : 1);
  if (f < a - LEAD || f > b) return null;
  return <Sequence from={a - LEAD}><AbsoluteFill style={{ opacity: op }}>{children}</AbsoluteFill></Sequence>;
};

const PARTICLES = Array.from({ length: 70 }, (_, i) => ({
  x: random(`sx${i}`) * 1080, y: random(`sy${i}`) * 1920, s: 2 + random(`ss${i}`) * 5,
  sp: 0.15 + random(`sv${i}`) * 0.6, a: 0.15 + random(`sa${i}`) * 0.55, sq: random(`sq${i}`) > 0.6,
}));
const Particles: React.FC = () => {
  const f = useCurrentFrame();
  return <>{PARTICLES.map((p, i) => (
    <div key={i} style={{ position: "absolute", left: p.x, top: (p.y - f * p.sp * 2 + 1920 * 4) % 1920, width: p.s, height: p.s,
      borderRadius: p.sq ? 1 : "50%", background: p.sq ? C.violet : C.lilac, opacity: p.a, boxShadow: `0 0 ${p.s * 3}px ${C.violet}` }} />
  ))}</>;
};

const Headline: React.FC<{ children: React.ReactNode; top: number; at?: number; size?: number }> = ({ children, top, at = 0, size = 84 }) => {
  const f = useLocalFrame();
  const a = interpolate(f, [at, at + 22], [0, 1], { ...clamp, easing: outExpo });
  return <div style={{ position: "absolute", top, width: 1000, left: 40, textAlign: "center", fontFamily: F.display, fontSize: size,
    lineHeight: 1.5, color: C.white, padding: "0.2em 0", opacity: a, transform: `translateY(${(1 - a) * 40}px)` }}>{children}</div>;
};

const Pop: React.FC<{ at: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ at, children, style }) => {
  const f = useLocalFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f - at, fps, config: { damping: 12, stiffness: 180 } });
  return <div style={{ position: "absolute", transform: `scale(${s})`, opacity: Math.min(1, s * 1.6), ...style }}>{children}</div>;
};

// ---------------------------------------------------------------------------------------------- 1. Hook: selling in DMs
const DMS = [
  { t: "شحال 100 جوهرة؟", me: false }, { t: "عندك شدات ببجي؟", me: false }, { t: "حوّلت ليك، شوف", me: false },
  { t: "وين الآيدي تاعك؟", me: true }, { t: "مازال ما وصلتش!!", me: false }, { t: "راني نستنى…", me: false },
];
const Hook: React.FC = () => {
  const f = useLocalFrame();
  const shake = f > 180 ? Math.sin(f * 1.7) * Math.max(0, 8 - (f - 180) * 0.25) : 0;
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 360, left: 90, width: 900, transform: `translateX(${shake}px)`, direction: "rtl" }}>
        {DMS.map((m, i) => (
          <Pop key={i} at={10 + i * 32} style={{ position: "relative", display: "flex", justifyContent: m.me ? "flex-end" : "flex-start", marginBottom: 22 }}>
            <div style={{ maxWidth: 620, padding: "22px 34px", borderRadius: 36, fontFamily: F.body, fontWeight: 700, fontSize: 46, color: C.white,
              background: m.me ? `linear-gradient(135deg, ${C.purple}, ${C.violet})` : "rgba(38,32,52,.92)",
              border: m.me ? "none" : "1px solid rgba(255,255,255,.08)", boxShadow: "0 14px 30px rgba(0,0,0,.4)" }}>{m.t}</div>
          </Pop>
        ))}
      </div>
      {/* red "too many messages" badge */}
      <Pop at={180} style={{ top: 250, left: 760 }}>
        <div style={{ minWidth: 120, height: 120, borderRadius: 60, background: "#EF4444", color: "#fff", display: "flex", alignItems: "center",
          justifyContent: "center", fontFamily: F.latin, fontWeight: 900, fontSize: 56, boxShadow: "0 0 40px #EF444499", direction: "ltr" }}><Latin>99+</Latin></div>
      </Pop>
      <Headline top={1340} at={200} size={76}>مازال تبيع في <span style={{ color: "#EF4444" }}>الميساجات</span>؟</Headline>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------------------------- 2. Pivot: "خلاص! ولّي بائع"
const Pivot: React.FC = () => {
  const f = useLocalFrame();
  const { fps } = useVideoConfig();
  const flash = f < 20 ? 0 : interpolate(f, [20, 30], [0.8, 0], clamp);
  const k = f < 20 ? 0 : spring({ frame: f - 20, fps, config: { damping: 8, stiffness: 200, mass: 0.7 } });
  const slam = f < 96 ? 0 : spring({ frame: f - 96, fps, config: { damping: 10, stiffness: 160 } });
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      <div style={{ position: "absolute", inset: 0, background: C.white, opacity: flash * 0.6 }} />
      <div style={{ position: "absolute", top: 420, fontFamily: F.display, fontSize: 190, color: C.white, lineHeight: 1.4, padding: "0.2em 0",
        transform: `scale(${0.4 + 0.6 * k}) rotate(${(1 - k) * -10}deg)`, opacity: Math.min(1, k * 1.5) * interpolate(f, [80, 96], [1, 0.25], clamp),
        textShadow: `0 0 60px ${C.violet}` }}>خلاص!</div>
      <div style={{ position: "absolute", top: 860, transform: `scale(${0.3 + 0.7 * slam})`, opacity: Math.min(1, slam * 2) }}>
        <div style={{ width: 420, height: 420, borderRadius: 100, background: `radial-gradient(circle at 50% 40%, #241042, ${C.void})`,
          border: `3px solid ${C.violet}`, boxShadow: `0 0 80px ${C.purple}99`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Img src={staticFile("img/logo.png")} style={{ width: 340 }} />
        </div>
      </div>
      <Headline top={1330} at={60} size={80}>ولّي <span style={{ color: C.violet }}>بائع</span> في <Latin style={{ fontWeight: 900, fontStyle: "italic" }}>MED-K</Latin></Headline>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------------------------- 3. Products
const Phone: React.FC<{ src: string; scroll?: number }> = ({ src, scroll = 0 }) => (
  <div style={{ width: 500, height: 1010, borderRadius: 70, padding: 16, background: "linear-gradient(160deg,#2a2438,#0c0a12)",
    boxShadow: `0 2px 10px rgba(0,0,0,.5), 0 40px 90px rgba(0,0,0,.65), 0 0 0 2px ${C.line}, inset 0 2px 0 rgba(255,255,255,.12)` }}>
    <div style={{ width: "100%", height: "100%", borderRadius: 56, overflow: "hidden", position: "relative", background: C.void }}>
      <Img src={staticFile(src)} style={{ width: "100%", transform: `translateY(${-scroll}px)` }} />
      <div style={{ position: "absolute", top: 14, left: "50%", width: 120, height: 30, borderRadius: 20, background: "#000", transform: "translateX(-50%)" }} />
    </div>
  </div>
);
const Tag: React.FC<{ at: number; x: number; y: number; color: string; children: React.ReactNode }> = ({ at, x, y, color, children }) => (
  <Pop at={at} style={{ left: x, top: y, transformOrigin: "center" }}>
    <div style={{ transform: "translateX(-50%)", padding: "18px 32px", borderRadius: 26, background: "rgba(22,18,31,.9)", border: `2px solid ${color}`,
      boxShadow: `0 0 30px ${color}66, 0 20px 50px rgba(0,0,0,.5)`, fontFamily: F.body, fontWeight: 800, fontSize: 44, color: C.white, whiteSpace: "nowrap" }}>{children}</div>
  </Pop>
);
const Products: React.FC = () => {
  const f = useLocalFrame();
  const enter = interpolate(f, [0, 50], [0, 1], { ...clamp, easing: outExpo });
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      <Headline top={210} size={70}>زيد <span style={{ color: C.violet }}>السلعة</span> تاعك</Headline>
      <div style={{ position: "absolute", top: 420, perspective: 1600 }}>
        <div style={{ transform: `translateY(${(1 - enter) * 500}px) rotateY(${interpolate(f, [0, 360], [14, -10])}deg) rotateX(4deg)` }}>
          <Phone src="img/admin-products.png" scroll={interpolate(f, [60, 300], [0, 220], { ...clamp, easing: inOutCubic })} />
        </div>
      </div>
      <Tag at={70} x={300} y={760} color={C.violet}>باكاجات <Latin>100 · 310 · 520</Latin></Tag>
      <Tag at={150} x={790} y={1010} color={C.gaming[0]}>ولا بالكمية</Tag>
      <Tag at={230} x={330} y={1300} color={C.p2p[0]}>الكليان يلقاك ديراكت</Tag>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------------------------- 4. Payments straight to the seller
const METHODS = [
  { t: "بريدي موب", d: "RIP", c: ["#F59E0B", "#B45309"] },
  { t: "CCP", d: "بريد الجزائر", c: ["#FACC15", "#CA8A04"] },
  { t: "RedotPay", d: "USDT", c: ["#EF4444", "#991B1B"] },
];
const Payments: React.FC = () => {
  const f = useLocalFrame();
  const { fps } = useVideoConfig();
  const coin = (i: number) => {
    const t = ((f + i * 23) % 70) / 70;
    return { x: 540 + Math.sin(i * 2.1) * 260, y: 380 + t * 520, o: Math.sin(t * Math.PI) };
  };
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      <Headline top={210} size={78} at={0}>الدراهم يدخلو ليك <span style={{ color: C.p2p[0] }}>نيشان</span></Headline>
      {Array.from({ length: 9 }, (_, i) => { const c = coin(i); return (
        <div key={i} style={{ position: "absolute", left: c.x - 34, top: c.y, width: 68, height: 68, borderRadius: 34, opacity: c.o * interpolate(f, [10, 40], [0, 1], clamp),
          background: `radial-gradient(circle at 35% 30%, #FDE68A, #F59E0B 60%, #B45309)`, boxShadow: "0 0 24px #F59E0B88",
          display: "flex", alignItems: "center", justifyContent: "center", fontFamily: F.latin, fontWeight: 900, fontSize: 30, color: "#78350F" }}>DA</div>); })}
      {METHODS.map((m, i) => {
        const s = spring({ frame: f - [152, 196, 240][i], fps, config: { damping: 12, stiffness: 150 } });
        return (
          <div key={i} style={{ position: "absolute", top: 960 + i * 230, width: 880, height: 190, borderRadius: 44, direction: "rtl",
            background: "linear-gradient(180deg, rgba(36,28,52,.96), rgba(18,14,27,.96))", border: `2px solid ${m.c[0]}66`,
            boxShadow: `inset 0 2px 0 rgba(255,255,255,.08), 0 24px 60px rgba(0,0,0,.5), 0 0 40px ${m.c[0]}22`,
            display: "flex", alignItems: "center", gap: 34, padding: "0 44px", boxSizing: "border-box",
            transform: `translateX(${(1 - s) * (i % 2 ? -700 : 700)}px)`, opacity: Math.min(1, s * 1.6) }}>
            <div style={{ width: 120, height: 120, borderRadius: 36, background: `linear-gradient(135deg, ${m.c[0]}, ${m.c[1]})`, flexShrink: 0,
              display: "flex", alignItems: "center", justifyContent: "center", fontSize: 56, color: "#fff" }}>💳</div>
            <div>
              <div style={{ fontFamily: F.body, fontWeight: 800, fontSize: 54, color: C.white, lineHeight: 1.3 }}>{/[A-Za-z]/.test(m.t) ? <Latin>{m.t}</Latin> : m.t}</div>
              <div style={{ fontFamily: F.body, fontSize: 34, color: C.mute }}>{/[A-Za-z]/.test(m.d) ? <Latin>{m.d}</Latin> : m.d}</div>
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------------------------- 5. Instant notifications + chat
const Notify: React.FC = () => {
  const f = useLocalFrame();
  const { fps } = useVideoConfig();
  const drop = spring({ frame: f - 18, fps, config: { damping: 11, stiffness: 170 } });
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      <div style={{ position: "absolute", top: 320, width: 900, transform: `translateY(${(1 - drop) * -500}px)`, opacity: Math.min(1, drop * 1.5),
        borderRadius: 44, background: "rgba(30,24,44,.96)", border: `1px solid ${C.line}`, boxShadow: `0 30px 70px rgba(0,0,0,.6), 0 0 40px ${C.purple}44`,
        padding: "30px 36px", display: "flex", gap: 28, alignItems: "center", direction: "rtl", boxSizing: "border-box" }}>
        <div style={{ width: 110, height: 110, borderRadius: 30, background: `radial-gradient(circle at 50% 40%, #241042, ${C.void})`,
          border: `2px solid ${C.violet}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <Img src={staticFile("img/logo.png")} style={{ width: 92 }} />
        </div>
        <div>
          <div style={{ fontFamily: F.body, fontWeight: 800, fontSize: 48, color: C.white }}>طلب جديد 🛒</div>
          <div style={{ fontFamily: F.body, fontSize: 36, color: C.mute }}><Latin>MK-7Q4D2X9A</Latin> — 310 جوهرة</div>
        </div>
        <div style={{ marginInlineStart: "auto", fontFamily: F.latin, fontSize: 30, color: C.mute }}>now</div>
      </div>
      <div style={{ position: "absolute", top: 760, width: 900, direction: "rtl" }}>
        {[{ t: "سلام، حوّلت ليك وبعتلك الوصل ✅", me: false, at: 133 }, { t: "وصلني، راني نشارجيلك درك 🚀", me: true, at: 168 }].map((m, i) => (
          <Pop key={i} at={m.at} style={{ position: "relative", display: "flex", justifyContent: m.me ? "flex-end" : "flex-start", marginBottom: 26 }}>
            <div style={{ padding: "24px 36px", borderRadius: 38, fontFamily: F.body, fontWeight: 700, fontSize: 46, color: C.white,
              background: m.me ? `linear-gradient(135deg, ${C.purple}, ${C.violet})` : "rgba(38,32,52,.95)", boxShadow: "0 16px 34px rgba(0,0,0,.45)" }}>{m.t}</div>
          </Pop>
        ))}
      </div>
      <Headline top={1290} at={120} size={72}>نوتيفيكاسيون في <span style={{ color: C.violet }}>الحين</span></Headline>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------------------------- 6. Lockup
const Lockup: React.FC = () => {
  const f = useLocalFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f, fps, config: { damping: 12, stiffness: 120 } });
  const sweep = interpolate(f, [40, 90], [-0.3, 1.3], clamp);
  const cta = spring({ frame: f - 133, fps, config: { damping: 10, stiffness: 170 } });
  const pulse = 1 + 0.03 * Math.sin(Math.max(0, f - 170) / 6);
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      <div style={{ position: "absolute", top: 340, transform: `scale(${0.7 + 0.3 * s})`, opacity: Math.min(1, s * 1.5) }}>
        <div style={{ width: 500, height: 500, borderRadius: 120, position: "relative", overflow: "hidden",
          background: `radial-gradient(circle at 50% 40%, #241042, ${C.void})`, border: `3px solid ${C.violet}`,
          boxShadow: `0 0 90px ${C.purple}AA, 0 28px 70px rgba(0,0,0,.6)`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Img src={staticFile("img/logo.png")} style={{ width: 410 }} />
          <div style={{ position: "absolute", top: -200, left: `${sweep * 100}%`, width: 120, height: 900, transform: "rotate(25deg)",
            background: "linear-gradient(90deg, transparent, rgba(255,255,255,.35), transparent)" }} />
        </div>
      </div>
      <div style={{ position: "absolute", top: 920, display: "flex", alignItems: "center", gap: 26, direction: "ltr",
        opacity: interpolate(f, [24, 44], [0, 1], clamp) }}>
        <Latin style={{ fontWeight: 900, fontStyle: "italic", fontSize: 92, letterSpacing: -2,
          background: `linear-gradient(90deg, ${C.violet}, ${C.lilac})`, WebkitBackgroundClip: "text", color: "transparent" }}>MED-K</Latin>
        <Latin style={{ fontWeight: 700, fontSize: 56, color: C.mute }}>×</Latin>
        <div style={{ width: 76, height: 76, borderRadius: 22, background: `linear-gradient(135deg, ${C.nova[0]}, ${C.nova[1]})`,
          display: "flex", alignItems: "center", justifyContent: "center" }}><Latin style={{ fontWeight: 900, fontSize: 54, color: "#fff" }}>a</Latin></div>
        <Latin style={{ fontWeight: 800, fontSize: 80, color: C.white, letterSpacing: -1 }}>app<span style={{
          background: `linear-gradient(90deg, ${C.nova[0]}, ${C.nova[1]})`, WebkitBackgroundClip: "text", color: "transparent" }}>nova</span></Latin>
      </div>
      <div style={{ position: "absolute", top: 1070, fontFamily: F.body, fontWeight: 700, fontSize: 40, color: C.mute, opacity: interpolate(f, [50, 70], [0, 1], clamp) }}>
        للبائعين الموثوقين فقط — بدعوة من الإدارة
      </div>
      <div style={{ position: "absolute", top: 1230, transform: `scale(${(0.6 + 0.4 * cta) * pulse})`, opacity: Math.min(1, cta * 1.6),
        padding: "34px 80px", borderRadius: 999, background: `linear-gradient(90deg, ${C.purple}, ${C.violet})`,
        boxShadow: `0 0 50px ${C.violet}AA, 0 24px 60px rgba(0,0,0,.5), inset 0 2px 0 rgba(255,255,255,.25)`,
        fontFamily: F.display, fontSize: 68, color: "#fff", lineHeight: 1.4 }}>راسلنا وولّي بائع</div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------------------------- frame
const Hud: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", top: 120, left: 70, right: 70, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Latin style={{ fontWeight: 800, fontSize: 30, color: C.white, letterSpacing: 4, opacity: .85 }}>MED-K · SELLERS</Latin>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 14, height: 14, borderRadius: 7, background: "#EF4444", opacity: Math.floor(f / 30) % 2 ? .35 : 1 }} />
          <Latin style={{ fontWeight: 700, fontSize: 26, color: C.mute, letterSpacing: 2 }}>{`00:${(f / fps).toFixed(2).padStart(5, "0")}`}</Latin>
        </div>
      </div>
      <div style={{ position: "absolute", bottom: 150, left: 70, right: 70, height: 6, display: "flex", gap: 8 }}>
        {Object.entries(S).map(([k, [a, b]]) => (
          <div key={k} style={{ flex: b - a, height: 6, borderRadius: 3, background: "rgba(255,255,255,.12)", overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${interpolate(f, [a, b], [0, 100], clamp)}%`, background: C.violet }} />
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

export const SellersAd: React.FC = () => {
  const f = useCurrentFrame();
  const sc = interpolate(f, [0, 360, 600, 960, 1320, 1560, 1800], [1, 1.04, 1, 1.02, 1, 1.03, 1], { ...clamp, easing: inOutCubic });
  return (
    <AbsoluteFill dir="rtl" style={{ direction: "rtl", background: `radial-gradient(120% 80% at 50% 30%, #1A0B33 0%, ${C.void} 60%)`, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: -240, top: -120, width: 840, height: 840, borderRadius: "50%", background: `radial-gradient(circle, ${C.purple}, transparent 65%)`, opacity: .45 }} />
      <div style={{ position: "absolute", left: 460, top: 1120, width: 960, height: 960, borderRadius: "50%", background: `radial-gradient(circle, ${C.violet}, transparent 65%)`, opacity: .3 }} />
      <Particles />
      <AbsoluteFill style={{ transform: `scale(${sc})` }}>
        <Scene at={S.hook}><Hook /></Scene>
        <Scene at={S.pivot}><Pivot /></Scene>
        <Scene at={S.products}><Products /></Scene>
        <Scene at={S.payments}><Payments /></Scene>
        <Scene at={S.notify}><Notify /></Scene>
        <Scene at={S.lockup} fadeOut={false}><Lockup /></Scene>
      </AbsoluteFill>
      <Hud />
      <AbsoluteFill style={{ backgroundImage: `url(${staticFile("img/grain.png")})`, backgroundPosition: `${(f * 37) % 512}px ${(f * 53) % 512}px`,
        opacity: 0.07, mixBlendMode: "overlay" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,.65) 100%)" }} />
    </AbsoluteFill>
  );
};
