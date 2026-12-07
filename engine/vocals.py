"""Timeline -> sung vocals WAV (free): Kokoro TTS per word, consonants kept natural and placed before the beat,
vowels stretched and tuned to the melody with PSOLA (Praat), kid voices formant-shifted, group lines layered."""
import json, sys, os, re, numpy as np, wave, parselmouth
from parselmouth.praat import call
from kokoro_onnx import Kokoro

SR = 44100
VOICES = os.environ.get("KOKORO_DIR", "/home/claude/tts")
K = Kokoro(os.path.join(VOICES, "kokoro-v1.0.onnx"), os.path.join(VOICES, "voices-v1.0.bin"))
# singer -> (kokoro voice, semitone shift, formant ratio, gain)
PROFILE = {"baby": ("af_heart", 0, 1.17, 1.0), "sis": ("af_bella", 0, 1.10, .9), "bro": ("am_puck", 0, 1.18, .9),
           "mom": ("af_heart", 0, 1.0, .95), "dad": ("am_michael", -12, 1.0, .85), "grandma": ("bf_emma", 0, 1.0, .9),
           "kid": ("af_sky", 0, 1.15, .95), "star": ("af_nicole", 0, 1.12, .9), "pup": ("am_puck", 0, 1.2, .9)}
GROUP = ["baby", "mom", "dad", "sis"]
SAY = {"baa": "bah", "a": "uh", "the": "the", "moo": "moo", "oink": "oink", "quack": "kwack"}

_tts = {}
def tts(word, voice):
    key = (word, voice)
    if key not in _tts:
        a, sr = K.create(SAY.get(word, word), voice=voice, speed=.9, lang="en-us")
        a = np.asarray(a, np.float64); env = np.abs(a) > .02 * np.abs(a).max(); idx = np.where(env)[0]
        a = a[max(0, idx[0] - int(.008 * sr)): idx[-1] + int(.015 * sr)]
        snd = parselmouth.Sound(a, sampling_frequency=sr).resample(SR)
        p = snd.to_pitch(time_step=.005, pitch_floor=70, pitch_ceiling=500)
        f = p.selected_array["frequency"]; ts = p.xs()
        voiced = f > 0
        # voiced segments (merge gaps < 25 ms, drop blips < 25 ms)
        segs = []; start = None
        for i, v in enumerate(voiced):
            if v and start is None: start = ts[i]
            if (not v or i == len(voiced) - 1) and start is not None:
                segs.append([start, ts[i]]); start = None
        merged = []
        for s in segs:
            if merged and s[0] - merged[-1][1] < .025: merged[-1][1] = s[1]
            else: merged.append(s)
        merged = [s for s in merged if s[1] - s[0] > .025] or [[.2 * snd.duration, .8 * snd.duration]]
        inten = snd.to_intensity(minimum_pitch=100, time_step=.005)
        _tts[key] = (snd, merged, inten)
    return _tts[key]

def split_voiced(segs, inten, n):
    """Return n (start, end) source spans, one per syllable."""
    if len(segs) == n: return [tuple(s) for s in segs]
    if len(segs) > n:  # merge neighbours until n
        segs = [list(s) for s in segs]
        while len(segs) > n:
            gaps = [segs[i + 1][0] - segs[i][1] for i in range(len(segs) - 1)]; i = int(np.argmin(gaps))
            segs[i][1] = segs[i + 1][1]; del segs[i + 1]
        return [tuple(s) for s in segs]
    # fewer voiced runs than syllables: split the longest runs at intensity minima
    segs = [list(s) for s in segs]
    while len(segs) < n:
        i = int(np.argmax([s[1] - s[0] for s in segs])); a, b = segs[i]
        xs = np.linspace(a + .3 * (b - a), b - .3 * (b - a), 25)
        vals = [call(inten, "Get value at time", x, "cubic") for x in xs]
        vals = [v if v == v else 1e9 for v in vals]
        m = xs[int(np.argmin(vals))]
        segs[i:i + 1] = [[a, m - .005], [m + .005, b]]
    return [tuple(s) for s in segs]

