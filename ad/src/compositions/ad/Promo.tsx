import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import cfg from "./promos.json";
import { C, F } from "./theme";

// Data-driven short promo (9:16). Every beat starts on a word of the ElevenLabs voice-over (promos.json).
type Beat = any;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const outExpo = Easing.bezier(0.16, 1, 0.3, 1);
const COL: Record<string, string[]> = {
  gaming: C.gaming, subs: C.subs, accounts: C.accounts, p2p: C.p2p, other: C.other, violet: [C.violet, C.purple],
  danger: ["#EF4444", "#991B1B"], yellow: ["#FACC15", "#CA8A04"], netflix: ["#E50914", "#7A0A0F"], youtube: ["#FF0033", "#8A0019"],
  spotify: ["#1ED760", "#127A38"],
};
const col = (k?: string) => COL[k ?? "violet"] ?? COL.violet;

export const promoDuration = (i: number, fps = 60) => {
  const p = cfg.promos[i];
  return Math.round((cfg.voStart + p.voDur + cfg.tail) * fps);
};

const Latin: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <span dir="ltr" style={{ unicodeBidi: "isolate", fontFamily: F.latin, ...style }}>{children}</span>
);
const T: React.FC<{ s: string; style?: React.CSSProperties }> = ({ s, style }) =>
  /^[\x00-\x7F·…\s]+$/.test(s) ? <Latin style={style}>{s}</Latin> : <span style={style}>{s}</span>;

/** frames since `sec` (voice time) — negative before it */
function useSince() {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (sec: number) => f - Math.round((cfg.voStart + sec) * fps);
}
function useSpringAt() {
  const since = useSince();
  const { fps } = useVideoConfig();
  return (sec: number, damping = 12, stiffness = 170) => { const fr = since(sec); return fr < 0 ? 0 : spring({ frame: fr, fps, config: { damping, stiffness } }); };
}

const Title: React.FC<{ text?: string; at: number; top?: number; size?: number }> = ({ text, at, top = 230, size = 76 }) => {
  const since = useSince();
  if (!text) return null;
  const a = interpolate(since(at), [0, 22], [0, 1], { ...clamp, easing: outExpo });
  return <div style={{ position: "absolute", top, left: 40, width: 1000, textAlign: "center", fontFamily: F.display, fontSize: size, lineHeight: 1.5,
    color: C.white, padding: "0.2em 0", opacity: a, transform: `translateY(${(1 - a) * 34}px)` }}>{text}</div>;
};

const Tile: React.FC<{ size: number }> = ({ size }) => (
  <div style={{ width: size, height: size, borderRadius: size * 0.24, background: `radial-gradient(circle at 50% 40%, #241042, ${C.void})`,
    border: `3px solid ${C.violet}`, boxShadow: `0 0 80px ${C.purple}99, inset 0 2px 0 rgba(255,255,255,.15), 0 28px 70px rgba(0,0,0,.6)`,
    display: "flex", alignItems: "center", justifyContent: "center", position: "relative", overflow: "hidden" }}>
    <Img src={staticFile("img/logo.png")} style={{ width: size * 0.82 }} />
  </div>
);

// ------------------------------------------------------------------------------------------------ beats
const Words: React.FC<{ b: Beat }> = ({ b }) => {
  const sp = useSpringAt();
  const since = useSince();
  const s = sp(b.at, 10, 200);
  const c = col(b.color);
  const flash = since(b.at) < 0 ? 0 : interpolate(since(b.at), [0, 6], [0.5, 0], clamp);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ position: "absolute", inset: 0, background: c[0], opacity: flash * 0.3 }} />
      <div style={{ width: 1000, textAlign: "center", fontFamily: b.latin ? F.latin : F.display, fontWeight: 900, fontSize: b.latin ? 128 : 136,
        lineHeight: 1.45, color: C.white, padding: "0.2em 0", letterSpacing: b.latin ? -3 : 0,
        transform: `translateY(${(1 - s) * 140}px) scale(${0.6 + 0.4 * s}) skewX(${(1 - s) * -8}deg)`, opacity: Math.min(1, s * 1.4),
        textShadow: `0 0 44px ${c[0]}AA, 0 10px 0 ${c[1]}` }}>{b.latin ? <Latin>{b.text}</Latin> : b.text}</div>
    </AbsoluteFill>
  );
};

