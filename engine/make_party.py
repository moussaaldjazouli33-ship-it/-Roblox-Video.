"""Builds the soundtrack (music + SFX, synthesized) and the burned-in ASS subtitles for the 40 s party short.
Usage: python3 make_party.py <video_in.mp4> <video_out.mp4>
"""
import sys, wave, math, subprocess, pathlib
import numpy as np

SR = 44100
DUR = 40.0
N = int(SR * DUR)
rng = np.random.default_rng(7)
mix = np.zeros(N)
here = pathlib.Path(__file__).parent

def t_arr(d): return np.arange(int(SR * d)) / SR
def put(sig, at, gain=1.0):
    i = int(at * SR); j = min(N, i + len(sig))
    if i < N: mix[i:j] += sig[: j - i] * gain
def env(n, a=0.005, d=0.2):
    t = np.arange(n) / SR; return np.minimum(1, t / a) * np.exp(-t / d)
def band(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X[(f < lo) | (f > hi)] = 0; return np.fft.irfft(X, len(x))
def noise(d): return rng.standard_normal(int(SR * d))
def note(freq): return 440 * 2 ** ((freq - 69) / 12)

# ------------------------------------------------------------------ music (120 BPM, C–G–Am–F)
BEAT = 0.5
CHORDS = [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]]
def kick():
    t = t_arr(0.3); f = 55 + 90 * np.exp(-t * 30); return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), 0.002, 0.12)
def clap():
    return band(noise(0.18), 900, 5000) * env(int(SR * 0.18), 0.001, 0.05) * 0.8
def hat():
    return band(noise(0.06), 7000, 15000) * env(int(SR * 0.06), 0.001, 0.015) * 0.5
def pluck(midi, d=0.22):
    t = t_arr(d); f = note(midi); s = (2 * ((t * f) % 1) - 1) * 0.5 + np.sin(2 * np.pi * f * t) * 0.5; return band(s * env(len(t), 0.003, 0.09), 80, 5000)
def bass(midi, d=0.24):
    t = t_arr(d); f = note(midi - 24); return np.tanh(np.sin(2 * np.pi * f * t) * 2.2) * env(len(t), 0.004, 0.18)
def pad(midis, d):
    t = t_arr(d); s = sum(np.sin(2 * np.pi * note(m) * t + np.sin(t * 3) * 0.3) for m in midis) / len(midis)
    return s * np.minimum(1, t / 0.3) * np.minimum(1, (d - t) / 0.3)
K, CL, H = kick(), clap(), hat()

def music(a, b, level=1.0, drums=True, keys=True, bassline=True, light=False):
    beat0 = math.ceil(a / BEAT - 1e-6)
    for bi in range(beat0, int(b / BEAT)):
        t = bi * BEAT; ch = CHORDS[(bi // 4) % 4]
        if drums: put(K, t, 0.9 * level)
        if drums and not light and bi % 2 == 1: put(CL, t, 0.55 * level)
        if drums: put(H, t + BEAT / 2, 0.35 * level);
        if drums and not light: put(H, t, 0.2 * level)
        if bassline: put(bass(ch[0]), t, 0.5 * level); put(bass(ch[0] + 12 if bi % 2 else ch[0]), t + BEAT / 2, 0.35 * level)
        if keys: put(sum(pluck(m) for m in ch) / 3, t + BEAT / 2, 0.45 * level)
        if keys and bi % 4 == 3: put(pluck(ch[2] + 12, 0.3), t + 0.75 * BEAT, 0.3 * level)

music(0.0, 1.6, 1.0)
music(3.0, 10.4, 1.0)
music(10.4, 14.0, 0.55, keys=False, light=True)
put(pad([48, 55, 60], 3.6), 10.4, 0.18)
music(14.0, 18.4, 0.85)
music(19.6, 30.4, 1.1)
music(30.4, 35.2, 0.7, light=True)
put(pad([45, 52, 57], 1.4), 1.6, 0.16)   # lonely pad under "except him"
put(pad([53, 57, 60], 4.8), 35.2, 0.14)   # quiet room

# ------------------------------------------------------------------ SFX
def swish(d=0.42):  # the HUSS: airy net swish with a breathy body
    n = int(SR * d); t = np.arange(n) / SR
    s = band(noise(d), 1800, 9000) * np.minimum(1, t / 0.02) * np.exp(-t / 0.13)
    s += band(noise(d), 300, 1400) * np.minimum(1, t / 0.04) * np.exp(-t / 0.09) * 0.8
    return s * 1.6
def thump(f=90, d=0.16, g=1.0):
    t = t_arr(d); return (np.sin(2 * np.pi * f * t * (1 - t * 1.5)) + band(noise(d), 1500, 4000) * 0.15 * np.exp(-t * 80)) * env(len(t), 0.001, 0.05) * g
def scratch():
    d = 0.42; t = t_arr(d); f = 300 + 900 * np.abs(np.sin(t * 2 * np.pi * 3.2)); ph = np.cumsum(f) / SR
    return (band(noise(d), 500, 4000) * 0.6 + (2 * (ph % 1) - 1) * 0.4) * np.minimum(1, t / 0.01) * np.minimum(1, (d - t) / 0.05)
def horn(f0, f1, d, wobble=6):
    t = t_arr(d); f = np.linspace(f0, f1, len(t)) * (1 + 0.02 * np.sin(2 * np.pi * wobble * t)); ph = np.cumsum(f) / SR
    s = (2 * (ph % 1) - 1) + 0.5 * (2 * ((ph * 2) % 1) - 1); return band(s, 200, 4000) * np.minimum(1, t / 0.03) * np.minimum(1, (d - t) / 0.08) * 0.35
def crowd_laugh(d):
    t = t_arr(d); out = np.zeros(len(t))
    for v in range(14):
        rate = 5.5 + rng.random() * 3; ph = rng.random() * 6; base = band(noise(d), 300 + v * 60, 1600 + v * 90)
        out += base * np.maximum(0, np.sin(2 * np.pi * rate * t + ph)) ** 2
    return out / 6 * np.minimum(1, t / 0.15) * np.minimum(1, (d - t) / 0.3)
def crowd_cheer(d, attack=0.15):
    t = t_arr(d); return band(noise(d), 250, 3500) * np.minimum(1, t / attack) * np.exp(-t / (d * 0.55)) * 0.9
def whoosh(d=0.35):
    t = t_arr(d); s = noise(d); return band(s, 400, 3000) * np.sin(np.pi * t / d) ** 2 * 0.5
def popper():
    return band(noise(0.25), 800, 8000) * env(int(SR * 0.25), 0.001, 0.04) * 1.2
def strum(chord_hz, d=0.9):  # Karplus–Strong guitar strum
    out = np.zeros(int(SR * d))
    for k, f in enumerate(chord_hz):
        p = int(SR / f); buf = rng.uniform(-1, 1, p); y = np.zeros(len(out)); off = int(k * 0.012 * SR)
        for i in range(off, len(out)):
            j = (i - off) % p; y[i] = buf[j]; buf[j] = 0.996 * 0.5 * (buf[j] + buf[(j + 1) % p])
        out += y
    return out / len(chord_hz) * 0.8
def blub():
    t = t_arr(0.12); f = 500 + 1400 * t / 0.12; return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), 0.002, 0.04) * 0.5