def sing_word(word, notes, voice, shift, formant, gap_after):
    """notes: [(t, d, midi)] for each syllable. Returns (audio, start_time)."""
    snd, segs, inten = tts(word, voice); L = snd.duration
    spans = split_voiced(segs, inten, len(notes))
    pre = min(spans[0][0], .14)                      # onset consonant, sung before the beat
    post = min(L - spans[-1][1], .12)                # final consonant
    total = sum(d for _, d, _ in notes) - gap_after
    # source boundaries: [0, v0s, v0e, v1s, v1e, ..., L]  with target lengths
    bounds = [spans[0][0] - pre]; tl = []
    tgt_sum = 0
    for i, (s, e) in enumerate(spans):
        if i > 0:  # inter-syllable consonant: keep natural speed (it eats into the previous note)
            bounds.append(s); tl.append(s - spans[i - 1][1])
        bounds.append(e)
        dur = notes[i][1] - (spans[i + 1][0] - e if i + 1 < len(spans) else 0)
        if i == len(spans) - 1: dur = notes[i][1] - gap_after - post
        tl.append(max(.05, dur))
    bounds.insert(1, spans[0][0]); tl.insert(0, pre)
    bounds.append(spans[-1][1] + post); tl.append(post)
    b0 = bounds[0]; snd = snd.extract_part(b0, bounds[-1], preserve_times=False)
    bounds = [b - b0 for b in bounds]; spans = [(a - b0, b - b0) for a, b in spans]; L = snd.duration
    # duration tier with constant factor per segment
    man = call(snd, "To Manipulation", .005, 75, 600)
    dt = call("Create DurationTier", "d", 0, L)
    for k in range(len(tl)):
        a, b = bounds[k], bounds[k + 1]
        if b - a < .003: continue
        fac = tl[k] / (b - a)
        call(dt, "Add point", a + .0005, fac); call(dt, "Add point", b - .0005, fac)
    call([man, dt], "Replace duration tier")
    pt = call("Create PitchTier", "p", 0, L)
    hz = lambda m: 440 * 2 ** ((m + shift - 69) / 12)
    rng = np.random.default_rng(abs(hash((word, notes[0][0]))) % 2 ** 32)
    drift = rng.normal(0, .04)
    for i, (s, e) in enumerate(spans):
        m = notes[i][2]; dur_t = tl[1 + 2 * i] if 1 + 2 * i < len(tl) else notes[i][1]
        prev = notes[i - 1][2] if i else m - .6           # small scoop into the first note
        n = max(3, int((e - s) / .01))
        for j in range(n + 1):
            x = s + (e - s) * j / n; ot = dur_t * j / n    # output time inside the syllable
            g = min(1, ot / .06)                           # 60 ms glide from previous pitch
            vib = .22 * np.sin(2 * np.pi * 5.3 * ot) * np.clip((ot - .3) / .25, 0, 1) if dur_t > .45 else 0
            call(pt, "Add point", min(L, x), hz(prev + (m - prev) * (g * (2 - g)) + vib + drift))
    call([man, pt], "Replace pitch tier")
    res = call(man, "Get resynthesis (overlap-add)")
    if abs(formant - 1) > .01:
        res = call(res, "Change gender", 75, 600, formant, 0, 1, 1)
    y = res.values[0].copy()
    f = int(.012 * SR); y[-f:] *= np.linspace(1, 0, f); y[:int(.004 * SR)] *= np.linspace(0, 1, int(.004 * SR))
    return y / (np.abs(y).max() + 1e-9), notes[0][0] - pre

def words(line):
    out = []
    for s in line["syl"]:
        if out and out[-1]["w"] == s["word"]: out[-1]["notes"].append((s["t"], s["d"], s["midi"]))
        else: out.append({"w": s["word"], "say": s["say"], "notes": [(s["t"], s["d"], s["midi"])]})
    return out

def singers_of(line):
    s = line.get("singer", "baby")
    if s == "all": return GROUP
    return [x for x in s.split("+")]

def render(T, out):
    N = int(T["total"] * SR) + SR
    tracks = {}
    for li, line in enumerate(T["lines"]):
        ws = words(line); sg = singers_of(line); group = len(sg) > 1
        for wi, w in enumerate(ws):
            nxt = ws[wi + 1]["notes"][0][0] if wi + 1 < len(ws) else None
            end = w["notes"][-1][0] + w["notes"][-1][1]
            last = wi == len(ws) - 1
            gap = .16 if last else (.03 if nxt and abs(nxt - end) < 1e-3 else 0)
            for who in sg:
                voice, sh, fr, g = PROFILE.get(who, PROFILE["kid"])
                y, t0 = sing_word(w["say"], w["notes"], voice, sh, fr, gap)
                if group: t0 += {"baby": 0, "mom": .012, "dad": .02, "sis": .008}.get(who, .01)
                tr = tracks.setdefault(who, np.zeros(N)); i = int(max(0, t0) * SR); j = min(N, i + len(y))
                tr[i:j] += y[: j - i] * g * (.75 if group else 1)
        print("line", li, line["lyric"], flush=True)
    voc = np.zeros((N, 2))
    pans = {"baby": 0, "mom": -.25, "dad": .25, "sis": .3, "bro": -.3}
    for who, tr in tracks.items():
        p = pans.get(who, 0); voc[:, 0] += tr * np.sqrt((1 - p) / 2) * 1.414; voc[:, 1] += tr * np.sqrt((1 + p) / 2) * 1.414
    voc = voc[: int(T["total"] * SR)]
    voc = voc / (np.abs(voc).max() + 1e-9) * .9
    with wave.open(out, "wb") as f:
        f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((voc * 32767).astype("<i2").tobytes())

if __name__ == "__main__":
    render(json.load(open(sys.argv[1])), sys.argv[2]); print("vocals ok")