const Logo: React.FC<{ b: Beat }> = ({ b }) => {
  const since = useSince();
  const sp = useSpringAt();
  const s = sp(b.at, 9, 160);
  const fr = since(b.at);
  const ring = fr < 0 ? 0 : interpolate(fr, [0, 50], [0, 1], { ...clamp, easing: outExpo });
  const flash = fr < 0 ? 0 : interpolate(fr, [0, 8], [0.8, 0], clamp);
  const shake = fr >= 0 && fr < 14 ? Math.sin(fr * 2.6) * (14 - fr) : 0;
  const cap = interpolate(fr, [24, 46], [0, 1], { ...clamp, easing: outExpo });
  return (
    <AbsoluteFill style={{ alignItems: "center", transform: `translate(${shake}px, ${shake * 0.6}px)` }}>
      <div style={{ position: "absolute", inset: 0, background: C.white, opacity: flash * 0.6 }} />
      {[0, 1, 2].map((k) => <div key={k} style={{ position: "absolute", left: 540, top: 860, width: 10, height: 10, borderRadius: "50%",
        border: `${6 - k * 1.5}px solid ${C.violet}`, opacity: (1 - ring) * (0.9 - k * 0.25), transform: `translate(-50%,-50%) scale(${ring * (90 + k * 40)})` }} />)}
      <div style={{ position: "absolute", left: 540, top: 860, transform: `translate(-50%,-50%) scale(${0.3 + 0.7 * s}) rotate(${(1 - s) * -12}deg)`, opacity: Math.min(1, s * 2) }}>
        <Tile size={560} />
      </div>
      {b.caption && <div style={{ position: "absolute", top: 1240, width: 1000, textAlign: "center", fontFamily: F.display, fontSize: 70, lineHeight: 1.5,
        color: C.white, opacity: cap, transform: `translateY(${(1 - cap) * 30}px)` }}>{b.caption}</div>}
    </AbsoluteFill>
  );
};

const Phone: React.FC<{ b: Beat; until: number }> = ({ b, until }) => {
  const since = useSince();
  const sp = useSpringAt();
  const { fps } = useVideoConfig();
  const enter = interpolate(since(b.at), [0, 40], [0, 1], { ...clamp, easing: outExpo });
  const span = (until - b.at) * fps;
  const scroll = interpolate(since(b.at), [20, span], [0, 240], { ...clamp, easing: Easing.bezier(0.65, 0, 0.35, 1) });
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      <Title text={b.title} at={b.at} top={200} size={70} />
      <div style={{ position: "absolute", top: 400, perspective: 1600 }}>
        <div style={{ transform: `translateY(${(1 - enter) * 500}px) rotateY(${interpolate(since(b.at), [0, span], [-14, 8])}deg) rotateX(4deg)` }}>
          <div style={{ width: 500, height: 1010, borderRadius: 70, padding: 16, background: "linear-gradient(160deg,#2a2438,#0c0a12)",
            boxShadow: `0 2px 10px rgba(0,0,0,.5), 0 40px 90px rgba(0,0,0,.65), 0 0 0 2px ${C.line}, inset 0 2px 0 rgba(255,255,255,.12)` }}>
            <div style={{ width: "100%", height: "100%", borderRadius: 56, overflow: "hidden", position: "relative", background: C.void }}>
              <Img src={staticFile(b.img)} style={{ width: "100%", transform: `translateY(${-scroll}px)` }} />
              <div style={{ position: "absolute", top: 14, left: "50%", width: 120, height: 30, borderRadius: 20, background: "#000", transform: "translateX(-50%)" }} />
            </div>
          </div>
        </div>
      </div>
      {(b.tags ?? []).map((t: Beat, i: number) => {
        const s = sp(t.at);
        const c = col(t.color);
        const pos = [[300, 800], [790, 1060], [330, 1320]][i % 3];
        return <div key={i} style={{ position: "absolute", left: pos[0], top: pos[1], transform: `translateX(-50%) scale(${s})`, opacity: Math.min(1, s * 1.5),
          padding: "18px 32px", borderRadius: 26, background: "rgba(22,18,31,.9)", border: `2px solid ${c[0]}`, whiteSpace: "nowrap",
          boxShadow: `0 0 30px ${c[0]}66, 0 20px 50px rgba(0,0,0,.5)`, fontFamily: F.body, fontWeight: 800, fontSize: 44, color: C.white }}>
          {t.text.split(/(ID|\d[\d ·]*\d)/).map((part: string, k: number) => /^(ID|\d[\d ·]*\d)$/.test(part) ? <Latin key={k}>{part}</Latin> : part)}
        </div>;
      })}
    </AbsoluteFill>
  );
};