def heartbeat():
    return thump(55, 0.2, 1.2)
def riser(d):
    t = t_arr(d); s = noise(d); out = np.zeros(len(t)); seg = int(SR * 0.05)
    for i in range(0, len(t), seg):
        k = i / len(t); out[i:i + seg] = band(s[i:i + seg] if len(s[i:i + seg]) > 8 else s[i:i + 8], 300 + 5000 * k, 1200 + 9000 * k)[: len(out[i:i + seg])]
    return out * (t / d) ** 2 * 0.6

put(popper(), 0.03, 0.9)
put(scratch(), 1.55, 0.9)
for at in (3.0, 10.4, 14.0, 30.4, 35.2): put(whoosh(), at - 0.15, 0.8)
put(popper(), 6.25, 0.6); put(horn(560, 600, 0.5), 9.15, 0.9)          # birthday horn for the goldfish
for n in range(6): put(thump(), 10.4 + ((math.pi / 2 + n * math.pi) / 4.5) % 1.8, 0.9)   # night dribbling
put(swish(), 13.35, 0.8); put(thump(g=0.8), 13.6); put(thump(g=0.5), 13.95)
put(crowd_cheer(2.4, 0.8), 14.0, 0.35)
put(crowd_laugh(2.3), 16.15, 0.9)
for n in range(2): put(thump(), 18.4 + ((math.pi / 2 + n * math.pi) / 4.5) % 1.0, 0.8)
put(heartbeat(), 18.75); put(heartbeat(), 19.15); put(riser(1.1), 18.5, 0.9)
for at, last in ((20.5, False), (21.72, False), (22.9, False), (24.2, True)):
    put(swish(0.55 if last else 0.42), at - 0.03, 1.5 if last else 1.25)
    put(thump(70, 0.25, 1.1), at, 0.9)
    put(crowd_cheer(1.6 if not last else 4.5, 0.08), at + 0.05, 0.55 if not last else 0.8)
for i, at in enumerate((30.45, 30.85, 31.25, 31.65)): put(strum([196, 247, 294, 392] if i % 2 == 0 else [175, 220, 262, 349]), at, 0.55)
put(whoosh(0.22), (math.pi / 2 + 2 * math.pi * 31) / 6 - 0.12, 1.0)   # Linda's kick peaks at 32.73 s
for n in range(3): put(thump(70, 0.12, 0.5), 33.5 + n * 1.047)
put(horn(420, 210, 1.1, 4), 36.55, 0.9)          # sad deflating party horn
for at in (38.15, 38.45, 38.8, 39.3): put(blub(), at, 0.8)

