"""One song spec -> finished song MP4 (video + mixed audio) in the library, plus metadata.
Usage: python3 make_song.py songs/<id>.json LIBRARY_DIR   (resumable: finished steps are skipped)"""
import sys, os, json, subprocess, shutil
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import spec as SPEC

def run(*a): print(">", " ".join(a), flush=True); subprocess.run(a, check=True)

def main(spec_path, lib):
    sp = json.load(open(spec_path)); sid = sp["id"]; work = os.path.join(lib, "_work", sid); os.makedirs(work, exist_ok=True)
    T = SPEC.build(sp); tl = os.path.join(work, "timeline.json"); json.dump(T, open(tl, "w"), indent=1)
    web_tl = os.path.join(HERE, "web", "data", sid + ".json"); os.makedirs(os.path.dirname(web_tl), exist_ok=True); shutil.copy(tl, web_tl)
    music, vocals, mix = (os.path.join(work, n) for n in ("music.wav", "vocals.wav", "mix.wav"))
    if not os.path.exists(music): run("python3", os.path.join(HERE, "music.py"), tl, music)
    if not os.path.exists(vocals): run("python3", os.path.join(HERE, "vocals.py"), tl, vocals)
    if not os.path.exists(mix): run("python3", os.path.join(HERE, "mix.py"), music, vocals, mix)
    video = os.path.join(work, "video.mp4")
    if not os.path.exists(video): run("python3", os.path.join(HERE, "render.py"), "data/" + sid + ".json", video)
    out = os.path.join(lib, sid + ".mp4")
    # library copy: 1080p capped at ~3.5 Mbps so even a 3-minute song stays under GitHub's 100 MB file limit
    run("ffmpeg", "-v", "error", "-y", "-i", video, "-i", mix, "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-preset", "veryfast", "-crf", "21",
        "-maxrate", "3500k", "-bufsize", "7000k", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-ar", "44100",
        "-shortest", "-movflags", "+faststart", out + ".tmp.mp4")
    os.replace(out + ".tmp.mp4", out)
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out], capture_output=True, text=True).stdout)
    meta = {"id": sid, "title": sp["title"], "duration": round(dur, 2), "kind": sp.get("kind", "classic"), "tags": sp.get("tags", []),
            "thumb_t": sp.get("thumb_t", T["lines"][0]["start"] + 1.0) , "sets": sorted(set(s["set"] for s in T["sections"]))}
    json.dump(meta, open(os.path.join(lib, sid + ".json"), "w"), indent=1)
    print("song ok", out, f"{dur:.1f}s")

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
