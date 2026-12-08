"""Song spec -> vertical YouTube Short (1080x1920, 35-58 s): the song's first verse/chorus with a short intro and outro.
Usage: python3 make_short.py songs/<id>.json OUT_DIR [max_seconds]   -> OUT_DIR/<id>-short.mp4 (+ .json)"""
import sys, os, json, copy
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import spec as SPEC, make_song

def short_spec(sp, max_s=56):
    s = copy.deepcopy(sp); s["id"] = sp["id"] + "-short"; s["vertical"] = True
    meter = s.get("meter", 4)
    first = lambda ch: ch.split()[0].split(":")[0]
    s["intro_bars"] = 1; s["intro_chords"] = f"{first(sp.get('intro_chords', 'C:4'))}:{meter}"
    s["outro_bars"] = 1; s["outro_chords"] = f"{first(sp.get('outro_chords', 'C:4'))}:{meter}"
    s["outro_text"] = sp.get("short_outro", "Sing it again!")
    secs = [x for x in sp["sections"] if "lines" in x]
    keep = []
    for i, sec in enumerate(secs):
        if i == 0:   # first section: as many lines as fit
            for n in range(len(sec["lines"]), 0, -1):
                s["sections"] = [dict(sec, lines=sec["lines"][:n])]
                if SPEC.build(s)["total"] <= max_s: keep = list(s["sections"]); break
            if not keep or len(keep[0]["lines"]) < len(sec["lines"]): break
        else:        # later sections only if they fit whole
            s["sections"] = keep + [sec]
            if SPEC.build(s)["total"] <= max_s: keep = list(s["sections"])
            else: break
    if not keep: raise SystemExit("first line is longer than the Short limit")
    s["sections"] = keep
    if "thumb_t" in s: del s["thumb_t"]
    return s

if __name__ == "__main__":
    sp = json.load(open(sys.argv[1])); out = sys.argv[2]; mx = float(sys.argv[3]) if len(sys.argv) > 3 else 56
    os.makedirs(out, exist_ok=True)
    ss = short_spec(sp, mx); p = os.path.join(out, ss["id"] + ".spec.json"); json.dump(ss, open(p, "w"), indent=1)
    print("short:", SPEC.build(ss)["total"], "s,", sum(len(x["lines"]) for x in ss["sections"]), "lines")
    make_song.main(p, out)
