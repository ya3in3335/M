"""Synthesizes the music bed (120 BPM, 24 s, A minor) and the one-shots. Deterministic (seeded)."""
import numpy as np, json, wave
SR = 48000
rng = np.random.default_rng(42)
spec = json.load(open("src/compositions/ad/spec.json"))
DUR = spec["durationInFrames"] / spec["fps"]; BEAT = 60 / spec["bpm"]

def write(name, x):
    x = np.clip(x, -1, 1); st = np.stack([x, x], 1) if x.ndim == 1 else x
    with wave.open(f"public/audio/{name}.wav", "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype("<i2").tobytes())

def t_(d): return np.arange(int(d * SR)) / SR
def env(n, a=0.005, r=0.2):
    t = np.arange(n) / SR; return np.minimum(1, t / a) * np.exp(-t / r)
def lp(x, k):  # one-pole low-pass, k in (0,1]
    y = np.empty_like(x); acc = 0.0
    for i, v in enumerate(x): acc += k * (v - acc); y[i] = acc
    return y
def note(m): return 440 * 2 ** ((m - 69) / 12)

N = int(DUR * SR); bed = np.zeros(N); t = np.arange(N) / SR
# chords per bar (2 s): Am F C G  (x3)
prog = [(57, 60, 64), (53, 57, 60), (48, 52, 55), (55, 59, 62)]
bars = int(DUR / (BEAT * 4))
pad = np.zeros(N); sub = np.zeros(N)
for b in range(bars):
    a0, a1 = int(b * 4 * BEAT * SR), int((b + 1) * 4 * BEAT * SR)
    tt = t[a0:a1] - t[a0]; ch = prog[b % 4]
    sw = np.zeros(a1 - a0)
    for m in ch:
        for det in (-0.08, 0.08):
            f = note(m) * 2 ** (det / 12); sw += ((tt * f) % 1 * 2 - 1)
    fade = np.minimum(1, tt / 0.05) * np.minimum(1, (tt[-1] - tt) / 0.05 + 1e-9)
    pad[a0:a1] += sw * fade / 6
    root = note(prog[b % 4][0] - 24)
    for k in range(4):  # sub pulse on every beat
        s0 = a0 + int(k * BEAT * SR); n = int(BEAT * SR); tk = np.arange(n) / SR
        if s0 + n <= N: sub[s0:s0 + n] += np.sin(2 * np.pi * root * tk) * env(n, 0.004, 0.22) * 0.9
# filter opens across the runtime (brighter after the logo slam)
opening = np.interp(t, [0, 7.4, 8.2, DUR], [0.02, 0.05, 0.12, 0.2])
padf = np.empty_like(pad); acc = 0.0
for i in range(N): acc += opening[i] * (pad[i] - acc); padf[i] = acc
# kick + hats (drums enter at the logo slam, ~8 s)
kick = np.zeros(N); hat = np.zeros(N)
nb = int(DUR / BEAT)
for k in range(nb):
    s0 = int(k * BEAT * SR); n = int(0.35 * SR)
    if k * BEAT >= 8 and s0 + n <= N:
        tk = np.arange(n) / SR; f = 50 + 110 * np.exp(-tk * 30)
        kick[s0:s0 + n] += np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.002, 0.12)
    h0 = int((k + 0.5) * BEAT * SR); hn = int(0.06 * SR)
    if k * BEAT >= 2 and h0 + hn <= N:
        hat[h0:h0 + hn] += (rng.standard_normal(hn) - lp(rng.standard_normal(hn), 0.2)) * env(hn, 0.001, 0.02) * 0.35
mix = padf * 0.35 + sub * 0.45 + kick * 0.8 + hat * 0.6
mix *= np.minimum(1, t / 0.4) * np.minimum(1, (DUR - t) / 0.8)
write("bed", mix / max(1e-9, np.abs(mix).max()) * 0.85)

# one-shots
n = int(1.2 * SR); tk = np.arange(n) / SR
impact = np.sin(2 * np.pi * np.cumsum(40 + 120 * np.exp(-tk * 18)) / SR) * env(n, 0.001, 0.4)
impact += lp(rng.standard_normal(n), 0.3) * env(n, 0.001, 0.12) * 0.8
write("impact", impact / np.abs(impact).max() * 0.95)
n = int(0.6 * SR); tk = np.arange(n) / SR; noise = rng.standard_normal(n)
k = np.interp(tk, [0, 0.3, 0.6], [0.02, 0.35, 0.02]); w = np.empty(n); acc = 0.0
for i in range(n): acc += k[i] * (noise[i] - acc); w[i] = acc
w *= np.sin(np.pi * tk / tk[-1]) ** 2
write("whoosh", w / np.abs(w).max() * 0.7)
n = int(1.0 * SR); tk = np.arange(n) / SR
riser = np.sin(2 * np.pi * np.cumsum(200 + 1200 * (tk / tk[-1]) ** 2) / SR) * (tk / tk[-1]) ** 2 * 0.5
riser += rng.standard_normal(n) * (tk / tk[-1]) ** 3 * 0.25
write("riser", riser / np.abs(riser).max() * 0.7)
n = int(0.08 * SR); tk = np.arange(n) / SR
write("tick", np.sin(2 * np.pi * 2400 * tk) * env(n, 0.001, 0.015) * 0.6)
n = int(1.6 * SR); tk = np.arange(n) / SR
chime = sum(np.sin(2 * np.pi * note(m) * tk) * env(n, 0.003, 0.6 - i * 0.1) for i, m in enumerate((81, 88, 93)))
write("chime", chime / np.abs(chime).max() * 0.6)
print("audio ok", DUR)

# ---- extra motion one-shots: hit (word slam), pop (callout), swish (slide), shimmer (light sweep)
n = int(0.45 * SR); tk = np.arange(n) / SR
hit = np.sin(2 * np.pi * np.cumsum(70 + 260 * np.exp(-tk * 40)) / SR) * env(n, 0.001, 0.09)
hit += (rng.standard_normal(n) - lp(rng.standard_normal(n), 0.15)) * env(n, 0.0005, 0.03) * 0.6
write("hit", hit / np.abs(hit).max() * 0.9)
n = int(0.18 * SR); tk = np.arange(n) / SR
pop = np.sin(2 * np.pi * np.cumsum(380 + 900 * np.exp(-tk * 35)) / SR) * env(n, 0.001, 0.05)
write("pop", pop / np.abs(pop).max() * 0.75)
n = int(0.35 * SR); tk = np.arange(n) / SR; nz = rng.standard_normal(n)
k = np.interp(tk, [0, 0.12, 0.35], [0.05, 0.5, 0.05]); y = np.empty(n); acc = 0.0
for i in range(n): acc += k[i] * (nz[i] - acc); y[i] = acc
y = (nz - y) * np.sin(np.pi * tk / tk[-1]) ** 2
write("swish", y / np.abs(y).max() * 0.55)
n = int(0.9 * SR); tk = np.arange(n) / SR
sh = sum(np.sin(2 * np.pi * f * tk + i) for i, f in enumerate((2637, 3136, 3951, 4699))) * np.sin(np.pi * tk / tk[-1]) ** 2
sh *= 0.5 + 0.5 * np.sin(2 * np.pi * 14 * tk)
write("shimmer", sh / np.abs(sh).max() * 0.35)
print("motion sfx ok")