const Cards: React.FC<{ b: Beat }> = ({ b }) => {
  const sp = useSpringAt();
  const n = b.items.length;
  const h = n > 2 ? 230 : 270;
  const top0 = 1920 / 2 - (n * h) / 2 + 60;
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      <Title text={b.title} at={b.at} top={Math.max(220, top0 - 230)} />
      {b.items.map((it: Beat, i: number) => {
        const s = sp(it.at, 12, 150);
        const c = col(it.color);
        return <div key={i} style={{ position: "absolute", top: top0 + i * h, width: 900, height: h - 40, borderRadius: 46, direction: "rtl",
          background: "linear-gradient(180deg, rgba(36,28,52,.96), rgba(18,14,27,.96))", border: `2px solid ${c[0]}66`,
          boxShadow: `inset 0 2px 0 rgba(255,255,255,.08), 0 24px 60px rgba(0,0,0,.5), 0 0 40px ${c[0]}22`,
          display: "flex", alignItems: "center", gap: 34, padding: "0 44px", boxSizing: "border-box",
          transform: `translateX(${(1 - s) * (i % 2 ? -700 : 700)}px) rotate(${(1 - s) * (i % 2 ? -5 : 5)}deg)`, opacity: Math.min(1, s * 1.6) }}>
          <div style={{ width: 128, height: 128, borderRadius: 40, background: `linear-gradient(135deg, ${c[0]}, ${c[1]})`, flexShrink: 0,
            display: "flex", alignItems: "center", justifyContent: "center", fontSize: 60, color: "#fff" }}>{it.icon}</div>
          <div>
            <div style={{ fontFamily: F.body, fontWeight: 800, fontSize: 56, color: C.white, lineHeight: 1.3 }}><T s={it.text} /></div>
            {it.sub && <div style={{ fontFamily: F.body, fontSize: 36, color: C.mute }}><T s={it.sub} /></div>}
          </div>
        </div>;
      })}
    </AbsoluteFill>
  );
};

const List: React.FC<{ b: Beat }> = ({ b }) => {
  const since = useSince();
  const open = interpolate(since(b.at), [0, 30], [0, 1], { ...clamp, easing: outExpo });
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ width: 960, borderRadius: 60, background: C.paper, transform: `scale(${0.85 + 0.15 * open})`, opacity: open,
        boxShadow: "0 2px 10px rgba(0,0,0,.3), 0 40px 100px rgba(0,0,0,.55)", padding: "64px 56px", boxSizing: "border-box", direction: "rtl" }}>
        <div style={{ fontFamily: F.display, fontSize: 80, color: C.paperInk, lineHeight: 1.4, marginBottom: 30 }}>{b.title}</div>
        {b.items.map((k: Beat, i: number) => {
          const a = interpolate(since(k.at), [0, 26], [0, 1], { ...clamp, easing: outExpo });
          const c = col(k.color);
          return <div key={i} style={{ display: "flex", alignItems: "center", gap: 30, padding: "22px 26px", marginBottom: 20, borderRadius: 34, background: "#fff",
            boxShadow: "0 1px 3px rgba(26,16,48,.08), 0 14px 30px rgba(26,16,48,.08)", transform: `translateX(${(1 - a) * -160}px)`, opacity: a }}>
            <div style={{ width: 112, height: 112, borderRadius: 38, flexShrink: 0, background: `linear-gradient(135deg, ${c[0]}, ${c[1]})`,
              display: "flex", alignItems: "center", justifyContent: "center", fontSize: 54, color: "#fff", boxShadow: `0 10px 24px ${c[0]}66` }}>{k.icon}</div>
            <div>
              <div style={{ fontFamily: F.body, fontWeight: 800, fontSize: 50, color: C.paperInk, lineHeight: 1.35 }}>{k.text}</div>
              <div style={{ fontFamily: F.body, fontSize: 32, color: "#6B5E86" }}><T s={k.sub} /></div>
            </div>
          </div>;
        })}
      </div>
    </AbsoluteFill>
  );
};

