"""Timeline -> instrumental WAV with real sampled instruments (GeneralUser GS SoundFont via tinysoundfont)."""
import json, sys, os, numpy as np, wave, tinysoundfont as tsf

SR = 44100
HERE = os.path.dirname(os.path.abspath(__file__))
PROG = {"music_box": 10, "glock": 9, "xylophone": 13, "marimba": 12, "flute": 73, "recorder": 74, "piano": 0,
        "bright_piano": 1, "celesta": 8, "whistle": 78, "ocarina": 79, "vibes": 11, "clarinet": 71, "trumpet": 56,
        "guitar": 24, "steel_guitar": 25, "strings": 48, "slow_strings": 49, "pizzicato": 45, "accordion": 21,
        "harp": 46, "acoustic_bass": 32, "finger_bass": 33, "tuba": 58, "choir": 52, "pan_flute": 75, "banjo": 105,
        "kalimba": 108, "steel_drums": 114, "organ": 16, "synth_pad": 88, "sax": 65}

def render(T, out):
    A = {"melody": "glock", "melody2": None, "chords": "guitar", "chord_style": "strum", "bass": "acoustic_bass",
         "drums": "soft", "pad": "slow_strings", **T.get("arrangement", {})}
    beat = T["beat"]; ev = []  # (time, kind, chan, key, vel)
    def note(t, d, ch, k, v):
        ev.append((t, 1, ch, int(k), int(v))); ev.append((t + max(.05, d), 0, ch, int(k), 0))
    # melody (lead instrument doubles the voice; an octave up for bell-type sounds)
    up = 12 if A["melody"] in ("glock", "music_box", "celesta", "xylophone", "kalimba", "vibes") else 0
    for m in T["melody"]:
        v = 92 if m.get("inst") else 70
        note(m["t"], m["d"] * .95, 0, m["midi"] + up, v)
        if A.get("melody2"): note(m["t"], m["d"] * .9, 4, m["midi"], 50)
    # chords + bass + pad
    for c in T["chords"]:
        tones = sorted(set([n if n >= 55 else n + 12 for n in c["notes"]["tones"]]))
        nb = max(1, int(round(c["d"] / beat)))
        st = A["chord_style"]
        for b in range(nb):
            tb = c["t"] + b * beat
            if st == "strum":
                for i, k in enumerate(tones + [tones[0] + 12]): note(tb + i * .014 * (1 if b % 2 == 0 else -1) + (.05 if b % 2 else 0), beat * .85, 1, k, 62 if b % 2 == 0 else 50)
            elif st == "bounce":  # oom-pah
                if b % 2 == 1:
                    for k in tones: note(tb, beat * .5, 1, k, 58)
            elif st == "arp":
                for h in range(2):
                    k = (tones + [tones[0] + 12])[(b * 2 + h) % (len(tones) + 1)]
                    note(tb + h * beat / 2, beat * .9, 1, k + 12, 52)
            elif st == "block":
                if b == 0:
                    for k in tones: note(tb, c["d"] * .95, 1, k, 55)
        bass = c["notes"]["bass"]
        if A["bass"]:
            for b in range(nb):
                if b % 2 == 0 or A["drums"] == "pop": note(c["t"] + b * beat, beat * .9, 2, bass if b % 4 != 2 else bass + 7, 80 if b % 2 == 0 else 62)
        if A["pad"]:
            for k in tones: note(c["t"], c["d"], 3, k, 38)
    # drums
    end = T["outro_start"]
    if A["drums"] != "none":
        t = T["intro_end"]; b = 0
        while t < end - 1e-6:
            sty = A["drums"]
            if sty in ("soft", "pop", "march"):
                if b % 2 == 0: note(t, .1, 9, 36, 90 if sty != "soft" else 72)
                if sty == "pop" and b % 2 == 1: note(t, .1, 9, 39, 80); note(t, .1, 9, 38, 45)
                if sty == "soft" and b % 2 == 1: note(t, .1, 9, 54, 48)
                if sty == "march": note(t + beat / 2, .1, 9, 38, 40)
                note(t + beat / 2, .1, 9, 70, 45); note(t, .1, 9, 42 if sty == "pop" else 70, 38)
            elif sty == "lullaby":
                if b % 4 == 0: note(t, .1, 9, 81, 40)
            t += beat; b += 1
    # sparkle gliss into the song and at the end
    for i, k in enumerate([72, 74, 76, 77, 79, 81, 83, 84]): note(T["intro_end"] - .5 + i * .055, .3, 5, k + 12, 70)
    for i, k in enumerate([72, 76, 79, 84, 88, 91, 96]): note(end + i * .05, .5, 5, k, 75)
    note(end, .2, 9, 49, 70); note(end, .2, 9, 36, 90)
    # synth
    s = tsf.Synth(samplerate=SR, gain=-3)
    sf = s.sfload(os.path.join(HERE, "gu.sf2"))
    for ch, inst in [(0, A["melody"]), (1, A["chords"]), (2, A["bass"] or "acoustic_bass"), (3, A["pad"] or "slow_strings"),
                     (4, A.get("melody2") or "flute"), (5, "glock")]:
        s.program_select(ch, sf, 0, PROG[inst])
    s.program_select(9, sf, 128, 0, True)
    for ch, vol, pan in [(0, 100, 70), (1, 80, 45), (2, 82, 64), (3, 60, 80), (4, 70, 54), (5, 70, 84), (9, 90, 64)]:
        s.control_change(ch, 7, vol); s.control_change(ch, 10, pan); s.control_change(ch, 91, 50)
    ev.sort(key=lambda e: (e[0], e[1]))
    N = int(T["total"] * SR) + SR; buf = np.zeros((N, 2), np.float32); pos = 0
    for t, on, ch, k, v in ev:
        i = min(N, int(t * SR))
        if i > pos:
            buf[pos:i] = np.frombuffer(s.generate(i - pos), dtype=np.float32).reshape(-1, 2); pos = i
        (s.noteon(ch, k, v) if on else s.noteoff(ch, k))
    buf[pos:] = np.frombuffer(s.generate(N - pos), dtype=np.float32).reshape(-1, 2)
    buf = buf[: int(T["total"] * SR)]
    f = int(.5 * SR); buf[-f:] *= np.linspace(1, 0, f)[:, None]
    buf = buf / (np.abs(buf).max() + 1e-9) * .89
    with wave.open(out, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((buf * 32767).astype("<i2").tobytes())

if __name__ == "__main__":
    render(json.load(open(sys.argv[1])), sys.argv[2]); print("music ok")
