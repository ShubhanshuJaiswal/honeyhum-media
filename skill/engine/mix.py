"""Mix vocals over music: clean, compress, brighten, room reverb; loudness -14 LUFS for YouTube."""
import sys, os, subprocess, numpy as np, wave

def ir(path, sr=44100, dur=1.1):
    n = int(dur * sr); t = np.arange(n) / sr; rng = np.random.default_rng(3)
    out = np.zeros((n, 2))
    for c in range(2):
        x = rng.normal(0, 1, n) * np.exp(-t * 5.5)
        x = np.convolve(x, np.ones(6) / 6, "same")  # darker tail
        out[:, c] = x
    pre = int(.02 * sr); out = np.vstack([np.zeros((pre, 2)), out])
    out[0, :] = 6.0
    out /= np.abs(out).max()
    with wave.open(path, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((out * 32767 * .9).astype("<i2").tobytes())

def mix(music, vocals, out):
    p = os.path.join(os.path.dirname(out), "_ir.wav"); ir(p)
    fc = ("[1]highpass=f=95,equalizer=f=250:t=q:w=1.2:g=-2,equalizer=f=3200:t=q:w=1:g=3.5,equalizer=f=9000:t=q:w=1.5:g=-2,"
          "acompressor=threshold=-20dB:ratio=3.5:attack=4:release=90:makeup=2,asplit[d][w];"
          "[w][2]afir=dry=0:wet=1,volume=0.20[r];[d][r]amix=inputs=2:normalize=0[v];"
          "[0]volume=0.5,equalizer=f=3000:t=q:w=1.5:g=-3[m];"
          "[m][v]amix=inputs=2:normalize=0,alimiter=limit=0.95,loudnorm=I=-14:TP=-1.5:LRA=11[a]")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", music, "-i", vocals, "-i", p, "-filter_complex", fc,
                    "-map", "[a]", "-ar", "44100", "-ac", "2", out], check=True)

if __name__ == "__main__":
    mix(*sys.argv[1:4]); print("mix ok")