const Chat: React.FC<{ b: Beat }> = ({ b }) => {
  const sp = useSpringAt();
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      <Title text={b.title} at={b.at} top={330} size={80} />
      <div style={{ position: "absolute", top: 720, width: 900, direction: "rtl" }}>
        {b.bubbles.map((m: Beat, i: number) => {
          const s = sp(m.at);
          return <div key={i} style={{ display: "flex", justifyContent: m.me ? "flex-end" : "flex-start", marginBottom: 30, transform: `scale(${s})`, opacity: Math.min(1, s * 1.6) }}>
            <div style={{ padding: "26px 38px", borderRadius: 40, fontFamily: F.body, fontWeight: 700, fontSize: 50, color: C.white,
              background: m.me ? `linear-gradient(135deg, ${C.purple}, ${C.violet})` : "rgba(38,32,52,.95)", boxShadow: "0 16px 34px rgba(0,0,0,.45)" }}>{m.text}</div>
          </div>;
        })}
      </div>
    </AbsoluteFill>
  );
};

const Steps: React.FC<{ b: Beat }> = ({ b }) => {
  const sp = useSpringAt();
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      <Title text={b.title} at={b.at} top={420} size={80} />
      <div style={{ position: "absolute", top: 800, width: 900, display: "flex", flexDirection: "column", gap: 34, direction: "rtl" }}>
        {b.items.map((it: Beat, i: number) => {
          const s = sp(it.at, 12, 190);
          const done = s > 0.5;
          return <div key={i} style={{ display: "flex", alignItems: "center", gap: 34, opacity: 0.35 + 0.65 * Math.min(1, s * 1.4) }}>
            <div style={{ width: 110, height: 110, borderRadius: 55, flexShrink: 0, transform: `scale(${0.7 + 0.3 * s})`,
              background: done ? `linear-gradient(135deg, ${C.p2p[0]}, ${C.p2p[1]})` : "rgba(255,255,255,.08)", border: `3px solid ${done ? C.p2p[0] : "rgba(255,255,255,.15)"}`,
              display: "flex", alignItems: "center", justifyContent: "center", fontSize: 54, color: "#fff", boxShadow: done ? `0 0 34px ${C.p2p[0]}88` : "none" }}>{done ? "✓" : i + 1}</div>
            <div style={{ fontFamily: F.body, fontWeight: 800, fontSize: 60, color: C.white }}>{it.text}</div>
          </div>;
        })}
      </div>
    </AbsoluteFill>
  );
};

const Notify: React.FC<{ b: Beat }> = ({ b }) => {
  const sp = useSpringAt();
  const d = sp(b.dropAt ?? b.at, 11, 170);
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      <Title text={b.title} at={b.at} top={1150} size={84} />
      <div style={{ position: "absolute", top: 560, width: 920, transform: `translateY(${(1 - d) * -600}px)`, opacity: Math.min(1, d * 1.5),
        borderRadius: 46, background: "rgba(30,24,44,.97)", border: `1px solid ${C.line}`, boxShadow: `0 30px 70px rgba(0,0,0,.6), 0 0 40px ${C.purple}44`,
        padding: "32px 38px", display: "flex", gap: 30, alignItems: "center", direction: "rtl", boxSizing: "border-box" }}>
        <Tile size={116} />
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: F.body, fontWeight: 800, fontSize: 52, color: C.white }}>{b.head}</div>
          <div style={{ fontFamily: F.body, fontSize: 38, color: C.mute }}>{b.body.split(/(Free Fire|\d+)/).map((p: string, k: number) => /^(Free Fire|\d+)$/.test(p) ? <Latin key={k}>{p}</Latin> : p)}</div>
        </div>
        <Latin style={{ fontSize: 30, color: C.mute }}>now</Latin>
      </div>
    </AbsoluteFill>
  );
};