# master: gentle limiter + fade out
mix = np.tanh(mix * 0.9) * 0.9
fade = np.ones(N); fade[-int(SR * 0.3):] = np.linspace(1, 0, int(SR * 0.3)); mix *= fade
pcm = (np.stack([mix, mix], 1) * 32767).astype(np.int16)
wav = here / 'audio' / 'party_audio.wav'
with wave.open(str(wav), 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())

# ------------------------------------------------------------------ subtitles (ASS, 1080x1920)
Y = r'{\c&H0033D6FF&}'; W = r'{\c&H00FFFFFF&}'; G = r'{\c&H0071CC2E&}'
POP = r'{\fscx70\fscy70\t(0,90,\fscx100\fscy100)}'
lines = [
    (0.05, 1.58, f'In this town, {Y}EVERYONE{W} parties...'),
    (1.60, 2.98, f'...except {Y}HIM.{W}'),
    (3.00, 4.58, f'{Y}POOL{W} parties...'),
    (4.60, 6.18, f'{Y}PIZZA{W} parties...'),
    (6.20, 7.78, f'{Y}BIRTHDAY{W} parties...'),
    (7.80, 10.38, f"Even the mayor's {Y}GOLDFISH{W}\\Nhad a birthday party!"),
    (10.40, 12.18, 'But while everyone partied...'),
    (12.20, 13.98, f'...he {Y}SECRETLY{W} practiced.\\NEvery. Single. Night.'),
    (14.00, 16.18, f'Then came the {Y}BIGGEST{W}\\nsummer basketball game!'.replace('\\n', '\\N')),
    (16.20, 18.38, f'Everyone {Y}LAUGHED{W} at him...'),
    (18.40, 19.58, 'Until...'),
    (24.60, 26.58, f'{Y}50 POINTS.{W}\\NAll by himself!'),
    (26.60, 28.48, f'{G}Kevin:{W} "Bro... how did you\\Nget {Y}SO{W} good?!"'),
    (28.50, 30.38, f'"While you were {Y}PARTYING.{W}"'),
    (30.40, 31.98, f'The next night...\\N{Y}KEVIN{W} practiced guitar'),
    (32.00, 33.48, f'{Y}LINDA{W} practiced karate'),
    (33.50, 35.18, f'Even {Y}GRANDMA{W} did push-ups!'),
    (35.20, 36.58, 'So he threw his own party...'),
    (36.60, 37.98, f'...but his {Y}ONLY{W} guest?'),
    (38.00, 40.00, f"The mayor's {Y}GOLDFISH.{W}"),
]
huss = [(20.45, 20.95, 'HUSS!', -6), (21.67, 22.15, 'HUSS!', 5), (22.85, 23.35, 'HUSS!', -4), (24.15, 24.95, 'HUSS!!', 0)]
def ts(x): h = int(x // 3600); m = int(x % 3600 // 60); s = x % 60; return f'{h}:{m:02d}:{s:05.2f}'
ass = [
    '[Script Info]', 'ScriptType: v4.00+', 'PlayResX: 1080', 'PlayResY: 1920', 'WrapStyle: 2', 'ScaledBorderAndShadow: yes', '',
    '[V4+ Styles]',
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
    'Style: Main,Inter ExtraBold,74,&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,1,0,0,0,100,100,0,0,1,7,3,2,60,60,560,1',
    'Style: Huss,Inter ExtraBold,190,&H0033D6FF,&H0033D6FF,&H00000000,&H64000000,1,0,0,0,100,100,2,0,1,11,5,5,40,40,0,1',
    'Style: CTA,Inter ExtraBold,66,&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,1,0,0,0,100,100,0,0,1,6,3,8,60,60,330,1', '',
    '[Events]', 'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
]
for a, b, txt in lines: ass.append(f'Dialogue: 0,{ts(a)},{ts(b)},Main,,0,0,0,,{POP}{txt}')
for a, b, txt, rot in huss:
    ass.append(f'Dialogue: 1,{ts(a)},{ts(b)},Huss,,0,0,0,,{{\\frz{rot}\\fscx170\\fscy170\\t(0,110,\\fscx100\\fscy100)\\t({int((b - a) * 1000) - 120},{int((b - a) * 1000)},\\alpha&HFF&)}}{txt}')
ass.append(f'Dialogue: 1,{ts(38.4)},{ts(40.0)},CTA,,0,0,0,,{POP}Would {Y}YOU{W} go to his party?\\N{Y}Comment below!{W}')
subs = here / 'audio' / 'party_subs.ass'
subs.write_text('\n'.join(ass) + '\n')

if len(sys.argv) >= 3:
    vin, vout = sys.argv[1], sys.argv[2]
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', vin, '-i', str(wav), '-vf', f'ass={subs}', '-map', '0:v', '-map', '1:a',
                    '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', '30', '-c:a', 'aac', '-b:a', '192k',
                    '-t', '40', '-movflags', '+faststart', vout], check=True)
print('ok', wav, subs)
