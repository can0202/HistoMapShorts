#!/usr/bin/env python3
"""Render player.html -> MP4 (1080x1920) with optional AI voice + background music.

Cai dat (1 lan):  pip install playwright edge-tts && playwright install chromium
Can ffmpeg trong PATH.
Chay:  python render.py                      # xuat out/video.mp4
       python render.py --no-voice           # khong giong doc
       python render.py --music nhac.mp3     # them nhac nen (tu dong nho tieng)
       python render.py --test 30            # chi render 30 khung de thu nhanh
Giong doc: sua "narration" trong scenes.json. File am thanh luu o out/audio/ va duoc dung lai.
"""
import argparse, asyncio, json, subprocess, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).parent
OUT = ROOT / "out"
AUD = OUT / "audio"

def probe(p):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                        "-of", "csv=p=0", str(p)], capture_output=True, text=True)
    return float(r.stdout.strip())

def make_voice(cfg):
    AUD.mkdir(parents=True, exist_ok=True)
    files = []
    try:
        import edge_tts
    except ImportError:
        edge_tts = None
    for i, sc in enumerate(cfg["scenes"]):
        f = AUD / f"scene{i}.mp3"
        if not f.exists():
            if edge_tts is None:
                print("! Chua cai edge-tts, bo qua giong doc (pip install edge-tts)")
                return []
            asyncio.run(edge_tts.Communicate(sc["narration"], cfg["voice"]).save(str(f)))
        files.append(f)
    ends = [s["start"] for s in cfg["scenes"][1:]] + [cfg["duration"]]
    for f, sc, end in zip(files, cfg["scenes"], ends):
        d = probe(f)
        if sc["start"] + d > end + 0.3:
            print(f"! Canh bat dau {sc['start']}s: loi doc dai {d:.1f}s > {end - sc['start']}s, hay rut ngan loi doc")
    return files

def render_frames(cfg, silent_path, limit):
    fps, W, H = cfg["fps"], 1080, 1920
    n = int(cfg["duration"] * fps)
    if limit: n = min(n, limit)
    ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", str(fps),
        "-vcodec", "mjpeg", "-i", "-", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18",
        "-preset", "medium", str(silent_path)], stdin=subprocess.PIPE)
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 540, "height": 1000})
        pg.goto((ROOT / "player.html").as_uri() + "#export", wait_until="domcontentloaded")
        pg.wait_for_function("window.__ready===true", timeout=20000)
        js = "t=>{window.__draw(t);return document.getElementById('c').toDataURL('image/jpeg',0.93).slice(23)}"
        import base64
        for k in range(n):
            ff.stdin.write(base64.b64decode(pg.evaluate(js, k / fps)))
            if k % 100 == 0: print(f"  khung {k}/{n}", flush=True)
        b.close()
    ff.stdin.close(); ff.wait()
    return n / fps

def mix(cfg, silent, voice_files, music, out):
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-i", str(silent)]
    flt, labels, idx = [], [], 1
    for f, sc in zip(voice_files, cfg["scenes"]):
        cmd += ["-i", str(f)]
        ms = int(sc["start"] * 1000) + 150
        flt.append(f"[{idx}:a]adelay={ms}|{ms},volume=1.0[v{idx}]"); labels.append(f"[v{idx}]"); idx += 1
    if music:
        cmd += ["-stream_loop", "-1", "-i", str(music)]
        flt.append(f"[{idx}:a]volume={0.12 if voice_files else 0.5}[m]"); labels.append("[m]"); idx += 1
    if not labels:
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(silent), "-c", "copy", str(out)], check=True); return
    flt.append("".join(labels) + f"amix=inputs={len(labels)}:normalize=0:duration=longest[a]")
    cmd += ["-filter_complex", ";".join(flt), "-map", "0:v", "-map", "[a]", "-c:v", "copy",
            "-c:a", "aac", "-b:a", "192k", "-t", str(cfg["duration"]), "-movflags", "+faststart", str(out)]
    subprocess.run(cmd, check=True)

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--no-voice", action="store_true"); ap.add_argument("--music")
    ap.add_argument("--test", type=int, default=0); ap.add_argument("--out", default="video.mp4")
    a = ap.parse_args()
    cfg = json.loads((ROOT / "scenes.json").read_text(encoding="utf-8"))
    OUT.mkdir(exist_ok=True)
    voice = [] if a.no_voice else make_voice(cfg)
    print("Render khung hinh..."); render_frames(cfg, OUT / "silent.mp4", a.test)
    mix(cfg, OUT / "silent.mp4", voice, a.music, OUT / a.out)
    print("Xong:", OUT / a.out)
