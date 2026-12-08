"""Song spec (JSON) -> timeline (JSON) shared by music, vocals and the 3D renderer."""
import json, re, sys

NOTE = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}

def midi(tok, transpose=0):
    m = re.fullmatch(r"([A-G])([#b]?)(-?\d)", tok)
    if not m: raise ValueError(f"bad note {tok}")
    n = NOTE[m[1]] + {"#": 1, "b": -1, "": 0}[m[2]] + 12 * (int(m[3]) + 1)
    return n + transpose

def parse_tokens(s):
    out = []
    for tok in s.split():
        name, _, beats = tok.partition(":")
        out.append((name, float(beats or 1)))
    return out

def syllables(lyric):
    """'Twin-kle, twin-kle' -> [('Twin', word0, False), ('kle,', word0, True) ...]"""
    out = []
    for wi, word in enumerate(lyric.split()):
        parts = word.split("-")
        parts = [p for p in parts if p != ""]
        for pi, p in enumerate(parts):
            out.append({"text": p, "word": wi, "word_end": pi == len(parts) - 1,
                        "say": re.sub(r"[^A-Za-z']", "", word.replace("-", "")).lower()})
    return out

def build(spec):
    bpm = spec["bpm"]; beat = 60 / bpm; bar_beats = spec.get("meter", 4); bar = bar_beats * beat
    tr = spec.get("transpose", 0)
    t = spec.get("intro_bars", 2) * bar
    T = {"id": spec["id"], "title": spec["title"], "bpm": bpm, "beat": beat, "bar": bar, "meter": bar_beats,
         "intro_end": t, "sections": [], "lines": [], "melody": [], "chords": [], "set": spec.get("set", "park"),
         "cast": spec.get("cast", ["baby", "sis", "mom", "dad", "pup"]), "arrangement": spec.get("arrangement", {}),
         "theme": spec.get("theme", {}), "events": [], "vertical": bool(spec.get("vertical", False))}
    intro_ch = spec.get("intro_chords", "C:%d G:%d" % (bar_beats * spec.get("intro_bars", 2) // 2, bar_beats * spec.get("intro_bars", 2) // 2))
    ct = 0.0
    for name, b in parse_tokens(intro_ch):
        T["chords"].append({"t": ct, "d": b * beat, "chord": name}); ct += b * beat
    for si, sec in enumerate(spec["sections"]):
        S = {"name": sec.get("name", f"Section {si+1}"), "start": t, "set": sec.get("set", T["set"]),
             "time": sec.get("time", spec.get("time", "day")), "lines": [], "kind": "song"}
        for k in ("place", "cast", "do", "shot"):
            if k in sec: S[k] = sec[k]
        if "instrumental" in sec:  # interlude: {"instrumental": "C:4 F:4 G:4 C:4", "shot":..., "do":...}
            S["kind"] = "instrumental"; ct = t
            for name, b in parse_tokens(sec["instrumental"]):
                T["chords"].append({"t": ct, "d": b * beat, "chord": name}); ct += b * beat
            if "melody" in sec:
                mt = t
                for n, b in parse_tokens(sec["melody"]):
                    if n != "R": T["melody"].append({"t": mt, "d": b * beat, "midi": midi(n, tr), "inst": True})
                    mt += b * beat
            S["shot"] = sec.get("shot"); S["do"] = sec.get("do", {})
            t = ct
        for li, line in enumerate(sec.get("lines", [])):
            syl = syllables(line["lyric"]); notes = parse_tokens(line["notes"])
            if len([n for n in notes if n[0] != "R"]) != len(syl):
                raise ValueError(f"{S['name']} line {li}: {len(syl)} syllables vs {len([n for n in notes if n[0]!='R'])} notes: {line['lyric']}")
            L = {k: v for k, v in line.items() if k not in ("notes", "chords")}
            L.update({"section": si, "start": t, "syl": []})
            k = 0; lt = t
            for n, b in notes:
                if n == "R": lt += b * beat; continue
                s = dict(syl[k]); s.update({"t": lt, "d": b * beat, "midi": midi(n, tr)}); k += 1
                L["syl"].append(s); T["melody"].append({"t": lt, "d": b * beat, "midi": s["midi"]}); lt += b * beat
            line_beats = sum(b for _, b in notes)
            ch = parse_tokens(line.get("chords", "C:%g" % line_beats))
            if abs(sum(b for _, b in ch) - line_beats) > 1e-6:
                raise ValueError(f"{S['name']} line {li}: chords {sum(b for _,b in ch)} beats vs notes {line_beats}")
            ct = t
            for name, b in ch:
                T["chords"].append({"t": ct, "d": b * beat, "chord": name}); ct += b * beat
            t = lt; L["end"] = t
            S["lines"].append(len(T["lines"])); T["lines"].append(L)
        S["end"] = t; T["sections"].append(S)
    T["outro_start"] = t
    ob = spec.get("outro_bars", 2)
    ct = t
    for name, b in parse_tokens(spec.get("outro_chords", "C:%d" % (bar_beats * ob))):
        T["chords"].append({"t": ct, "d": b * beat, "chord": name}); ct += b * beat
    T["total"] = t + ob * bar + 0.6
    T["tail"] = spec.get("outro_text", "Yay! Let's sing again!")
    for c in T["chords"]: c["notes"] = chord_notes(c["chord"], tr)
    return T

QUAL = {"": [0, 4, 7], "m": [0, 3, 7], "7": [0, 4, 7, 10], "maj7": [0, 4, 7, 11], "m7": [0, 3, 7, 10],
        "sus4": [0, 5, 7], "sus2": [0, 2, 7], "dim": [0, 3, 6], "6": [0, 4, 7, 9], "add9": [0, 4, 7, 14]}
def chord_notes(ch, tr=0):
    m = re.fullmatch(r"([A-G][#b]?)(.*?)(?:/([A-G][#b]?))?", ch)
    root = midi(m[1] + "3", tr); iv = QUAL[m[2]]
    bass = midi(m[3] + "2", tr) if m[3] else root - 12
    while bass < 36: bass += 12
    while bass > 47: bass -= 12
    return {"root": root, "bass": bass, "tones": [root + i for i in iv]}

if __name__ == "__main__":
    spec = json.load(open(sys.argv[1])); T = build(spec)
    json.dump(T, open(sys.argv[2], "w"), indent=1)
    print(f"{T['title']}: {T['total']:.1f}s, {len(T['lines'])} lines")
