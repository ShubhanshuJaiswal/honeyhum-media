"""Build the daily ~30-minute compilation from library songs.
Usage: python3 compile.py plan.json LIBRARY_DIR OUT_DIR
plan.json: {"date": "...", "title": "...", "songs": ["id1", "id2", ...], "thumb": {"song": "id1", "t": 12.0, "text": "TWINKLE\\nTWINKLE"},
            "description": "... {CHAPTERS} ...", "tags": [...]}
Output: OUT_DIR/compilation.mp4 (720p, <= 95 MB for GitHub raw hosting), thumb.jpg, manifest.json"""
import sys, os, json, subprocess
HERE = os.path.dirname(os.path.abspath(__file__))
MAX_MB = 90   # GitHub raw files must stay under 100 MB

def probe(p): return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p], capture_output=True, text=True).stdout)
def ts(s): s = int(round(s)); return f"{s // 3600}:{s % 3600 // 60:02d}:{s % 60:02d}" if s >= 3600 else f"{s // 60}:{s % 60:02d}"

def main(plan_path, lib, out):
    P = json.load(open(plan_path)); lib, out = os.path.abspath(lib), os.path.abspath(out); os.makedirs(out, exist_ok=True)
    songs = [(sid, json.load(open(os.path.join(lib, sid + ".json")))) for sid in P["songs"]]
    chapters, t = [], 0.0
    lst = os.path.join(out, "list.txt")
    with open(lst, "w") as f:
        for sid, m in songs:
            d = probe(os.path.join(lib, sid + ".mp4")); chapters.append((t, m["title"])); t += d
            f.write(f"file '{os.path.join(lib, sid + '.mp4')}'\n")
    total = t
    # 720p, tuned for animation, sized to stay under GitHub's 100 MB file limit (Uplika fetches it from raw.githubusercontent.com)
    comp = os.path.join(out, "compilation.mp4"); vk = int(min(1500, (MAX_MB * 8 * 1000 / total) - 72))
    for attempt in range(3):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-vf", "scale=1280:720:flags=lanczos",
                        "-c:v", "libx264", "-preset", "slow", "-tune", "animation", "-b:v", f"{vk}k", "-maxrate", f"{int(vk*1.6)}k", "-bufsize", f"{vk*3}k",
                        "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "64k", "-ac", "2", "-ar", "44100", "-movflags", "+faststart", comp + ".tmp.mp4"], check=True)
        if os.path.getsize(comp + ".tmp.mp4") / 1e6 <= 95: break
        vk = int(vk * .85)
    os.replace(comp + ".tmp.mp4", comp)
    size = os.path.getsize(comp) / 1e6
    chap = "\n".join(f"{ts(a)} {b}" for a, b in chapters)
    desc = P.get("description", "{CHAPTERS}").replace("{CHAPTERS}", chap)
    # thumbnail: a clean frame of the chosen song + big title text
    th = P.get("thumb", {}); tsid = th.get("song", songs[0][0])
    tt = th.get("t", dict(songs)[tsid].get("thumb_t", 8.0))
    subprocess.run(["python3", os.path.join(HERE, "thumb.py"), tsid, str(tt), th.get("text", dict(songs)[tsid]["title"].upper()), os.path.join(out, "thumb.jpg")], check=True)
    man = {"date": P.get("date"), "title": P["title"], "duration": round(total, 1), "size_mb": round(size, 1), "video_kbps": vk,
           "chapters": [{"t": round(a, 1), "title": b} for a, b in chapters], "description": desc, "tags": P.get("tags", [])}
    json.dump(man, open(os.path.join(out, "manifest.json"), "w"), indent=1)
    print(f"compilation ok {ts(total)} {size:.0f} MB, {len(songs)} songs")

if __name__ == "__main__":
    main(*sys.argv[1:4])