const Lockup: React.FC<{ b: Beat }> = ({ b }) => {
  const since = useSince();
  const sp = useSpringAt();
  const s = sp(b.at, 12, 120);
  const fr = since(b.at);
  const sweep = interpolate(fr, [30, 80], [-0.3, 1.3], clamp);
  const cta = sp(b.ctaAt ?? b.at + 0.8, 10, 170);
  const pulse = 1 + 0.03 * Math.sin(Math.max(0, since(b.ctaAt ?? b.at)) / 6);
  const line = interpolate(since(b.lineAt ?? b.at + 0.5), [0, 20], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      <div style={{ position: "absolute", top: 300, transform: `scale(${0.7 + 0.3 * s})`, opacity: Math.min(1, s * 1.5) }}>
        <div style={{ position: "relative" }}>
          <Tile size={500} />
          <div style={{ position: "absolute", inset: 0, borderRadius: 120, overflow: "hidden" }}>
            <div style={{ position: "absolute", top: -200, left: `${sweep * 100}%`, width: 120, height: 900, transform: "rotate(25deg)",
              background: "linear-gradient(90deg, transparent, rgba(255,255,255,.35), transparent)" }} />
          </div>
        </div>
      </div>
      <div style={{ position: "absolute", top: 870, display: "flex", alignItems: "center", gap: 24, direction: "ltr", opacity: interpolate(fr, [16, 36], [0, 1], clamp) }}>
        <Latin style={{ fontWeight: 900, fontStyle: "italic", fontSize: 90, letterSpacing: -2,
          background: `linear-gradient(90deg, ${C.violet}, ${C.lilac})`, WebkitBackgroundClip: "text", color: "transparent" }}>MED-K</Latin>
        <Latin style={{ fontWeight: 700, fontSize: 54, color: C.mute }}>×</Latin>
        <div style={{ width: 74, height: 74, borderRadius: 22, background: `linear-gradient(135deg, ${C.nova[0]}, ${C.nova[1]})`,
          display: "flex", alignItems: "center", justifyContent: "center" }}><Latin style={{ fontWeight: 900, fontSize: 52, color: "#fff" }}>a</Latin></div>
        <Latin style={{ fontWeight: 800, fontSize: 78, color: C.white, letterSpacing: -1 }}>app<span style={{
          background: `linear-gradient(90deg, ${C.nova[0]}, ${C.nova[1]})`, WebkitBackgroundClip: "text", color: "transparent" }}>nova</span></Latin>
      </div>
      <div style={{ position: "absolute", top: 1010, width: 1000, textAlign: "center", fontFamily: F.display, fontSize: b.line ? 64 : 40,
        color: b.line ? C.white : C.mute, lineHeight: 1.5, opacity: b.line ? line : interpolate(fr, [40, 60], [0, 1], clamp) }}>
        {b.line ?? <>بالتعاون مع فريق <Latin>appnova dz</Latin></>}
      </div>
      {b.note && <div style={{ position: "absolute", top: 1140, fontFamily: F.body, fontWeight: 700, fontSize: 38, color: C.mute,
        opacity: interpolate(fr, [40, 60], [0, 1], clamp) }}>{b.note}</div>}
      <div style={{ position: "absolute", top: 1270, transform: `scale(${(0.6 + 0.4 * cta) * pulse})`, opacity: Math.min(1, cta * 1.6),
        padding: "34px 86px", borderRadius: 999, background: `linear-gradient(90deg, ${C.purple}, ${C.violet})`,
        boxShadow: `0 0 50px ${C.violet}AA, 0 24px 60px rgba(0,0,0,.5), inset 0 2px 0 rgba(255,255,255,.25)`,
        fontFamily: F.display, fontSize: 68, color: "#fff", lineHeight: 1.4 }}>{b.cta}</div>
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------------------------------------ frame
const PARTICLES = Array.from({ length: 64 }, (_, i) => ({
  x: random(`qx${i}`) * 1080, y: random(`qy${i}`) * 1920, s: 2 + random(`qs${i}`) * 5, sp: 0.15 + random(`qv${i}`) * 0.6,
  a: 0.15 + random(`qa${i}`) * 0.55, sq: random(`qq${i}`) > 0.6,
}));

export const Promo: React.FC<{ index: number }> = ({ index }) => {
  const p = cfg.promos[index];
  const f = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = f / fps - cfg.voStart;
  const beats = p.beats as Beat[];
  const total = durationInFrames / fps - cfg.voStart;
  return (
    <AbsoluteFill dir="rtl" style={{ direction: "rtl", background: `radial-gradient(120% 80% at 50% 30%, #1A0B33 0%, ${C.void} 60%)`, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: -240, top: -120, width: 840, height: 840, borderRadius: "50%", background: `radial-gradient(circle, ${C.purple}, transparent 65%)`, opacity: .45 }} />
      <div style={{ position: "absolute", left: 460, top: 1120, width: 960, height: 960, borderRadius: "50%", background: `radial-gradient(circle, ${C.violet}, transparent 65%)`, opacity: .3 }} />
      {PARTICLES.map((q, i) => <div key={i} style={{ position: "absolute", left: q.x, top: (q.y - f * q.sp * 2 + 1920 * 4) % 1920, width: q.s, height: q.s,
        borderRadius: q.sq ? 1 : "50%", background: q.sq ? C.violet : C.lilac, opacity: q.a, boxShadow: `0 0 ${q.s * 3}px ${C.violet}` }} />)}
      <AbsoluteFill style={{ transform: `scale(${1 + 0.02 * Math.sin(f / 90)})` }}>
        {beats.map((b, i) => {
          const start = i === 0 ? -cfg.voStart : b.at;
          const end = i + 1 < beats.length ? beats[i + 1].at : total + 1;
          if (t < start - 0.2 || t > end + 0.05) return null;
          const op = Math.min(interpolate(t, [start - 0.2, start], [0, 1], clamp), i + 1 < beats.length ? interpolate(t, [end - 0.15, end], [1, 0], clamp) : 1);
          const el = b.type === "words" ? <Words b={b} /> : b.type === "logo" ? <Logo b={b} /> : b.type === "phone" ? <Phone b={b} until={end} />
            : b.type === "cards" ? <Cards b={b} /> : b.type === "list" ? <List b={b} /> : b.type === "chat" ? <Chat b={b} />
            : b.type === "steps" ? <Steps b={b} /> : b.type === "notify" ? <Notify b={b} /> : <Lockup b={b} />;
          return <AbsoluteFill key={i} style={{ opacity: op }}>{el}</AbsoluteFill>;
        })}
      </AbsoluteFill>
      <div style={{ position: "absolute", top: 120, left: 70, right: 70, display: "flex", justifyContent: "space-between", alignItems: "center", direction: "ltr" }}>
        <Latin style={{ fontWeight: 800, fontSize: 30, color: C.white, letterSpacing: 4, opacity: .85 }}>MED-K</Latin>
        <span style={{ fontFamily: F.body, fontWeight: 700, fontSize: 30, color: C.mute }}>{p.title}</span>
      </div>
      <div style={{ position: "absolute", bottom: 150, left: 70, right: 70, height: 6, borderRadius: 3, background: "rgba(255,255,255,.12)", overflow: "hidden", direction: "ltr" }}>
        <div style={{ height: "100%", width: `${(f / durationInFrames) * 100}%`, background: C.violet, marginLeft: "auto" }} />
      </div>
      <AbsoluteFill style={{ backgroundImage: `url(${staticFile("img/grain.png")})`, backgroundPosition: `${(f * 37) % 512}px ${(f * 53) % 512}px`, opacity: 0.07, mixBlendMode: "overlay" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,.65) 100%)" }} />
    </AbsoluteFill>
  );
};

/** Sound-effect cues derived from the beats (seconds in the video). */
export function promoCues(index: number): { src: string; at: number; gain: number; role?: string }[] {
  const p = cfg.promos[index];
  const v = (s: number) => cfg.voStart + s;
  const cues: { src: string; at: number; gain: number; role?: string }[] = [{ src: p.vo, at: cfg.voStart, gain: 1, role: "vo" }];
  for (const b of p.beats as Beat[]) {
    if (b.type === "words") cues.push({ src: "audio/hit.wav", at: v(b.at), gain: 0.85 }, { src: "audio/swish.wav", at: v(b.at) - 0.12, gain: 0.45 });
    if (b.type === "logo") cues.push({ src: "audio/riser.wav", at: Math.max(0, v(b.at) - 0.9), gain: 0.5 }, { src: "audio/impact.wav", at: v(b.at), gain: 0.95 });
    if (["phone", "cards", "list", "chat", "steps", "notify"].includes(b.type)) cues.push({ src: "audio/whoosh.wav", at: Math.max(0, v(b.at) - 0.25), gain: 0.55 });
    for (const t of b.tags ?? []) cues.push({ src: "audio/pop.wav", at: v(t.at), gain: 0.8 });
    for (const t of b.items ?? []) cues.push({ src: b.type === "cards" || b.type === "list" ? "audio/swish.wav" : "audio/pop.wav", at: v(t.at), gain: 0.6 });
    for (const t of b.bubbles ?? []) cues.push({ src: "audio/pop.wav", at: v(t.at), gain: 0.85 });
    if (b.type === "notify") cues.push({ src: "audio/pop.wav", at: v(b.dropAt ?? b.at), gain: 0.9 }, { src: "audio/chime.wav", at: v(b.dropAt ?? b.at), gain: 0.4 });
    if (b.type === "lockup") cues.push({ src: "audio/impact.wav", at: v(b.at), gain: 0.7 }, { src: "audio/shimmer.wav", at: v(b.at) + 0.5, gain: 0.55 },
      { src: "audio/pop.wav", at: v(b.ctaAt ?? b.at + 0.8), gain: 0.85 }, { src: "audio/chime.wav", at: v(b.ctaAt ?? b.at + 0.8) + 0.05, gain: 0.6 });
  }
  return cues;
}
